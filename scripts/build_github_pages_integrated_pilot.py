#!/usr/bin/env python3
"""Combine private handbook and DB-search experiments, without deploying.

This is a partial site, not a release candidate. Its search data includes
currently published but not fully reviewed material; it must remain private.
"""
from __future__ import annotations

import datetime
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
from revision_currentness import (
    STATUS_GROUP_LABELS,
    STALE_WARNING_DAYS,
    build_client_row_payload,
    classify_revision_provision,
    get_jst_today_iso,
    load_currentness_metadata,
    render_client_currentness_js,
)
from search_index_codec import decode_search_dataset

ROOT = Path(__file__).resolve().parents[1]
COMPARE_GENERATED_PATH = ROOT / "data/compare/service-comparison.generated.json"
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

SOURCE_CHAIN_FILES = (
    "data/remuneration-source-chain.json",
    "data/fee-guidance-source-chain.json",
    "data/notice-source-chain.json",
)

SKELETON_FILES = (
    "data/remuneration-current-skeleton.json",
    "data/fee-guidance-current-skeleton.json",
    "data/notice-current-skeleton.json",
)

COMPARE_STATE_BADGE_CLASSES: dict[str, str] = {
    "HUMAN_VERIFIED": "cmp-badge-human",
    "CURRENTNESS_VERIFIED": "cmp-badge-currentness",
    "MACHINE_VERIFIED": "cmp-badge-machine",
    "UNVERIFIED": "cmp-badge-unverified",
    "NOT_COMPARABLE": "cmp-badge-not-comparable",
    "NOT_INGESTED": "cmp-badge-not-ingested",
}

COMPARE_STATE_LEGEND: tuple[tuple[str, str, str], ...] = (
    ("HUMAN_VERIFIED", "人手確認済み", "専門家・人手による法令本文および現行性の最終審査まで完了"),
    ("CURRENTNESS_VERIFIED", "現行性確認済み", "原典本文の機械照合に加え現行性（施行・改定反映）を確認済み（人手最終審査前）"),
    ("MACHINE_VERIFIED", "機械照合済み", "原典ノード本文とハッシュ照合済み（現行性確認・人手審査は未完了）"),
    ("UNVERIFIED", "未確認", "原典精査または照合が未完了（必ず原典・指定権者で確認）"),
    ("NOT_COMPARABLE", "比較不能", "制度構造・規定形式上、横並び比較の対象外または該当規定なし"),
    ("NOT_INGESTED", "未収載", "該当する報酬告示・留意事項等の正本データが未収載"),
)

REVISION_FILTER_ORDER: tuple[str, ...] = (
    "all",
    "current",
    "unverified",
    "transition",
    "upcoming",
    "past",
    "note",
)

DEV_ID_LEAK_RE = re.compile(
    r"\b(?:mhlw-|fee\.dayservice\.|fee-guidance\.dayservice\.|notice\.dayservice\.|rouki25\.)"
)

VERIFICATION_STATUS_LABELS: dict[str, str] = {
    "KNOWN_AFTER_TEXT": "改正後本文確認済",
    "STRUCTURAL_EVENT_CONFIRMED": "構成・改正事実確認済",
    "SOURCE_SCOPE_CONFIRMED": "資料収載範囲確認済",
}

OPERATION_LABELS: dict[str, str] = {
    "insert": "新設",
    "insert_multiple": "複数項目新設",
    "insert_fragment": "一部追記",
    "replace": "改定・置換",
    "replace_fragment": "一部改正",
    "replace_multiple_fragments": "複数箇所改正",
    "replace_or_insert_fragment": "改正・追記",
    "append_fragments": "留意事項追記",
    "modify": "取扱変更",
    "renumber": "項番繰下げ・再編",
    "split_and_relocate_fragment": "項目分離・再編",
    "temporary_transition": "経過措置（期間限定）",
    "delete_expired_transition_fragment": "経過措置終了に伴う整理",
    "unchanged_in_comparison": "改正対象外の確認",
    "document_scope_observation": "資料収載範囲の確認",
}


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
                link_item("./compare/index.html#service-diff-compare", "サービス別の制度要件 横並び比較", "compare/index.html"),
                link_item("./compare/index.html#staffing-compare", "39サービス別 手引・基準索引一覧", "compare/index.html"),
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
            "運営基準・運営指導",
            "義務化項目・減算・運営基準の確認",
            [
                link_item("./guide/safety-compliance/index.html", "BCP・虐待防止・身体拘束・感染症", "guide/safety-compliance/index.html"),
                link_item("./compare/index.html#ops-guides", "運営指導・加算減算横断一覧", "compare/index.html"),
                link_item("./handbook/dayservice/operations.html", "運営基準の例（通所介護）", "handbook/dayservice/operations.html"),
            ],
        ),
        (
            "日々の介護業務",
            "事故対応・身体拘束・感染症・記録・家族対応・研修",
            [
                link_item("./frontline/index.html", "日々の介護業務から探す（現場ハブ・6分野）", "frontline/index.html"),
                link_item("./frontline/index.html#cat-incident", "事故・緊急時対応／身体拘束・虐待防止", "frontline/index.html"),
                link_item("./frontline/index.html#cat-records", "介護記録・計画書／利用者・家族対応", "frontline/index.html"),
                link_item("./databases/search/qa.html", "国Q&amp;A検索（3,714件）"),
            ],
        ),
        (
            "指定・届出",
            "開設手続き・変更届・資料の読み方",
            [
                link_item("./opening-guide/index.html", "開設・指定申請ガイド", "opening-guide/index.html"),
                link_item("./handbook/dayservice/notifications.html", "変更届・指定更新の例（通所介護）", "handbook/dayservice/notifications.html"),
                link_item("./start/index.html", "資料の見方・確認手順", "start/index.html"),
            ],
        ),
        (
            "制度改正",
            "現行性判定・令和8年改定・最新Q&amp;A",
            [
                link_item("./revisions/index.html", "制度改正・現行性一覧（通所介護・26件）", "revisions/index.html"),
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
        '<p class="work-purpose-lead">人員配置・勤務表、介護報酬・請求、運営基準・運営指導、日々の介護業務、指定・届出、制度改正の6領域から必要な基準・解説へ直接移動できます。</p>'
        '<ul class="work-purpose-grid">' + "".join(cards) + '</ul>'
        '</section>'
    )


def _resolve_dim_link(sid: str, target_spec: str, out: Path) -> tuple[str, str]:
    if not target_spec:
        return "", ""
    if target_spec == "fees:index":
        if (out / "fees/index.html").is_file():
            return "../fees/index.html", "通所介護の報酬DBを見る"
        if (out / "handbook" / sid / "additions.html").is_file():
            return f"../handbook/{sid}/additions.html", "加算章を見る"
        return "", ""
    if target_spec.startswith("handbook:"):
        slug = target_spec.split(":", 1)[1]
        if (out / "handbook" / sid / f"{slug}.html").is_file():
            slug_labels = {
                "staffing": "人員基準章を見る",
                "equipment": "設備基準章を見る",
                "records": "記録・情報管理章を見る",
                "additions": "加算章を見る",
                "operations": "運営基準章を見る",
            }
            return f"../handbook/{sid}/{slug}.html", slug_labels.get(slug, "該当章を見る")
    elif target_spec.startswith("guide:"):
        gslug = target_spec.split(":", 1)[1]
        if (out / "guide" / gslug / "index.html").is_file():
            return f"../guide/{gslug}/index.html", "横断ガイドを見る"
    return "", ""


def _state_badge_html(display_state: str, display_label: str) -> str:
    cls = COMPARE_STATE_BADGE_CLASSES.get(display_state, "cmp-badge-unverified")
    label = display_label or display_state
    return f'<span class="cmp-badge {cls}" data-verify-state="{html.escape(display_state, quote=True)}">{html.escape(label)}</span>'


def _load_revision_lookups() -> tuple[dict[str, dict], dict[str, dict], dict[str, dict]]:
    sources_map: dict[str, dict] = {}
    sources_path = ROOT / "data/sources.json"
    if sources_path.is_file():
        raw_sources = json.loads(sources_path.read_text(encoding="utf-8"))
        if isinstance(raw_sources, list):
            for s in raw_sources:
                if isinstance(s, dict) and isinstance(s.get("id"), str):
                    sources_map[s["id"]] = s

    chain_map: dict[str, dict] = {}
    for rel in SOURCE_CHAIN_FILES:
        p = ROOT / rel
        if not p.is_file():
            continue
        raw_chain = json.loads(p.read_text(encoding="utf-8"))
        if isinstance(raw_chain, list):
            for item in raw_chain:
                if isinstance(item, dict) and isinstance(item.get("source_id"), str):
                    chain_map[item["source_id"]] = item

    skeleton_map: dict[str, dict] = {}
    for rel in SKELETON_FILES:
        p = ROOT / rel
        if not p.is_file():
            continue
        raw_skel = json.loads(p.read_text(encoding="utf-8"))
        if isinstance(raw_skel, list):
            for item in raw_skel:
                if isinstance(item, dict) and isinstance(item.get("id"), str):
                    skeleton_map[item["id"]] = item

    return sources_map, chain_map, skeleton_map


def _build_revisions_page(out: Path) -> tuple[Path, dict]:
    sources_map, chain_map, skeleton_map = _load_revision_lookups()
    metadata_doc = load_currentness_metadata(ROOT)
    meta_by_id = metadata_doc.get("events", {}) if isinstance(metadata_doc.get("events"), dict) else {}
    as_of_date = get_jst_today_iso()

    events: list[dict] = []
    group_counts: dict[str, int] = {k: 0 for k in REVISION_FILTER_ORDER}
    checked_dates: list[str] = []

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
            eid = str(item.get("id", "")).strip()
            meta = meta_by_id.get(eid)
            classification = classify_revision_provision(item, meta, as_of_date)
            client_payload = build_client_row_payload(item, meta)

            eff_from = str(item.get("effective_from", "")).strip()
            eff_to = str(item.get("effective_to", "")).strip()
            summary_text = str(item.get("summary", "")).strip()
            source_id = str(item.get("source_id", "")).strip()
            operation = str(item.get("operation", "")).strip()
            verification_raw = str(item.get("verification_status", "")).strip()

            source_info = sources_map.get(source_id)
            if not source_info:
                raise RuntimeError(f"Unresolved amendment source_id: {source_id}")
            source_title = str(source_info.get("title", "")).strip()
            source_url = str(source_info.get("url", "")).strip()

            chain_info = chain_map.get(source_id, {})
            issued_period = str(chain_info.get("issued_period", "")).strip() or "公式資料にて確認"

            raw_tids: list[str] = []
            if isinstance(item.get("target_node_id"), str) and item["target_node_id"]:
                raw_tids.append(item["target_node_id"])
            if isinstance(item.get("target_ids"), list):
                for t in item["target_ids"]:
                    if isinstance(t, str) and t and t not in raw_tids:
                        raw_tids.append(t)

            target_headings: list[str] = []
            service_scopes: list[str] = []
            for tid in raw_tids:
                skel = skeleton_map.get(tid)
                if not skel:
                    raise RuntimeError(f"Unresolved amendment target id: {tid}")
                t_title = str(skel.get("title", "")).strip()
                if t_title and t_title not in target_headings:
                    target_headings.append(t_title)
                s_scope = str(skel.get("service_scope", "")).strip()
                if s_scope and s_scope not in service_scopes:
                    service_scopes.append(s_scope)

            if len(target_headings) > 3:
                requirements_display = "・".join(target_headings[:3]) + f"（ほか{len(target_headings) - 3}項目）"
            else:
                requirements_display = "・".join(target_headings) if target_headings else "通所介護の関連項目"

            op_label = OPERATION_LABELS.get(operation, "改正")
            lead_heading = target_headings[0] if target_headings else category_label
            event_title = f"{lead_heading}（{category_label}・{op_label}）"
            target_service = "・".join(service_scopes) if service_scopes else "通所介護"
            ver_label = VERIFICATION_STATUS_LABELS.get(verification_raw, "確認状況は原典参照")

            status_group = classification["status_group"]
            group_counts["all"] += 1
            if status_group in group_counts:
                group_counts[status_group] += 1
            if classification["checked_at"]:
                checked_dates.append(classification["checked_at"])

            events.append({
                "sort_date": eff_from,
                "sort_key": eid,
                "title": event_title,
                "effective_from": eff_from or "原典にて確認",
                "effective_to": eff_to,
                "issued_period": issued_period,
                "target_service": target_service,
                "requirements": requirements_display,
                "summary": summary_text,
                "source_title": source_title,
                "source_url": source_url,
                "verification_label": ver_label,
                "classification": classification,
                "client_payload": client_payload,
            })

    events.sort(key=lambda e: (e["sort_date"], e["sort_key"]), reverse=True)

    revision_rows: list[str] = []
    for ev in events:
        cls_info = ev["classification"]
        status_group = cls_info["status_group"]
        provision_status = cls_info["provision_status"]
        provision_label = cls_info["provision_status_label"]
        event_timing = cls_info["event_timing"]
        timing_label = cls_info["event_timing_label"]
        transition_text = cls_info["transition_text"]

        payload_json = json.dumps(ev["client_payload"], ensure_ascii=False, separators=(",", ":"))
        eff_end_html = (
            f'<br><span class="rev-meta-sub">適用終了日：{html.escape(ev["effective_to"])}</span>'
            if ev["effective_to"] else ""
        )
        if ev["source_url"].startswith(("https://", "http://")):
            src_html = (
                f'<a href="{html.escape(ev["source_url"], quote=True)}" target="_blank" rel="noopener noreferrer">'
                f'{html.escape(ev["source_title"])}</a>'
            )
        else:
            src_html = html.escape(ev["source_title"])

        revision_rows.append(
            f'<tr data-rev-status="{html.escape(status_group, quote=True)}" '
            f'data-rev-provision-status="{html.escape(provision_status, quote=True)}" '
            f'data-rev-timing="{html.escape(event_timing, quote=True)}" '
            f'data-rev-payload="{html.escape(payload_json, quote=True)}">'
            f'<td>'
            f'<div class="rev-badge-row">'
            f'<span class="rev-timing-badge rev-timing-{html.escape(event_timing, quote=True)}">{html.escape(timing_label)}</span> '
            f'<span class="rev-badge rev-badge-{html.escape(status_group, quote=True)} rev-status-{html.escape(provision_status, quote=True)}">{html.escape(provision_label)}</span>'
            f'</div>'
            f'<div class="rev-title">{html.escape(ev["title"])}</div>'
            f'</td>'
            f'<td><strong>適用開始：</strong>{html.escape(ev["effective_from"])}{eff_end_html}'
            f'<br><span class="rev-meta-sub">発出時期：{html.escape(ev["issued_period"])}</span></td>'
            f'<td><strong>{html.escape(ev["target_service"])}</strong>'
            f'<div class="rev-req-list">{html.escape(ev["requirements"])}</div></td>'
            f'<td><p class="rev-summary">{html.escape(ev["summary"])}</p>'
            f'<p class="rev-transition"><strong>経過措置：</strong><span class="rev-transition-value">{html.escape(transition_text)}</span></p></td>'
            f'<td><div class="rev-source">{src_html}</div>'
            f'<span class="rev-ver-badge">{html.escape(ev["verification_label"])}</span></td>'
            f'</tr>'
        )

    revisions_tbody_html = "".join(revision_rows)
    # Fail-closed guard: ensure zero raw developer IDs leaked into the public revisions table
    if DEV_ID_LEAK_RE.search(revisions_tbody_html):
        raise RuntimeError("Raw developer ID leaked into public revisions table")

    latest_checked = max(checked_dates) if checked_dates else None
    oldest_checked = min(checked_dates) if checked_dates else None
    if oldest_checked and latest_checked:
        checked_range = f"{oldest_checked}〜{latest_checked}" if oldest_checked != latest_checked else latest_checked
    else:
        checked_range = "未記録"

    stale_banner_text = ""
    if oldest_checked:
        y1, m1, d1 = (int(x) for x in oldest_checked.split("-"))
        y2, m2, d2 = (int(x) for x in as_of_date.split("-"))
        days_old = (datetime.date(y2, m2, d2) - datetime.date(y1, m1, d1)).days
        if days_old > STALE_WARNING_DAYS:
            stale_banner_text = (
                f"注意：現行性データの確認日（{checked_range}）から最大{days_old}日経過しています"
                f"（判定基準日：{as_of_date}）。最新の告示・通知は厚生労働省原典でご確認ください。"
            )
    else:
        stale_banner_text = "現行性の最終確認日が未記録です。最新の厚労省告示・通知・介護保険最新情報を原典でご確認ください。"

    filter_buttons_html = "".join(
        f'<button type="button" class="rev-filter-btn" data-rev-filter="{html.escape(key, quote=True)}" '
        f'aria-pressed="{"true" if key == "all" else "false"}">'
        f'{html.escape(STATUS_GROUP_LABELS.get(key, key))}（{group_counts[key]}件）</button>'
        for key in REVISION_FILTER_ORDER
    )

    revisions_css = (
        "<style>"
        ".rev-coverage-notice{border:1px solid #d9be82;border-left:4px solid #b45309;background:#fffbeb;color:#3b2504;padding:11px 14px;border-radius:0 3px 3px 0;margin:12px 0;font-size:.92rem;line-height:1.65}"
        ".rev-meta-bar{display:flex;flex-wrap:wrap;gap:8px 20px;margin:10px 0 12px;padding:10px 14px;border:1px solid #cfdcd4;border-radius:3px;background:#f7faf8;font-size:.88rem;color:#23312b}"
        ".rev-stale-banner{border:1px solid #d99b95;border-left:4px solid #a61c14;background:#fbeae8;color:#63120d;padding:10px 14px;border-radius:0 3px 3px 0;margin:10px 0 12px;font-size:.9rem;font-weight:600;line-height:1.6}"
        ".rev-stale-banner[hidden]{display:none}"
        ".rev-filter-bar{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}"
        ".rev-filter-btn{min-height:36px;padding:6px 12px;border:1px solid #8ea69a;border-radius:3px;background:#fbfdfc;color:#16263a;font-size:.86rem;font-weight:600;cursor:pointer}"
        ".rev-filter-btn:hover{background:#eaf2ed;border-color:#2b6754}"
        ".rev-filter-btn[aria-pressed='true']{background:#16263a;border-color:#16263a;color:#fff}"
        ".cmp-status-bar{font-size:.86rem;color:#40554a;margin:6px 0 10px;min-height:1.4em}"
        ".rev-badge-row{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:4px}"
        ".rev-timing-badge,.rev-badge,.rev-ver-badge{display:inline-block;font-size:.75rem;font-weight:700;padding:2px 7px;border-radius:2px;line-height:1.35;letter-spacing:.02em}"
        ".rev-timing-enacted_past{background:#eef3f0;color:#23312b;border:1px solid #bfd0c6}"
        ".rev-timing-scheduled_future{background:#e3eef9;color:#143e73;border:1px solid #96b7db}"
        ".rev-timing-timing_unknown{background:#fff4db;color:#6c4507;border:1px solid #d9be82}"
        ".rev-badge-current{background:#e2f0e8;color:#1b4d38;border:1px solid #9ec2ae}"
        ".rev-badge-unverified{background:#fff4db;color:#6c4507;border:1px solid #d9be82}"
        ".rev-badge-transition{background:#e9e4f8;color:#3d2478;border:1px solid #bdaee8}"
        ".rev-badge-upcoming{background:#e3eef9;color:#143e73;border:1px solid #96b7db}"
        ".rev-badge-past{background:#f1f4f2;color:#3d4d45;border:1px solid #c3d1c9}"
        ".rev-badge-note{background:#f3f6f8;color:#354759;border:1px solid #c4d1dc}"
        ".rev-title{font-weight:700;color:#16263a;margin-top:3px;line-height:1.45}"
        ".rev-meta-sub{font-size:.82rem;color:#4a5d53}"
        ".rev-req-list{font-size:.85rem;color:#35473e;margin-top:4px;line-height:1.5}"
        ".rev-summary{margin:0 0 6px;line-height:1.6}"
        ".rev-transition{margin:0;font-size:.84rem;color:#40554a}"
        ".rev-source{margin-bottom:6px;line-height:1.5}"
        ".rev-ver-badge{background:#eef3f0;color:#2f443a;border:1px solid #c3d1c9}"
        "</style>"
    )

    revisions_filter_js = (
        '<script>(function(){'
        'var revBtns=Array.from(document.querySelectorAll(".rev-filter-btn[data-rev-filter]"));'
        'var revRows=Array.from(document.querySelectorAll("#revisions-tbody tr[data-rev-status]"));'
        'var revStatus=document.getElementById("revisions-filter-status");'
        'revBtns.forEach(function(btn){btn.addEventListener("click",function(){'
        'var f=btn.dataset.revFilter||"all";var cnt=0;'
        'revRows.forEach(function(tr){var ok=(f==="all"||tr.dataset.revStatus===f);tr.hidden=!ok;if(ok)cnt++;});'
        'revBtns.forEach(function(b){b.setAttribute("aria-pressed",b===btn?"true":"false");});'
        'var asOfEl=document.getElementById("revisions-as-of-date");'
        'var asOfText=asOfEl&&asOfEl.textContent?("（判定基準日："+asOfEl.textContent+"）"):"";'
        'if(revStatus)revStatus.textContent=cnt+"件の改正イベントを表示中"+asOfText+"。";'
        '});});'
        '})();</script>'
    )

    client_js_safe = render_client_currentness_js().replace("</", "<\\/")
    client_currentness_script = f"<script>{client_js_safe}</script>"

    stale_hidden_attr = "" if stale_banner_text else " hidden"
    body = (
        revisions_css
        + '<article class="handbook-page">'
        '<p><a href="../index.html">← 介護のきまり事典トップへ戻る</a> / '
        '<a href="../compare/index.html">サービス間比較ハブを見る</a></p>'
        '<h1>制度改正・通知改正の現行性一覧</h1>'
        '<p class="home-intro">改正イベントの「施行時期（施行済・施行予定）」と「規定の現行性（現行有効・現行性未確認・経過措置・終了/置換等）」を分離して表示します。ページ閲覧時の日本時間（JST）日付で現行性・経過措置・確認日経過を自動再評価します。</p>'
        '<section id="revisions">'
        f'<div class="rev-coverage-notice" role="note"><strong>収載範囲の明記：</strong>現在この一覧に収録している改正イベントは通所介護（{len(events)}件）のみであり、介護保険制度全体の改正を網羅していません。他サービスの改正・最新の厚生労働省告示・通知・介護保険最新情報および自治体の案内は、必ず原典・指定権者でご確認ください。</div>'
        '<div class="rev-meta-bar">'
        f'<span>判定基準日（JST）：<strong id="revisions-as-of-date">{html.escape(as_of_date)}</strong></span>'
        f'<span>データ確認日：<strong id="revisions-checked-at">{html.escape(checked_range)}</strong></span>'
        '<span>判定方針：日付計算のみで「現行有効（確認済）」へ自動昇格させません</span>'
        '</div>'
        f'<div id="revisions-stale-banner" class="rev-stale-banner" role="alert"{stale_hidden_attr}>{html.escape(stale_banner_text)}</div>'
        '<p class="meta">※「施行時期（施行済／施行予定）」「規定の現行性（確認済／未確認／経過措置／置換・廃止・終了／確認記録）」「発出時期（公式資料の公表時期）」は別軸で記載しています。</p>'
        '<div class="rev-filter-bar" role="group" aria-label="規定の現行性区分で絞り込む">'
        + filter_buttons_html
        + '</div>'
        f'<p id="revisions-filter-status" class="cmp-status-bar" role="status" aria-live="polite">{group_counts["all"]}件の改正イベントを表示中（判定基準日：{html.escape(as_of_date)}）。</p>'
        '<div class="compare-table-wrap"><table class="compare-table">'
        f'<caption>通所介護に関する制度改正・通知改正イベント一覧（{len(events)}件）</caption>'
        '<thead><tr>'
        '<th scope="col">施行時期・規定の現行性・改正内容</th>'
        '<th scope="col">適用開始日・発出時期</th>'
        '<th scope="col">対象サービス・改正された要件</th>'
        '<th scope="col">事業者が確認すべき事項・経過措置</th>'
        '<th scope="col">公式資料名・確認状態</th>'
        '</tr></thead>'
        '<tbody id="revisions-tbody">' + revisions_tbody_html + '</tbody></table></div>'
        '</section>'
        '</article>'
        + client_currentness_script
        + revisions_filter_js
    )

    revisions_dir = out / "revisions"
    revisions_dir.mkdir(parents=True, exist_ok=True)
    revisions_path = revisions_dir / "index.html"
    revisions_path.write_text(
        handbook.pilot.html_page(
            "制度改正・通知改正の現行性一覧",
            body,
            "../styles.css",
            description="通所介護に関する制度改正・通知改正26件について、施行時期と規定の現行性を分離し、閲覧日基準で自動再評価する一覧ページ。",
        ),
        encoding="utf-8",
    )
    summary = {
        "total": len(events),
        "as_of_date": as_of_date,
        "checked_range": checked_range,
        "group_counts": group_counts,
    }
    return revisions_path, summary


def _build_compare_page(out: Path, with_information: bool, revision_summary: dict | None = None) -> Path:
    if not COMPARE_GENERATED_PATH.is_file():
        raise RuntimeError(f"Missing canonical comparison dataset: {COMPARE_GENERATED_PATH}")
    compare_gen = json.loads(COMPARE_GENERATED_PATH.read_text(encoding="utf-8"))

    raw_dimensions = sorted(
        (d for d in compare_gen.get("dimensions", []) if isinstance(d, dict) and d.get("key")),
        key=lambda d: int(d.get("order", 999)),
    )
    dimensions: list[tuple[str, str]] = [
        (str(d["key"]), str(d.get("label") or d["key"]))
        for d in raw_dimensions
    ]
    presets = [
        (str(p["service_a"]), str(p["service_b"]), str(p["label"]))
        for p in compare_gen.get("presets", [])
        if isinstance(p, dict) and p.get("service_a") and p.get("service_b")
    ]
    display_state_labels: dict[str, str] = {
        str(k): str(v)
        for k, v in (compare_gen.get("display_state_labels") or {}).items()
    }
    default_pair = compare_gen.get("default_pair") or {}
    default_a = str(default_pair.get("service_a") or "dayservice")
    default_b = str(default_pair.get("service_b") or "community-dayservice")

    # --- Section 1: Substantive Side-by-Side Service Comparison (Canonical Generated JSON Only) ---
    compare_dataset: dict[str, dict] = {}
    for sid, svc_obj in (compare_gen.get("services") or {}).items():
        if not isinstance(svc_obj, dict):
            continue
        label = str(svc_obj.get("label") or sid)
        svc_href = f"../services/{sid}/index.html" if (out / "services" / sid / "index.html").is_file() else ""
        dims_out: dict[str, dict] = {}
        raw_dims = svc_obj.get("dimensions") or {}
        for dim_key, _dim_label in dimensions:
            cell = raw_dims.get(dim_key) or {}
            vstatus = cell.get("verification_status") or {}
            state_code = str(vstatus.get("display_state") or "UNVERIFIED")
            state_label = str(vstatus.get("display_label") or display_state_labels.get(state_code, state_code))
            href, link_label = _resolve_dim_link(sid, str(cell.get("link_target") or ""), out)
            citations = [
                str(b.get("citation")).strip()
                for b in (cell.get("legal_basis") or [])
                if isinstance(b, dict) and isinstance(b.get("citation"), str) and b.get("citation").strip()
            ]
            cond_raw = str(cell.get("applicability_conditions") or "").strip()
            if cond_raw.startswith(f"{sid} "):
                cond_raw = f"{label} " + cond_raw[len(sid) + 1:]
            dims_out[dim_key] = {
                "state": state_code,
                "stateLabel": state_label,
                "text": str(cell.get("summary") or ""),
                "citations": citations,
                "conditions": cond_raw,
                "exceptions": str(cell.get("exceptions") or "").strip(),
                "notComparableReason": str(cell.get("not_comparable_reason") or "").strip(),
                "effectiveFrom": str(cell.get("effective_from") or "").strip(),
                "effectiveTo": str(cell.get("effective_to") or "").strip(),
                "lastVerifiedAt": str(cell.get("last_verified_at") or "").strip(),
                "href": href,
                "linkLabel": link_label,
            }
        compare_dataset[sid] = {
            "id": sid,
            "label": label,
            "href": svc_href,
            "sourceBasis": str(svc_obj.get("source_basis") or ""),
            "dims": dims_out,
        }

    if default_a not in compare_dataset or default_b not in compare_dataset:
        sids = list(compare_dataset.keys())
        default_a, default_b = sids[0], sids[1]
    svc_a_data = compare_dataset[default_a]
    svc_b_data = compare_dataset[default_b]

    def _render_compare_cell(cell: dict) -> str:
        badge = _state_badge_html(cell["state"], cell["stateLabel"])
        link_part = (
            f' <a class="cmp-cell-link" href="{html.escape(cell["href"], quote=True)}">{html.escape(cell["linkLabel"])}</a>'
            if cell["href"] and cell["linkLabel"] else ""
        )
        citations_text = " ／ ".join(cell["citations"]) if cell["citations"] else "原典にて確認"
        cond_text = cell["conditions"] or "対象サービスの基準省令・通知を確認"
        exc_parts = []
        if cell["exceptions"]:
            exc_parts.append(cell["exceptions"])
        if cell["notComparableReason"]:
            exc_parts.append(cell["notComparableReason"])
        exc_text = " / ".join(exc_parts) if exc_parts else "特例・兼務条件は原典にて確認"
        eff_from = cell["effectiveFrom"] or "原典にて確認"
        eff_to = cell["effectiveTo"] or "終了日規定なし（現行継続または原典確認）"
        verified_at = cell["lastVerifiedAt"] or "未記録（自動生成・原典要確認）"
        detail_link_dd = (
            f'<a href="{html.escape(cell["href"], quote=True)}">{html.escape(cell["linkLabel"])}</a>'
            if cell["href"] and cell["linkLabel"] else "各サービス手引を参照"
        )
        details_html = (
            '<details class="cmp-cell-details">'
            '<summary>根拠・適用条件・確認日</summary>'
            '<dl class="cmp-cell-meta">'
            f'<dt>根拠出典</dt><dd>{html.escape(citations_text)}</dd>'
            f'<dt>適用条件</dt><dd>{html.escape(cond_text)}</dd>'
            f'<dt>例外・留意</dt><dd>{html.escape(exc_text)}</dd>'
            f'<dt>適用開始 / 終了日</dt><dd>開始：{html.escape(eff_from)} ／ 終了：{html.escape(eff_to)}</dd>'
            f'<dt>最終確認日</dt><dd>{html.escape(verified_at)}</dd>'
            f'<dt>詳細手引</dt><dd>{detail_link_dd}</dd>'
            '</dl></details>'
        )
        return f'<div class="cmp-cell">{badge}<p>{html.escape(cell["text"])}{link_part}</p>{details_html}</div>'

    static_diff_rows = []
    for dim_key, dim_label in dimensions:
        ca = svc_a_data["dims"][dim_key]
        cb = svc_b_data["dims"][dim_key]
        is_same = (ca["state"] == cb["state"] and ca["text"] == cb["text"])
        same_attr = ' data-same="true"' if is_same else ' data-same="false"'
        static_diff_rows.append(
            f'<tr data-dim="{html.escape(dim_key, quote=True)}"{same_attr}>'
            f'<th scope="row">{html.escape(dim_label)}</th>'
            f'<td>{_render_compare_cell(ca)}</td>'
            f'<td>{_render_compare_cell(cb)}</td>'
            f'</tr>'
        )

    preset_buttons_html = "".join(
        f'<button type="button" class="cmp-preset-btn{" is-active" if (pa == default_a and pb == default_b) else ""}" '
        f'data-preset-a="{html.escape(pa, quote=True)}" data-preset-b="{html.escape(pb, quote=True)}" '
        f'aria-pressed="{"true" if (pa == default_a and pb == default_b) else "false"}">{html.escape(plabel)}</button>'
        for pa, pb, plabel in presets
        if pa in compare_dataset and pb in compare_dataset
    )

    select_options_a = "".join(
        f'<option value="{html.escape(sid, quote=True)}"{" selected" if sid == default_a else ""}>'
        f'{html.escape(item["label"])}</option>'
        for sid, item in compare_dataset.items()
    )
    select_options_b = "".join(
        f'<option value="{html.escape(sid, quote=True)}"{" selected" if sid == default_b else ""}>'
        f'{html.escape(item["label"])}</option>'
        for sid, item in compare_dataset.items()
    )

    # --- Section 2: 39-Service Index Table (From Canonical Generated JSON) ---
    staffing_rows = []
    for entry in compare_gen.get("service_index_summaries", []):
        if not isinstance(entry, dict):
            continue
        sid = str(entry.get("service_id") or "")
        label = html.escape(str(entry.get("label") or sid))
        group_label = html.escape(str(entry.get("group_label") or ""))
        svc_index = out / "services" / sid / "index.html"
        service_cell = (
            f'<a href="../services/{html.escape(sid, quote=True)}/index.html">{label}</a>'
            if svc_index.is_file() else label
        )
        vstatus = entry.get("verification_status") or {}
        idx_state = str(vstatus.get("display_state") or "NOT_INGESTED")
        idx_label = str(vstatus.get("display_label") or display_state_labels.get(idx_state, idx_state))
        roles_summary = (
            f'{_state_badge_html(idx_state, idx_label)} '
            f'{html.escape(str(entry.get("roles_summary") or "個別手引の人員基準・原典省令を参照"))}'
        )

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

    # --- Section 3: Cross-Service Guides ---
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

    # --- Section 4 (#revisions anchor compatibility): Summary + Link to standalone /revisions/index.html ---
    rev_total = int((revision_summary or {}).get("total") or 0)
    rev_checked = str((revision_summary or {}).get("checked_range") or "原典にて確認")
    rev_groups = (revision_summary or {}).get("group_counts") or {}
    rev_summary_chips = []
    for gkey in ("current", "unverified", "transition", "upcoming", "past", "note"):
        cnt = int(rev_groups.get(gkey, 0))
        if cnt > 0 or gkey in ("current", "unverified", "past"):
            rev_summary_chips.append(
                f'<li><strong>{html.escape(STATUS_GROUP_LABELS.get(gkey, gkey))}：</strong>{cnt}件</li>'
            )

    legend_items_html = "".join(
        f'<li>{_state_badge_html(code, display_state_labels.get(code, fallback))} '
        f'<span>{html.escape(desc)}</span></li>'
        for code, fallback, desc in COMPARE_STATE_LEGEND
    )

    compare_inline_css = (
        "<style>"
        ".cmp-presets{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 14px}"
        ".cmp-preset-btn{min-height:36px;padding:6px 12px;border:1px solid #8ea69a;border-radius:3px;background:#fbfdfc;color:#16263a;font-size:.86rem;font-weight:600;cursor:pointer}"
        ".cmp-preset-btn:hover{background:#eaf2ed;border-color:#2b6754}"
        ".cmp-preset-btn[aria-pressed='true']{background:#16263a;border-color:#16263a;color:#fff}"
        ".cmp-controls{display:flex;flex-wrap:wrap;align-items:end;gap:10px 14px;margin:12px 0 14px;padding:12px 14px;border:1px solid #cfdcd4;border-radius:3px;background:#f7faf8}"
        ".cmp-controls label{display:grid;gap:4px;font-size:.84rem;font-weight:650;color:#23312b}"
        ".cmp-controls select{min-height:38px;padding:6px 10px;border:1px solid #6e8477;border-radius:3px;background:#fff;color:#16263a;font:inherit;font-size:.9rem}"
        ".cmp-diff-toggle{display:inline-flex!important;align-items:center;gap:6px;min-height:38px;padding:4px 6px;cursor:pointer}"
        ".cmp-copy-btn{min-height:38px;padding:6px 14px;border:1px solid #16263a;border-radius:3px;background:#16263a;color:#fff;font-size:.86rem;font-weight:600;cursor:pointer}"
        ".cmp-copy-btn:hover{background:#233a56}"
        ".cmp-status-bar{font-size:.86rem;color:#40554a;margin:6px 0 10px;min-height:1.4em}"
        ".cmp-legend-box{margin:10px 0 14px;padding:10px 14px;border:1px solid #cfdcd4;border-radius:3px;background:#f7faf8;font-size:.84rem;color:#23312b}"
        ".cmp-legend-title{margin:0 0 6px;font-weight:700;color:#16263a}"
        ".cmp-legend-list{list-style:none;margin:0;padding:0;display:grid;gap:4px}"
        ".cmp-legend-list li{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px;line-height:1.5}"
        ".cmp-badge{display:inline-block;font-size:.75rem;font-weight:700;padding:2px 7px;border-radius:2px;line-height:1.35;letter-spacing:.02em;margin-bottom:4px;white-space:nowrap}"
        ".cmp-badge-human{background:#d8f3dc;color:#0f4c29;border:1px solid #6bbf8a}"
        ".cmp-badge-currentness{background:#e2f0e8;color:#1b4d38;border:1px solid #9ec2ae}"
        ".cmp-badge-machine{background:#e3eef9;color:#143e73;border:1px solid #96b7db}"
        ".cmp-badge-unverified{background:#fff4db;color:#6c4507;border:1px solid #d9be82}"
        ".cmp-badge-not-comparable{background:#f1f4f2;color:#3d4d45;border:1px solid #c3d1c9}"
        ".cmp-badge-not-ingested{background:#fbeae8;color:#7a1c14;border:1px solid #d99b95}"
        ".cmp-cell p{margin:2px 0 0;line-height:1.6}"
        ".cmp-cell-link{display:inline-block;margin-left:4px;font-weight:600;white-space:nowrap}"
        ".cmp-cell-details{margin-top:6px;font-size:.82rem;color:#35473e}"
        ".cmp-cell-details summary{cursor:pointer;font-weight:600;color:#174c92}"
        ".cmp-cell-meta{margin:6px 0 0;padding:8px 10px;border:1px solid #d7e2dc;border-radius:2px;background:#fbfdfc;display:grid;gap:3px}"
        ".cmp-cell-meta dt{font-weight:700;color:#16263a;margin-top:4px}"
        ".cmp-cell-meta dt:first-child{margin-top:0}"
        ".cmp-cell-meta dd{margin:0;line-height:1.5}"
        ".cmp-basis-row{font-size:.82rem;color:#40554a;margin:4px 0 10px}"
        ".rev-handoff-box{margin:12px 0;padding:14px 16px;border:1px solid #9ec2ae;border-left:4px solid #1f4d3b;border-radius:0 3px 3px 0;background:#f4f8f6}"
        ".rev-handoff-stats{display:flex;flex-wrap:wrap;gap:6px 16px;list-style:none;margin:8px 0 12px;padding:0;font-size:.88rem;color:#23312b}"
        ".rev-handoff-cta{display:inline-flex;align-items:center;min-height:40px;padding:6px 14px;border:1px solid #16263a;border-radius:3px;background:#16263a;color:#fff!important;font-weight:700;text-decoration:none!important}"
        ".rev-handoff-cta:hover{background:#233a56}"
        "@media screen and (max-width:640px){.cmp-controls{flex-direction:column;align-items:stretch}.cmp-copy-btn{width:100%}}"
        "</style>"
    )

    compare_payload = json.dumps(
        {
            "dimensions": [{"key": k, "label": lbl} for k, lbl in dimensions],
            "services": compare_dataset,
            "defaultA": default_a,
            "defaultB": default_b,
            "stateLabels": display_state_labels,
        },
        ensure_ascii=False,
    ).replace("</", "<\\/")

    if DEV_ID_LEAK_RE.search(compare_payload):
        raise RuntimeError("Raw developer ID leaked into public compare payload")

    compare_script = (
        f'<script id="kaigo-compare-data" type="application/json">{compare_payload}</script>'
        '<script>(function(){'
        'var dataEl=document.getElementById("kaigo-compare-data");'
        'if(!dataEl)return;'
        'var payload=JSON.parse(dataEl.textContent||"{}");'
        'var dims=payload.dimensions||[];'
        'var svcs=payload.services||{};'
        'var stateLabels=payload.stateLabels||{};'
        'var selA=document.getElementById("compare-svc-a");'
        'var selB=document.getElementById("compare-svc-b");'
        'var diffBox=document.getElementById("compare-diff-only");'
        'var copyBtn=document.getElementById("compare-copy-url");'
        'var statusEl=document.getElementById("compare-status");'
        'var headA=document.getElementById("compare-col-a");'
        'var headB=document.getElementById("compare-col-b");'
        'var basisEl=document.getElementById("compare-basis");'
        'var tbody=document.getElementById("compare-diff-tbody");'
        'var presetBtns=Array.from(document.querySelectorAll(".cmp-preset-btn"));'
        'var badgeCls={'
        '"HUMAN_VERIFIED":"cmp-badge-human",'
        '"CURRENTNESS_VERIFIED":"cmp-badge-currentness",'
        '"MACHINE_VERIFIED":"cmp-badge-machine",'
        '"UNVERIFIED":"cmp-badge-unverified",'
        '"NOT_COMPARABLE":"cmp-badge-not-comparable",'
        '"NOT_INGESTED":"cmp-badge-not-ingested"'
        '};'
        'function esc(s){return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}'
        'function badge(st,lbl){'
        'var cls=badgeCls[st]||"cmp-badge-unverified";'
        'var txt=lbl||stateLabels[st]||st;'
        'return "<span class=\\"cmp-badge "+cls+"\\" data-verify-state=\\""+esc(st)+"\\">"+esc(txt)+"</span>";'
        '}'
        'function cellHtml(c){'
        'var lnk=(c.href&&c.linkLabel)?" <a class=\\"cmp-cell-link\\" href=\\""+esc(c.href)+"\\">"+esc(c.linkLabel)+"</a>":"";'
        'var cites=(c.citations&&c.citations.length)?c.citations.join(" ／ "):"原典にて確認";'
        'var cond=c.conditions||"対象サービスの基準省令・通知を確認";'
        'var excArr=[];if(c.exceptions)excArr.push(c.exceptions);if(c.notComparableReason)excArr.push(c.notComparableReason);'
        'var exc=excArr.length?excArr.join(" / "):"特例・兼務条件は原典にて確認";'
        'var effFrom=c.effectiveFrom||"原典にて確認";'
        'var effTo=c.effectiveTo||"終了日規定なし（現行継続または原典確認）";'
        'var verAt=c.lastVerifiedAt||"未記録（自動生成・原典要確認）";'
        'var detLnk=(c.href&&c.linkLabel)?"<a href=\\""+esc(c.href)+"\\">"+esc(c.linkLabel)+"</a>":"各サービス手引を参照";'
        'var det="<details class=\\"cmp-cell-details\\"><summary>根拠・適用条件・確認日</summary><dl class=\\"cmp-cell-meta\\">"'
        '+"<dt>根拠出典</dt><dd>"+esc(cites)+"</dd>"'
        '+"<dt>適用条件</dt><dd>"+esc(cond)+"</dd>"'
        '+"<dt>例外・留意</dt><dd>"+esc(exc)+"</dd>"'
        '+"<dt>適用開始 / 終了日</dt><dd>開始："+esc(effFrom)+" ／ 終了："+esc(effTo)+"</dd>"'
        '+"<dt>最終確認日</dt><dd>"+esc(verAt)+"</dd>"'
        '+"<dt>詳細手引</dt><dd>"+detLnk+"</dd>"'
        '+"</dl></details>";'
        'return "<div class=\\"cmp-cell\\">"+badge(c.state,c.stateLabel)+"<p>"+esc(c.text)+lnk+"</p>"+det+"</div>";'
        '}'
        'function syncUrl(a,b,diff){'
        'try{var u=new URL(location.href);u.searchParams.set("a",a);u.searchParams.set("b",b);'
        'if(diff)u.searchParams.set("diff","1");else u.searchParams.delete("diff");'
        'history.replaceState(null,"",u.toString());}catch(e){}'
        '}'
        'function render(){'
        'if(!selA||!selB||!tbody)return;'
        'var a=svcs[selA.value]?selA.value:payload.defaultA;'
        'var b=svcs[selB.value]?selB.value:payload.defaultB;'
        'var diff=!!(diffBox&&diffBox.checked);'
        'var sa=svcs[a],sb=svcs[b];'
        'if(headA)headA.innerHTML=sa.href?"<a href=\\""+esc(sa.href)+"\\">"+esc(sa.label)+"</a>":esc(sa.label);'
        'if(headB)headB.innerHTML=sb.href?"<a href=\\""+esc(sb.href)+"\\">"+esc(sb.label)+"</a>":esc(sb.label);'
        'if(basisEl)basisEl.textContent="参照データ："+sa.label+"（"+sa.sourceBasis+"） ／ "+sb.label+"（"+sb.sourceBasis+"）";'
        'var rows=[];var shown=0;'
        'dims.forEach(function(d){'
        'var ca=sa.dims[d.key],cb=sb.dims[d.key];'
        'var same=(ca.state===cb.state&&ca.text===cb.text);'
        'if(diff&&same)return;'
        'shown++;'
        'rows.push("<tr data-dim=\\""+esc(d.key)+"\\" data-same=\\""+(same?"true":"false")+"\\"><th scope=\\"row\\">"+esc(d.label)+"</th><td>"+cellHtml(ca)+"</td><td>"+cellHtml(cb)+"</td></tr>");'
        '});'
        'if(!rows.length){rows.push("<tr><td colspan=\\"3\\">選択した2サービス間で異なる要件はありません（「異なる要件のみ表示」を解除すると全"+dims.length+"項目を表示します）。</td></tr>");}'
        'tbody.innerHTML=rows.join("");'
        'presetBtns.forEach(function(btn){'
        'var on=(btn.dataset.presetA===a&&btn.dataset.presetB===b);'
        'btn.setAttribute("aria-pressed",on?"true":"false");'
        'btn.classList.toggle("is-active",on);'
        '});'
        'if(statusEl){statusEl.textContent=sa.label+" と "+sb.label+" を比較中（"+shown+"/"+dims.length+"項目を表示"+(diff?"・差異のみ":"")+"）。";}'
        'syncUrl(a,b,diff);'
        '}'
        'try{var p=new URLSearchParams(location.search);'
        'var qa=p.get("a"),qb=p.get("b"),qd=p.get("diff");'
        'if(qa&&svcs[qa]&&selA)selA.value=qa;'
        'if(qb&&svcs[qb]&&selB)selB.value=qb;'
        'if(qd==="1"&&diffBox)diffBox.checked=true;'
        '}catch(e){}'
        'if(selA)selA.addEventListener("change",render);'
        'if(selB)selB.addEventListener("change",render);'
        'if(diffBox)diffBox.addEventListener("change",render);'
        'presetBtns.forEach(function(btn){btn.addEventListener("click",function(){'
        'if(selA)selA.value=btn.dataset.presetA;if(selB)selB.value=btn.dataset.presetB;render();});});'
        'if(copyBtn){copyBtn.addEventListener("click",async function(){'
        'render();'
        'var url=location.href;'
        'try{'
        'if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(url);}'
        'else{var ta=document.createElement("textarea");ta.value=url;ta.setAttribute("readonly","");ta.style.position="fixed";ta.style.top="-10000px";document.body.appendChild(ta);ta.select();document.execCommand("copy");ta.remove();}'
        'if(statusEl)statusEl.textContent="比較URLをコピーしました："+url;'
        '}catch(e){if(statusEl)statusEl.textContent="URLをコピーできませんでした。アドレスバーから共有してください。";}'
        '});}'
        'render();'
        '})();</script>'
    )

    svc_a_header = (
        f'<a href="{html.escape(svc_a_data["href"], quote=True)}">{html.escape(svc_a_data["label"])}</a>'
        if svc_a_data["href"] else html.escape(svc_a_data["label"])
    )
    svc_b_header = (
        f'<a href="{html.escape(svc_b_data["href"], quote=True)}">{html.escape(svc_b_data["label"])}</a>'
        if svc_b_data["href"] else html.escape(svc_b_data["label"])
    )

    body = (
        compare_inline_css
        + '<article class="handbook-page">'
        '<p><a href="../index.html">← 介護のきまり事典トップへ戻る</a></p>'
        '<h1>法人本部・管理者向け サービス間比較ハブ</h1>'
        '<p class="home-intro">正本データから自動生成したサービス間の制度要件横並び比較（17サービス・11項目）、全39サービスの手引・基準索引一覧、および加算・減算・運営指導の横断ガイドを確認できます。制度改正一覧は独立ページ（<a href="../revisions/index.html">制度改正・現行性一覧</a>）へ分離しています。</p>'
        '<nav class="handbook-inline-links" aria-label="ページ内目次">'
        '<a href="#service-diff-compare">1. 制度要件 横並び比較（17サービス）</a>'
        '<a href="#staffing-compare">2. 39サービス別 手引・基準索引一覧</a>'
        '<a href="#ops-guides">3. 加算・減算・運営指導の横断ガイド</a>'
        '<a href="#revisions">4. 制度改正・現行性一覧（専用ページ案内）</a>'
        '</nav>'
        '<section id="service-diff-compare">'
        '<h2>1. 制度要件 横並び比較（正本データ照合対象）</h2>'
        '<p class="meta">本表は正本コーパスと検証レジストリから自動生成した比較データのみを根拠に11項目を横並び比較します。各セルの「根拠・適用条件・確認日」を開くと、根拠法令・通知名、適用条件・例外、適用期間、最終確認日、詳細手引へ到達できます。</p>'
        '<div class="cmp-legend-box" role="note" aria-label="6区分の確認状態と根拠の凡例">'
        '<p class="cmp-legend-title">確認状態の6区分（機械照合・現行性確認・人手確認を混同せず区別表示しています）</p>'
        f'<ul class="cmp-legend-list">{legend_items_html}</ul>'
        '</div>'
        '<div class="cmp-presets" role="group" aria-label="代表的な比較プリセット">' + preset_buttons_html + '</div>'
        '<div class="cmp-controls">'
        '<label for="compare-svc-a">比較サービスA<select id="compare-svc-a">' + select_options_a + '</select></label>'
        '<label for="compare-svc-b">比較サービスB<select id="compare-svc-b">' + select_options_b + '</select></label>'
        '<label class="cmp-diff-toggle" for="compare-diff-only"><input id="compare-diff-only" type="checkbox">異なる要件のみ表示</label>'
        '<button type="button" id="compare-copy-url" class="cmp-copy-btn">比較URLをコピー</button>'
        '</div>'
        f'<p id="compare-status" class="cmp-status-bar" role="status" aria-live="polite">{html.escape(svc_a_data["label"])} と {html.escape(svc_b_data["label"])} を比較中（{len(dimensions)}/{len(dimensions)}項目を表示）。</p>'
        f'<p id="compare-basis" class="cmp-basis-row">参照データ：{html.escape(svc_a_data["label"])}（{html.escape(svc_a_data["sourceBasis"])}） ／ {html.escape(svc_b_data["label"])}（{html.escape(svc_b_data["sourceBasis"])}）</p>'
        '<noscript><p class="meta">※JavaScript無効時は代表ペア（通所介護 vs 地域密着型通所介護）の全11項目を表示しています。</p></noscript>'
        '<div class="compare-table-wrap"><table class="compare-table">'
        '<caption>正本データ照合対象のサービス間 制度要件11項目比較</caption>'
        f'<thead><tr><th scope="col">比較項目</th><th scope="col" id="compare-col-a">{svc_a_header}</th><th scope="col" id="compare-col-b">{svc_b_header}</th></tr></thead>'
        '<tbody id="compare-diff-tbody">' + "".join(static_diff_rows) + '</tbody></table></div>'
        '</section>'
        '<section id="staffing-compare">'
        '<h2>2. 39サービス別 手引・基準索引一覧</h2>'
        '<p class="meta">※こちらは全39サービスの各手引・章への索引一覧です（上の制度要件横並び比較とは分離しています）。未審査・隔離対象データは掲載せず、正本データ照合済みのサービスのみ確認状態と職種要約を表示しています。実際の配置基準・兼務可否・自治体条例は必ず各サービス手引の原典および指定権者にご確認ください。</p>'
        '<div class="compare-table-wrap"><table class="compare-table">'
        '<caption>全39サービスの人員基準・運営基準・加算減算 手引索引一覧</caption>'
        '<thead><tr><th scope="col">サービス名</th><th scope="col">区分</th><th scope="col">確認状態・配置職種の要点</th><th scope="col">人員基準</th><th scope="col">運営基準</th><th scope="col">加算・減算</th></tr></thead>'
        '<tbody>' + "".join(staffing_rows) + '</tbody></table></div>'
        '</section>'
        '<section id="ops-guides">'
        '<h2>3. 加算・減算・運営指導の横断ガイド一覧</h2>'
        + ('<nav class="home-actions" aria-label="横断ガイド一覧"><ul>' + "".join(guide_items) + '</ul></nav>' if guide_items else '')
        + '<h3>運営指導チェックリストの使い方</h3>'
        '<p>各サービス手引の章末にある確認チェックリストは、チェック状態が端末のブラウザに自動保存されます。'
        'また、各章の「A4で印刷 / PDF保存」ボタンからA4形式で印刷・PDF出力できるため、運営指導前の自己点検の補助として活用できます（公式な監査記録として認証されたものではありません）。</p>'
        '</section>'
        '<section id="revisions">'
        '<h2>4. 制度改正・通知改正の現行性一覧</h2>'
        '<div class="rev-handoff-box">'
        f'<p>制度改正・通知改正の一覧（通所介護・全{rev_total}件／データ確認日：{html.escape(rev_checked)}）は、閲覧日（JST）基準での自動現行性判定と絞り込み機能を備えた独立ページで提供しています。</p>'
        + (f'<ul class="rev-handoff-stats">{"".join(rev_summary_chips)}</ul>' if rev_summary_chips else '')
        + '<p><a class="rev-handoff-cta" href="../revisions/index.html">制度改正・現行性一覧ページ（全'
        + str(rev_total)
        + '件）を開く →</a></p>'
        '</div>'
        '</section>'
        '</article>'
        + compare_script
    )
    compare_dir = out / "compare"
    compare_dir.mkdir(parents=True, exist_ok=True)
    compare_path = compare_dir / "index.html"
    compare_path.write_text(
        handbook.pilot.html_page(
            "法人本部・管理者向け サービス間比較ハブ",
            body,
            "../styles.css",
            description="正本データから自動生成したサービス間の制度要件横並び比較（6区分確認状態・根拠出典付き）、全39サービスの手引索引一覧、加算・減算・運営指導の横断ガイド。",
        ),
        encoding="utf-8",
    )
    return compare_path


def _build_frontline_page(out: Path, with_information: bool) -> Path:
    def _opt_link(rel: str, label: str, query: str = "") -> str:
        if not (out / rel).is_file():
            return ""
        href = f"../{rel}{query}"
        return f'<li><a href="{html.escape(href, quote=True)}">{html.escape(label)}</a></li>'

    categories = [
        (
            "cat-incident",
            "1. 事故・緊急時対応",
            "事故発生時の対応・事故報告・連絡・記録",
            [
                _opt_link("guide/safety-compliance/index.html", "BCP・虐待防止・身体拘束・感染症（横断ガイド）"),
                _opt_link("guide/end-of-life-medical/index.html", "看取り・急変・協力医療機関の連携ガイド"),
                _opt_link("handbook/dayservice/incident-and-infection.html", "通所介護：事故・感染症対応（第8章）"),
                _opt_link("handbook/homevisit/incident-and-infection.html", "訪問介護：事故・感染症対応（第8章）"),
                _opt_link("handbook/dayservice/business-continuity.html", "通所介護：業務継続計画・非常災害（第9章）"),
                _opt_link("databases/search/qa.html", "国Q&Aで「緊急時」を検索（74件規模）", "?q=%E7%B7%8A%E6%80%A5%E6%99%82"),
                _opt_link("databases/search/qa.html", "国Q&Aで「事故」を検索", "?q=%E4%BA%8B%E6%95%85"),
            ],
            "自治体ルール注意：事故報告書の様式・報告対象範囲・提出期限（例：発生後○日以内等）は指定権者・保険者である自治体ごとに異なります。必ず所管自治体の要領を確認してください。また、ヒヤリハット・転倒・誤嚥の現場手順は国Q&A件数が少ないため、基準省令の枠組みと法人マニュアルを併用してください。",
        ),
        (
            "cat-restraint",
            "2. 身体拘束・虐待防止",
            "原則と例外（切迫性・非代替性・一時性）・必要な記録・委員会・研修",
            [
                _opt_link("guide/safety-compliance/index.html", "身体拘束廃止・高齢者虐待防止の義務措置と減算ガイド"),
                _opt_link("handbook/dayservice/safeguarding.html", "通所介護：権利擁護・虐待防止・身体拘束（第7章）"),
                _opt_link("handbook/homevisit/safeguarding.html", "訪問介護：権利擁護・虐待防止・身体拘束（第7章）"),
                _opt_link("handbook/elderly-welfare-facility/safeguarding.html", "特養：権利擁護・身体拘束廃止（第7章）"),
                _opt_link("handbook/dayservice/deductions.html", "未実施減算の確認（通所介護・減算章）"),
                _opt_link("databases/search/qa.html", "国Q&Aで「身体拘束」を検索", "?q=%E8%BA%AB%E4%BD%93%E6%8B%98%E6%9D%9F"),
                _opt_link("databases/search/qa.html", "国Q&Aで「虐待」を検索", "?q=%E8%99%90%E5%BE%85"),
            ],
            "薄層領域の明記：カスタマーハラスメント・職場ハラスメント対策は本サイトの国Q&Aコーパスに該当件数が0件です。ハラスメント対策は基準省令の運営基準（勤務体制の確保等）および厚生労働省マニュアルで確認してください。",
        ),
        (
            "cat-infection",
            "3. 感染症・衛生管理",
            "感染症対策・委員会・指針・研修・訓練・BCP",
            [
                _opt_link("guide/safety-compliance/index.html", "感染症対策・BCP・減算・厚労省公式マニュアルPDF一覧"),
                _opt_link("handbook/dayservice/incident-and-infection.html", "通所介護：衛生管理・感染症対策（第8章）"),
                _opt_link("handbook/dayservice/business-continuity.html", "通所介護：業務継続計画（BCP）（第9章）"),
                _opt_link("handbook/dayservice/equipment.html", "通所介護：設備・衛生関連基準（第4章）"),
                _opt_link("databases/search/qa.html", "国Q&Aで「感染症」を検索", "?q=%E6%84%9F%E6%9F%93%E7%97%87"),
                _opt_link("databases/search/qa.html", "国Q&Aで「BCP」を検索", "?q=BCP"),
            ],
            "薄層領域の明記：食中毒・インフルエンザ等の個別Q&Aは件数が限られており、具体的な手洗い・PPE着脱等の衛生手順は法令コーパス外です。横断ガイドから厚生労働省の公式感染対策マニュアルPDFを参照してください。",
        ),
        (
            "cat-records",
            "4. 介護記録・計画書",
            "計画書の作成・説明・同意・交付・記録の保存期間・電磁的記録",
            [
                _opt_link("guide/care-management/index.html", "居宅介護支援・ケアプラン・モニタリングガイド"),
                _opt_link("guide/life-productivity/index.html", "LIFE提出・Barthel Index評価・生産性向上ガイド"),
                _opt_link("handbook/dayservice/records.html", "通所介護：記録・情報管理（第6章）"),
                _opt_link("handbook/homevisit/records.html", "訪問介護：記録・情報管理（第6章）"),
                _opt_link("handbook/dayservice/operations.html", "通所介護：計画作成・運営基準（第5章）"),
                _opt_link("databases/search/qa.html", "国Q&Aで「計画書」を検索", "?q=%E8%A8%88%E7%94%BB%E6%9B%B8"),
                _opt_link("databases/search/qa.html", "国Q&Aで「記録」を検索", "?q=%E8%A8%98%E9%8C%B2"),
                _opt_link("databases/search/qa.html", "国Q&Aで「電磁的」を検索", "?q=%E9%9B%BB%E7%A3%81%E7%9A%84"),
            ],
            "自治体ルール注意：国の基準省令では介護記録・計画書等の保存期間は「完結の日から2年間」ですが、多くの自治体条例では5年間と定められています。必ず所管自治体の条例を確認してください。電磁的記録の運用細則も自治体案内を確認してください。",
        ),
        (
            "cat-family",
            "5. 利用者・家族への対応",
            "重要事項説明・同意・苦情処理・秘密保持・個人情報保護",
            [
                _opt_link("guide/care-management/index.html", "ケアマネジメント・利用者説明・連携ガイド"),
                _opt_link("guide/end-of-life-medical/index.html", "看取り・ACP・家族への説明と同意ガイド"),
                _opt_link("handbook/dayservice/operations.html", "通所介護：重要事項説明・苦情処理・秘密保持（第5章）"),
                _opt_link("handbook/homevisit/operations.html", "訪問介護：重要事項説明・苦情処理・秘密保持（第5章）"),
                _opt_link("handbook/dayservice/safeguarding.html", "通所介護：権利擁護・利用者対応（第7章）"),
                _opt_link("databases/search/qa.html", "国Q&Aで「同意」を検索", "?q=%E5%90%8C%E6%84%8F"),
                _opt_link("databases/search/qa.html", "国Q&Aで「重要事項」を検索", "?q=%E9%87%8D%E8%A6%81%E4%BA%8B%E9%A0%85"),
            ],
            "薄層領域の明記：苦情処理（国Q&A 1件）や秘密保持・個人情報保護（国Q&A 1〜13件）はQ&Aの収録件数がごく少ない領域です。Q&Aだけで判断せず、各サービス手引の「運営基準」「権利擁護」章に掲載された基準省令本文を確認してください。",
        ),
        (
            "cat-training",
            "6. 職員の資格・研修",
            "配置職種の資格要件・法定研修・認知症介護基礎研修・キャリアパス",
            [
                _opt_link("guide/dementia-oral-nutrition/index.html", "認知症介護基礎研修・認知症関連加算ガイド"),
                _opt_link("guide/shogu-kaizen/index.html", "処遇改善加算・キャリアパス要件・研修計画ガイド"),
                _opt_link("guide/safety-compliance/index.html", "法定研修（虐待防止・身体拘束・感染症・BCP）の整理"),
                _opt_link("compare/index.html#service-diff-compare", "サービス別の資格要件・研修 横並び比較"),
                _opt_link("handbook/dayservice/staffing.html", "通所介護：職種別資格要件（第3章）"),
                _opt_link("handbook/homevisit/staffing.html", "訪問介護：訪問介護員・サ責の資格要件（第3章）"),
                _opt_link("databases/search/qa.html", "国Q&Aで「認知症介護基礎研修」を検索", "?q=%E8%AA%8D%E7%9F%A5%E7%97%87%E4%BB%8B%E8%AD%B7%E5%9F%BA%E7%A4%8E%E7%A0%94%E4%BF%AE"),
                _opt_link("databases/search/qa.html", "国Q&Aで「研修」を検索", "?q=%E7%A0%94%E4%BF%AE"),
            ],
            "薄層領域・自治体ルール注意：初任者研修・実務者研修の個別Q&Aは件数が限定的であり、無資格者向け法定研修の年間スケジュールや旧資格の読み替え・経過措置はサービス種別と指定権者ごとに確認が必要です。",
        ),
    ]

    nav_links = []
    cards_html = []
    for cid, title, subtitle, links, caution in categories:
        active = "".join(lnk for lnk in links if lnk)
        nav_links.append(f'<a href="#{cid}">{html.escape(title)}</a>')
        cards_html.append(
            f'<section id="{cid}" class="frontline-card">'
            f'<h2>{html.escape(title)}</h2>'
            f'<p class="frontline-sub">{html.escape(subtitle)}</p>'
            f'<ul class="frontline-links">{active}</ul>'
            f'<p class="frontline-caution">{html.escape(caution)}</p>'
            f'</section>'
        )

    quick_services = (
        ("dayservice", "通所介護"),
        ("homevisit", "訪問介護"),
        ("elderly-welfare-facility", "特別養護老人ホーム（特養）"),
        ("elderly-health-facility", "介護老人保健施設（老健）"),
        ("dementia-group-home", "認知症対応型共同生活介護（GH）"),
        ("small-scale-multifunctional", "小規模多機能型居宅介護"),
    )
    quick_rows = []
    for sid, slabel in quick_services:
        def _svc_ch(slug: str, text: str) -> str:
            if (out / "handbook" / sid / f"{slug}.html").is_file():
                return f'<a href="../handbook/{sid}/{slug}.html">{text}</a>'
            return "—"

        svc_link = (
            f'<a href="../services/{sid}/index.html">{html.escape(slabel)}</a>'
            if (out / "services" / sid / "index.html").is_file() else html.escape(slabel)
        )
        quick_rows.append(
            f'<tr><th scope="row">{svc_link}</th>'
            f'<td>{_svc_ch("incident-and-infection", "事故・感染症")}</td>'
            f'<td>{_svc_ch("safeguarding", "権利擁護・拘束")}</td>'
            f'<td>{_svc_ch("records", "記録・保存")}</td>'
            f'<td>{_svc_ch("operations", "運営・説明")}</td>'
            f'<td>{_svc_ch("staffing", "人員・資格")}</td></tr>'
        )

    frontline_css = (
        "<style>"
        ".frontline-grid{display:grid;grid-template-columns:1fr;gap:14px;margin:16px 0 24px}"
        "@media screen and (min-width:760px){.frontline-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}"
        ".frontline-card{padding:14px 16px;border:1px solid #cfdcd4;border-top:3px solid #2b6754;border-radius:3px;background:#fbfdfc}"
        ".frontline-card h2{margin:0 0 6px;padding:0;border:0;font-size:1.12rem;color:#16263a}"
        ".frontline-sub{margin:0 0 10px;font-size:.88rem;color:#40554a}"
        ".frontline-links{list-style:none;margin:0 0 12px;padding:0;display:grid;gap:4px}"
        ".frontline-links li{border-bottom:1px solid #e3ebe6;padding:2px 0}"
        ".frontline-links li:last-child{border-bottom:0}"
        ".frontline-links a{display:inline-flex;align-items:center;min-height:36px;color:#174c92;font-weight:600;text-decoration:underline;text-underline-offset:.16em}"
        ".frontline-caution{margin:0;padding:9px 11px;border-left:3px solid #b45309;background:#fffbeb;color:#3b2504;font-size:.84rem;line-height:1.6;border-radius:0 2px 2px 0}"
        "</style>"
    )

    body = (
        frontline_css
        + '<article class="handbook-page">'
        '<p><a href="../index.html">← 介護のきまり事典トップへ戻る</a></p>'
        '<h1>日々の介護業務から探す（現場職員向けハブ）</h1>'
        '<p class="home-intro">現場でよく確認が必要になる6つの業務テーマから、国の基準省令を整理した各サービス手引・横断ガイド・国Q&amp;Aへ直接移動できます。自治体条例で基準が上乗せされる項目や、国Q&amp;Aが少ない領域もあわせて明記しています。</p>'
        '<nav class="handbook-inline-links" aria-label="6つの業務カテゴリ">' + "".join(nav_links) + '</nav>'
        '<div class="frontline-grid">' + "".join(cards_html) + '</div>'
        '<section id="frontline-service-chapters">'
        '<h2>主要サービスの現場向け章クイックリンク</h2>'
        '<p class="meta">上記6カテゴリに対応する各サービス手引の該当章へ直接開けます。他サービスは<a href="../index.html">全39サービス一覧</a>から選択してください。</p>'
        '<div class="compare-table-wrap"><table class="compare-table">'
        '<caption>主要6サービスの現場実務関連章クイックリンク</caption>'
        '<thead><tr>'
        '<th scope="col">サービス名</th>'
        '<th scope="col">事故・感染症</th>'
        '<th scope="col">身体拘束・虐待</th>'
        '<th scope="col">記録・保存</th>'
        '<th scope="col">運営・説明・苦情</th>'
        '<th scope="col">資格・人員</th>'
        '</tr></thead>'
        '<tbody>' + "".join(quick_rows) + '</tbody></table></div>'
        '</section>'
        '</article>'
    )

    frontline_dir = out / "frontline"
    frontline_dir.mkdir(parents=True, exist_ok=True)
    frontline_path = frontline_dir / "index.html"
    frontline_path.write_text(
        handbook.pilot.html_page(
            "日々の介護業務から探す（現場職員向けハブ）",
            body,
            "../styles.css",
            description="事故・緊急時対応、身体拘束・虐待防止、感染症・衛生管理、介護記録・計画書、利用者・家族対応、職員の資格・研修の6分野から基準・ガイド・国Q&Aを探せる現場職員向けハブ。",
        ),
        encoding="utf-8",
    )
    return frontline_path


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
    if detail_dirs:
        (target / "favicon.svg").write_text(handbook.pilot.FAVICON_SVG + "\n", encoding="utf-8")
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
        revisions_page, revision_summary = _build_revisions_page(out)
        if not revisions_page.is_file() or revisions_page.is_symlink():
            raise RuntimeError("Missing or symbolic-link revisions page")
        if any(pattern.search(revisions_page.read_bytes()) for pattern in SECRET_PATTERNS):
            raise RuntimeError("Secret-like material in revisions page")
        scanned.append(revisions_page)
        compare_page = _build_compare_page(out, with_information=True, revision_summary=revision_summary)
        if not compare_page.is_file() or compare_page.is_symlink():
            raise RuntimeError("Missing or symbolic-link compare page")
        if any(pattern.search(compare_page.read_bytes()) for pattern in SECRET_PATTERNS):
            raise RuntimeError("Secret-like material in compare page")
        scanned.append(compare_page)
        frontline_page = _build_frontline_page(out, with_information=True)
        if not frontline_page.is_file() or frontline_page.is_symlink():
            raise RuntimeError("Missing or symbolic-link frontline page")
        if any(pattern.search(frontline_page.read_bytes()) for pattern in SECRET_PATTERNS):
            raise RuntimeError("Secret-like material in frontline page")
        scanned.append(frontline_page)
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
        db_index_items.append('<li><a href="../compare/index.html">法人本部・管理者向け サービス間比較ハブ</a><p>正本データ照合に基づくサービス間の制度要件横並び比較、全39サービス索引、横断ガイドを確認します。</p></li>')
        db_index_items.append('<li><a href="../revisions/index.html">制度改正・通知改正の現行性一覧</a><p>施行時期と規定の現行性を分離し、閲覧日（JST）基準で自動判定する改正一覧（通所介護・26件）を確認します。</p></li>')
        db_index_items.append('<li><a href="../frontline/index.html">日々の介護業務から探す（現場職員向けハブ）</a><p>事故・身体拘束・感染症・記録・家族対応・研修の6分野から基準・ガイド・国Q&amp;Aを探します。</p></li>')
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

    practical_support_html = (
        '<nav class="home-actions home-practical-hub" aria-labelledby="home-practical-tools">'
        '<h2 id="home-practical-tools" class="home-section-heading">実務支援機能</h2>'
        '<p class="home-guide-lead">サービス間の要件比較、制度改正の現行性確認、現場業務ハブ、および共通テーマの横断解説ガイド（6本）へ移動できます。</p>'
        '<ul>'
        '<li><a href="./compare/index.html">サービス間比較ハブ</a><p>17サービスの制度要件11項目横並び比較（6区分確認状態・根拠出典付き）と全39サービス索引</p></li>'
        '<li><a href="./revisions/index.html">制度改正・現行性一覧</a><p>施行時期と規定の現行性を分離し、閲覧日（JST）基準で自動判定（通所介護・26件）</p></li>'
        '<li><a href="./frontline/index.html">日々の介護業務ハブ</a><p>事故・身体拘束・感染症・記録・家族対応・研修の6分野から現場実務の基準を確認</p></li>'
        '</ul>'
        '<ul class="home-guide-hub">'
        '<li><a class="home-guide-card" href="./guide/shogu-kaizen/index.html"><span class="home-guide-tag">加算・処遇</span><strong class="home-guide-title">介護職員等処遇改善加算</strong><span class="home-guide-desc">区分・要件・届出・公式PDF・Q&amp;A</span><span class="home-guide-arrow" aria-hidden="true">解説を見る →</span></a></li>'
        '<li><a class="home-guide-card" href="./guide/safety-compliance/index.html"><span class="home-guide-tag">義務化・減算</span><strong class="home-guide-title">BCP・虐待防止・身体拘束・感染症</strong><span class="home-guide-desc">義務化項目・減算要件・公式マニュアルPDF</span><span class="home-guide-arrow" aria-hidden="true">解説を見る →</span></a></li>'
        '<li><a class="home-guide-card" href="./guide/life-productivity/index.html"><span class="home-guide-tag">LIFE・DX</span><strong class="home-guide-title">LIFE関連加算（ADL維持等加算等）・生産性向上</strong><span class="home-guide-desc">BI評価・提出頻度・国保中央会移管・公式PDF</span><span class="home-guide-arrow" aria-hidden="true">解説を見る →</span></a></li>'
        '<li><a class="home-guide-card" href="./guide/dementia-oral-nutrition/index.html"><span class="home-guide-tag">認知症・口腔栄養</span><strong class="home-guide-title">認知症関連加算・研修／口腔・栄養</strong><span class="home-guide-desc">基礎研修・チームケア・一体的取組・公式PDF</span><span class="home-guide-arrow" aria-hidden="true">解説を見る →</span></a></li>'
        '<li><a class="home-guide-card" href="./guide/end-of-life-medical/index.html"><span class="home-guide-tag">看取り・医療連携</span><strong class="home-guide-title">看取り介護・ターミナルケア・協力医療機関</strong><span class="home-guide-desc">令和6年義務化・連携会議見直し・配置医師対応</span><span class="home-guide-arrow" aria-hidden="true">解説を見る →</span></a></li>'
        '<li><a class="home-guide-card" href="./guide/care-management/index.html"><span class="home-guide-tag">ケアマネ</span><strong class="home-guide-title">居宅介護支援・ケアマネジメント</strong><span class="home-guide-desc">特定事業所加算・入退院連携・モニタリング</span><span class="home-guide-arrow" aria-hidden="true">解説を見る →</span></a></li>'
        '</ul></nav>'
        if with_information else ""
    )
    official_resources_items = [
        '<li><a href="./databases/search/index.html">制度DB横断検索</a><p>介護保険法・基準省令・通知・一単位単価・国Q&amp;Aをまとめて検索する</p></li>',
        '<li><a href="./databases/search/qa.html">国Q&amp;A検索</a><p>厚生労働省の介護保険最新情報・Q&amp;Aをサービスやキーワードで調べる</p></li>',
    ]
    if has_legislation:
        official_resources_items.append('<li><a href="./legislation/index.html">条文順リーダー</a><p>介護保険法・基準省令・通知・報酬基準を条文順に閲覧する</p></li>')
    if with_information:
        if (out / "fees/index.html").is_file():
            official_resources_items.append('<li><a href="./fees/index.html">通所介護の報酬DB</a><p>通所介護の基本報酬・加算・減算の算定項目と留意事項を確認する</p></li>')
        if (out / "sources/index.html").is_file():
            official_resources_items.append('<li><a href="./sources/index.html">出典と検証方針</a><p>収載している国の公式資料台帳と確認範囲を確認する</p></li>')
        if (out / "start/index.html").is_file():
            official_resources_items.append('<li><a href="./start/index.html">はじめての方へ</a><p>資料の見方・制度の全体像と実務での確認手順</p></li>')
    search_links = (
        practical_support_html
        + '<nav class="home-actions" aria-labelledby="home-resources">'
        '<h2 id="home-resources" class="home-section-heading">公式資料</h2>'
        '<ul>' + "".join(official_resources_items) + '</ul></nav>'
    )
    if '<!-- home-search -->' in text:
        text = text.replace('<!-- home-search -->', _build_home_search_form(), 1)
    if '<!-- work-purpose-hub -->' in text:
        text = text.replace('<!-- work-purpose-hub -->', _build_work_purpose_hub(out, with_information), 1)
    if text.count('<!-- search-links -->') == 1:
        text = text.replace('<!-- search-links -->', search_links)
    else:
        text = text.replace('</article>', search_links + '</article>')
    root_page.write_text(text, encoding="utf-8")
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
