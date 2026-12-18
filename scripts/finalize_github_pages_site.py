#!/usr/bin/env python3
"""Audit, rewrite, brand, and finalize the generated GitHub Pages site artifact.

Extracted from the inline YAML step in .github/workflows/kaigo-pages-public-beta-main.yml
so the publication checks and branding transformation are directly testable and maintainable.
"""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from scripts.audit_github_pages_migration_readiness import inspect
from scripts.handbook_reader_enhancements import READER_ENHANCEMENTS
from scripts.inject_cloudflare_web_analytics import inject as inject_cloudflare_web_analytics

SITE_NAME = "介護のきまり事典"
PREVIOUS_LABEL = "Kaigo Rules 試験公開版"
PREVIOUS_NOTICE = "試験公開版です。最新の基準・ローカルルール・届出様式は、必ず国の原典および所管の指定権者・保険者（自治体）にご確認ください。"
CURRENT_NOTICE = "最新の基準・ローカルルール・届出様式は、必ず国の原典および所管の指定権者・保険者（自治体）にご確認ください。"
REQUIRED_CAUTION = CURRENT_NOTICE
OBSOLETE_BANNER = (
    f'<div class="pilot-banner"><strong>{SITE_NAME}</strong>'
    "<p>現在の本番とは別の試作品です。法令の現行性・適用条件・自治体の基準を必ず原典で確認してください。"
    "この試作品では印刷・対話操作やサイト内リンクの一部が本番と異なる場合があります。</p></div>"
)

EXPECTED_FEE_VERSION_LABELS = (
    ("fee_root_version_labels", 1),
    ("fee_detail_version_labels", 29),
)



ROBOTS_NOINDEX = "User-agent: *\nDisallow: /\n"
# Public browser site tag for josh-temple.github.io (not an API credential).
DEFAULT_CLOUDFLARE_WEB_ANALYTICS_SITE_TOKEN = "b0ce75d6709d4f369cdbcdeb8dbe5d2b"


def write_robots_txt(root: Path, *, allow_indexing: bool = False, sitemap_url: str = "") -> Path:
    """Write robots.txt aligned with the site's current noindex policy."""
    dest = root / "robots.txt"
    if allow_indexing:
        lines = ["User-agent: *", "Allow: /"]
        if sitemap_url:
            lines.append(f"Sitemap: {sitemap_url}")
        dest.write_text("\n".join(lines) + "\n", encoding="utf-8")
    else:
        dest.write_text(ROBOTS_NOINDEX, encoding="utf-8")
    return dest


def write_sitemap_xml(root: Path, base_url: str) -> Path:
    """Generate a static sitemap.xml for use once independent review lifts noindex."""
    from xml.sax.saxutils import escape as xml_escape

    base = base_url.rstrip("/") + "/"
    urls = sorted(
        base + p.relative_to(root).as_posix()
        for p in root.rglob("*.html")
        if not p.is_symlink()
    )
    entries = "".join(f"  <url><loc>{xml_escape(u)}</loc></url>\n" for u in urls)
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + entries
        + "</urlset>\n"
    )
    dest = root / "sitemap.xml"
    dest.write_text(xml, encoding="utf-8")
    return dest


INTRO_PATH = "about-project.html"
INTRO_URL = "https://josh-temple.github.io/kaigo-rules/" + INTRO_PATH
INTRO_BODY = f"""<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>介護のきまり事典｜サイトの紹介</title>
  <meta name="description" content="介護保険制度の公的資料と、その出典を調べるための個人プロジェクト「介護のきまり事典」の紹介です。">
  <meta name="robots" content="index,follow">
  <link rel="canonical" href="{INTRO_URL}">
  <style>
    :root {{color-scheme:light;background:#f6f8f6;color:#1e3026;font:100%/1.8 system-ui,sans-serif}}
    body {{margin:0}} main {{max-width:41rem;margin:auto;padding:clamp(1rem,5vw,3.5rem)}}
    h1 {{line-height:1.3;font-size:clamp(1.8rem,6vw,2.8rem);margin:.2em 0 .6em}}
    .eyebrow {{font-weight:700;color:#32634a}} a {{color:#084f39;text-underline-offset:.2em}}
    .notice {{border-inline-start:.25rem solid #44785c;padding-inline-start:1rem}}
    a:focus-visible {{outline:3px solid #32634a;outline-offset:4px}}
  </style>
</head>
<body><main>
  <p class="eyebrow">サイトの紹介</p>
  <h1>介護のきまり事典</h1>
  <p>介護保険制度について調べるときに、知りたいことから公的資料とその出典にたどり着くためのサイトです。サービス別の手引と、制度資料の検索を用意しています。</p>
  <h2>実務で使う前に</h2>
  <p class="notice">このサイトは個人プロジェクトで、行政機関の公式サイトではありません。ページには確認途中の情報も含まれます。実務で判断するときは、各ページの確認状態を見たうえで、国の原典や所管の指定権者・保険者の最新情報をご確認ください。</p>
  <p><a href="index.html">介護のきまり事典を開く</a></p>
</main></body>
</html>
"""


def write_indexable_intro(root: Path) -> None:
    """Add only the non-substantive intro after the existing noindex audit."""
    intro = root / INTRO_PATH
    sitemap = root / "sitemap.xml"
    if any(p.exists() or p.is_symlink() for p in (intro, sitemap)):
        raise RuntimeError("Unexpected existing introduction or sitemap")
    intro.write_text(INTRO_BODY, encoding="utf-8")
    sitemap.write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f'  <url><loc>{INTRO_URL}</loc></url>\n</urlset>\n',
        encoding="utf-8",
    )


def attach_cloudflare_web_analytics(
    root: Path,
    token: str = DEFAULT_CLOUDFLARE_WEB_ANALYTICS_SITE_TOKEN,
) -> dict[str, int]:
    """Inject and fail-closed verify Cloudflare Web Analytics on generated HTML."""
    injected = inject_cloudflare_web_analytics(root, token)
    verified = inject_cloudflare_web_analytics(root, token, check_only=True)
    if verified["already_instrumented"] != injected["html_pages"]:
        raise RuntimeError("Incomplete Cloudflare Web Analytics instrumentation")
    print("CLOUDFLARE_WEB_ANALYTICS:", json.dumps(injected, ensure_ascii=False))
    return injected


def apply_public_site_branding(root: Path, expected_html_count: int) -> dict[str, int | bool]:
    """Remove public-beta wording while preserving unverified-source warnings and noindex."""
    updated = 0
    removed_obsolete_banners = 0

    for page in root.rglob("*.html"):
        if page.is_symlink():
            raise RuntimeError("Unsafe symbolic link in published site")
        old = page.read_text(encoding="utf-8")
        if PREVIOUS_LABEL not in old or PREVIOUS_NOTICE not in old or REQUIRED_CAUTION not in old:
            raise RuntimeError("Missing safety banner or expected published page: " + str(page))
        new = old.replace(PREVIOUS_LABEL, SITE_NAME).replace(PREVIOUS_NOTICE, CURRENT_NOTICE)
        removed_obsolete_banners += new.count(OBSOLETE_BANNER)
        new = new.replace(OBSOLETE_BANNER, "")
        new = new.replace(" — 静的移行検証</title>", f" — {SITE_NAME}</title>")
        relative = page.relative_to(root).as_posix()
        if relative == "index.html":
            new = new.replace("制度DB横断検索を試す", "制度DBを横断検索する")
        elif relative == "databases/search/index.html":
            if (
                "<title>制度DB検索・非公開の移行検証</title>" not in new
                or "<strong>検索の移行検証用・公開不可</strong>" not in new
            ):
                raise RuntimeError("Unexpected database search copy")
            new = new.replace(
                "<title>制度DB検索・非公開の移行検証</title>",
                f"<title>制度DB検索 — {SITE_NAME}</title>",
            )
            new = new.replace(
                "<strong>検索の移行検証用・公開不可</strong>",
                "<strong>検索結果の確認について</strong>",
            )
            new = new.replace("リンク先は現行サイトです。", "")
        elif relative == "databases/search/qa.html":
            if (
                "<title>国Q&A検索・非公開の移行検証</title>" not in new
                or "<strong>国Q&A検索の移行検証用・公開不可</strong>" not in new
            ):
                raise RuntimeError("Unexpected Q&A search copy")
            new = new.replace(
                "<title>国Q&A検索・非公開の移行検証</title>",
                f"<title>国Q&A検索 — {SITE_NAME}</title>",
            )
            new = new.replace(
                "<strong>国Q&A検索の移行検証用・公開不可</strong>",
                "<strong>国Q&Aの確認について</strong>",
            )
        if (
            "試験公開版" in new
            or "一般公開していません" in new
            or "現在の本番とは別の試作品です。" in new
            or "この試作品では印刷・対話操作" in new
            or REQUIRED_CAUTION not in new
        ):
            raise RuntimeError("Inconsistent public site branding or caution: " + str(page))
        if new != old:
            page.write_text(new, encoding="utf-8")
            updated += 1

    if updated != expected_html_count:
        raise RuntimeError("Incomplete production-label update")
    if removed_obsolete_banners == 0:
        raise RuntimeError("Expected obsolete pilot banner was not found")

    result: dict[str, int | bool] = {
        "updated_html_pages": updated,
        "obsolete_banners_removed": removed_obsolete_banners,
        "noindex_retained": True,
    }
    print("PUBLIC_SITE_BRANDING:", json.dumps(result, ensure_ascii=False))
    return result


def finalize_site(build_log: Path, source_sha: str, github_output: Path | None = None) -> Path:
    summary = json.loads(build_log.read_text(encoding="utf-8").splitlines()[-1])
    root = Path(summary["directory"]).resolve(strict=True)
    if root.is_symlink() or not (root / "index.html").is_file():
        raise RuntimeError("Unsafe output path")
    if summary.get("handbook_services") != 39 or summary.get("handbook_chapters") != 585:
        raise RuntimeError("Missing service handbook chapters")
    supp_path = ROOT / "data/qa-corpus-supplemental.json"
    supp_count = len(json.loads(supp_path.read_text(encoding="utf-8"))) if supp_path.exists() else 0
    expected_qa_detail_pages = 7392 + 2 * supp_count
    if summary.get("qa_details", {}).get("detail_pages") != expected_qa_detail_pages:
        raise RuntimeError(f"Missing QA details: got {summary.get('qa_details', {}).get('detail_pages')}, expected {expected_qa_detail_pages}")
    if summary.get("legal_details", {}).get("detail_pages") != 1552:
        raise RuntimeError("Missing legal source details")

    pre = inspect(root)
    problems = pre["blockers"]
    for item in ("missing_local_links", "root_relative_links", "unsafe_or_invalid_links"):
        if problems[item] != 0:
            raise RuntimeError("Unsafe static route blocker: " + item)
    if not 0 <= problems["production_fallback_links"] <= 2500:
        raise RuntimeError("Unexpected legacy link regression")
    if problems["javascript_references_to_production"] > 2:
        raise RuntimeError("Unexpected production URL usage in JS")
    if pre["total_bytes"] >= 1_000_000_000 or pre["html_count"] < 13000:
        raise RuntimeError("Unexpected Pages size/content")

    outcome = subprocess.run(
        [sys.executable, str(ROOT / "scripts/prepare_github_pages_beta.py"), str(root)],
        capture_output=True,
        text=True,
        check=True,
    )
    print("SOURCE_SAFETY_PREPARATION:", outcome.stdout.strip())

    link_fix = subprocess.run(
        [sys.executable, str(ROOT / "scripts/rewrite_public_navigation.py"), str(root)],
        capture_output=True,
        text=True,
        check=True,
    )
    print("FEE_NAVIGATION:", link_fix.stdout.strip())
    navigation_counts = json.loads(link_fix.stdout).get("additional_changes", {})

    for enhancement in READER_ENHANCEMENTS:
        if navigation_counts.get(enhancement.key) != enhancement.expected_count:
            raise RuntimeError(enhancement.failure_message())
    for label, count in EXPECTED_FEE_VERSION_LABELS:
        if navigation_counts.get(label) != count:
            raise RuntimeError("Unexpected fee page version labels: " + label)

    apply_public_site_branding(root, pre["html_count"])

    post = inspect(root)
    for item in (
        "missing_local_links",
        "root_relative_links",
        "unsafe_or_invalid_links",
        "private_preview_pages",
    ):
        if post["blockers"][item] != 0:
            raise RuntimeError("Final beta safety check failed: " + item)
    if post["blockers"]["noindex_pages"] != post["html_count"]:
        raise RuntimeError("Beta pages not consistently noindex")

    boundary = subprocess.run(
        [
            sys.executable,
            str(ROOT / "scripts/prepare_handbook_publication_boundary.py"),
            "audit",
            str(ROOT),
            str(root),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    print("PUBLICATION_BOUNDARY:", boundary.stdout.strip())

    (root / ".nojekyll").touch()
    write_robots_txt(root, allow_indexing=False)
    analytics_token = os.environ.get(
        "CLOUDFLARE_WEB_ANALYTICS_SITE_TOKEN",
        DEFAULT_CLOUDFLARE_WEB_ANALYTICS_SITE_TOKEN,
    )
    attach_cloudflare_web_analytics(root, token=analytics_token)
    # Keep the existing corpus and its audit untouched. Only this separate,
    # static document and a one-URL sitemap become discoverable.
    write_indexable_intro(root)
    if github_output is not None:
        with github_output.open("a", encoding="utf-8") as out:
            out.write(f"path={root}\n")

    print(
        "PUBLIC_SITE_PRECHECK:",
        json.dumps(
            {
                "sha": source_sha,
                "html_count": post["html_count"] + 1,
                "indexable_html_pages": 1,
                "total_bytes": post["total_bytes"],
                "remaining_legacy_links": post["blockers"]["production_fallback_links"],
                "noindex_pages": post["blockers"]["noindex_pages"],
                "local_links": post["local_links_resolved"],
            },
            ensure_ascii=False,
        ),
    )
    return root


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--build-log", type=Path, required=True)
    parser.add_argument("--source-sha", default=os.environ.get("SOURCE_SHA", ""))
    parser.add_argument(
        "--github-output",
        type=Path,
        default=Path(os.environ["GITHUB_OUTPUT"]) if os.environ.get("GITHUB_OUTPUT") else None,
    )
    args = parser.parse_args()
    finalize_site(args.build_log, args.source_sha, args.github_output)


if __name__ == "__main__":
    main()
