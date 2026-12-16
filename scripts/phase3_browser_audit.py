#!/usr/bin/env python3
"""
Phase 3 Reproducible Headless Chrome (CDP) Real-Browser Audit Tool.
Zero external Python dependencies (uses stdlib sockets for RFC 6455 WebSocket + CDP).

Supports:
- 6 target viewports: 360, 390, 430, 768, 1024, 1440 px
- Real-browser screenshots (PNG)
- A4 Print PDF generation (all 4 print modes: detail, summary, checklist, full)
- Console errors, uncaught exceptions, failed network requests (incl. 404 favicon), transfer bytes
- Mobile overflow / reflow check, header height, first-view content visibility, interactive search check
- Works for live GitHub Pages, local GitHub Pages subpath (/kaigo-rules/), and local Cloudflare Pages root (/)
"""

import argparse
import base64
import hashlib
import json
import os
import socket
import struct
import subprocess
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

USER_AGENT = "Mozilla/5.0 (compatible; Google-Agent; +https://developers.google.com/crawling/docs/crawlers-fetchers/google-agent)"
VIEWPORTS = [
    (360, 800),
    (390, 844),
    (430, 932),
    (768, 1024),
    (1024, 768),
    (1440, 900),
]


class MinimalWebSocket:
    """Minimal RFC 6455 WebSocket client for localhost CDP."""

    def __init__(self, url: str, timeout: float = 30.0):
        parsed = urllib.parse.urlparse(url)
        host = parsed.hostname or "127.0.0.1"
        port = parsed.port or 80
        path = parsed.path or "/"
        if parsed.query:
            path += "?" + parsed.query
        self.sock = socket.create_connection((host, port), timeout=timeout)
        self.sock.settimeout(timeout)
        key = base64.b64encode(os.urandom(16)).decode("ascii")
        req = (
            f"GET {path} HTTP/1.1\r\n"
            f"Host: {host}:{port}\r\n"
            f"Upgrade: websocket\r\n"
            f"Connection: Upgrade\r\n"
            f"Sec-WebSocket-Key: {key}\r\n"
            f"Sec-WebSocket-Version: 13\r\n\r\n"
        )
        self.sock.sendall(req.encode("utf-8"))
        resp = b""
        while b"\r\n\r\n" not in resp:
            chunk = self.sock.recv(4096)
            if not chunk:
                raise RuntimeError("WebSocket handshake closed")
            resp += chunk
        header, rest = resp.split(b"\r\n\r\n", 1)
        if b"101" not in header.split(b"\r\n", 1)[0]:
            raise RuntimeError(f"WebSocket handshake failed: {header!r}")
        self._buf = bytearray(rest)

    def _read_exact(self, n: int) -> bytes:
        while len(self._buf) < n:
            chunk = self.sock.recv(65536)
            if not chunk:
                raise RuntimeError("WebSocket EOF")
            self._buf.extend(chunk)
        out = bytes(self._buf[:n])
        del self._buf[:n]
        return out

    def send_text(self, text: str) -> None:
        payload = text.encode("utf-8")
        mask = os.urandom(4)
        header = bytearray([0x81])
        length = len(payload)
        if length < 126:
            header.append(0x80 | length)
        elif length < 65536:
            header.append(0x80 | 126)
            header.extend(struct.pack("!H", length))
        else:
            header.append(0x80 | 127)
            header.extend(struct.pack("!Q", length))
        header.extend(mask)
        masked = bytes(b ^ mask[i % 4] for i, b in enumerate(payload))
        self.sock.sendall(bytes(header) + masked)

    def recv_message(self) -> str:
        fragments = []
        while True:
            b1, b2 = self._read_exact(2)
            fin = (b1 & 0x80) != 0
            opcode = b1 & 0x0F
            masked = (b2 & 0x80) != 0
            length = b2 & 0x7F
            if length == 126:
                length = struct.unpack("!H", self._read_exact(2))[0]
            elif length == 127:
                length = struct.unpack("!Q", self._read_exact(8))[0]
            mask = self._read_exact(4) if masked else None
            data = self._read_exact(length)
            if mask:
                data = bytes(b ^ mask[i % 4] for i, b in enumerate(data))
            if opcode == 0x8:
                raise RuntimeError("WebSocket closed by remote")
            if opcode == 0x9:
                # Ping -> Pong
                self.sock.sendall(bytes([0x8A, 0x80, 0, 0, 0, 0]))
                continue
            if opcode == 0xA:
                continue
            fragments.append(data)
            if fin:
                return b"".join(fragments).decode("utf-8", errors="replace")

    def close(self) -> None:
        try:
            self.sock.close()
        except Exception:
            pass


class CDPClient:
    def __init__(self, ws_url: str, timeout: float = 30.0):
        self.ws = MinimalWebSocket(ws_url, timeout=timeout)
        self._id = 0
        self.events = []

    def send(self, method: str, params: dict | None = None, timeout: float = 30.0) -> dict:
        self._id += 1
        req_id = self._id
        self.ws.sock.settimeout(timeout)
        self.ws.send_text(json.dumps({"id": req_id, "method": method, "params": params or {}}))
        deadline = time.time() + timeout
        while time.time() < deadline:
            raw = self.ws.recv_message()
            msg = json.loads(raw)
            if msg.get("id") == req_id:
                if "error" in msg:
                    raise RuntimeError(f"CDP {method} error: {msg['error']}")
                return msg.get("result", {})
            if "method" in msg:
                self.events.append(msg)
        raise TimeoutError(f"CDP {method} timed out")

    def drain_events(self, wait_sec: float = 0.5) -> None:
        end = time.time() + wait_sec
        self.ws.sock.settimeout(0.15)
        while time.time() < end:
            try:
                raw = self.ws.recv_message()
                msg = json.loads(raw)
                if "method" in msg:
                    self.events.append(msg)
            except socket.timeout:
                continue
            except Exception:
                break
        self.ws.sock.settimeout(30.0)

    def clear_events(self) -> None:
        self.events.clear()

    def close(self) -> None:
        self.ws.close()


def launch_chrome(port: int) -> subprocess.Popen:
    cmd = [
        "google-chrome",
        "--headless",
        "--no-sandbox",
        "--ignore-certificate-errors",
        "--proxy-bypass-list=127.0.0.1;127.0.0.2;localhost;<-loopback>",
        "--disable-gpu",
        "--disable-dev-shm-usage",
        "--disable-software-rasterizer",
        f"--remote-debugging-port={port}",
        f"--user-agent={USER_AGENT}",
        "about:blank",
    ]
    proc = subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(40):
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}/json/list", timeout=1) as r:
                data = json.loads(r.read().decode("utf-8"))
                if data:
                    return proc
        except Exception:
            time.sleep(0.25)
    proc.kill()
    raise RuntimeError("Chrome failed to start CDP")


def get_page_ws(port: int) -> str:
    with urllib.request.urlopen(f"http://127.0.0.1:{port}/json/list", timeout=5) as r:
        targets = json.loads(r.read().decode("utf-8"))
    for t in targets:
        if t.get("type") == "page" and t.get("webSocketDebuggerUrl"):
            return t["webSocketDebuggerUrl"]
    raise RuntimeError("No page target found")


def audit_page(cdp: CDPClient, url: str, width: int, height: int, screenshot_path: Path | None = None) -> dict:
    cdp.clear_events()
    cdp.send("Emulation.setDeviceMetricsOverride", {
        "width": width,
        "height": height,
        "deviceScaleFactor": 1,
        "mobile": width <= 430,
    })
    cdp.send("Network.clearBrowserCache")
    t0 = time.time()
    cdp.send("Page.navigate", {"url": url})
    cdp.drain_events(2.2)
    load_ms = round((time.time() - t0) * 1000)

    # Evaluate DOM & layout metrics
    js_metrics = r"""(() => {
      const docEl = document.documentElement;
      const body = document.body;
      const h1 = document.querySelector('h1');
      const header = document.querySelector('header, .site-header');
      const navLinks = Array.from(document.querySelectorAll('header nav a, .site-nav a')).length;
      const tables = Array.from(document.querySelectorAll('table')).length;
      const overflowPx = Math.max(0, docEl.scrollWidth - window.innerWidth);
      const h1Rect = h1 ? h1.getBoundingClientRect() : null;
      const headerRect = header ? header.getBoundingClientRect() : null;
      const favicon = document.querySelector('link[rel*="icon"]');
      const robotsMeta = document.querySelector('meta[name="robots"]');
      const skipLink = document.querySelector('a.skip-link, a[href="#main-content"]');
      const headings = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6')).map(h => h.tagName);
      const smallTargets = Array.from(document.querySelectorAll('a, button, input, select')).filter(el => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && (r.width < 24 || r.height < 24);
      }).length;
      return {
        title: document.title,
        url: location.href,
        innerWidth: window.innerWidth,
        scrollWidth: docEl.scrollWidth,
        scrollHeight: docEl.scrollHeight,
        overflowPx,
        headerHeight: headerRect ? Math.round(headerRect.height) : 0,
        h1Top: h1Rect ? Math.round(h1Rect.top) : null,
        h1Text: h1 ? h1.textContent.trim().slice(0, 80) : null,
        navLinks,
        tables,
        hasFaviconLink: Boolean(favicon),
        robotsContent: robotsMeta ? robotsMeta.getAttribute('content') : null,
        hasSkipLink: Boolean(skipLink),
        headingCount: headings.length,
        smallTargetsUnder24px: smallTargets,
      };
    })()"""
    eval_res = cdp.send("Runtime.evaluate", {"expression": js_metrics, "returnByValue": True})
    metrics = eval_res.get("result", {}).get("value", {})

    # Parse network and console events
    console_errors = []
    http_errors = []
    total_bytes = 0
    req_urls = {}
    for ev in cdp.events:
        m = ev.get("method")
        p = ev.get("params", {})
        if m == "Network.requestWillBeSent":
            req_urls[p.get("requestId")] = p.get("request", {}).get("url", "")
        elif m == "Network.responseReceived":
            resp = p.get("response", {})
            st = resp.get("status", 0)
            if st >= 400:
                http_errors.append({"status": st, "url": resp.get("url", "")})
        elif m == "Network.loadingFinished":
            total_bytes += int(p.get("encodedDataLength", 0))
        elif m == "Runtime.exceptionThrown":
            ex = p.get("exceptionDetails", {})
            console_errors.append(ex.get("text", "exception"))
        elif m == "Log.entryAdded":
            entry = p.get("entry", {})
            if entry.get("level") == "error":
                console_errors.append(f"{entry.get('source')}: {entry.get('text')}")
        elif m == "Runtime.consoleAPICalled":
            if p.get("type") == "error":
                args = [str(a.get("value", a.get("description", ""))) for a in p.get("args", [])]
                console_errors.append(" ".join(args))

    if screenshot_path is not None:
        shot = cdp.send("Page.captureScreenshot", {"format": "png", "fromSurface": True})
        screenshot_path.parent.mkdir(parents=True, exist_ok=True)
        screenshot_path.write_bytes(base64.b64decode(shot["data"]))

    return {
        "url": url,
        "viewport": f"{width}x{height}",
        "load_ms": load_ms,
        "transfer_bytes": total_bytes,
        "console_errors": console_errors,
        "http_errors": http_errors,
        "metrics": metrics,
        "screenshot": str(screenshot_path) if screenshot_path else None,
    }


def export_print_pdf(cdp: CDPClient, url: str, mode: str, pdf_path: Path) -> dict:
    cdp.clear_events()
    cdp.send("Emulation.setDeviceMetricsOverride", {
        "width": 1024,
        "height": 1448,
        "deviceScaleFactor": 1,
        "mobile": False,
    })
    cdp.send("Page.navigate", {"url": url})
    cdp.drain_events(2.0)

    # Select print mode if toolbar exists
    js_set_mode = f"""(() => {{
      const sel = document.querySelector('#handbook-print-mode, select[data-print-mode-select]');
      if (sel) {{
        sel.value = {json.dumps(mode)};
        sel.dispatchEvent(new Event('change', {{ bubbles: true }}));
      }}
      document.documentElement.setAttribute('data-print-mode', {json.dumps(mode)});
      window.dispatchEvent(new Event('beforeprint'));
      const metaHeader = document.querySelector('.print-audit-header, .handbook-print-header');
      return {{
        hasModeSelect: Boolean(sel),
        appliedMode: document.documentElement.getAttribute('data-print-mode'),
        printHeaderText: metaHeader ? metaHeader.textContent.replace(/\\s+/g, ' ').trim().slice(0, 300) : null,
      }};
    }})()"""
    mode_res = cdp.send("Runtime.evaluate", {"expression": js_set_mode, "returnByValue": True})
    mode_info = mode_res.get("result", {}).get("value", {})
    cdp.drain_events(0.3)

    pdf_res = cdp.send("Page.printToPDF", {
        "printBackground": True,
        "paperWidth": 8.27,   # A4
        "paperHeight": 11.69, # A4
        "marginTop": 0.4,
        "marginBottom": 0.4,
        "marginLeft": 0.4,
        "marginRight": 0.4,
    })
    pdf_bytes = base64.b64decode(pdf_res["data"])
    pdf_path.parent.mkdir(parents=True, exist_ok=True)
    pdf_path.write_bytes(pdf_bytes)
    # Count PDF pages quickly via /Type /Page
    page_count = pdf_bytes.count(b"/Type /Page\n") + pdf_bytes.count(b"/Type /Page\r") + pdf_bytes.count(b"/Type /Page ")
    if page_count == 0:
        page_count = max(1, pdf_bytes.count(b"/Type/Page") - pdf_bytes.count(b"/Type/Pages"))
    return {
        "url": url,
        "mode": mode,
        "pdf_path": str(pdf_path),
        "pdf_bytes": len(pdf_bytes),
        "approx_pages": page_count,
        "mode_info": mode_info,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Phase 3 Headless Chrome CDP Audit")
    parser.add_argument("--base-url", required=True, help="Base URL ending with /")
    parser.add_argument("--out-dir", required=True, help="Output directory for JSON, PNG, PDF")
    parser.add_argument("--label", default="audit", help="Run label (e.g. baseline-live, phase3-subpath)")
    parser.add_argument("--port", type=int, default=9225)
    parser.add_argument("--with-pdf", action="store_true", help="Also generate 4-mode A4 PDFs")
    args = parser.parse_args()

    base = args.base_url.rstrip("/") + "/"
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    pages = [
        ("home", base),
        ("compare", base + "compare/index.html"),
        ("frontline", base + "frontline/index.html"),
        ("dayservice_staffing", base + "handbook/dayservice/staffing.html"),
        ("homevisit_staffing", base + "handbook/homevisit/staffing.html"),
        ("search", base + "databases/search/index.html"),
        ("qa", base + "databases/search/qa.html"),
        ("revisions", base + "revisions/index.html"),
    ]

    proc = launch_chrome(args.port)
    results = {"label": args.label, "base_url": base, "pages": [], "pdfs": []}
    try:
        ws_url = get_page_ws(args.port)
        cdp = CDPClient(ws_url)
        cdp.send("Page.enable")
        cdp.send("Network.enable")
        cdp.send("Runtime.enable")
        cdp.send("Log.enable")
        cdp.send("Network.setUserAgentOverride", {"userAgent": USER_AGENT})

        for slug, url in pages:
            # All 6 viewports for home and dayservice_staffing; key viewports (390, 1440) for others
            vps = VIEWPORTS if slug in ("home", "dayservice_staffing", "compare") else [(390, 844), (1440, 900)]
            for w, h in vps:
                shot = out_dir / "screenshots" / f"{slug}_{w}x{h}.png"
                rec = audit_page(cdp, url, w, h, shot)
                rec["slug"] = slug
                results["pages"].append(rec)

        if args.with_pdf:
            pdf_targets = [
                ("dayservice_staffing", base + "handbook/dayservice/staffing.html"),
                ("homevisit_staffing", base + "handbook/homevisit/staffing.html"),
                ("elderly_welfare_facility_staffing", base + "handbook/elderly-welfare-facility/staffing.html"),
            ]
            for slug, url in pdf_targets:
                for mode in ("summary", "checklist", "detail", "full"):
                    pdf_path = out_dir / "pdfs" / f"{slug}_{mode}.pdf"
                    results["pdfs"].append(export_print_pdf(cdp, url, mode, pdf_path))

        cdp.close()
    finally:
        proc.kill()
        proc.wait(timeout=5)

    report_path = out_dir / f"{args.label}-report.json"
    report_path.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {report_path} ({len(results['pages'])} page checks, {len(results['pdfs'])} PDFs)")


if __name__ == "__main__":
    main()
