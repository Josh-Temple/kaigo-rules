#!/usr/bin/env python3
"""Combine private handbook and DB-search experiments, without deploying.

This is a partial site, not a release candidate. Its search data includes
currently published but not fully reviewed material; it must remain private.
"""
from __future__ import annotations

import gzip
import hashlib
import html
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_github_pages_handbook_all_pilot as handbook
import build_github_pages_qa_details_pilot as qa_details
import build_github_pages_legal_details_pilot as legal_details
import localize_github_pages_links_pilot as navigation
import build_github_pages_information_pilot as information
import build_github_pages_fee_details_pilot as fee_details
import build_github_pages_legislation_pilot as legislation
from search_index_codec import decode_search_dataset

ROOT = Path(__file__).resolve().parents[1]
STATIC_FILES = {
    "index.html", "app.mjs", "search.mjs", "rank-core.mjs", "style.css",
    "services.json", "core.json", "core.json.gz", "codec.mjs", "load-json.mjs", "qa.html", "qa-app.mjs", "qa-projection.mjs",
    "qa-core.mjs", "qa-options.json", "qa.json", "qa.json.gz",
}
CORE_GROUPS = {"law", "ordinance", "unitPrice", "delegated", "notice"}
QA_GROUPS = {"qa"}
GROUPS = CORE_GROUPS | QA_GROUPS
ROW_FIELDS = {"id", "title", "href", "excerpt", "excerptField", "sourceUrl", "serviceId",
              "serviceLabel", "regionClass", "unitPrice", "checkedAt", "statusText", "fields",
              "serviceCode", "scope", "currentServiceScope", "issuedSource", "number"}
SECRET_PATTERNS = [
    re.compile(rb"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----"),
    re.compile(rb"\b(?:ghp_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})\b"),
    re.compile(rb"\bsk-(?:proj-|live-)?[A-Za-z0-9_-]{30,}\b"),
    re.compile(rb"\bAKIA[A-Z0-9]{16}\b"),
    re.compile(rb"\bAIza[0-9A-Za-z_-]{35}\b"),
]

AMENDMENT_SOURCES = (
    ("data/remuneration-amendment-events.json", "介護報酬告示"),
    ("data/fee-guidance-amendment-events.json", "算定上の留意事項"),
    ("data/notice-amendment-events.json", "基準解釈通知"),
)


def _outside_source(path: Path) -> Path:
    resolved = path.resolve(strict=True)
    temp_root = Path(tempfile.gettempdir()).resolve()
    if resolved == ROOT or ROOT in resolved.parents:
        raise RuntimeError("Pilot output cannot be inside the repository")
    if resolved != temp_root and temp_root not in resolved.parents:
        raise RuntimeError("Pilot output must stay in the temporary directory")
    if not resolved.is_dir() or path.is_symlink():
        raise RuntimeError("Invalid pilot directory")
    return resolved


def _build_home_search_form() -> str:
    return (
        '<form class="home-search-form" action="./databases/search/index.html" method="get" role="search">'
        '<label for="home-q">制度・基準・国Q&amp;Aをキーワード検索</label>'
        '<div class="home-search-row">'
        '<input id="home-q" name="q" type="search" '
        'placeholder="例：生活相談員、サ責、常勤換算、処遇改善加算、身体拘束、BCP">'
        '<button type="submit">検索</button>'
        '</div>'
        '<p class="home-search-examples">検索例：'
        '<a href="./databases/search/index.html?q=%E7%94%9F%E6%B4%BB%E7%9B%B8%E8%AB%87%E5%93%A1">生活相談員</a>'
        '<a href="./databases/search/index.html?q=%E3%82%B5%E8%B2%AC">サ責</a>'
        '<a href="./databases/search/index.html?q=%E5%B8%B8%E5%8B%A4%E6%8F%9B%E7%AE%97">常勤換算</a>'
        '<a href="./databases/search/index.html?q=%E5%87%A6%E9%81%87%E6%94%B9%E5%96%84%E5%8A%A0%E7%AE%97">処遇改善加算</a>'
        '<a href="./databases/search/index.html?q=%E8%BA%AB%E4%BD%93%E6%8B%98%E6%9D%9F">身体拘束</a>'
        '<a href="./databases/search/index.html?q=BCP">BCP</a>'
        '</p>'
        '</form>'
    )


def _build_work_purpose_hub(out: Path, with_information: bool) -> str:
    if not with_information:
        return ""

    def link_item(href: str, label: str, required_file: str | None = None) -> str:
        if required_file is not None and not (out / required_file).is_file():
            return ""
        return f'<li><a href="{href}">{label}</a></li>'

    categories = [
        (
            "人員配置・勤務表",
            "職種要件・常勤換算・兼務の整理",
            [
                link_item("./compare/index.html#staffing-compare", "全39サービス人員配置クイック比較", "compare/index.html"),
                link_item("./databases/search/index.html?q=%E5%B8%B8%E5%8B%A4%E6%8F%9B%E7%AE%97", "常勤換算・兼務を横断検索"),
                link_item("./handbook/dayservice/staffing.html", "通所介護の人員基準", "handbook/dayservice/staffing.html"),
                link_item("./handbook/homevisit/staffing.html", "訪問介護の人員基準", "handbook/homevisit/staffing.html"),
            ],
        ),
        (
            "介護報酬・請求",
            "処遇改善・主要加算・報酬基準",
            [
                link_item("./guide/shogu-kaizen/index.html", "処遇改善加算", "guide/shogu-kaizen/index.html"),
                link_item("./guide/life-productivity/index.html", "LIFE・ADL・生産性向上", "guide/life-productivity/index.html"),
                link_item("./guide/dementia-oral-nutrition/index.html", "認知症・口腔・栄養", "guide/dementia-oral-nutrition/index.html"),
                link_item("./fees/index.html", "通所介護の報酬DB", "fees/index.html"),
            ],
        ),
        (
            "運営指導・法令遵守",
            "義務化項目・減算・運営基準の確認",
            [
                link_item("./guide/safety-compliance/index.html", "BCP・虐待防止・身体拘束・感染症", "guide/safety-compliance/index.html"),
                link_item("./compare/index.html#ops-guides", "運営指導・加算減算横断一覧", "compare/index.html"),
                link_item("./handbook/dayservice/operations.html", "運営基準の例（通所介護）", "handbook/dayservice/operations.html"),
            ],
        ),
        (
            "日々の介護業務",
            "ケアマネジメント・看取り・国Q&amp;A",
            [
                link_item("./guide/care-management/index.html", "居宅介護支援・ケアマネ", "guide/care-management/index.html"),
                link_item("./guide/end-of-life-medical/index.html", "看取り・医療連携", "guide/end-of-life-medical/index.html"),
                link_item("./databases/search/qa.html", "国Q&amp;A検索（3,714件）"),
            ],
        ),
        (
            "指定・届出・更新",
            "開設手続き・変更届・資料の読み方",
            [
                link_item("./opening-guide/index.html", "開設・指定申請ガイド", "opening-guide/index.html"),
                link_item("./handbook/dayservice/notifications.html", "変更届・指定更新の例（通所介護）", "handbook/dayservice/notifications.html"),
                link_item("./start/index.html", "資料の見方・確認手順", "start/index.html"),
            ],
        ),
        (
            "制度改正",
            "適用時期・令和8年改定・最新Q&amp;A",
            [
                link_item("./compare/index.html#revisions", "制度・通知改正の適用時期一覧", "compare/index.html"),
                link_item("./guide/shogu-kaizen/index.html", "令和8年6月処遇改善改正", "guide/shogu-kaizen/index.html"),
                link_item("./databases/search/qa.html", "最新Vol.含む国Q&amp;A"),
            ],
        ),
    ]
    cards = []
    for title, desc, links in categories:
        active_links = "".join(link for link in links if link)
        if not active_links:
            continue
        cards.append(
            f'<li class="work-purpose-card">'
            f'<h3>{title}</h3>'
            f'<p class="work-purpose-desc">{desc}</p>'
            f'<ul>{active_links}</ul>'
            f'</li>'
        )
    if not cards:
        return ""
    return (
        '<section class="work-purpose-hub" aria-labelledby="work-purpose-heading">'
        '<h2 id="work-purpose-heading" class="home-section-heading">業務目的から探す</h2>'
        '<p class="work-purpose-lead">人員配置、報酬請求、運営指導、指定・届出、制度改正の6領域から必要な基準・解説へ直接移動できます。</p>'
        '<ul class="work-purpose-grid">' + "".join(cards) + '</ul>'
        '</section>'
    )


def _build_compare_page(out: Path, with_information: bool) -> Path:
    nav_data = json.loads((ROOT / "data/public-service-navigation.json").read_text(encoding="utf-8"))
    content_data = json.loads((ROOT / "data/handbook-content.json").read_text(encoding="utf-8"))
    content_services = content_data.get("services", {}) if isinstance(content_data, dict) else {}

    service_labels: dict[str, str] = {}
    handbook_gen = ROOT / "data/handbook.generated.json"
    if handbook_gen.is_file():
        gen_data = json.loads(handbook_gen.read_text(encoding="utf-8"))
        for svc in gen_data.get("services", []):
            sid, lbl = svc.get("service_id"), svc.get("label")
            if isinstance(sid, str) and isinstance(lbl, str):
                service_labels[sid] = lbl

    staffing_rows = []
    for group in nav_data.get("groups", []):
        group_label = html.escape(str(group.get("label", "")))
        for unit in group.get("units", []):
            for sid in unit.get("service_ids", []):
                label = html.escape(service_labels.get(sid, sid))
                svc_index = out / "services" / sid / "index.html"
                service_cell = (
                    f'<a href="../services/{html.escape(sid, quote=True)}/index.html">{label}</a>'
                    if svc_index.is_file() else label
                )
                svc_content = content_services.get(sid, {})
                chapters = svc_content.get("chapters", {}) if isinstance(svc_content, dict) else {}
                staffing_ch = chapters.get("staffing", {}) if isinstance(chapters, dict) else {}
                role_sections = staffing_ch.get("role_sections") if isinstance(staffing_ch, dict) else None
                if isinstance(role_sections, list) and role_sections:
                    titles = list(dict.fromkeys(
                        str(r.get("title", "")).strip().replace("（Research Mesh未審査）", "（未審査）").replace("(Research Mesh未審査)", "（未審査）").replace("Research Mesh", "外部資料")
                        for r in role_sections
                        if isinstance(r, dict) and str(r.get("title", "")).strip()
                    ))
                    if len(titles) > 6:
                        roles_summary = html.escape("・".join(titles[:6])) + f"（ほか{len(titles) - 6}項目）"
                    else:
                        roles_summary = html.escape("・".join(titles))
                else:
                    roles_summary = "個別手引の人員基準リーダーで詳細掲載"

                def ch_link(slug: str, text: str) -> str:
                    if (out / "handbook" / sid / f"{slug}.html").is_file():
                        return f'<a href="../handbook/{html.escape(sid, quote=True)}/{slug}.html">{text}</a>'
                    return "—"

                staffing_link = ch_link("staffing", "人員基準")
                ops_link = ch_link("operations", "運営基準")
                add_link = ch_link("additions", "加算")
                ded_link = ch_link("deductions", "減算")
                fee_cell = f"{add_link} / {ded_link}" if (add_link != "—" or ded_link != "—") else "—"
                staffing_rows.append(
                    f"<tr><td>{service_cell}</td><td>{group_label}</td>"
                    f"<td>{roles_summary}</td><td>{staffing_link}</td>"
                    f"<td>{ops_link}</td><td>{fee_cell}</td></tr>"
                )

    guide_items = []
    if with_information:
        guides = (
            ("guide/shogu-kaizen/index.html", "介護職員等処遇改善加算", "区分・要件・届出・令和8年6月改定・公式PDF・Q&amp;A"),
            ("guide/safety-compliance/index.html", "BCP・虐待防止・身体拘束・感染症", "義務化項目・減算要件・公式マニュアルPDF"),
            ("guide/life-productivity/index.html", "LIFE関連加算（ADL維持等加算等）・生産性向上", "BI評価・提出頻度・国保中央会移管・公式PDF"),
            ("guide/dementia-oral-nutrition/index.html", "認知症関連加算・研修／口腔・栄養", "基礎研修・チームケア・一体的取組・公式PDF"),
            ("guide/end-of-life-medical/index.html", "看取り介護・ターミナルケア・協力医療機関", "令和6年義務化・連携会議見直し・配置医師対応"),
            ("guide/care-management/index.html", "居宅介護支援・ケアマネジメント", "特定事業所加算・入退院連携・モニタリング"),
            ("fees/index.html", "通所介護の報酬DB", "通所介護の基本報酬・加算・減算の算定項目一覧"),
            ("fees/guidance/index.html", "通所介護の報酬案内", "算定上の留意事項の確認"),
        )
        for rel, title, desc in guides:
            if (out / rel).is_file():
                guide_items.append(
                    f'<li><a href="../{rel}"><strong>{title}</strong></a>'
                    f'<p>{desc}</p></li>'
                )

    events = []
    for rel_path, category_label in AMENDMENT_SOURCES:
        event_file = ROOT / rel_path
        if not event_file.is_file():
            continue
        raw_events = json.loads(event_file.read_text(encoding="utf-8"))
        if not isinstance(raw_events, list):
            continue
        for item in raw_events:
            if not isinstance(item, dict):
                continue
            eff_from = str(item.get("effective_from", "")).strip()
            eff_to = str(item.get("effective_to", "")).strip()
            period = f"{eff_from}〜{eff_to}" if eff_to else eff_from
            summary_text = str(item.get("summary", "")).strip()
            source_id = str(item.get("source_id", "")).strip()
            target_node = item.get("target_node_id")
            target_ids = item.get("target_ids")
            if isinstance(target_node, str) and target_node:
                scope_text = target_node
            elif isinstance(target_ids, list) and target_ids:
                scope_text = ", ".join(str(t) for t in target_ids[:3]) + (
                    f"（ほか{len(target_ids) - 3}件）" if len(target_ids) > 3 else ""
                )
            else:
                scope_text = ""
            events.append({
                "sort_date": eff_from,
                "id": str(item.get("id", "")),
                "period": period,
                "category": category_label,
                "summary": summary_text,
                "source_id": source_id,
                "scope": scope_text,
            })
    events.sort(key=lambda e: (e["sort_date"], e["id"]), reverse=True)
    revision_rows = []
    for ev in events:
        scope_part = f" / 対象：{html.escape(ev['scope'])}" if ev["scope"] else ""
        revision_rows.append(
            f"<tr><td>{html.escape(ev['period'])}</td>"
            f"<td>{html.escape(ev['category'])}</td>"
            f"<td>{html.escape(ev['summary'])}</td>"
            f"<td><code>{html.escape(ev['source_id'])}</code>{scope_part}</td></tr>"
        )

    body = (
        '<article class="handbook-page">'
        '<p><a href="../index.html">← 介護のきまり事典トップへ戻る</a></p>'
        '<h1>法人本部・管理者向け 横断比較・制度改正ハブ</h1>'
        '<p class="home-intro">全39サービスの人員配置・運営基準の入口、複数サービス共通の加算・減算・運営指導ガイド、およびデータ台帳に記録された制度・通知改正の適用時期を横断的に確認できます。</p>'
        '<nav class="handbook-inline-links" aria-label="ページ内目次">'
        '<a href="#staffing-compare">全39サービス人員配置クイック比較</a>'
        '<a href="#ops-guides">加算・減算・運営指導の横断ガイド</a>'
        '<a href="#revisions">制度改正・通知改正の適用時期一覧</a>'
        '</nav>'
        '<section id="staffing-compare">'
        '<h2>サービス別 人員配置・運営基準クイック比較（全39サービス）</h2>'
        '<p class="meta">※本表は各手引の人員基準データに基づく構成見出しの要約です。未審査項目を含むサービスがあり、実際の配置基準・兼務可否・経過措置・自治体独自の条例やローカルルールは、必ず各サービス手引の原典リーダーおよび所管の指定権者にご確認ください。</p>'
        '<div class="compare-table-wrap"><table class="compare-table">'
        '<thead><tr><th>サービス名</th><th>区分</th><th>主要な配置職種・要点</th><th>人員基準</th><th>運営基準</th><th>加算・減算</th></tr></thead>'
        '<tbody>' + "".join(staffing_rows) + '</tbody></table></div>'
        '</section>'
        '<section id="ops-guides">'
        '<h2>加算・減算・運営指導の横断ガイド一覧</h2>'
        + ('<nav class="home-actions" aria-label="横断ガイド一覧"><ul>' + "".join(guide_items) + '</ul></nav>' if guide_items else '')
        + '<h3>運営指導チェックリストの使い方</h3>'
        '<p>各サービス手引の章末にある確認チェックリストは、チェック状態が端末のブラウザに自動保存されます。'
        'また、各章の「この章のページを印刷・PDF保存」ボタンからA4形式で印刷・PDF出力できるため、運営指導前の自己点検や法人内監査の記録として活用できます。</p>'
        '</section>'
        '<section id="revisions">'
        '<h2>制度改正・通知改正の適用時期一覧</h2>'
        f'<p class="meta">※本一覧は、本サイトのデータ台帳に記録されている改正イベント（計{len(events)}件）を適用日順に整理したものです。すべての介護保険制度改正を網羅するものではなく、最新の厚生労働省告示・通知・介護保険最新情報および自治体の案内を必ずご確認ください。</p>'
        '<div class="compare-table-wrap"><table class="compare-table">'
        '<thead><tr><th>適用日</th><th>資料区分</th><th>改正・確認事項の要点</th><th>出典ID・対象</th></tr></thead>'
        '<tbody>' + "".join(revision_rows) + '</tbody></table></div>'
        '</section>'
        '</article>'
    )
    compare_dir = out / "compare"
    compare_dir.mkdir(parents=True, exist_ok=True)
    compare_path = compare_dir / "index.html"
    compare_path.write_text(
        handbook.pilot.html_page(
            "法人本部・管理者向け 横断比較・制度改正ハブ",
            body,
            "../styles.css",
            description="全39サービスの人員配置・運営基準クイック比較、加算・減算・運営指導の横断ガイド、制度・通知改正の適用時期一覧。",
        ),
        encoding="utf-8",
    )
    return compare_path


def integrate(handbook_dir: Path, search_dir: Path, *, with_information: bool = False) -> dict:
    out = _outside_source(handbook_dir)
    source = _outside_source(search_dir)
    if out == source or out in source.parents or source in out.parents:
        raise RuntimeError("Pilot directories must be separate")
    if not (out / "index.html").is_file() or not (out / "handbook").is_dir():
        raise RuntimeError("Incomplete handbook experiment")
    entries = list(source.iterdir())
    detail_dirs = {p.name for p in entries if p.is_dir()}
    if detail_dirs - {"qa-details", "legal"} or any(p.is_symlink() for p in source.rglob("*")):
        raise RuntimeError("Unexpected file or link in search experiment")
    if any(not p.is_dir() and (not p.is_file() or
           (p.name not in STATIC_FILES and p.name not in {"styles.css", "print.js", "guides.json"}
            and not re.fullmatch(r"service-[a-z0-9-]+\.json", p.name))) for p in entries):
        raise RuntimeError("Unexpected file or link in search experiment")
    services = json.loads((source / "services.json").read_text(encoding="utf-8"))
    if not isinstance(services, list) or not services:
        raise RuntimeError("Missing search service manifest")
    service_files = []
    for item in services:
        sid, file = item.get("id"), item.get("file")
        if not isinstance(sid, str) or not re.fullmatch(r"[a-z0-9-]+", sid) or file != f"service-{sid}.json":
            raise RuntimeError("Invalid search service manifest")
        service_files.append(file)
    if len(set(service_files)) != len(service_files):
        raise RuntimeError("Duplicate search service files")
    qa_options = json.loads((source / "qa-options.json").read_text(encoding="utf-8"))
    if not isinstance(qa_options, list) or any(
        not isinstance(item, list) or len(item) != 2 or
        not all(isinstance(value, str) for value in item) for item in qa_options
    ):
        raise RuntimeError("Invalid Q&A service options")
    expected = STATIC_FILES | set(service_files) | ({"styles.css", "print.js"} if detail_dirs else set()) | ({"guides.json"} if (source / "guides.json").is_file() else set())
    actual = {p.name for p in entries if p.is_file()}
    if actual != expected:
        raise RuntimeError("Unexpected file or link in search experiment")
    raw_core = (source / "core.json").read_bytes()
    try:
        with gzip.open(source / "core.json.gz", "rb") as stream:
            inflated = stream.read(len(raw_core) + 1)
    except (OSError, EOFError) as error:
        raise RuntimeError("Invalid compressed search dataset") from error
    if inflated != raw_core:
        raise RuntimeError("Compressed search dataset does not match the scanned original")
    raw_qa = (source / "qa.json").read_bytes()
    try:
        with gzip.open(source / "qa.json.gz", "rb") as stream:
            inflated_qa = stream.read(len(raw_qa) + 1)
    except (OSError, EOFError) as error:
        raise RuntimeError("Invalid compressed Q&A dataset") from error
    if inflated_qa != raw_qa:
        raise RuntimeError("Compressed Q&A dataset does not match the scanned original")
    core_groups = decode_search_dataset(json.loads(raw_core.decode("utf-8")))
    if not isinstance(core_groups, dict) or set(core_groups) != CORE_GROUPS:
        raise RuntimeError("Unexpected core search dataset groups")
    qa_groups = decode_search_dataset(json.loads(raw_qa.decode("utf-8")))
    if not isinstance(qa_groups, dict) or set(qa_groups) != QA_GROUPS:
        raise RuntimeError("Unexpected Q&A search dataset groups")
    nested_expected = set()
    if "qa-details" in detail_dirs:
        rows = qa_groups["qa"]
        ids = {qa_details.safe_id(row["id"]) for row in rows}
        direct = json.loads((ROOT / "data/qa-direct-evidence.json").read_text(encoding="utf-8"))
        for alias, item in direct.items():
            if (item.get("corpus_id") or alias) in ids:
                ids.add(qa_details.safe_id(alias))
        for identifier in ids:
            for name in ("index.html", "reader.html"):
                nested_expected.add(f"qa-details/{identifier}/{name}")
    if "legal" in detail_dirs:
        routes, _ = legal_details.collect_routes(source)
        nested_expected.update(legal_details.local_path(key) for key in routes)
    nested_actual = {str(p.relative_to(source)) for name in detail_dirs
                     for p in (source / name).rglob("*") if p.is_file()}
    if nested_actual != nested_expected:
        raise RuntimeError("Missing or unexpected detail page")
    expected_dirs = set()
    for name in nested_expected:
        parent = Path(name).parent
        while str(parent) != ".":
            expected_dirs.add(str(parent))
            parent = parent.parent
    actual_dirs = {str(p.relative_to(source)) for p in source.rglob("*") if p.is_dir()}
    if actual_dirs != expected_dirs:
        raise RuntimeError("Unexpected detail directory")
    for name, marker, directory in [
        ("qa.html", "kaigo-qa-local-details", "qa-details"),
        ("index.html", "kaigo-legal-local-details", "legal"),
    ]:
        count = (source / name).read_text(encoding="utf-8").count(marker)
        if count != (1 if directory in detail_dirs else 0):
            raise RuntimeError("Detail navigation does not match available pages")
    if detail_dirs:
        styles = (source / "styles.css").read_text(encoding="utf-8")
        expected_styles = handbook.pilot.STYLES + "\n" + (
            "." + qa_details.PRELINE + "{white-space:pre-line}\n" if "qa-details" in detail_dirs else ""
        )
        if styles != expected_styles or (source / "print.js").read_text(encoding="utf-8") != handbook.pilot.PRINT_JS:
            raise RuntimeError("Unexpected detail styles or script")
    existing = list(out.rglob("*"))
    if any(p.is_symlink() for p in existing):
        raise RuntimeError("Symbolic link in handbook experiment")
    search_files = [source / name for name in expected] + [source / name for name in nested_expected]
    scanned = [p for p in existing if p.is_file()] + search_files
    for file in scanned:
        data = file.read_bytes()
        if any(pattern.search(data) for pattern in SECRET_PATTERNS):
            raise RuntimeError("Secret-like material detected in private pilot")
    datasets_to_validate = [("core.json", CORE_GROUPS), ("qa.json", QA_GROUPS), *((name, GROUPS) for name in service_files)]
    for name, expected_groups in datasets_to_validate:
        groups = decode_search_dataset(json.loads((source / name).read_text(encoding="utf-8")))
        if not isinstance(groups, dict) or set(groups) != expected_groups:
            raise RuntimeError("Unexpected search dataset groups")
        for rows in groups.values():
            if not isinstance(rows, list):
                raise RuntimeError("Unexpected search rows")
            for row in rows:
                if not isinstance(row, dict) or not set(row).issubset(ROW_FIELDS):
                    raise RuntimeError("Unexpected search record field")
                href = row.get("href")
                if not isinstance(href, str) or not href.startswith("/") or href.startswith("//") or "\\" in href:
                    raise RuntimeError("Invalid search destination")
                if not isinstance(row.get("fields"), list) or any(
                    not isinstance(field, dict) or set(field) != {"value", "weight"}
                    or not isinstance(field["value"], str) or not isinstance(field["weight"], (int, float))
                    for field in row["fields"]
                ):
                    raise RuntimeError("Unexpected search field structure")
    target = out / "databases/search"
    if target.exists():
        raise RuntimeError("Integrated search directory already exists")
    target.mkdir(parents=True)
    for name in sorted(expected | nested_expected):
        destination = target / name
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source / name, destination)
    # The original prebuild tests exercise integrate() before .next exists.
    # Only post-build pilots opt into extracting validated prerendered pages.
    information_report = information.add_pages(out) if with_information else {
        "pages": 0, "bytes": 0, "routes": [],
    }
    fee_report = fee_details.add_pages(out) if with_information else {
        "pages": 0, "bytes": 0, "source_links": 0, "routes": [],
    }
    # The information pages did not exist during the first source-data scan.
    # Scan every newly generated page before reporting any private safety pass.
    if with_information:
        for name in information.PAGES:
            added = out / name / "index.html"
            if not added.is_file() or added.is_symlink():
                raise RuntimeError("Missing or symbolic-link reader page")
            data = added.read_bytes()
            if any(pattern.search(data) for pattern in SECRET_PATTERNS):
                raise RuntimeError("Secret-like material in reader information page")
            scanned.append(added)
        for row in fee_report["routes"]:
            added = out / "fees" / row["slug"] / "index.html"
            if not added.is_file() or added.is_symlink():
                raise RuntimeError("Missing or symbolic-link public fee detail")
            if any(pattern.search(added.read_bytes()) for pattern in SECRET_PATTERNS):
                raise RuntimeError("Secret-like material in fee detail")
            scanned.append(added)
        compare_page = _build_compare_page(out, with_information=True)
        if not compare_page.is_file() or compare_page.is_symlink():
            raise RuntimeError("Missing or symbolic-link compare page")
        if any(pattern.search(compare_page.read_bytes()) for pattern in SECRET_PATTERNS):
            raise RuntimeError("Secret-like material in compare page")
        scanned.append(compare_page)
    root_page = out / "index.html"
    text = root_page.read_text(encoding="utf-8")
    if text.count("</article>") != 1:
        raise RuntimeError("Unexpected handbook index structure")
    has_legislation = (out / "legislation" / "index.html").is_file()
    db_index_items = [
        '<li><a href="./search/index.html">制度DBを横断検索する</a><p>介護保険法・基準省令・通知・国Q&amp;A・一単位単価などを横断検索します。</p></li>',
        '<li><a href="./search/qa.html">国Q&amp;Aを探す</a><p>厚生労働省の介護保険最新情報・Q&amp;Aを検索します。</p></li>',
    ]
    if has_legislation:
        db_index_items.append('<li><a href="../legislation/index.html">法令等を条文順で読む</a><p>介護保険法・基準省令・通知・報酬基準をサービス別に絞り込んで閲覧します。</p></li>')
    if with_information:
        db_index_items.append('<li><a href="../compare/index.html">法人本部・管理者向け 横断比較・制度改正ハブ</a><p>全39サービスの人員配置比較と制度・通知改正の適用時期一覧を確認します。</p></li>')
        db_index_items.append('<li><a href="../fees/index.html">通所介護の報酬DB</a><p>通所介護の報酬基準・算定項目を確認します。</p></li>')
        db_index_items.append('<li><a href="../fees/guidance/index.html">通所介護の報酬案内</a><p>算定上の留意事項を確認します。</p></li>')
        db_index_items.append('<li><a href="../sources/index.html">公式資料と出典</a><p>収載している公式資料の台帳と確認範囲を確認します。</p></li>')
    db_index_body = (
        '<article class="handbook-page"><p><a href="../index.html">← サービス別手引へ戻る</a></p>'
        '<h1>制度DBの入口</h1>'
        '<p class="home-intro">法令・基準省令・解釈通知・国Q&amp;A・報酬関連資料の入口をまとめています。</p>'
        '<nav class="home-actions" aria-label="制度DB一覧"><ul>' + "".join(db_index_items) + '</ul></nav></article>'
    )
    db_index_path = out / "databases" / "index.html"
    db_index_path.write_text(
        handbook.pilot.html_page("制度DBの入口", db_index_body, "../styles.css"),
        encoding="utf-8",
    )
    if any(pattern.search(db_index_path.read_bytes()) for pattern in SECRET_PATTERNS):
        raise RuntimeError("Secret-like material in database index page")
    scanned.append(db_index_path)

    guide_hub_html = (
        '<nav class="home-actions home-guide-hub" aria-label="テーマ別横断ガイド"><h2 class="home-section-heading">テーマ別の横断解説ガイド（6本）</h2>'
        '<p class="home-guide-lead">複数サービスに共通する主要加算・義務化テーマを、告示・公式PDF・国Q&amp;Aとあわせて整理しています。</p><ul>'
        '<li><a class="home-guide-card" href="./guide/shogu-kaizen/index.html"><span class="home-guide-tag">加算・処遇</span><strong class="home-guide-title">介護職員等処遇改善加算</strong><span class="home-guide-desc">区分・要件・届出・公式PDF・Q&amp;A</span><span class="home-guide-arrow" aria-hidden="true">解説を見る →</span></a></li>'
        '<li><a class="home-guide-card" href="./guide/safety-compliance/index.html"><span class="home-guide-tag">義務化・減算</span><strong class="home-guide-title">BCP・虐待防止・身体拘束・感染症</strong><span class="home-guide-desc">義務化項目・減算要件・公式マニュアルPDF</span><span class="home-guide-arrow" aria-hidden="true">解説を見る →</span></a></li>'
        '<li><a class="home-guide-card" href="./guide/life-productivity/index.html"><span class="home-guide-tag">LIFE・DX</span><strong class="home-guide-title">LIFE関連加算（ADL維持等加算等）・生産性向上</strong><span class="home-guide-desc">BI評価・提出頻度・国保中央会移管・公式PDF</span><span class="home-guide-arrow" aria-hidden="true">解説を見る →</span></a></li>'
        '<li><a class="home-guide-card" href="./guide/dementia-oral-nutrition/index.html"><span class="home-guide-tag">認知症・口腔栄養</span><strong class="home-guide-title">認知症関連加算・研修／口腔・栄養</strong><span class="home-guide-desc">基礎研修・チームケア・一体的取組・公式PDF</span><span class="home-guide-arrow" aria-hidden="true">解説を見る →</span></a></li>'
        '<li><a class="home-guide-card" href="./guide/end-of-life-medical/index.html"><span class="home-guide-tag">看取り・医療連携</span><strong class="home-guide-title">看取り介護・ターミナルケア・協力医療機関</strong><span class="home-guide-desc">令和6年義務化・連携会議見直し・配置医師対応</span><span class="home-guide-arrow" aria-hidden="true">解説を見る →</span></a></li>'
        '<li><a class="home-guide-card" href="./guide/care-management/index.html"><span class="home-guide-tag">ケアマネ</span><strong class="home-guide-title">居宅介護支援・ケアマネジメント</strong><span class="home-guide-desc">特定事業所加算・入退院連携・モニタリング</span><span class="home-guide-arrow" aria-hidden="true">解説を見る →</span></a></li>'
        '</ul></nav>'
        if with_information else ""
    )
    footer_links_html = (
        '<nav class="home-footer-links" aria-label="関連資料・ガイド"><h2 class="home-section-heading">関連資料・ガイド</h2><ul>'
        '<li><a href="./compare/index.html">横断比較・制度改正ハブ</a></li>'
        '<li><a href="./databases/index.html">制度DBの入口</a></li>'
        '<li><a href="./overview/index.html">制度の全体像</a></li>'
        '<li><a href="./guide/index.html">使い方ガイド</a></li>'
        '<li><a href="./sources/index.html">公式資料と出典</a></li>'
        '<li><a href="./handbook-sources/index.html">手引の出典</a></li>'
        '<li><a href="./fees/index.html">通所介護の報酬DB</a></li>'
        '<li><a href="./fees/guidance/index.html">通所介護の報酬案内</a></li>'
        '</ul></nav>'
        if with_information else ""
    )
    search_links = (
        guide_hub_html
        + '<nav class="home-actions" aria-labelledby="home-resources"><h2 id="home-resources" class="home-section-heading">公式資料から直接探す</h2><ul>'
        '<li><a href="./databases/search/index.html">制度DB横断検索</a><p>介護保険法・基準省令・通知・一単位単価・国Q&amp;Aをまとめて検索する</p></li>'
        '<li><a href="./databases/search/qa.html">国Q&amp;A検索</a><p>厚生労働省の介護保険最新情報・Q&amp;Aをサービスやキーワードで調べる</p></li>'
        + ('<li><a href="./legislation/index.html">条文順リーダー</a><p>介護保険法・基準省令・通知・報酬基準を条文順に閲覧する</p></li>' if has_legislation else '')
        + ('<li><a href="./sources/index.html">出典と検証方針</a><p>収載している国の公式資料台帳と確認範囲を確認する</p></li>' if with_information else '')
        + ('<li><a href="./start/index.html">はじめての方へ</a><p>資料の見方と実務での確認手順</p></li>' if with_information else '')
        + '</ul></nav>'
    )
    if '<!-- home-search -->' in text:
        text = text.replace('<!-- home-search -->', _build_home_search_form(), 1)
    if '<!-- work-purpose-hub -->' in text:
        text = text.replace('<!-- work-purpose-hub -->', _build_work_purpose_hub(out, with_information), 1)
    if text.count('<!-- search-links -->') == 1:
        text = text.replace('<!-- search-links -->', search_links)
    else:
        text = text.replace('</article>', search_links + '</article>')
    root_page.write_text(text.replace('</article>', footer_links_html + '</article>'), encoding="utf-8")
    search_page = target / "index.html"
    text = search_page.read_text(encoding="utf-8")
    if "qa-details" in detail_dirs:
        if text.count("<head>") != 1:
            raise RuntimeError("Cannot mark local Q&A availability in integrated search")
        text = text.replace("<head>", '<head><meta name="kaigo-qa-local-details" content="true">')
    if text.count("<h1>") != 1:
        raise RuntimeError("Unexpected search index structure")
    search_page.write_text(text.replace("<h1>", '<p><a href="../../index.html">サービス別手引へ</a> / <a href="./qa.html">国Q&Aを探す</a></p><h1>'), encoding="utf-8")
    navigation_report = navigation.localize(out)
    all_paths = list(out.rglob("*"))
    if any(p.is_symlink() for p in all_paths):
        raise RuntimeError("Symbolic link in integrated output")
    files = [p for p in all_paths if p.is_file()]
    by_suffix = {}
    hashes = {}
    duplicate_files = 0
    duplicate_bytes = 0
    for file in files:
        suffix = file.suffix.lower() or "(none)"
        by_suffix.setdefault(suffix, {"files": 0, "bytes": 0})
        by_suffix[suffix]["files"] += 1
        by_suffix[suffix]["bytes"] += file.stat().st_size
        digest = hashlib.sha256(file.read_bytes()).hexdigest()
        if digest in hashes:
            duplicate_files += 1
            duplicate_bytes += file.stat().st_size
        else:
            hashes[digest] = file
    largest = sorted(
        ({"path": str(file.relative_to(out)), "bytes": file.stat().st_size} for file in files),
        key=lambda item: item["bytes"], reverse=True,
    )[:10]
    return {"directory": str(out), "files": len(files), "bytes": sum(p.stat().st_size for p in files),
            "navigation": navigation_report, "information_pages": information_report,
            "fee_detail_pages": fee_report,
            "by_suffix": by_suffix, "largest": largest,
            "identical_duplicate_files": duplicate_files, "identical_duplicate_bytes": duplicate_bytes,
            "secret_scan_files": len(scanned), "search_services": len(service_files)}


def build() -> dict:
    handbook_result = handbook.build()
    search_dir = None
    try:
        run = subprocess.run(
            ["node", "--import", "./experiments/github-pages-db/register.mjs",
             "experiments/github-pages-db/build.mjs"],
            cwd=ROOT, check=True, capture_output=True, text=True, timeout=180,
        )
        search_dir = Path(json.loads(run.stdout)["dir"])
        result = integrate(Path(handbook_result["directory"]), search_dir, with_information=True)
        result.update({"handbook_services": handbook_result["services"],
                       "handbook_chapters": handbook_result["chapters"]})
        return result
    except BaseException:
        shutil.rmtree(handbook_result["directory"], ignore_errors=True)
        raise
    finally:
        if search_dir:
            shutil.rmtree(search_dir, ignore_errors=True)


def build_with_details() -> dict:
    """Build a larger *private* partial site from the existing Next.js app."""
    handbook_result = handbook.build()
    search_dir = None
    child = None
    try:
        run = subprocess.run(
            ["node", "--import", "./experiments/github-pages-db/register.mjs",
             "experiments/github-pages-db/build.mjs"],
            cwd=ROOT, check=True, capture_output=True, text=True, timeout=180,
        )
        search_dir = Path(json.loads(run.stdout)["dir"])
        corpus = json.loads((ROOT / "data/qa-corpus.json").read_text(encoding="utf-8"))
        supp_path = ROOT / "data/qa-corpus-supplemental.json"
        if supp_path.exists():
            corpus = corpus + json.loads(supp_path.read_text(encoding="utf-8"))
        direct = json.loads((ROOT / "data/qa-direct-evidence.json").read_text(encoding="utf-8"))
        # QA's original related-handbook links must point to the actual
        # generated service index rather than accidentally resolving to the
        # database search index in the combined static directory.
        service_anchors = {}
        for page in (Path(handbook_result["directory"]) / "services").glob("*/index.html"):
            service_id = page.parent.name
            if not re.fullmatch(r"[a-z0-9-]+", service_id):
                raise RuntimeError("Unsafe generated handbook service ID")
            anchors = set(re.findall(r'\bid="([A-Za-z0-9_-]+)"', page.read_text(encoding="utf-8")))
            if not anchors:
                raise RuntimeError("Missing generated handbook navigation anchors")
            service_anchors[service_id] = anchors
        if len(service_anchors) != handbook_result["services"]:
            raise RuntimeError("Incomplete generated service index navigation")
        child, base = qa_details.start_next(pilot_optimized=True)
        qa_result = qa_details.add_details(
            search_dir, base, corpus, direct, max_seconds=480,
            local_service_anchors=service_anchors,
        )
        # Serve legal routes from a fresh validated Next.js process. The shared
        # process had already rendered 7,392 Q&A variants before legal extraction
        # slowed down and hit its 360-second budget (run 41198085626).
        if child.poll() is None:
            child.terminate()
            try:
                child.wait(timeout=5)
            except subprocess.TimeoutExpired:
                child.kill()
                child.wait(timeout=5)
        child = None
        child, base = qa_details.start_next(pilot_optimized=True)
        print("Private legal extraction: fresh local Next.js process started", flush=True)
        legal_result = legal_details.add_details(search_dir, base, max_seconds=360)
        if child.poll() is None:
            child.terminate()
            try:
                child.wait(timeout=5)
            except subprocess.TimeoutExpired:
                child.kill()
                child.wait(timeout=5)
        child = None
        legal_browser_result = legislation.build(Path(handbook_result["directory"]))
        result = integrate(Path(handbook_result["directory"]), search_dir, with_information=True)
        result.update({"handbook_services": handbook_result["services"],
                       "handbook_chapters": handbook_result["chapters"],
                       "qa_details": qa_result, "legal_details": legal_result,
                       "legislation_records": legal_browser_result})
        return result
    except BaseException:
        shutil.rmtree(handbook_result["directory"], ignore_errors=True)
        raise
    finally:
        if child and child.poll() is None:
            child.terminate()
            try:
                child.wait(timeout=5)
            except subprocess.TimeoutExpired:
                child.kill()
                child.wait(timeout=5)
        if search_dir:
            shutil.rmtree(search_dir, ignore_errors=True)


if __name__ == "__main__":
    if sys.argv[1:] not in ([], ["--with-details"]):
        raise SystemExit("Use --with-details for the larger unpublished experiment")
    result = build_with_details() if sys.argv[1:] else build()
    print(json.dumps(result, ensure_ascii=False))
