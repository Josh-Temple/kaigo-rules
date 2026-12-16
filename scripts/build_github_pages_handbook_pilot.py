#!/usr/bin/env python3
"""Produce an unpublished, sanitized static snapshot of already pre-rendered dayservice handbook pages.

This is a migration experiment, not an equivalent replacement of Next.js or
an approval to publish. We use the existing rendered public-facing article,
not source prototype data or React hydration payloads.
"""
from __future__ import annotations

import html
import json
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / ".github-pages-handbook-pilot"
CHAPTERS = OUT / "handbook" / "dayservice"
SOURCE = ROOT / ".next" / "server" / "app" / "handbook" / "dayservice"
ALLOWED = set(("article nav section aside header footer main div span p h1 h2 h3 h4 h5 h6 "
               "a ul ol li dl dt dd strong b em i u blockquote table caption thead tbody tfoot "
               "tr th td figure figcaption details summary small time pre code br hr sup sub "
               "label input button").split())
VOID = {"br", "hr", "input"}
DROP_CONTENT = {"script", "style", "svg", "iframe", "noscript", "template", "canvas", "object"}
ALLOWED_ATTRS = {"class", "id", "aria-label", "aria-current", "aria-hidden", "aria-labelledby",
                 "aria-describedby", "aria-controls", "aria-expanded", "role", "scope",
                 "colspan", "rowspan", "title", "tabindex", "open", "for", "headers"}
FAVICON_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="4" fill="#16263a"/><path d="M7 8h7c1.1 0 2 .9 2 2v14c0-1.1-.9-2-2-2H7V8zm18 0h-7c-1.1 0-2 .9-2 2v14c0-1.1.9-2 2-2h7V8z" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linejoin="round"/></svg>'
_SOURCE_VERIFIED_AT_CACHE: str | None = None


def _load_source_verified_at() -> str:
    global _SOURCE_VERIFIED_AT_CACHE
    if _SOURCE_VERIFIED_AT_CACHE is not None:
        return _SOURCE_VERIFIED_AT_CACHE
    reg_path = ROOT / "data" / "verification-registry.json"
    dates: list[str] = []
    if reg_path.is_file():
        try:
            reg = json.loads(reg_path.read_text(encoding="utf-8"))
            for layer in reg.get("layers", []):
                curr = layer.get("currentness") or {}
                for key in ("coverage_end", "verified_at", "checked_at"):
                    val = curr.get(key)
                    if isinstance(val, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", val.strip()):
                        dates.append(val.strip())
        except Exception:
            pass
    _SOURCE_VERIFIED_AT_CACHE = max(dates) if dates else "未確認"
    return _SOURCE_VERIFIED_AT_CACHE
PRINT_JS = r'''(function(){
  const PRINT_LABEL = "A4で印刷 / PDF保存";
  const AUDIT_KEY = "kaigo-print-audit-meta-v1";
  const MODE_LABELS = {
    detail: "詳細解説版（標準）",
    summary: "要点版（要点・例外・根拠リンク）",
    checklist: "チェックリスト版（自己点検・監査控え用）",
    full: "根拠資料を含む版（条文・通知を展開）"
  };
  const MODE_HINTS = {
    detail: "本文・例外・チェックリスト・Q&Aを印刷します（根拠資料の折りたたみは閉じたまま）。",
    summary: "対象サービス・適用範囲・確認状態・要点・例外・注意・根拠リンクをコンパクトに印刷します。",
    checklist: "確認状態・監査用ヘッダーとチェックリストを中心に印刷します（ブラウザ保存は正式な監査記録ではありません）。",
    full: "折りたたまれている根拠資料（条文・通知）をすべて自動で開いて印刷します。"
  };
  let openedForPrint = [];

  function loadAuditMeta() {
    try {
      const raw = JSON.parse(localStorage.getItem(AUDIT_KEY) || "{}");
      return {
        facility: typeof raw.facility === "string" ? raw.facility : "",
        checkedDate: typeof raw.checkedDate === "string" ? raw.checkedDate : "",
        checker: typeof raw.checker === "string" ? raw.checker : ""
      };
    } catch {
      return { facility: "", checkedDate: "", checker: "" };
    }
  }

  function saveAuditMeta(meta) {
    try { localStorage.setItem(AUDIT_KEY, JSON.stringify(meta)); } catch {}
  }

  function formatNow() {
    const d = new Date();
    const pad = n => String(n).padStart(2, "0");
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }

  function currentPrintMode() {
    const sel = document.querySelector("[data-print-mode-select]");
    const v = sel ? sel.value : (document.documentElement.getAttribute("data-print-mode") || "detail");
    return MODE_LABELS[v] ? v : "detail";
  }

  function extractPageMeta(article) {
    const crumbs = Array.from(article.querySelectorAll(".handbook-breadcrumb a")).map(a => a.textContent.trim()).filter(Boolean);
    const titleParts = (document.title || "").split(/\s+[—\-|｜]\s+/)[0].split("：");
    const serviceName = (crumbs.length >= 2 ? crumbs[crumbs.length - 1] : "") || (titleParts.length >= 2 ? titleParts[0].trim() : "") || "介護保険サービス";
    const h1 = article.querySelector("h1");
    const chapterH2 = article.querySelector("section.handbook-chapter h2");
    const chapterName = (h1 ? h1.textContent : (chapterH2 ? chapterH2.textContent : document.title)).replace(/[#✓]\s*$/, "").trim();
    const statusEl = article.querySelector(".handbook-status, .verification-summary > summary, .handbook-working-note");
    const rawStatus = statusEl ? statusEl.textContent.replace(/\s+/g, " ").trim() : "";
    const statusText = rawStatus ? rawStatus.slice(0, 90) : "最新基準・自治体ルールは国の原典および指定権者へ要確認";
    return { serviceName, chapterName, statusText };
  }

  function updatePrintHeader() {
    const article = document.querySelector("article.handbook-page");
    if (!article) return;
    let header = article.querySelector(".print-meta-header");
    if (!header) {
      header = document.createElement("aside");
      header.className = "print-meta-header";
      header.setAttribute("aria-label", "印刷メタ情報");
      article.prepend(header);
    }
    const mode = currentPrintMode();
    document.documentElement.setAttribute("data-print-mode", mode);
    const info = extractPageMeta(article);
    const meta = loadAuditMeta();
    const pageUrl = location.origin && location.origin !== "null" ? (location.origin + location.pathname) : location.pathname;
    header.textContent = "";

    const titleRow = document.createElement("div");
    titleRow.className = "print-meta-title";
    const strong = document.createElement("strong");
    strong.textContent = info.serviceName + " ｜ " + info.chapterName;
    const modeSpan = document.createElement("span");
    modeSpan.className = "print-meta-mode";
    modeSpan.textContent = "印刷モード：" + (MODE_LABELS[mode] || MODE_LABELS.detail);
    titleRow.append(strong, modeSpan);

    const effMeta = document.querySelector('meta[name="kaigo-effective-period"]');
    const effEl = article.querySelector('[data-effective-period], .effective-period');
    const rawEff = ((effMeta ? effMeta.getAttribute("content") : "") || (effEl ? effEl.textContent : "") || "").trim();
    const effectivePeriod = rawEff || "個別規定の適用開始・終了日は根拠資料欄を参照";
    const verMeta = document.querySelector('meta[name="kaigo-source-verified-at"]');
    const rawVer = (verMeta ? (verMeta.getAttribute("content") || "") : "").trim();
    const sourceVerifiedAt = (rawVer && rawVer !== "未確認") ? rawVer : "確認日未記録（一次資料を要確認）";

    const grid = document.createElement("dl");
    grid.className = "print-meta-grid";
    const pairs = [
      ["確認状態", info.statusText],
      ["制度の適用期間", effectivePeriod],
      ["一次資料の最終確認日", sourceVerifiedAt],
      ["印刷日時", formatNow()],
      ["事業所の自己点検日", meta.checkedDate ? meta.checkedDate : "未記入"],
      ["参照URL", pageUrl]
    ];
    if (meta.facility || meta.checker) {
      const auditParts = [];
      if (meta.facility) auditParts.push("事業所名：" + meta.facility);
      if (meta.checker) auditParts.push("確認者：" + meta.checker);
      pairs.push(["事業所メモ", auditParts.join(" ／ ")]);
    }
    for (const [k, v] of pairs) {
      const dt = document.createElement("dt");
      dt.textContent = k;
      const dd = document.createElement("dd");
      dd.textContent = v;
      grid.append(dt, dd);
    }
    header.append(titleRow, grid);

    const warn = document.createElement("p");
    warn.className = "print-checklist-disclaimer";
    warn.textContent = "※本チェックリストは自己点検を補助するものであり、法令適合の証明や公式な監査記録として認証されたものではありません。必要に応じて印刷・PDF保存のうえ事業所内で保管してください。";
    header.append(warn);
  }

  function prepareBeforePrint() {
    const mode = currentPrintMode();
    document.documentElement.setAttribute("data-print-mode", mode);
    updatePrintHeader();
    openedForPrint = [];
    if (mode === "full") {
      document.querySelectorAll("main details:not(.print-audit-meta-details):not(.chapter-quick-toc)").forEach(d => {
        if (!d.open) {
          d.open = true;
          openedForPrint.push(d);
        }
      });
    } else if (mode === "checklist") {
      document.querySelectorAll("details.dayservice-checks").forEach(d => {
        if (!d.open) {
          d.open = true;
          openedForPrint.push(d);
        }
      });
    }
  }

  function cleanupAfterPrint() {
    for (const d of openedForPrint) {
      d.open = false;
    }
    openedForPrint = [];
  }

  window.addEventListener("beforeprint", prepareBeforePrint);
  window.addEventListener("afterprint", cleanupAfterPrint);

  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-handbook-print]")) {
      prepareBeforePrint();
      window.print();
    }
  });

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-handbook-print]").forEach(btn => {
      btn.textContent = PRINT_LABEL;
    });
    const article = document.querySelector("article.handbook-page");
    if (!article || document.querySelector(".service-filter") || document.querySelector(".chapter-list")) return;
    if (!article.querySelector("section.handbook-chapter") && !article.querySelector("[data-handbook-print]")) return;

    document.documentElement.setAttribute("data-print-mode", "detail");
    updatePrintHeader();

    let printBtn = article.querySelector("[data-handbook-print]");
    let host = printBtn ? (printBtn.closest(".handbook-print-action") || printBtn.parentElement) : null;
    if (!printBtn) {
      host = document.createElement("div");
      host.className = "handbook-print-action";
      printBtn = document.createElement("button");
      printBtn.type = "button";
      printBtn.setAttribute("data-handbook-print", "true");
      printBtn.textContent = PRINT_LABEL;
      host.append(printBtn);
      const chapter = article.querySelector("section.handbook-chapter");
      if (chapter) chapter.before(host);
      else article.append(host);
    }
    if (article.querySelector(".handbook-print-toolbar")) return;

    const toolbar = document.createElement("div");
    toolbar.className = "handbook-print-toolbar print-hide";
    toolbar.setAttribute("role", "region");
    toolbar.setAttribute("aria-label", "A4印刷・PDF保存設定");

    const row = document.createElement("div");
    row.className = "print-mode-row";
    const label = document.createElement("label");
    label.className = "print-mode-label";
    const labelText = document.createElement("span");
    labelText.textContent = "印刷モード";
    const select = document.createElement("select");
    select.className = "print-mode-select";
    select.setAttribute("data-print-mode-select", "true");
    for (const [val, text] of Object.entries(MODE_LABELS)) {
      const opt = document.createElement("option");
      opt.value = val;
      opt.textContent = text;
      select.append(opt);
    }
    label.append(labelText, select);

    const hint = document.createElement("p");
    hint.className = "print-mode-hint";
    hint.textContent = MODE_HINTS.detail;

    select.addEventListener("change", () => {
      const mode = currentPrintMode();
      document.documentElement.setAttribute("data-print-mode", mode);
      hint.textContent = MODE_HINTS[mode] || MODE_HINTS.detail;
      updatePrintHeader();
    });

    const meta = loadAuditMeta();
    const auditDetails = document.createElement("details");
    auditDetails.className = "print-audit-meta-details print-hide";
    const auditSummary = document.createElement("summary");
    auditSummary.textContent = "印刷用メモ（事業所名・自己点検日・確認者）";
    const auditBody = document.createElement("div");
    auditBody.className = "print-audit-body";
    const auditGrid = document.createElement("div");
    auditGrid.className = "print-audit-grid";

    const fields = [
      { key: "facility", label: "事業所名", type: "text", placeholder: "例：〇〇デイサービス" },
      { key: "checkedDate", label: "自己点検日（事業所記入）", type: "date", placeholder: "" },
      { key: "checker", label: "確認者", type: "text", placeholder: "例：管理者 〇〇" }
    ];
    const inputs = {};
    for (const f of fields) {
      const fl = document.createElement("label");
      const fs = document.createElement("span");
      fs.textContent = f.label;
      const inp = document.createElement("input");
      inp.type = f.type;
      inp.value = meta[f.key] || "";
      if (f.placeholder) inp.placeholder = f.placeholder;
      inp.setAttribute("data-print-audit-field", f.key);
      inp.addEventListener("input", () => {
        const next = {
          facility: inputs.facility.value.trim(),
          checkedDate: inputs.checkedDate.value.trim(),
          checker: inputs.checker.value.trim()
        };
        saveAuditMeta(next);
        updatePrintHeader();
      });
      inputs[f.key] = inp;
      fl.append(fs, inp);
      auditGrid.append(fl);
    }

    const auditNote = document.createElement("p");
    auditNote.className = "print-audit-note";
    auditNote.textContent = "※本チェックリストは自己点検を補助するものであり、法令適合の証明や公式な監査記録として認証されたものではありません。入力内容はブラウザ内のみに保存され、サーバーへ送信されません。必要に応じて印刷・PDF保存のうえ事業所内で保管してください。";

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "print-audit-reset-btn";
    resetBtn.textContent = "印刷用メモをクリア";
    resetBtn.addEventListener("click", () => {
      inputs.facility.value = "";
      inputs.checkedDate.value = "";
      inputs.checker.value = "";
      try { localStorage.removeItem(AUDIT_KEY); } catch {}
      updatePrintHeader();
    });

    auditBody.append(auditGrid, auditNote, resetBtn);
    auditDetails.append(auditSummary, auditBody);

    printBtn.before(toolbar);
    row.append(label, printBtn);
    toolbar.append(row, hint, auditDetails);
  });
})();
document.addEventListener("DOMContentLoaded", function () {
  const filter = document.querySelector(".service-filter");
  if (!filter) return;
  const input = filter.querySelector("input");
  const status = filter.querySelector("[role=status]");
  const nav = document.querySelector(".service-groups");
  const navList = nav ? nav.querySelector("ul") : null;
  const sections = Array.from(document.querySelectorAll(".service-group"));
  const normalize = text => text.normalize("NFKC").toLowerCase().trim();
  const clear = filter.querySelector("button");
  const aliases = {
    "通所介護": "デイサービス",
    "地域密着型通所介護": "地域密着型デイサービス",
    "認知症対応型通所介護": "認知症デイサービス",
    "介護予防認知症対応型通所介護": "介護予防認知症デイサービス",
    "介護老人福祉施設": "特養 特別養護老人ホーム",
    "地域密着型介護老人福祉施設入所者生活介護": "地域密着型特養 地域密着型特別養護老人ホーム",
    "看護小規模多機能型居宅介護": "看多機",
    "介護老人保健施設": "老健",
    "通所リハビリテーション": "デイケア 通所リハ",
    "介護予防通所リハビリテーション": "介護予防デイケア 介護予防通所リハ",
    "認知症対応型共同生活介護": "グループホーム",
    "介護予防認知症対応型共同生活介護": "介護予防グループホーム"
  };

  let activeGroup = "all";
  if (navList) {
    const allLi = document.createElement("li");
    const allBtn = document.createElement("button");
    allBtn.type = "button";
    allBtn.className = "service-tab";
    allBtn.dataset.groupId = "all";
    allBtn.setAttribute("aria-pressed", "true");
    allBtn.textContent = "すべて（" + document.querySelectorAll(".service-option").length + "）";
    allLi.append(allBtn);
    navList.prepend(allLi);

    navList.querySelectorAll("a[href^='#service-group-']").forEach(link => {
      const gid = link.dataset.groupId || link.getAttribute("href").replace("#service-group-", "");
      const section = document.getElementById("service-group-" + gid);
      const count = section ? section.querySelectorAll(".service-option").length : 0;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "service-tab";
      btn.dataset.groupId = gid;
      btn.setAttribute("aria-pressed", "false");
      btn.textContent = link.textContent.trim() + "（" + count + "）";
      link.replaceWith(btn);
    });

    navList.addEventListener("click", (e) => {
      const btn = e.target.closest("button.service-tab");
      if (!btn) return;
      activeGroup = btn.dataset.groupId || "all";
      update();
    });
  }

  function update() {
    const terms = normalize(input.value).split(/\s+/).filter(Boolean);
    const filteringByText = terms.length > 0;
    let total = 0;
    for (const section of sections) {
      const gid = section.dataset.groupId || section.id.replace("service-group-", "");
      const groupVisible = filteringByText || activeGroup === "all" || activeGroup === gid;
      let count = 0;
      for (const item of section.querySelectorAll("li")) {
        let matches = 0;
        for (const option of item.querySelectorAll(".service-option")) {
          const anchor = option.querySelector("a");
          const name = anchor ? anchor.textContent.trim() : "";
          const label = normalize(option.textContent + " " + (aliases[name] || ""));
          const matched = groupVisible && terms.every(term => label.includes(term));
          option.hidden = !matched;
          if (matched) matches++;
        }
        item.hidden = matches === 0;
        count += matches;
      }
      section.hidden = count === 0;
      total += count;
    }
    if (navList) {
      navList.querySelectorAll("button.service-tab").forEach(btn => {
        const gid = btn.dataset.groupId || "all";
        const isActive = !filteringByText && activeGroup === gid;
        btn.setAttribute("aria-pressed", isActive ? "true" : "false");
        btn.classList.toggle("is-active", isActive);
      });
    }
    if (nav) nav.hidden = filteringByText && total === 0;
    clear.hidden = !input.value && activeGroup === "all";
    if (filteringByText) {
      status.textContent = total
        ? total + "件のサービスが見つかりました。"
        : "一致するサービスがありません。別の名前で検索するか、絞り込みを解除して種類から探してください。";
    } else if (activeGroup !== "all") {
      const activeSec = document.getElementById("service-group-" + activeGroup);
      const heading = activeSec && activeSec.querySelector("h3") ? activeSec.querySelector("h3").textContent : "";
      status.textContent = heading + "のサービス（" + total + "件）を表示中。";
    } else {
      status.textContent = "";
    }
  }

  clear.addEventListener("click", () => {
    input.value = "";
    activeGroup = "all";
    update();
    input.focus();
  });
  input.addEventListener("input", update);
  update();
  filter.hidden = false;

  // My Services (localStorage pin)
  const PIN_KEY = "kaigo-pinned-services-v1";
  const mySection = document.getElementById("my-services");
  const myList = mySection ? mySection.querySelector(".my-services-list") : null;
  if (!mySection || !myList) return;

  const serviceCatalog = new Map();
  document.querySelectorAll(".service-option").forEach(option => {
    const a = option.querySelector("a");
    if (!a) return;
    const href = a.getAttribute("href") || "";
    const sid = option.dataset.serviceId || (href.match(/services\/([a-z0-9-]+)\//) || [])[1];
    if (!sid) return;
    option.dataset.serviceId = sid;
    serviceCatalog.set(sid, { id: sid, label: a.textContent.trim(), href });
  });

  let storageAvailable = false;
  let pinned = [];
  try {
    const raw = JSON.parse(localStorage.getItem(PIN_KEY) || "[]");
    if (Array.isArray(raw)) {
      pinned = raw.filter(id => typeof id === "string" && serviceCatalog.has(id));
    }
    localStorage.setItem(PIN_KEY, JSON.stringify(pinned));
    storageAvailable = true;
  } catch {
    storageAvailable = false;
  }
  if (!storageAvailable) return;

  function savePinned() {
    try { localStorage.setItem(PIN_KEY, JSON.stringify(pinned)); } catch {}
  }

  function renderPinned() {
    myList.textContent = "";
    for (const sid of pinned) {
      const info = serviceCatalog.get(sid);
      if (!info) continue;
      const li = document.createElement("li");
      li.className = "my-service-chip";
      const link = document.createElement("a");
      link.href = info.href;
      link.textContent = info.label;
      const unpin = document.createElement("button");
      unpin.type = "button";
      unpin.className = "my-service-unpin";
      unpin.setAttribute("aria-label", info.label + "の固定を解除");
      unpin.textContent = "×";
      unpin.addEventListener("click", () => togglePin(sid));
      li.append(link, unpin);
      myList.append(li);
    }
    mySection.hidden = pinned.length === 0;
    document.querySelectorAll(".service-pin-btn").forEach(btn => {
      const sid = btn.dataset.serviceId;
      const isPinned = pinned.includes(sid);
      const info = serviceCatalog.get(sid);
      btn.setAttribute("aria-pressed", isPinned ? "true" : "false");
      btn.classList.toggle("is-pinned", isPinned);
      btn.textContent = isPinned ? "★" : "☆";
      if (info) btn.setAttribute("aria-label", info.label + (isPinned ? "の固定を解除" : "をマイサービスに固定"));
    });
  }

  function togglePin(sid) {
    const idx = pinned.indexOf(sid);
    if (idx >= 0) pinned.splice(idx, 1);
    else pinned.push(sid);
    savePinned();
    renderPinned();
  }

  document.querySelectorAll(".service-option").forEach(option => {
    const sid = option.dataset.serviceId;
    if (!sid || !serviceCatalog.has(sid)) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "service-pin-btn";
    btn.dataset.serviceId = sid;
    btn.addEventListener("click", () => togglePin(sid));
    option.append(btn);
  });

  renderPinned();
});
document.addEventListener("DOMContentLoaded", function () {
  const boxes = Array.from(document.querySelectorAll('article.handbook-page input[type="checkbox"], .handbook-checklist input[type="checkbox"]')).filter(box => !box.closest(".cmp-controls, #service-diff-compare, #revisions") && box.id !== "compare-diff-only");
  if (!boxes.length) return;
  const key = "kaigo-checklist-v1:" + location.pathname;
  const identifiers = boxes.map((box, i) => i + ":" + (box.closest("label")?.textContent || "").trim());
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "{}");
    boxes.forEach((box, i) => { box.checked = saved[identifiers[i]] === true; });
    function save() {
      const state = {};
      boxes.forEach((box, i) => { if (box.checked) state[identifiers[i]] = true; });
      localStorage.setItem(key, JSON.stringify(state));
    }
    // Test storage before claiming that changes will be saved.
    localStorage.setItem(key, JSON.stringify(saved));
    boxes.forEach(box => box.addEventListener("change", () => {
      try { save(); } catch { note.textContent = "保存できませんでした。印刷またはPDF保存をご利用ください。"; }
    }));
    const wrap = document.createElement("div");
    wrap.className = "handbook-checklist-controls print-hide";
    const note = document.createElement("p");
    note.className = "handbook-checklist-storage-note";
    note.textContent = "※本チェックリストは自己点検を補助するものであり、法令適合の証明や公式な監査記録として認証されたものではありません。チェック状態はこの端末のブラウザに保存されます。共有端末では使用後にリセットしてください。";
    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "checklist-reset-btn";
    clear.textContent = "チェックをリセット";
    clear.addEventListener("click", () => {
      boxes.forEach(box => { box.checked = false; });
      try { localStorage.removeItem(key); } catch { note.textContent = "保存状態を消去できませんでした。ブラウザのサイトデータを削除してください。"; }
    });
    wrap.append(note, clear);
    const old = document.querySelector(".handbook-checklist-storage-note");
    if (old) old.replaceWith(wrap);
    else {
      const list = boxes[0].closest(".handbook-checklist, ul, ol");
      if (list) list.before(wrap);
      else boxes[0].parentNode.before(wrap);
    }
  } catch { /* Keep the print and PDF instructions when browser storage is unavailable. */ }
});
// Phase 2 & UI Overhaul: Chapter Quick TOC (collapsible <1220px, sticky right rail >=1220px)
document.addEventListener("DOMContentLoaded", function () {
  const article = document.querySelector("article.handbook-page");
  if (!article || document.querySelector(".service-filter") || document.querySelector(".chapter-list")) return;
  const chapter = article.querySelector("section.handbook-chapter");
  if (!chapter || article.querySelector(".chapter-quick-toc")) return;

  const rawHeadings = Array.from(chapter.querySelectorAll("h2, h3, .handbook-role > h4, .handbook-role-requirement > h5"));
  const entries = [];
  const usedIds = new Set(Array.from(document.querySelectorAll("[id]")).map(el => el.id));
  let seq = 1;

  for (const heading of rawHeadings) {
    if (heading.closest("details, nav, .additions-toc, .handbook-role-navigation")) continue;
    const clone = heading.cloneNode(true);
    clone.querySelectorAll(".copy-url-btn").forEach(b => b.remove());
    const text = clone.textContent.replace(/\s+/g, " ").trim();
    if (!text) continue;
    let id = heading.id;
    if (!id) {
      while (usedIds.has("toc-sec-" + seq)) seq++;
      id = "toc-sec-" + seq++;
      heading.id = id;
      usedIds.add(id);
    }
    entries.push({ id, text, level: heading.tagName.toLowerCase(), el: heading });
  }
  if (entries.length < 2) return;

  const hasExistingNav = Boolean(article.querySelector(".additions-toc, .dayservice-topic-navigation, .handbook-role-navigation"));
  const details = document.createElement("details");
  details.className = hasExistingNav ? "chapter-quick-toc chapter-quick-toc-desktop-only" : "chapter-quick-toc";
  const summary = document.createElement("summary");
  summary.textContent = "この章の目次（" + entries.length + "項目）";
  const list = document.createElement("ol");
  list.className = "chapter-quick-toc-list";
  const linkById = new Map();

  for (const entry of entries) {
    const li = document.createElement("li");
    li.className = "toc-level-" + entry.level;
    const a = document.createElement("a");
    a.href = "#" + encodeURIComponent(entry.id);
    a.textContent = entry.text;
    a.addEventListener("click", () => {
      if (window.innerWidth < 1220) details.open = false;
    });
    li.append(a);
    list.append(li);
    linkById.set(entry.id, a);
  }
  details.append(summary, list);
  chapter.parentNode.insertBefore(details, chapter);
  article.classList.add("has-desktop-toc");

  const mq = window.matchMedia("(min-width: 1220px)");
  function syncTocState() {
    if (mq.matches) details.open = true;
  }
  syncTocState();
  if (mq.addEventListener) mq.addEventListener("change", syncTocState);

  if ("IntersectionObserver" in window) {
    let activeId = null;
    function setActive(id) {
      if (activeId === id) return;
      if (activeId && linkById.has(activeId)) {
        const prev = linkById.get(activeId);
        prev.classList.remove("is-active");
        prev.removeAttribute("aria-current");
      }
      activeId = id;
      if (id && linkById.has(id)) {
        const cur = linkById.get(id);
        cur.classList.add("is-active");
        cur.setAttribute("aria-current", "location");
      }
    }
    const io = new IntersectionObserver((obsEntries) => {
      for (const oe of obsEntries) {
        if (oe.isIntersecting && oe.target.id) {
          setActive(oe.target.id);
          break;
        }
      }
    }, { rootMargin: "-64px 0px -70% 0px", threshold: 0 });
    entries.forEach(entry => io.observe(entry.el));
  }
});

// WCAG: Mark active navigation links with aria-current="page"
document.addEventListener("DOMContentLoaded", function () {
  function normPath(pathname) {
    return pathname.replace(/\/index\.html$/i, "/").replace(/\/+$/, "") || "/";
  }
  const current = normPath(location.pathname);
  document.querySelectorAll(".site-nav a, .handbook-topic-navigation a").forEach(a => {
    const rawHref = a.getAttribute("href") || "";
    if (!rawHref || rawHref.startsWith("#")) return;
    try {
      const target = new URL(a.href, location.href);
      if (target.origin === location.origin && normPath(target.pathname) === current) {
        a.setAttribute("aria-current", "page");
      }
    } catch {}
  });
});

// Phase 4: One-tap URL copy for headings, inline Q&A cards, and Q&A detail pages
document.addEventListener("DOMContentLoaded", function () {
  const article = document.querySelector("article.handbook-page, article.answer-page");
  if (!article) return;

  let toastTimer = null;
  function showToast(message) {
    let toast = document.getElementById("kaigo-copy-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "kaigo-copy-toast";
      toast.className = "copy-toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2200);
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-10000px";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    if (!ok) throw new Error("copy failed");
  }

  function makeCopyButton(getUrl, ariaLabel, compact) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = compact ? "copy-url-btn copy-url-btn-compact" : "copy-url-btn";
    const defaultText = compact ? "#" : "URLをコピー";
    const copiedText = compact ? "✓" : "コピー済";
    btn.textContent = defaultText;
    btn.title = "URLをコピー";
    btn.setAttribute("aria-label", ariaLabel);
    let resetTimer = null;
    btn.addEventListener("click", async () => {
      try {
        await copyText(getUrl());
        btn.textContent = copiedText;
        btn.classList.add("is-copied");
        showToast("URLをコピーしました");
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          btn.textContent = defaultText;
          btn.classList.remove("is-copied");
        }, 2000);
      } catch {
        showToast("コピーできませんでした。ブラウザの共有機能をご利用ください");
      }
    });
    return btn;
  }

  const baseUrl = location.origin + location.pathname + location.search;

  for (const heading of article.querySelectorAll("h2, h3, .handbook-role > h4, .handbook-role-requirement > h5")) {
    if (heading.closest("details.handbook-source, nav, .my-services, .print-audit-meta-details") || heading.querySelector(".copy-url-btn")) continue;
    const targetId = heading.id || (heading.closest("section[id], .handbook-role[id], .handbook-role-requirement[id]") ? heading.closest("section[id], .handbook-role[id], .handbook-role-requirement[id]").id : "");
    if (!targetId) continue;
    heading.classList.add("has-copy-url");
    heading.appendChild(
      makeCopyButton(() => baseUrl + "#" + encodeURIComponent(targetId), "この見出しのURLをコピー", true)
    );
  }

  for (const card of article.querySelectorAll("article.chapter-qa-card[id]")) {
    const head = card.querySelector(".chapter-qa-head");
    if (!head || head.querySelector(".copy-url-btn")) continue;
    const strong = card.querySelector(".chapter-qa-meta strong");
    const qaLabel = strong ? strong.textContent.trim() : "国Q&A";
    const row = head.querySelector(".chapter-qa-badges") || head;
    row.appendChild(
      makeCopyButton(() => baseUrl + "#" + encodeURIComponent(card.id), qaLabel + "のURLをコピー", true)
    );
  }

  if (article.classList.contains("answer-page") && !article.querySelector(".service-filter")) {
    const h1 = article.querySelector("h1");
    if (h1 && !article.querySelector(".qa-detail-copy-wrap") && !article.querySelector("section.handbook-chapter")) {
      const wrap = document.createElement("div");
      wrap.className = "qa-detail-copy-wrap";
      wrap.appendChild(makeCopyButton(() => location.href, "このページのURLをコピー", false));
      h1.insertAdjacentElement("afterend", wrap);
    }
  }
});

'''
STYLES = """
*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:64px}body{font-family:system-ui,-apple-system,"Noto Sans JP",sans-serif;margin:0;line-height:1.72;color:#23312b;background:#f6f8f7}
.skip-link{position:absolute;left:-10000px;top:auto;width:1px;height:1px;overflow:hidden}
.skip-link:focus,.skip-link:focus-visible{position:fixed;left:12px;top:12px;width:auto;height:auto;overflow:visible;padding:10px 16px;background:#16263a;color:#fff;border:2px solid #ffdd00;border-radius:3px;font-weight:700;text-decoration:none;z-index:10000}
main{max-width:1050px;margin:0 auto;padding:16px 18px 80px;background:#fff}
h1{font-size:clamp(1.5rem,4.5vw,2.1rem);line-height:1.35;margin-top:.5rem}h2{font-size:1.3rem;margin-top:2rem;line-height:1.4}h3{font-size:1.12rem;margin-top:1.4rem;line-height:1.45}
section,article,aside,blockquote{max-width:100%}p,li,td,th,dt,dd,code,pre{overflow-wrap:anywhere}pre{white-space:pre-wrap}a{color:#005a47;text-underline-offset:3px}
a:focus-visible,summary:focus-visible,input:focus-visible,button:focus-visible,select:focus-visible,textarea:focus-visible,[tabindex]:focus-visible{outline:3px solid #b45309;outline-offset:2px}
.site-header{background:#16263a;color:#fff;border-bottom:3px solid #4078ae}
.site-header a:focus-visible,.site-header button:focus-visible,.site-header [role="button"]:focus-visible{outline:3px solid #b45309;outline-offset:2px;box-shadow:0 0 0 2px #fff}
.site-header-inner{max-width:1050px;margin:0 auto;padding:8px 18px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 16px}
.site-brand{display:inline-flex;align-items:center;min-height:34px;padding:2px 0;color:#fff;font:700 19px/1.3 system-ui,sans-serif;text-decoration:none;letter-spacing:.01em}
.site-brand:hover{text-decoration:underline;text-underline-offset:.2em}
.site-nav{display:flex;flex-wrap:wrap;gap:2px 14px;align-items:center}
.site-nav a{color:#dce9f7;font-size:.9rem;font-weight:600;padding:6px 2px;min-height:36px;display:inline-flex;align-items:center;text-decoration:underline;text-underline-offset:.2em;border-bottom:2px solid transparent}
.site-nav a:hover{color:#fff;border-bottom-color:rgba(255,255,255,.55)}
.site-nav a[aria-current="page"]{color:#fff;border-bottom-color:#fff;text-decoration:none;font-weight:700}
.site-nav a.site-nav-search{background:transparent;color:#fff;border:0;border-bottom:2px solid #8ec5fc;border-radius:0;padding:6px 4px;text-decoration:none;white-space:nowrap;font-weight:700}
.site-nav a.site-nav-search:hover{color:#fff;border-bottom-color:#fff;background:rgba(255,255,255,.08)}
.site-caution{background:#f3f5f7;color:#263443;border-bottom:1px solid #d5dfe6}
.site-caution p{max-width:1050px;margin:0 auto;padding:8px 18px;font:normal 13.5px/1.55 system-ui,sans-serif}
.site-footer{max-width:1050px;margin:0 auto;padding:18px;font-size:.9rem;color:#40554a;border-top:1px solid #d5dfd8}
.site-footer p{margin:.35rem 0}.site-footer-caution{font-size:.86rem;color:#4a5d53}
.site-footer a{display:inline-flex;align-items:center;min-height:26px}
table{border-collapse:collapse;display:block;overflow-x:auto;width:100%;margin:16px 0}th,td{border:1px solid #c6d1cc;padding:7px 10px;text-align:left;min-width:75px}
th{background:#f0f6f2}caption{text-align:left;font-weight:bold}
.handbook-role,.dayservice-reading-topic,.section{margin:14px 0;padding:12px 0;border-bottom:1px solid #d9e3dd}
.handbook-working-note,.handbook-role-warning,.dayservice-source-caution,.notice,.pilot-banner,.scope-note{border-left:4px solid #b45309;background:#fffbeb;padding:10px 14px;margin:12px 0;border-radius:0 3px 3px 0;font-size:.94rem}
.dayservice-original,.handbook-original,blockquote{white-space:pre-wrap}.dayservice-original p,.handbook-original p{white-space:pre-wrap}blockquote{margin:10px 0;padding:14px;background:#f5f7f5;border-left:3px solid #9ab0a4}
.dayservice-excerpt,.dayservice-source-item,.handbook-source{padding:12px 14px;margin:12px 0;border:1px solid #dae4dd;border-radius:3px;background:#fbfdfc}
.dayservice-excerpt-label,.handbook-source-label,.handbook-status{display:inline-block;font-size:.8rem;font-weight:700;color:#234436;background:#e6f0ea;border:1px solid #c3d1c9;padding:2px 7px;border-radius:2px;margin-bottom:6px;letter-spacing:.02em}
.dayservice-source-citation,.dayservice-qa-citation{font-size:.88rem;color:#40554a;margin-top:6px}
.handbook-breadcrumb{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;font-size:.88rem;color:#4a5d53;margin:0 0 10px}
.handbook-breadcrumb a{display:inline-flex;align-items:center;min-height:28px;padding:2px 0}
.handbook-topic-navigation{display:flex;flex-wrap:wrap;gap:4px 10px;margin:14px 0 18px;padding:8px 0;border-block:1px solid #d5dfd8}
.handbook-topic-navigation a{display:inline-flex;align-items:center;min-height:36px;padding:5px 8px;border:0;border-bottom:2px solid transparent;border-radius:0;background:transparent;color:#174c92;font-size:.9rem;font-weight:600;text-decoration:underline;text-underline-offset:3px}
.handbook-topic-navigation a:hover{background:#eef4f1;color:#16263a}
.handbook-topic-navigation a[aria-current="page"]{background:#e7f0eb;border-bottom:3px solid #16263a;color:#16263a;font-weight:700;text-decoration:none}
.dayservice-topic-navigation,.handbook-role-navigation{display:flex;flex-wrap:wrap;gap:4px 10px;margin:12px 0;padding:6px 0;border-bottom:1px solid #d5dfd8}
.dayservice-topic-navigation a,.handbook-role-navigation a{display:inline-flex;align-items:center;min-height:36px;padding:5px 8px;border:0;border-bottom:2px solid transparent;border-radius:0;background:transparent;color:#174c92;font-size:.9rem;font-weight:600;text-decoration:underline;text-underline-offset:3px}
.dayservice-topic-navigation a:hover,.handbook-role-navigation a:hover{background:#eef4f1;color:#16263a}
.handbook-role-return{display:block;margin:10px 0;font-size:.9rem;color:#174c92}
.handbook-role-return a{display:inline-flex;align-items:center;min-height:36px;padding:4px 0}
.handbook-calculation-example,.staffing-reading-guide,.dayservice-staffing-overview{margin:14px 0;padding:12px 14px;border:1px solid #d5dfd8;border-radius:3px;background:#f8fbf9}
.handbook-source-content{margin-top:6px}
.handbook-inline-links,.dayservice-source-navigation{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center;margin:14px 0}
.handbook-inline-links a,.dayservice-source-navigation a{display:inline-flex;align-items:center;min-height:36px;padding:4px 0;color:#174c92;font-weight:600}
.handbook-quick-link,.handbook-return-link,.home-more-link{display:block;margin:10px 0;color:#174c92;font-weight:600}
.handbook-quick-link a,.handbook-return-link a,.home-more-link a{display:inline-flex;align-items:center;min-height:36px;padding:4px 0;color:#174c92;font-weight:600}
a.handbook-quick-link,a.handbook-return-link,a.home-more-link{display:inline-flex;align-items:center;min-height:36px;padding:4px 0;margin-right:16px}
.handbook-chapter-sequence{justify-content:space-between;padding-top:14px;margin-top:24px;border-top:2px solid #d5dfd8}
.handbook-print-action{margin:18px 0}
.handbook-print-action button{background:#16263a;color:#fff;border:0;border-radius:3px;padding:10px 16px;min-height:44px;font-weight:600}
.handbook-empty{color:#40554a;font-style:italic}
.handbook-reader-paragraph,.dayservice-applied-text{margin:.75rem 0}
.lead{font-size:1.03rem;color:#35473e;max-width:44em;margin:.6rem 0 1.2rem}
.dayservice-reader-overview,.dayservice-reader-questions,.dayservice-read-across,.dayservice-local,.dayservice-checks{margin:14px 0;padding:12px 14px;border:1px solid #d5dfd8;border-radius:3px;background:#f8fbf9}
.dayservice-reader-question-note,.dayservice-example-note{font-size:.9rem;color:#40554a}
.dayservice-example-contrast{display:grid;gap:12px;margin:12px 0}
.dayservice-example-result{font-weight:700;color:#16263a}
.dayservice-qa{display:grid;gap:12px;margin:14px 0}
.dayservice-qa-topic{border:1px solid #d5dfd8;border-radius:3px;padding:12px 14px;background:#fff}
.dayservice-qa-question{font-weight:700;margin:0 0 6px;color:#16263a}
.dayservice-qa-answer{margin:6px 0}
.dayservice-qa-search-link{display:inline-flex;align-items:center;min-height:32px;margin-top:8px;font-weight:600}
.dayservice-qa-print-url{display:none}
.chapter-qa-section{margin:24px 0 28px;padding-top:14px;border-top:2px solid #d5dfd8;scroll-margin-top:24px}
.chapter-qa-list{display:grid;gap:12px;margin:14px 0}
.chapter-qa-card{padding:12px 14px;border:1px solid #cfdcd4;border-radius:3px;background:#fafcfb;overflow-wrap:anywhere;word-break:break-word}
.chapter-qa-card-shared{background:#fdfbf6;border-color:#d8cbb0}
.chapter-qa-head{display:grid;gap:6px;margin-bottom:8px}
.chapter-qa-badges{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.chapter-qa-badge{display:inline-block;font-size:.76rem;font-weight:700;padding:2px 7px;border-radius:2px;line-height:1.4;letter-spacing:.02em}
.chapter-qa-badge-direct{background:#e2f0e8;color:#1b4d38;border:1px solid #9ec2ae}
.chapter-qa-badge-shared{background:#fff4db;color:#6c4507;border:1px solid #d9be82}
.chapter-qa-badge-status{background:#f4f5f2;color:#344054;border:1px solid #c6d1cc}
.chapter-qa-meta{display:flex;flex-wrap:wrap;gap:4px 12px;margin:0;font-size:.84rem;color:#40554a}
.chapter-qa-meta strong{color:#16263a}
.chapter-qa-scope-note{font-size:.84rem;line-height:1.6;margin:6px 0 8px;padding:6px 10px;border-left:3px solid #b45309;background:#fffbea;color:#5c3d06}
.chapter-qa-topic{font-size:.84rem;font-weight:700;color:#234c41;margin:4px 0 6px}
.chapter-qa-question{margin:6px 0 10px;line-height:1.75;font-weight:600;color:#16263a}
.chapter-qa-label{display:inline-block;font-size:.78rem;color:#234c41;margin-right:6px}
.chapter-qa-answer-details{margin:8px 0 0;padding:4px 0 0;border:0;border-top:1px solid #d5dfd8;border-radius:0;background:transparent}
.chapter-qa-answer-details>summary{min-height:36px;display:flex;align-items:center;color:#174c92;font-size:.9rem}
.chapter-qa-answer{padding:6px 0 2px;font-size:.94rem;line-height:1.85;white-space:pre-line}
.chapter-qa-citation{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center;font-size:.84rem;color:#40554a;margin-top:8px}
.handbook-checklist-controls{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 14px;margin:10px 0 12px;padding:8px 12px;background:#f4f7f5;border:1px solid #d5dfd8;border-radius:3px}
.handbook-checklist-controls .handbook-checklist-storage-note{margin:0;font-size:.84rem;color:#40554a}
.checklist-reset-btn{display:inline-flex;align-items:center;justify-content:center;min-height:32px;padding:4px 10px;border:1px solid #aebbb3;border-radius:3px;background:#fff;color:#23312b;font-size:.82rem;font-weight:600;cursor:pointer;white-space:nowrap}
.checklist-reset-btn:hover{background:#eef3f0;border-color:#6e8477}
[class*="handbook-checklist-module"][class*="checklist"]{margin:14px 0;padding:12px 14px;border:1px solid #d5dfd8;border-radius:3px;background:#fbfdfc}
[class*="handbook-checklist-module"][class*="items"]{list-style:none;margin:10px 0;padding:0;display:grid;gap:8px}
[class*="handbook-checklist-module"][class*="item"] label{display:flex;align-items:flex-start;gap:10px;padding:6px 4px;min-height:44px;cursor:pointer}
[class*="handbook-checklist-module"][class*="copy"]{flex:1;min-width:0}
[class*="handbook-checklist-module"][class*="actions"]{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
[class*="handbook-checklist-module"][class*="notice"],.handbook-checklist-storage-note{font-size:.88rem;color:#40554a;margin:8px 0}
[class*="handbook-checklist-module"][class*="printMark"]{display:none}
.foundation-list{display:grid;gap:10px;margin:16px 0;padding:0;list-style:none}
.foundation-row,.foundation-row-static{display:grid;grid-template-columns:auto 1fr auto;gap:8px 12px;align-items:baseline;padding:12px 14px;border:1px solid #d5dfd8;border-radius:3px;background:#fbfdfc;text-decoration:none;color:inherit}
.foundation-number{font-weight:700;color:#16263a;min-width:2rem}
.foundation-main strong{display:block;color:#174c92}
.foundation-state{font-size:.78rem;font-weight:700;color:#2f443a;background:#eef3f0;border:1px solid #c3d1c9;padding:2px 7px;border-radius:2px;white-space:nowrap;letter-spacing:.02em}
@media screen and (max-width:600px){.foundation-row,.foundation-row-static{grid-template-columns:auto 1fr}.foundation-state{grid-column:2;justify-self:start}}
nav ul{display:flex;gap:6px 18px;flex-wrap:wrap;list-style:none;padding-left:0}
nav li{margin:4px 0}.dayservice-source-block{margin:12px 0 22px}details{margin:10px 0;padding:10px 12px;border:1px solid #d5dfd8;border-radius:3px;background:#fbfdfc}details summary{cursor:pointer;font-weight:600;padding:4px 0}
.service-filter{margin:1.25rem 0}.service-filter label{display:block;font-weight:700;margin-bottom:4px}.service-filter input{box-sizing:border-box;width:min(100%,32rem);min-height:44px;font:inherit;padding:8px 12px;border:1px solid #6e8477;border-radius:3px}.service-filter button{margin-top:8px;min-height:40px;padding:6px 14px;border:1px solid #6e8477;border-radius:3px;background:#f4f8f6;color:#25332d}.service-filter p{margin:.35rem 0}.service-filter p:empty{display:none}.service-groups [hidden]{display:none}
.home-intro{max-width:42em;color:#40554a}
.home-actions ul,.service-group ul{display:block;list-style:none;margin:0;padding:0}
.home-actions li,.service-group li{margin:0;border-bottom:1px solid #d5dfd8;padding:.55rem 0}
.home-actions li[hidden],.service-group li[hidden],.service-option[hidden]{display:none}
.home-actions a,.service-groups a,.service-group a,.chapter-list a,.entry-row{color:#174c92;text-decoration:underline;text-underline-offset:.16em}
.home-actions a,.service-group a,.chapter-list a{display:inline-flex;align-items:center;min-height:30px;padding:.2rem 0}
.home-actions a{font-weight:650}
.home-actions p,.service-group h3 + p{margin:0;color:#40554a}
.home-section-heading{border-top:1px solid #d5dfd8;padding-top:1rem}
.home-footer-links{margin-top:2rem;padding-top:1rem;border-top:1px solid #d5dfd8}
.home-footer-links ul{display:flex;flex-wrap:wrap;gap:6px 16px;list-style:none;margin:8px 0 0;padding:0}
.home-footer-links a{display:inline-flex;align-items:center;min-height:28px}
.service-badge{display:inline-block;margin-inline-start:8px;padding:1px 7px;font-size:.75rem;font-weight:700;border-radius:2px;background:#e6f0ea;border:1px solid #b9cfc2;color:#1b4d38;vertical-align:middle;letter-spacing:.02em}
.service-groups a{display:inline-flex;align-items:center;min-height:36px;padding:4px 8px;border:0;border-bottom:2px solid transparent;border-radius:0;background:transparent;text-decoration:underline;text-underline-offset:3px;font-weight:600}
.service-groups a:hover{background:#eef4f1;color:#16263a}
.service-group{margin-block:1.5rem;scroll-margin-top:1rem}
.service-group h3{margin:0 0 .25rem}
.service-option + .service-option{padding-inline-start:1em}
.preventive-label{font-size:.85rem;color:#40554a;margin-inline-end:.25rem}
.chapter-list ol{padding-inline-start:2rem}.chapter-list li{padding:.25rem 0;border-bottom:1px solid #d5dfd8}
.entry-links{display:block}.entry-row{display:block;padding:.65rem 0;border-bottom:1px solid #d5dfd8;min-height:36px}
.entry-row span,.entry-row small{display:block}.entry-row small{color:#40554a;margin-top:3px}
figure{max-width:100%;margin:18px 0}figcaption{font-weight:650}.meta,.eyebrow{font-size:.88rem;color:#40554a}
.dayservice-staffing-example{min-width:0;max-width:100%}.dayservice-staffing-example figcaption{overflow-wrap:anywhere;word-break:break-all}
.dayservice-service-timeline{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,1fr) minmax(0,5fr);font-size:.9rem;line-height:1.6;margin-top:14px}
.dayservice-service-period{display:grid;min-width:0;overflow-wrap:anywhere;align-content:center;gap:4px;text-align:center;padding:10px 4px;background:#c7ded1;border:1px solid #597b6e}
.dayservice-service-gap{border-block:1px dashed #8a978f;background:repeating-linear-gradient(135deg,transparent,transparent 5px,#dce4de 5px,#dce4de 7px)}
.dayservice-counselor-comparison{display:grid;grid-template-columns:3fr 1fr 4fr 1fr;gap:2px;margin-top:10px;font-size:.78rem}
.dayservice-counselor-comparison span{background:#dce9e0;border:1px solid #9baca2;padding:8px 4px;text-align:center;min-width:0;overflow-wrap:anywhere}
.dayservice-counselor-comparison strong{display:block}.dayservice-counselor-comparison .dayservice-missing-hour{background:#faf0e8;border-color:#ac725a}
@media screen and (max-width:760px){.dayservice-counselor-comparison{grid-template-columns:repeat(2,minmax(0,1fr))}}
input[type=checkbox]{width:24px;height:24px;min-width:24px;min-height:24px;margin-inline-end:.35rem;flex:0 0 auto}button{font:inherit;padding:.55rem;cursor:pointer}
.additions-toc{display:block;max-width:100%;margin:16px 0 24px;padding:14px 16px;background:#f4f8f6;border:1px solid #cfdcd4;border-left:4px solid #366858;border-radius:3px;overflow-wrap:anywhere;word-break:break-word}
.additions-toc-title{margin:0 0 10px;font-size:1rem;line-height:1.5;color:#16263a}
.additions-toc-title span{font-size:.86rem;font-weight:400;color:#40554a;margin-left:4px}
.additions-toc-group+.additions-toc-group{margin-top:14px;padding-top:12px;border-top:1px solid #d5dfd8}
.additions-toc-group-title{margin:0 0 6px;font-size:.94rem;line-height:1.5}
.additions-toc-group-title a{color:#16263a;text-decoration:none}
.additions-toc-group-title a:hover{text-decoration:underline}
.additions-toc ul{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 18px;margin:0;padding-left:1.25em;list-style:disc}
.additions-toc li{min-width:0;margin:0}
.additions-toc ul a{display:inline-flex;align-items:center;min-height:36px;padding:4px 0;color:#174c92;line-height:1.55;max-width:100%;overflow-wrap:anywhere}
.additions-toc-jumps{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:12px;padding-top:10px;border-top:1px solid #d5dfd8}
.additions-toc-jumps a{display:inline-flex;align-items:center;min-height:36px;padding:4px 0;color:#174c92;font-size:.92rem;font-weight:600;overflow-wrap:anywhere}
.dayservice-excerpt,.handbook-source{scroll-margin-top:24px}
@media screen and (max-width:760px){.additions-toc{padding:12px 14px}.additions-toc ul{grid-template-columns:1fr;gap:2px}}
.answer-page{max-width:760px;margin:0 auto}.answer-page.wide-page,.wide-page{max-width:900px}
.handbook-checkpoints{padding-left:1.35rem;margin:10px 0 18px}
.handbook-checkpoints li{margin:8px 0;line-height:1.7;overflow-wrap:anywhere}
.handbook-checkpoints:has(input[type=checkbox]){list-style:none;padding:12px 14px;border:1px solid #d5dfd8;border-radius:3px;background:#fbfdfc}
.handbook-checkpoints:has(input[type=checkbox]) li{margin:0;border-bottom:1px solid #d5dfd8}
.handbook-checkpoints:has(input[type=checkbox]) li:last-child{border-bottom:0}
.handbook-checkpoints label{display:flex;align-items:flex-start;gap:10px;min-height:44px;padding:9px 2px;cursor:pointer}
.handbook-checkpoints input[type=checkbox]{margin:.25rem 0 0;accent-color:#16263a}
.source-list{list-style:none;padding:0;margin:12px 0 18px;border-top:1px solid #d5dfd8}
.source-list li{padding:10px 0;border-bottom:1px solid #d5dfd8;line-height:1.65;overflow-wrap:anywhere}
.source-list a{display:inline-flex;align-items:center;min-height:28px;padding:2px 0;color:#174c92;font-weight:600}
.steps{padding-left:1.5rem;margin:12px 0 18px}
.steps li{margin:10px 0;padding-left:4px;line-height:1.75;overflow-wrap:anywhere}
.steps li::marker{font-weight:700;color:#40554a}
.handbook-source>p{white-space:pre-wrap;margin:.6rem 0}
@media screen and (max-width:760px){.handbook-checkpoints:has(input[type=checkbox]){padding:8px 12px}.source-list li{padding:9px 0}}
.pilot-banner{max-width:1050px;margin:0 auto;border-color:#6b756b}
/* === Design System, Top Page, Comparison & Detail Page Overhaul === */
:root{--reader-font-scale:1;--reader-line-height:1.72;--reader-text:#23312b;--reader-heading:#16263a;--reader-muted:#40554a;--reader-accent:#2b6754;--reader-accent-soft:#eef6f2;--reader-border:#cfdcd4;--reader-border-strong:#b6c9be;--reader-surface:#fbfdfc;--reader-warn-border:#b45309;--reader-warn-bg:#fffbeb;--reader-warn-text:#3b2504;--reader-local-border:#1e5684;--reader-local-bg:#f0f6fb}
html{font-size:calc(100% * var(--reader-font-scale));-webkit-text-size-adjust:100%}
html[data-font-size="large"]{--reader-font-scale:1.15}
body{color:var(--reader-text);line-height:var(--reader-line-height);font-feature-settings:"palt" 0}
main p{margin:0 0 .9rem}
main ul,main ol{margin:.5rem 0 1rem}
h1{color:var(--reader-heading);letter-spacing:-.01em;margin:.35rem 0 1rem}
h2{color:var(--reader-heading);margin:2.1rem 0 .85rem;padding-bottom:.4rem;border-bottom:2px solid var(--reader-border-strong);line-height:1.4}
h3{color:#1f3b32;margin:1.55rem 0 .6rem;line-height:1.45}
h4{font-size:1.04rem;color:var(--reader-heading);margin:1.25rem 0 .5rem;line-height:1.5}
.handbook-reader-paragraph,.dayservice-applied-text{margin:.85rem 0;line-height:var(--reader-line-height)}
.dayservice-reader-overview,.dayservice-reader-questions,.handbook-calculation-example,.staffing-reading-guide,.dayservice-staffing-overview{border:1px solid #c9dbd1;border-left:4px solid var(--reader-accent);border-radius:0 3px 3px 0;background:var(--reader-accent-soft);padding:13px 15px;margin:16px 0}
.dayservice-local{border:1px solid #bfd4e6;border-left:4px solid var(--reader-local-border);border-radius:0 3px 3px 0;background:var(--reader-local-bg);color:var(--reader-heading);padding:13px 15px;margin:16px 0}
.handbook-working-note,.handbook-role-warning,.dayservice-source-caution,.dayservice-read-across,.notice{border:1px solid #e5d19b;border-left:4px solid var(--reader-warn-border);border-radius:0 3px 3px 0;background:var(--reader-warn-bg);color:var(--reader-warn-text);padding:12px 15px;margin:14px 0;line-height:1.68}
.scope-note{border:1px solid var(--reader-border);border-left:4px solid #6b7f74;border-radius:0 3px 3px 0;background:#f4f7f5;color:var(--reader-muted);padding:11px 14px;margin:14px 0;font-size:.92rem;line-height:1.65}
details.handbook-source{padding:0;margin:14px 0;border:1px solid var(--reader-border);border-left:4px solid var(--reader-accent);border-radius:3px;background:var(--reader-surface);overflow:hidden;transition:border-color .15s ease}
details.handbook-source[open]{border-color:#2b6754;border-left-color:var(--reader-heading);background:#fff}
details.handbook-source>summary{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;min-height:46px;padding:11px 44px 11px 14px;cursor:pointer;list-style:none;font-weight:650;line-height:1.5;color:var(--reader-heading);background:#f5f8f6;overflow-wrap:anywhere}
details.handbook-source>summary::-webkit-details-marker{display:none}
details.handbook-source>summary::marker{content:""}
details.handbook-source>summary::after{content:"＋";position:absolute;right:12px;top:50%;transform:translateY(-50%);width:24px;height:24px;border-radius:3px;background:#e1ede7;color:var(--reader-accent);font-size:.95rem;font-weight:700;display:flex;align-items:center;justify-content:center;line-height:1}
details.handbook-source[open]>summary{background:#ebf2ee;border-bottom:1px solid var(--reader-border)}
details.handbook-source[open]>summary::after{content:"−";background:var(--reader-heading);color:#fff}
details.handbook-source>summary:hover{background:#eaf2ee}
details.handbook-source>summary .handbook-source-label{margin:0;flex-shrink:0}
details.handbook-source>.handbook-source-content{padding:12px 14px 14px;margin-top:0}
details.handbook-source>p{white-space:pre-wrap;margin:0;padding:12px 14px;line-height:var(--reader-line-height)}
details.handbook-source>p+p{padding-top:0}
details.handbook-source>p:last-child{padding-bottom:14px}
table{border-collapse:collapse;display:block;overflow-x:auto;-webkit-overflow-scrolling:touch;max-width:100%;width:100%;margin:16px 0;font-size:.92rem;line-height:1.55;background:linear-gradient(to right,#fff 30%,rgba(255,255,255,0)),linear-gradient(to right,rgba(255,255,255,0),#fff 70%) 0 100%,radial-gradient(farthest-side at 0 50%,rgba(22,38,58,.14),rgba(22,38,58,0)),radial-gradient(farthest-side at 100% 50%,rgba(22,38,58,.14),rgba(22,38,58,0)) 0 100%;background-repeat:no-repeat;background-size:32px 100%,32px 100%,12px 100%,12px 100%;background-position:0 0,100% 0,0 0,100% 0;background-attachment:local,local,scroll,scroll}
th,td{border:1px solid #c6d1cc;padding:8px 10px;text-align:left;vertical-align:top;min-width:6.5em}
thead th{background:#eaf2ed;color:var(--reader-heading);font-weight:700}
tbody tr:nth-child(even) td{background:#f8fbf9}
caption{text-align:left;font-weight:700;padding:6px 0;color:var(--reader-heading)}
.dayservice-table-scroll,.dayservice-time-example-scroll{max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch;margin:14px 0 20px;border:1px solid #c6d1cc;border-radius:3px;background:#fff}
.dayservice-table-scroll table,.dayservice-time-example-scroll table{display:table;margin:0;background:none}
.dayservice-fee-table{border-collapse:separate;border-spacing:0;min-width:34rem;width:100%;font-size:.88rem;font-variant-numeric:tabular-nums}
.dayservice-fee-table caption{padding:10px 12px;background:#eaf2ed;border-bottom:1px solid #c6d1cc}
.dayservice-fee-table caption span{display:block;position:sticky;left:12px;width:max-content;max-width:calc(100vw - 64px)}
.dayservice-fee-table th,.dayservice-fee-table td{padding:8px 10px;border:0;border-right:1px solid #d5dfd8;border-bottom:1px solid #d5dfd8;white-space:nowrap;text-align:right;min-width:auto}
.dayservice-fee-table th:first-child{position:sticky;left:0;z-index:1;text-align:left;background:#fff;box-shadow:2px 0 4px rgba(22,38,58,.08)}
.dayservice-fee-table thead th:first-child{z-index:2;background:#eaf2ed}
.dayservice-fee-table tbody tr:nth-child(even) th:first-child{background:#f8fbf9}
.dayservice-table-help{font-size:.84rem;color:var(--reader-muted);margin:0 0 6px}
.font-size-toggle{display:inline-flex;align-items:center;gap:4px;font-size:13px}
.font-size-toggle-label{color:#cfe0f2;font-size:12px;font-weight:600;margin-right:2px}
.font-size-btn{display:inline-flex;align-items:center;justify-content:center;min-height:34px;min-width:38px;padding:3px 9px;border:1px solid #6e94ba;border-radius:3px;background:transparent;color:#e6f0fa;font-size:12.5px;font-weight:600;line-height:1.2;cursor:pointer;user-select:none}
.font-size-btn[aria-pressed="true"]{background:#fff;border-color:#fff;color:#16263a}
.font-size-btn:hover{border-color:#fff}
.my-services{margin:1rem 0 1.25rem;padding:12px 14px;border:1px solid #9ec2ae;border-left:4px solid #1f4d3b;border-radius:3px;background:#f4f8f6}
.my-services[hidden]{display:none}
.my-services-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:8px}
.my-services-title{margin:0;font-size:1.05rem;color:#16263a;border:0;padding:0}
.my-services-note{font-size:.8rem;color:#40554a}
.my-services-list{display:flex;flex-wrap:wrap;gap:8px;list-style:none;margin:0;padding:0}
.my-service-chip{display:inline-flex;align-items:center;border:1px solid #bfd0c6;border-radius:3px;background:#fff;max-width:100%}
.my-service-chip a{display:inline-flex;align-items:center;min-height:40px;padding:4px 8px 4px 12px;color:#174c92;font-weight:650;text-decoration:none}
.my-service-chip a:hover{text-decoration:underline}
.my-service-unpin{min-width:38px;min-height:40px;padding:0;border:0;border-left:1px solid #d5dfd8;border-radius:0 3px 3px 0;background:transparent;color:#40554a;font-size:1rem;line-height:1}
.my-service-unpin:hover{background:#eef3f0;color:#16263a}
.service-groups ul{gap:4px 10px;border-bottom:1px solid #d5dfd8;padding-bottom:6px}
.service-tab{display:inline-flex;align-items:center;min-height:38px;padding:6px 10px;border:0;border-bottom:2px solid transparent;border-radius:0;background:transparent;color:#174c92;font-size:.9rem;font-weight:600;white-space:nowrap}
.service-tab:hover{background:#eef4f1;color:#16263a}
.service-tab.is-active,.service-tab[aria-pressed="true"]{background:#e7f0eb;border-bottom:3px solid #16263a;color:#16263a;font-weight:700}
.service-option{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:40px}
.service-option-main{flex:1;min-width:0}
.service-pin-btn{flex:0 0 auto;min-width:38px;min-height:38px;padding:0;border:1px solid #cfdcd4;border-radius:3px;background:#fbfdfc;color:#40554a;font-size:1.05rem;line-height:1}
.service-pin-btn:hover{background:#eef3f0}
.service-pin-btn.is-pinned{background:#fff7e0;border-color:#c99a2e;color:#926100}
@media screen and (min-width:720px){.service-group ul{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:24px}}
/* Top Page Hero, First-View Search Bar, Work-Purpose Hub & Official Sources Bar */
.home-hero{padding:8px 0 18px;margin-bottom:18px;border-bottom:1px solid #d5dfd8}
.home-hero h1{margin:0 0 8px}
.home-hero p{margin:0 0 12px;color:#35473e;max-width:46em}
.home-search-form{display:block;max-width:48rem;margin:14px 0 10px}
.home-search-form>label{display:block;font-weight:700;font-size:.95rem;margin-bottom:6px;color:#16263a}
.home-search-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:stretch}
.home-search-examples{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:10px 0 0;font-size:.9rem;color:#415264}
.home-search-examples a{display:inline-flex;align-items:center;min-height:28px;min-width:24px;padding:2px 9px;border:1px solid #c5d3cd;border-radius:3px;background:#fff;color:#0b5d47;text-decoration:none;font-weight:600}
.home-search-examples a:hover{background:#eef5f1;border-color:#0b5d47;text-decoration:underline}
.home-search-form input{width:100%;min-height:44px;padding:9px 12px;border:1px solid #6e8477;border-radius:3px;background:#fff;color:#16263a;font:inherit}
.home-search-form button{min-height:44px;padding:0 18px;border:1px solid #16263a;border-radius:3px;background:#16263a;color:#fff;font:inherit;font-weight:700;cursor:pointer;white-space:nowrap}
.home-search-form button:hover{background:#233a56}
.work-purpose-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:14px 0 22px;padding:0;list-style:none}
.work-purpose-card{display:flex;flex-direction:column;gap:4px;height:100%;padding:12px 14px;border:1px solid #cfdcd4;border-top:3px solid #2b6754;border-radius:3px;background:#fbfdfc;text-decoration:none;color:inherit}
.work-purpose-card:hover{background:#f0f6f3;border-color:#2b6754}
.work-purpose-card strong{font-size:.98rem;color:#174c92;text-decoration:underline;text-underline-offset:.16em}
.work-purpose-card span,.work-purpose-card small{font-size:.86rem;line-height:1.5;color:#40554a}
.official-sources-bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px 16px;margin:18px 0;padding:10px 14px;border:1px solid #cfdcd4;border-radius:3px;background:#f4f7f5;font-size:.88rem;color:#35473e}
.official-sources-bar strong{color:#16263a}
.official-sources-bar a{display:inline-flex;align-items:center;min-height:28px;color:#174c92;font-weight:600}
/* Corporate Admin Comparison Page */
.compare-filter-bar{display:flex;flex-wrap:wrap;align-items:end;gap:10px 14px;margin:16px 0;padding:12px 14px;border:1px solid #cfdcd4;border-radius:3px;background:#f7faf8}
.compare-filter-bar label{display:grid;gap:4px;font-size:.84rem;font-weight:650;color:#23312b}
.compare-filter-bar select,.compare-filter-bar input[type="search"],.compare-filter-bar input[type="text"]{min-height:38px;padding:6px 10px;border:1px solid #6e8477;border-radius:3px;background:#fff;color:#16263a;font:inherit;font-size:.9rem}
.compare-filter-bar button{min-height:38px;padding:6px 14px;border:1px solid #16263a;border-radius:3px;background:#16263a;color:#fff;font-size:.88rem;font-weight:600;cursor:pointer}
.compare-table{width:100%;border-collapse:collapse;font-size:.88rem;line-height:1.5;font-variant-numeric:tabular-nums;margin:14px 0 20px}
.compare-table thead th{position:sticky;top:0;z-index:2;background:#eaf2ed;color:#16263a;border:1px solid #b6c9be;padding:8px 10px;font-weight:700;text-align:left}
.compare-table td{border:1px solid #cfdcd4;padding:8px 10px;vertical-align:top}
.compare-table tbody tr:nth-child(even) td{background:#f8fbf9}
.compare-table tr,.compare-table td a{scroll-margin-top:56px}
.revision-timeline{list-style:none;margin:16px 0 24px;padding:0 0 0 18px;border-left:2px solid #bfd0c6}
.revision-timeline li{position:relative;padding:0 0 14px 12px;margin-bottom:10px;border-bottom:1px solid #e4ebe6}
.revision-timeline li:last-child{border-bottom:0;padding-bottom:0;margin-bottom:0}
.revision-timeline li::before{content:"";position:absolute;left:-23px;top:6px;width:8px;height:8px;background:#2b6754;border-radius:2px}
.revision-timeline time,.revision-timeline .revision-date{display:inline-block;font-size:.8rem;font-weight:700;color:#16263a;background:#eef3f0;border:1px solid #c3d1c9;border-radius:2px;padding:1px 6px;margin-bottom:4px;font-variant-numeric:tabular-nums}
.home-guide-hub{margin:1.75rem 0}
.home-guide-lead{margin:.35rem 0 1rem;color:#40554a;font-size:.94rem}
.home-guide-hub ul{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.home-guide-hub li{border:0;padding:0}
.home-guide-card{display:flex;flex-direction:column;gap:4px;height:100%;padding:14px 16px;border:1px solid #bfd0c6;border-left:4px solid #366858;border-radius:3px;background:#fbfdfc;text-decoration:none;color:inherit}
.home-guide-card:hover{background:#f0f6f3;border-color:#366858}
.home-guide-tag{align-self:flex-start;font-size:.75rem;font-weight:700;padding:2px 7px;border-radius:2px;background:#e2f0e8;border:1px solid #9ec2ae;color:#1b4d38;letter-spacing:.02em}
.home-guide-title{font-size:1rem;line-height:1.45;color:#174c92;text-decoration:underline;text-underline-offset:.16em}
.home-guide-desc{font-size:.88rem;line-height:1.55;color:#40554a}
.home-guide-arrow{margin-top:auto;padding-top:4px;font-size:.86rem;font-weight:650;color:#1f4d3b}
/* Collapsible Chapter Quick TOC (<1220px) & Sticky Desktop TOC Rail (>=1220px) */
.chapter-quick-toc{margin:1rem 0 1.25rem;padding:0;border:1px solid #bfd0c6;border-left:4px solid #16263a;border-radius:3px;background:#f7faf8;overflow:hidden}
.chapter-quick-toc>summary{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px;padding:9px 14px;font-weight:700;color:#16263a;cursor:pointer;background:#edf4f0;list-style:none}
.chapter-quick-toc>summary::-webkit-details-marker{display:none}
.chapter-quick-toc>summary::marker{content:""}
.chapter-quick-toc>summary::after{content:"▼";font-size:.78rem;color:#2b6754;flex-shrink:0}
.chapter-quick-toc[open]>summary{border-bottom:1px solid #d5dfd8}
.chapter-quick-toc[open]>summary::after{content:"▲"}
.chapter-quick-toc-list{list-style:none;margin:0;padding:8px 12px 10px;display:grid;gap:2px}
.chapter-quick-toc-list a{display:flex;align-items:center;padding:5px 6px;min-height:30px;color:#174c92;text-decoration:none;border-radius:2px;font-size:.9rem;line-height:1.45}
.chapter-quick-toc-list a:hover{background:#e8f1ec;text-decoration:underline}
.chapter-quick-toc-list a.is-active,.chapter-quick-toc-list a[aria-current="location"]{background:#e6f0eb;color:#16263a;font-weight:700;border-left:3px solid #2b6754;padding-left:8px}
.chapter-quick-toc-list .toc-level-h3{padding-left:14px;font-size:.86rem}
.chapter-quick-toc-list .toc-level-h4{padding-left:24px;font-size:.83rem;color:#40554a}
.chapter-quick-toc-list .toc-level-h5{padding-left:32px;font-size:.81rem;color:#4a5d53}
@media screen and (min-width:1220px){
  main:has(.has-desktop-toc){max-width:1260px}
  article.handbook-page.has-desktop-toc{display:grid;grid-template-columns:minmax(0,1fr) 260px;column-gap:34px;align-items:start}
  article.handbook-page.has-desktop-toc>*{grid-column:1}
  article.handbook-page.has-desktop-toc>.chapter-quick-toc{grid-column:2;grid-row:1 / span 24;position:sticky;top:68px;max-height:calc(100vh - 92px);overflow-y:auto;margin:0}
}
.chapter-qa-badge-latest{background:#fbeae8;color:#7a1c14;border:1px solid #d99b95;border-radius:2px;letter-spacing:.02em}
.chapter-qa-badge-vol-r6{background:#e3eef9;color:#143e73;border:1px solid #96b7db;border-radius:2px}
.chapter-qa-badge-vol{background:#eef3f0;color:#2f443a;border:1px solid #c3d1c9;border-radius:2px}
.qa-detail-badges{margin:6px 0 10px}
.has-copy-url{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}
.copy-url-btn{display:inline-flex;align-items:center;justify-content:center;min-height:30px;padding:3px 10px;border:1px solid #cfdcd4;border-radius:3px;background:#fbfdfc;color:#4a5d53;font-size:.8rem;font-weight:600;line-height:1.2;white-space:nowrap;cursor:pointer}
.copy-url-btn-compact{min-height:30px;min-width:30px;padding:2px 8px;font-size:.78rem;background:transparent;color:#40554a;border-color:#d5dfd8}
.copy-url-btn:hover{background:#eef5f1;color:#16263a;border-color:#9ab0a4}
.copy-url-btn.is-copied{background:#1b4d38;border-color:#1b4d38;color:#fff}
.qa-detail-copy-wrap{margin:8px 0 12px}
.copy-toast{position:fixed;left:50%;bottom:max(18px,env(safe-area-inset-bottom));transform:translate(-50%,16px);opacity:0;pointer-events:none;background:#16263a;color:#fff;padding:9px 16px;border-radius:4px;font-size:.86rem;font-weight:600;box-shadow:0 4px 12px rgba(0,0,0,.18);transition:opacity .18s ease,transform .18s ease;z-index:9999}
.copy-toast.is-visible{opacity:1;transform:translate(-50%,0)}
@media screen and (max-width:900px){.work-purpose-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media screen and (max-width:680px){.home-guide-hub ul{grid-template-columns:1fr}}
@media screen and (max-width:600px){
  main{padding:14px 14px 64px}
  h2{font-size:1.22rem;margin:1.75rem 0 .75rem}
  h3{font-size:1.06rem;margin:1.35rem 0 .5rem}
  .home-search-row{grid-template-columns:1fr}
  .home-search-form button{width:100%}
  .work-purpose-grid{grid-template-columns:1fr}
  .dayservice-reader-overview,.dayservice-reader-questions,.dayservice-local,.handbook-calculation-example,.staffing-reading-guide,.dayservice-staffing-overview,.handbook-working-note,.handbook-role-warning,.dayservice-source-caution,.dayservice-read-across,.notice{padding:11px 13px}
  details.handbook-source>summary{padding:11px 42px 11px 12px;font-size:.95rem}
  details.handbook-source>summary::after{right:10px;width:22px;height:22px}
  details.handbook-source>.handbook-source-content,details.handbook-source>p{padding:10px 12px}
  table{font-size:.86rem}th,td{padding:7px 8px;min-width:6em}
  .dayservice-fee-table{min-width:30rem;font-size:.84rem}
  .dayservice-fee-table th,.dayservice-fee-table td{padding:7px 8px;min-width:auto}
  /* Compact Mobile Header (~76-94px) */
  .site-header{border-bottom-width:2px}
  .site-header-inner{padding:6px 12px;gap:4px 8px}
  .site-brand{font-size:16px;line-height:1.25;min-height:32px;padding:0;order:1}
  .font-size-toggle{order:2;gap:3px}
  .font-size-toggle-label{display:none}
  .font-size-btn{min-height:32px;min-width:34px;padding:2px 7px;font-size:12px}
  .site-nav{order:3;width:100%;flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;gap:2px 12px;padding-bottom:1px}
  .site-nav::-webkit-scrollbar{display:none}
  .site-nav a{min-height:34px;padding:4px 2px;font-size:.84rem;white-space:nowrap;flex-shrink:0}
  .site-nav a.site-nav-search{padding:4px 4px}
  .handbook-print-action{margin:10px 0}
  .handbook-print-action button{min-height:38px;padding:7px 12px;font-size:.88rem}
  .handbook-print-toolbar{margin:10px 0;padding:8px 10px}
  .print-mode-row{gap:6px 10px}
  .print-mode-label{font-size:.8rem;gap:2px}
  .print-mode-select{min-height:36px;padding:5px 8px;font-size:.86rem}
  .print-mode-hint{margin:5px 0 0;font-size:.78rem;line-height:1.4}
  .print-audit-meta-details{margin:6px 0 0}
  .print-audit-meta-details>summary{min-height:34px;padding:5px 10px;font-size:.82rem}
}
@media screen and (max-width:1219px){.chapter-quick-toc.chapter-quick-toc-desktop-only{display:none}}
@media print{
  @page{size:A4;margin:13mm 13mm 15mm 13mm}
  header,.site-header,.site-footer,.site-footer-caution,.handbook-print-toolbar,.skip-link,.handbook-topic-navigation,.dayservice-topic-navigation,.handbook-role-navigation,.handbook-quick-link,.handbook-return-link,.handbook-role-return,.back-to-top,.chapter-quick-toc,.copy-url-btn,.copy-toast,.qa-detail-copy-wrap,.font-size-toggle,.home-search-form,.home-search-examples,.print-hide,.checklist-reset-btn,nav,.pilot-banner,button,.site-nav,.my-services,.service-pin-btn{display:none!important}
  thead{display:table-header-group}
  section[aria-label="例外・注意"],section[aria-label="主な条件"],section[aria-label="必要な基準の要点"]{break-inside:avoid;page-break-inside:avoid}
  section[aria-label="例外・注意"]>p:first-child,section[aria-label="主な条件"]>p:first-child{break-after:avoid;page-break-after:avoid}
  body,main{background:#fff;color:#111;font-size:10pt;line-height:1.45}
  main,main:has(.has-desktop-toc){max-width:none;padding:0;margin:0}
  article.handbook-page.has-desktop-toc{display:block}
  h1{font-size:15pt;margin:0 0 8pt}
  h2{font-size:12.5pt;margin:12pt 0 5pt;padding-bottom:2pt}
  h3{font-size:11pt;margin:9pt 0 4pt}
  h4{font-size:10.5pt;margin:7pt 0 3pt}
  p,li{margin-bottom:4pt}
  h1,h2,h3,h4,h5,dt,caption,.handbook-role-warning strong,.dayservice-reader-overview strong{break-after:avoid;page-break-after:avoid}
  .handbook-role-warning,.dayservice-local,.verification-summary,tr,.handbook-role-requirement,.handbook-calculation-example,.dayservice-treatment-period-tables>div,.dayservice-treatment-eligibility li{break-inside:avoid;page-break-inside:avoid}
  .handbook-role-warning,.dayservice-local,.dayservice-reader-overview,.dayservice-reader-questions,.handbook-calculation-example,.staffing-reading-guide,.dayservice-staffing-overview,.chapter-qa-card{padding:6pt 8pt;margin:6pt 0;background:transparent;border-color:#555}
  details{display:block;padding:6pt 8pt;margin:6pt 0}
  .dayservice-counselor-comparison{grid-template-columns:repeat(2,minmax(0,1fr))}
  [class*="handbook-checklist-module"][class*="printMark"]{display:inline}
  .dayservice-qa-print-url{display:inline;font-size:8.5pt}
  html[data-font-size]{font-size:100%}
  details.handbook-source{border-left-color:#333;box-shadow:none;padding:0;margin:6pt 0}
  details.handbook-source>summary{min-height:auto;padding:5pt 8pt;background:#f4f4f4}
  details.handbook-source>summary::after{display:none}
  details.handbook-source>.handbook-source-content,details.handbook-source>p{padding:5pt 8pt}
  table,.dayservice-treatment-period-tables table{display:table;overflow:visible;background:none;font-size:9pt;margin:6pt 0}
  th,td{padding:4pt 6pt}
  .dayservice-table-scroll,.dayservice-time-example-scroll{overflow:visible;border:0}
  .dayservice-fee-table th:first-child{position:static;box-shadow:none}
  .print-meta-header{display:block!important;border:1px solid #333;padding:7pt 9pt;margin:0 0 10pt;font-size:8.5pt;line-height:1.45;break-inside:avoid;page-break-inside:avoid}
  .print-meta-title{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4pt 10pt;padding-bottom:4pt;margin-bottom:5pt;border-bottom:1px solid #888}
  .print-meta-title strong{font-size:10pt;color:#111}
  .print-meta-mode{font-size:8.5pt;font-weight:700;color:#222}
  .print-meta-grid{display:grid;grid-template-columns:auto 1fr;gap:2pt 10pt;margin:0}
  .print-meta-grid dt{font-weight:700;color:#222}
  .print-meta-grid dd{margin:0;overflow-wrap:anywhere}
  .print-checklist-disclaimer{margin:5pt 0 0;padding-top:4pt;border-top:1px dashed #666;font-size:8pt;font-weight:700;color:#111}
  html[data-print-mode="detail"] details.handbook-source:not([open])>:not(summary),html[data-print-mode="detail"] details.dayservice-original-details:not([open])>:not(summary){display:none!important}
  html[data-print-mode="summary"] details.handbook-source,html[data-print-mode="summary"] .chapter-qa-section,html[data-print-mode="summary"] .dayservice-qa,html[data-print-mode="summary"] .dayservice-original,html[data-print-mode="summary"] .dayservice-original-details,html[data-print-mode="summary"] .handbook-original,html[data-print-mode="summary"] .handbook-calculation-example,html[data-print-mode="summary"] .handbook-checklist,html[data-print-mode="summary"] [class*="handbook-checklist-module"],html[data-print-mode="summary"] .handbook-role-evidence{display:none!important}
  html[data-print-mode="checklist"] details.handbook-source,html[data-print-mode="checklist"] .chapter-qa-section,html[data-print-mode="checklist"] .dayservice-qa,html[data-print-mode="checklist"] .dayservice-reading-topic,html[data-print-mode="checklist"] .handbook-role,html[data-print-mode="checklist"] .dayservice-reader-overview,html[data-print-mode="checklist"] .dayservice-staffing-overview,html[data-print-mode="checklist"] .staffing-reading-guide,html[data-print-mode="checklist"] .handbook-reader-paragraph,html[data-print-mode="checklist"] .dayservice-applied-text,html[data-print-mode="checklist"] .source-list,html[data-print-mode="checklist"] .handbook-chapter-sequence{display:none!important}
  html[data-print-mode="full"] details.handbook-source,html[data-print-mode="full"] details.dayservice-original-details{display:block!important}
}
/* 4-Mode A4 Print Toolbar & Local Audit Metadata (screen-only controls) */
.cmp-cell-link,table a,table th a{display:inline-flex;align-items:center;min-height:24px;min-width:24px}
nav a,.site-nav a,.handbook-topic-navigation a,.dayservice-topic-navigation a,.handbook-role-navigation a,.handbook-breadcrumb a,.chapter-quick-toc-list a{min-height:24px;min-width:24px}
.print-meta-header{display:none}
.handbook-print-toolbar{margin:16px 0;padding:12px 14px;border:1px solid #bfd0c6;border-left:4px solid #16263a;border-radius:3px;background:#f7faf8}
.print-mode-row{display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px 14px}
.print-mode-label{display:grid;gap:4px;flex:1 1 220px;min-width:0;font-size:.84rem;font-weight:700;color:#16263a}
.print-mode-select{width:100%;max-width:100%;min-height:42px;padding:7px 10px;border:1px solid #6e8477;border-radius:3px;background:#fff;color:#16263a;font:inherit;font-size:.9rem}
.print-mode-hint{margin:8px 0 0;font-size:.84rem;line-height:1.55;color:#40554a}
.print-audit-meta-details{margin:10px 0 0;padding:0;border:1px solid #cfdcd4;border-radius:3px;background:#fff}
.print-audit-meta-details>summary{display:flex;align-items:center;min-height:40px;padding:7px 12px;font-size:.86rem;font-weight:650;color:#174c92;cursor:pointer}
.print-audit-body{padding:10px 12px 12px;border-top:1px solid #d5dfd8}
.print-audit-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.print-audit-grid label{display:grid;gap:4px;font-size:.82rem;font-weight:650;color:#23312b;min-width:0}
.print-audit-grid input{width:100%;min-width:0;min-height:40px;padding:6px 9px;border:1px solid #6e8477;border-radius:3px;background:#fff;color:#16263a;font:inherit;font-size:.88rem}
.print-audit-note{margin:8px 0;font-size:.8rem;line-height:1.55;color:#4a5d53}
.print-audit-reset-btn{min-height:36px;padding:5px 12px;border:1px solid #aebbb3;border-radius:3px;background:#fff;color:#23312b;font-size:.82rem;font-weight:600;cursor:pointer}
.print-audit-reset-btn:hover{background:#eef3f0;border-color:#6e8477}
@media screen and (max-width:768px){
  .print-audit-grid{grid-template-columns:1fr}
  .print-mode-row [data-handbook-print]{width:100%}
  nav a,.site-nav a,.handbook-breadcrumb a,.source-list a,.home-footer-links a,.official-sources-bar a,.home-search-examples a,table a,.chapter-quick-toc-list a{min-height:28px;min-width:24px;max-width:100%}
  table a{display:inline-flex;align-items:center;padding-block:3px}
}
""".strip()


def escape(value: object) -> str:
    return html.escape(str(value), quote=True)


def link_target(href: str) -> str | None:
    if not href or any(ord(c) < 32 or ord(c) == 127 for c in href):
        return None
    if href.startswith("#"):
        return href
    if href.startswith("/"):
        parts = urlsplit(href)
        if parts.path.startswith("/handbook/dayservice/"):
            slug = parts.path[len("/handbook/dayservice/"):].strip("/")
            if re.fullmatch(r"[a-z0-9-]+", slug):
                return f"./{slug}.html" + (("?" + parts.query) if parts.query else "") + (("#" + parts.fragment) if parts.fragment else "")
        if parts.path == "/services/dayservice":
            return "../../index.html" + (("#" + parts.fragment) if parts.fragment else "")
        # A transition-only link to the unchanged production website.
        return "https://kaigo-rules.vercel.app" + href
    try:
        parts = urlsplit(href)
        if parts.scheme not in {"http", "https"} or not parts.netloc or parts.username or parts.password:
            return None
        return href
    except ValueError:
        return None


class ArticleSanitizer(HTMLParser):
    def __init__(self, link_rewriter=link_target) -> None:
        super().__init__(convert_charrefs=True)
        self.collecting = False
        self.finished = False
        self.article_depth = 0
        self.drop_stack: list[str] = []
        self.chunks: list[str] = []
        self.link_count = 0
        self.button_text = None
        self.button_start_chunk_idx = None
        self.in_thead = False
        self.link_rewriter = link_rewriter

    def handle_starttag(self, tag, attrs):
        if self.finished:
            return
        attrs_map = dict(attrs)
        if not self.collecting:
            if tag != "article" or "handbook-page" not in attrs_map.get("class", "").split():
                return
            self.collecting = True
        if tag == "article":
            self.article_depth += 1
        if self.drop_stack:
            if tag in DROP_CONTENT:
                self.drop_stack.append(tag)
            return
        style = attrs_map.get("style") or ""
        classes = set((attrs_map.get("class") or "").split())
        if ("hidden" in attrs_map or "inert" in attrs_map or
                classes.intersection({"hidden", "sr-only", "visually-hidden"}) or
                re.search(r"(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*hidden)(?:\s*!important)?\s*(?:;|$)", style, re.I)):
            raise RuntimeError("Hidden content requires review before static extraction")
        if tag in {"svg", "canvas", "iframe", "object", "img"}:
            raise RuntimeError(f"Unsupported interactive or graphical element: {tag}")
        if tag in DROP_CONTENT:
            self.drop_stack.append(tag)
            return
        if tag not in ALLOWED:
            return
        if tag == "input" and attrs_map.get("type") != "checkbox":
            raise RuntimeError("Unsupported input in handbook article")
        if tag == "thead":
            self.in_thead = True
        if tag == "button":
            if self.button_text is not None:
                raise RuntimeError("Nested buttons are unsupported")
            self.button_text = []
            self.button_start_chunk_idx = len(self.chunks) + 1
        safe = ['type="button"', 'data-handbook-print="true"'] if tag == "button" else []
        for key, value in attrs:
            if value is None:
                if tag == "details" and key == "open":
                    safe.append("open")
                if tag == "input" and key in {"checked", "disabled"}:
                    safe.append(key)
                continue
            if key == "href" and tag == "a":
                target = self.link_rewriter(value)
                if target is None:
                    continue
                safe.append(f'href="{escape(target)}"')
                self.link_count += 1
            elif key in ALLOWED_ATTRS:
                safe.append(f'{key}="{escape(value)}"')
            elif tag == "input" and key == "type" and value == "checkbox":
                safe.append('type="checkbox"')
            elif tag == "input" and key in {"checked", "disabled"}:
                safe.append(key)
        if tag == "th" and self.in_thead and not any(a.startswith("scope=") for a in safe):
            safe.append('scope="col"')
        self.chunks.append("<" + tag + (" " + " ".join(safe) if safe else "") + ">")

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)

    def handle_endtag(self, tag):
        if not self.collecting or self.finished:
            return
        if self.drop_stack:
            if tag == self.drop_stack[-1]:
                self.drop_stack.pop()
            return
        if tag == "thead":
            self.in_thead = False
        if tag == "button":
            if self.button_text is None or "".join(self.button_text).strip() not in {
                "この章のページを印刷・PDF保存", "この章を印刷・PDF保存", "A4で印刷 / PDF保存",
            }:
                raise RuntimeError("Unknown handbook button; refusing to guess its behavior")
            if self.button_start_chunk_idx is not None:
                self.chunks[self.button_start_chunk_idx:] = ["A4で印刷 / PDF保存"]
            self.button_text = None
            self.button_start_chunk_idx = None
        if tag in ALLOWED and tag not in VOID:
            self.chunks.append("</" + tag + ">")
        if tag == "article":
            self.article_depth -= 1
            if self.article_depth == 0:
                self.collecting = False
                self.finished = True

    def handle_data(self, data):
        if self.collecting and not self.drop_stack and not self.finished:
            if self.button_text is not None:
                self.button_text.append(data)
            self.chunks.append(html.escape(data, quote=False))


def html_page(title: str, body: str, css_path: str, *, description: str = "", source_verified_at: str | None = None) -> str:
    description_tag = f'<meta name="description" content="{escape(description)}">' if description else ""
    verified_at = source_verified_at if source_verified_at is not None else _load_source_verified_at()
    verified_tag = f'<meta name="kaigo-source-verified-at" content="{escape(verified_at)}">'
    return (f'<!doctype html><html lang="ja"><head><meta charset="utf-8">'
            f'<meta name="viewport" content="width=device-width,initial-scale=1">'
            f'<meta name="robots" content="noindex,nofollow,noarchive">'
            f'{verified_tag}{description_tag}<title>{escape(title)} — 静的移行検証</title>'
            f'<link rel="icon" type="image/svg+xml" href="{css_path.replace("styles.css", "favicon.svg")}">'
            f'<link rel="stylesheet" href="{css_path}">'
            f'<script defer src="{css_path.replace("styles.css", "print.js")}"></script></head><body>'
            '<a class="skip-link" href="#main-content">本文へスキップ</a>'
            '<div class="pilot-banner"><strong>静的移行の検証版（一般公開していません）</strong>'
            '<p>現在の本番とは別の試作品です。法令の現行性・適用条件・自治体の基準を必ず原典で確認してください。'
            'この試作品では印刷・対話操作やサイト内リンクの一部が本番と異なる場合があります。</p></div>'
            f'<main><span id="main-content" tabindex="-1"></span>{body}</main></body></html>')


def build() -> dict:
    master = ROOT / "data" / "handbook.generated.json"
    if not master.is_file():
        raise RuntimeError("Generated handbook not found: run existing prebuild and law QA checks")
    data = json.loads(master.read_text(encoding="utf-8"))
    service = next((s for s in data["services"] if s["service_id"] == "dayservice"), None)
    if not service or len(service.get("chapters", [])) != 15:
        raise RuntimeError("Expected exactly 15 existing public dayservice chapters")
    if not SOURCE.exists():
        raise RuntimeError("Next.js did not prerender public dayservice handbook routes")
    CHAPTERS.mkdir(parents=True, exist_ok=True)
    (OUT / "styles.css").write_text(STYLES + "\n", encoding="utf-8")
    (OUT / "favicon.svg").write_text(FAVICON_SVG + "\n", encoding="utf-8")
    (OUT / "print.js").write_text(PRINT_JS, encoding="utf-8")
    output = []
    links = []
    for chapter in service["chapters"]:
        slug = chapter["section_id"].replace("_", "-")
        if not re.fullmatch(r"[a-z0-9-]+", slug):
            raise RuntimeError("Unexpected chapter route")
        source = SOURCE / f"{slug}.html"
        if not source.is_file():
            raise RuntimeError(f"Missing Next.js prerendered public chapter: {source}")
        parser = ArticleSanitizer()
        parser.feed(source.read_text(encoding="utf-8"))
        if not parser.finished or parser.article_depth != 0:
            raise RuntimeError(f"Could not locate complete public article: {slug}")
        article = "".join(parser.chunks)
        if not article or "<script" in article or "__next" in article or "<iframe" in article:
            raise RuntimeError(f"Unsafe output: {slug}")
        if escape(chapter["title"]) not in article:
            raise RuntimeError(f"Original chapter title missing: {slug}")
        article = re.sub(
            rf'(<a\b(?![^>]*\baria-current=)[^>]*\bhref="\./{re.escape(slug)}\.html"[^>]*)>',
            r'\1 aria-current="page">',
            article,
        )
        rendered = html_page(chapter["title"], article, "../../styles.css")
        dest = CHAPTERS / f"{slug}.html"
        dest.write_text(rendered, encoding="utf-8")
        output.append({
            "chapter": slug, "title": chapter["title"],
            "source_html_bytes": source.stat().st_size,
            "static_html_bytes": dest.stat().st_size,
            "source_links": parser.link_count,
        })
        links.append(f'<li><a href="./handbook/dayservice/{slug}.html">第{chapter["number"]}章：{escape(chapter["title"])}</a></li>')
    overview = html_page("通所介護の手引", '<article class="handbook-page"><h1>通所介護の手引</h1>'
                         '<p>公開済みの15章を、既存Next.jsから静的HTMLへ抽出した検証用目次です。'
                         '未確認の説明を含むため、原典と適用地域を確認してください。</p>'
                         '<nav aria-label="15章の目次"><ol>' + "".join(links) + '</ol></nav></article>',
                         "./styles.css")
    (OUT / "index.html").write_text(overview, encoding="utf-8")
    site_files = [p for p in OUT.rglob("*") if p.is_file()]
    site_bytes = sum(p.stat().st_size for p in site_files)
    if site_bytes >= 1_000_000_000:
        raise RuntimeError("Isolated static pilot exceeds 1GB")
    summary = {
        "status": "HOLD_NO_DEPLOY",
        "prerendered_public_chapters": len(output),
        "static_html_bytes": sum(x["static_html_bytes"] for x in output),
        "static_output_bytes": site_bytes,
        "file_count": len(site_files),
        "article_link_count": sum(x["source_links"] for x in output),
        "pages": output,
        "notes": [
            "This is an isolated static HTML snapshot of *existing public prerendered articles*, not a complete equivalent of the current site.",
            "Only sanitized article HTML is copied; React scripts and RSC hydration data are discarded. A fixed local script enables the original print action.",
            "Links outside this prototype point to the existing Vercel site.",
            "Interactive functions, visual parity, real browser tests, legal review and complete static export are not approved.",
            "No publishing or site domain changes."
        ],
    }
    (OUT / "measurement.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    report = [
        "# Dayservice handbook static HTML pilot (not deployed)",
        "",
        f"- Existing public handbook chapters: {len(output)}/15",
        f"- Static output: {site_bytes:,} bytes ({site_bytes / 1_000_000:.3f} MB) across {len(site_files)} files (plus local measurement files).",
        f"- Links in sanitized articles: {summary['article_link_count']}",
        "- Source: pre-rendered *public* handbook articles from existing validated Next.js build",
        "- Excludes Next hydration state, preview and all other routes; only a fixed local print script is included.",
        "- Remaining: legal/content parity, presentation parity, mobile performance, complete routing/API and search.",
        "- Status: HOLD_NO_DEPLOY / NO_MERGE",
    ]
    (OUT / "measurement.md").write_text("\n".join(report) + "\n", encoding="utf-8")
    print("\n".join(report))
    return summary


if __name__ == "__main__":
    build()
