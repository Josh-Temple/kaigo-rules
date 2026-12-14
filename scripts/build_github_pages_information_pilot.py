#!/usr/bin/env python3
"""Extract a small, explicit set of already-prerendered reader information pages.

Never copy a Next.js hydration payload, preview, or a source data file. This
stays inside the unpublished integration experiment, not a deployable export.
"""
from __future__ import annotations

import hashlib
from pathlib import Path
from urllib.parse import urlsplit
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_github_pages_qa_details_pilot as qa
import build_github_pages_handbook_pilot as handbook

ROOT = Path(__file__).resolve().parents[1]
PAGES = {
    "start": "はじめての方へ",
    "opening-guide": "通所介護の開設・運営ガイド",
    "overview": "介護制度の全体像",
    "guide": "介護制度の使い方ガイド",
    "guide/shogu-kaizen": "介護職員等処遇改善加算の詳細解説",
    "guide/safety-compliance": "BCP・高齢者虐待防止・身体拘束廃止・感染症対策の横断解説",
    "guide/life-productivity": "LIFE関連加算（ADL維持等加算・科学的介護推進体制加算等）・生産性向上推進体制加算の横断解説",
    "guide/dementia-oral-nutrition": "認知症関連加算・研修／口腔・栄養関連加算の横断解説",
    "guide/end-of-life-medical": "看取り介護・ターミナルケア・協力医療機関の横断解説",
    "guide/care-management": "居宅介護支援・ケアマネジメント（特定事業所加算・入退院連携・モニタリング）の横断解説",
    # These additional paths are already prerendered by the validated Next.js build.
    # Preserve original source/currentness warnings, not raw source databases.
    "sources": "公式資料と出典",
    "handbook-sources": "手引の出典",
    # /services/source-map has interactive query and select controls.
    # It requires a fully functioning client implementation, not an HTML snapshot.
    "fees/guidance": "報酬に関する案内",
    "fees": "通所介護の報酬DB",
}


def preserve_original_link(href: str):
    parts = urlsplit(href)
    if parts.path.startswith("/handbook-preview"):
        raise RuntimeError("Preview link in reader information page")
    if href.startswith("/") and not href.startswith("//"):
        return "https://kaigo-rules.vercel.app" + href
    return handbook.link_target(href)


def add_pages(root: Path) -> dict:
    if not root.is_dir() or root.is_symlink() or root.resolve() == ROOT:
        raise RuntimeError("Invalid unpublished static output")
    source_root = ROOT / ".next/server/app"
    if not (ROOT / ".next/BUILD_ID").is_file():
        raise RuntimeError("Next.js validated build required before extraction")
    output = []
    for route, label in PAGES.items():
        source = source_root / (route + ".html")
        dest = root / route / "index.html"
        if not source.is_file() or source.is_symlink() or dest.exists():
            raise RuntimeError("Missing or duplicate pre-rendered reader page: " + route)
        full_html = source.read_text(encoding="utf-8")
        try:
            rendered, original = qa.render_article(
                full_html, label, preserve_original_link,
                "../" * len(Path(route).parts) + "styles.css",
            )
        except RuntimeError as error:
            raise RuntimeError("Reader page extraction rejected " + route + ": " + str(error)) from error
        if not original.done or not "".join(original.text).strip() or "<script" in rendered.split("<main>", 1)[-1]:
            raise RuntimeError("Incomplete reader information extract: " + route)
        # /fees/guidance is generated before /fees; its parent already exists.
        # The exact output file must still be new (checked above).
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(rendered, encoding="utf-8")
        output.append({
            "route": route, "bytes": dest.stat().st_size,
            "visible_text_sha256": hashlib.sha256("".join(original.text).encode("utf-8")).hexdigest(),
            "source_links": len(original.links),
        })
    return {"pages": len(output), "bytes": sum(row["bytes"] for row in output), "routes": output}
