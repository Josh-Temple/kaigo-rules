#!/usr/bin/env python3
"""Generate a *private*, non-deployable snapshot of prerendered handbooks.

Only the article from routes enumerated by the existing handbook manifest is
read. No preview route, raw data directory, or React hydration payload is
copied. This experiment is not a visual, legal, accessibility, or release pass.
"""
from __future__ import annotations

import json
import re
import shutil
import sys
import tempfile
from pathlib import Path
from urllib.parse import urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_github_pages_handbook_pilot as pilot

ROOT = Path(__file__).resolve().parents[1]
ID = re.compile(r"^[a-z0-9-]+$")

SERVICE_ALIASES: dict[str, str] = {
    "homevisit": "ホームヘルプ ヘルパー サ責 サービス提供責任者 訪問介護員",
    "homebath": "訪問入浴",
    "preventive-homebath": "予防訪問入浴",
    "homenursing": "訪看 訪問看護ステーション 看護師",
    "preventive-homenursing": "予防訪看",
    "homerehab": "訪リハ 訪問リハ",
    "preventive-homerehab": "予防訪リハ",
    "homecaremanagement": "居宅療養 医師 歯科医師 薬剤師 管理栄養士",
    "preventive-homecaremanagement": "予防居宅療養",
    "regular-round": "定期巡回 随時対応 24時間",
    "night-homevisit": "夜間訪問 夜間対応",
    "dayservice": "デイサービス 通所 デイ 生活相談員 機能訓練指導員",
    "dayrehab": "デイケア 通所リハ",
    "preventive-dayrehab": "予防デイケア 予防通所リハ",
    "community-dayservice": "地密デイ 地域密着型デイサービス 小規模型デイ",
    "dementia-dayservice": "認デイ 認知症デイサービス",
    "preventive-dementia-dayservice": "予防認デイ 予防認知症デイサービス",
    "shortstay-life": "ショートステイ 短期入所生活",
    "preventive-shortstay-life": "予防ショートステイ",
    "shortstay-medical": "医療ショート 短期入所療養",
    "preventive-shortstay-medical": "予防医療ショート",
    "specific-facility": "特定施設 有料老人ホーム サ高住 ケアハウス",
    "preventive-specific-facility": "予防特定施設",
    "dementia-group-home": "グループホーム グルホ GH 認知症グループホーム",
    "preventive-dementia-group-home": "予防グループホーム 予防グルホ",
    "community-specific-facility": "地密特定施設 地域密着型特定施設",
    "community-elderly-facility": "地密特養 地域密着型特養 地域密着型特別養護老人ホーム",
    "elderly-welfare-facility": "特養 特別養護老人ホーム",
    "elderly-health-facility": "老健 老人保健施設",
    "care-medical-institution": "介護医療院",
    "small-scale-multifunctional": "小多機 小規模多機能",
    "preventive-small-scale-multifunctional": "予防小多機 予防小規模多機能",
    "nursing-small-scale-multifunctional": "看多機 複合型サービス 看護小規模多機能",
    "welfare-equipment-rental": "福祉用具貸与 福祉用具レンタル 福祉用具専門相談員",
    "preventive-welfare-equipment-rental": "予防福祉用具貸与 予防福祉用具レンタル",
    "specific-welfare-equipment-sale": "特定福祉用具販売 福祉用具購入",
    "specific-preventive-welfare-equipment-sale": "予防特定福祉用具販売",
    "care-management": "ケアマネ ケアマネジャー 居宅 介護支援専門員 ケアプラン",
    "preventive-support": "予防ケアマネ 地域包括支援センター 包括 介護予防支援",
}

MY_SERVICES_ARIA_SYNC_SCRIPT = (
    '<script>(function(){'
    'var K="kaigo-pinned-services-v1";'
    'function readPinned(){try{var v=JSON.parse(localStorage.getItem(K)||"[]");'
    'return Array.isArray(v)?v.filter(function(x){return typeof x==="string";}):[];}catch(e){return [];}}'
    'function syncAria(){'
    'var pinned=readPinned();'
    'document.querySelectorAll(".service-pin-btn").forEach(function(btn){'
    'var sid=btn.dataset.serviceId||"";'
    'var on=pinned.indexOf(sid)>=0;'
    'btn.setAttribute("aria-pressed",on?"true":"false");'
    'btn.classList.toggle("is-pinned",on);'
    'btn.textContent=on?"★":"☆";'
    '});}'
    'document.addEventListener("DOMContentLoaded",function(){'
    'setTimeout(syncAria,0);'
    'document.addEventListener("click",function(ev){'
    'if(ev.target&&ev.target.closest&&ev.target.closest(".service-pin-btn,.my-service-unpin")){'
    'setTimeout(syncAria,0);}});'
    'window.addEventListener("storage",function(ev){if(!ev||ev.key===K)syncAria();});'
    '});'
    '})();</script>'
)


def build(root: Path = ROOT) -> dict:
    root = root.resolve()
    temp_root = Path(tempfile.gettempdir()).resolve()
    if temp_root == root or root in temp_root.parents:
        raise RuntimeError("Temporary output cannot be inside the source repository")
    source = root / ".next/server/app/handbook"
    master = root / "data/handbook.generated.json"
    if not master.is_file() or not source.is_dir():
        raise RuntimeError("Existing handbook manifest and Next.js rendered pages are required")
    data = json.loads(master.read_text(encoding="utf-8"))
    services = data.get("services")
    if not isinstance(services, list) or not services:
        raise RuntimeError("Missing handbook services")
    routes = {}
    for service in services:
        service_id = str(service.get("service_id", ""))
        chapters = service.get("chapters")
        if not ID.fullmatch(service_id) or service_id in routes or not isinstance(chapters, list) or not chapters:
            raise RuntimeError("Invalid or duplicate handbook service")
        slugs = []
        for chapter in chapters:
            slug = str(chapter.get("section_id", "")).replace("_", "-")
            if not ID.fullmatch(slug) or slug in slugs:
                raise RuntimeError("Invalid or duplicate handbook chapter")
            slugs.append(slug)
        routes[service_id] = set(slugs)
    out = Path(tempfile.mkdtemp(prefix="kaigo-handbook-private-", dir=temp_root))
    pages = []
    labels = {s['service_id']: str(s.get('label') or s['service_id']) for s in services}
    navigation = json.loads((root / 'data/public-service-navigation.json').read_text(encoding='utf-8'))
    groups = navigation['groups']
    group_ids = [g['id'] for g in groups]
    navigation_ids = [sid for group in groups for unit in group['units'] for sid in unit['service_ids']]
    if (not groups or any(not ID.fullmatch(group_id) for group_id in group_ids)
            or len(group_ids) != len(set(group_ids)) or len(navigation_ids) != len(set(navigation_ids))
            or set(navigation_ids) != set(routes)):
        raise RuntimeError('Service navigation must cover the handbook manifest exactly once')
    try:
        (out / "styles.css").write_text(pilot.STYLES + "\n", encoding="utf-8")
        (out / "favicon.svg").write_text(pilot.FAVICON_SVG + "\n", encoding="utf-8")
        (out / "print.js").write_text(pilot.PRINT_JS, encoding="utf-8")
        for service in services:
            service_id = service["service_id"]
            service_label = str(service.get("label") or service_id)
            chapter_links = []

            def rewrite(href: str) -> str | None:
                if not href or any(ord(c) < 32 or ord(c) == 127 for c in href):
                    return None
                parts = urlsplit(href)
                if parts.netloc and not parts.scheme:
                    return None
                if parts.path.startswith("/handbook-preview"):
                    raise RuntimeError("Preview route must not be linked from the pilot")
                suffix = ("?" + parts.query if parts.query else "") + ("#" + parts.fragment if parts.fragment else "")
                if parts.path.rstrip("/") == "/services":
                    return "../../index.html" + suffix
                match = re.fullmatch(r"/handbook/([a-z0-9-]+)/([a-z0-9-]+)/?", parts.path)
                if match:
                    sid, slug = match.groups()
                    if sid not in routes or slug not in routes[sid]:
                        raise RuntimeError("Handbook link is outside the generated manifest")
                    return f"../../handbook/{sid}/{slug}.html" + suffix
                match = re.fullmatch(r"/services/([a-z0-9-]+)/?", parts.path)
                if match and match.group(1) in routes:
                    return f"../../services/{match.group(1)}/index.html" + suffix
                return pilot.link_target(href)

            for chapter in service["chapters"]:
                slug = chapter["section_id"].replace("_", "-")
                title = str(chapter.get("title", ""))
                src = source / service_id / (slug + ".html")
                if not title or not src.is_file():
                    raise RuntimeError("A prerendered chapter is missing")
                parser = pilot.ArticleSanitizer(link_rewriter=rewrite)
                parser.feed(src.read_text(encoding="utf-8"))
                if not parser.finished or parser.article_depth != 0:
                    raise RuntimeError("A complete handbook article was not found")
                article = "".join(parser.chunks).replace(
                    '<p class="handbook-working-note">未確認の説明を含みます。条件・例外と確認状況を読み、判断前に国の原典を確認してください。条例・規則や届出様式は、事業所を所管する指定権者の案内で確認できます。</p>',
                    "",
                    1,
                )
                if pilot.html.escape(title, quote=False) not in article or "<script" in article or "__next" in article:
                    raise RuntimeError("Handbook content or sanitization mismatch")
                dest = out / "handbook" / service_id / (slug + ".html")
                dest.parent.mkdir(parents=True, exist_ok=True)
                description = f"{service_label}の{title}に関する手引。確認事項と関連する資料を掲載しています。"
                dest.write_text(
                    pilot.html_page(f"{service_label}：{title}", article, "../../styles.css", description=description),
                    encoding="utf-8",
                )
                pages.append({"service": service_id, "chapter": slug, "links": parser.link_count})
                chapter_links.append(
                    f'<li id="{pilot.escape(chapter["section_id"])}"><a href="../../handbook/{service_id}/{slug}.html">'
                    f'{pilot.escape(title)}</a></li>'
                )
            dest = out / "services" / service_id / "index.html"
            dest.parent.mkdir(parents=True, exist_ok=True)
            tasks = (("staffing", "職員の配置・兼務を確認する"), ("remuneration", "基本報酬を確認する"),
                     ("additions", "加算を調べる"), ("deductions", "減算を調べる"),
                     ("business-continuity", "業務継続計画（BCP）を確認する"),
                     ("notifications", "変更・届出を確認する"), ("national-qa", "国Q&Aを調べる"))
            task_links = "".join(
                f'<li><a href="../../handbook/{service_id}/{slug}.html">{label}</a></li>'
                for slug, label in tasks if slug in routes[service_id]
            )
            body = ('<article class="handbook-page"><p><a href="../../index.html">← サービス一覧に戻る</a></p><h1>' + pilot.escape(service_label) +
                    'の手引</h1>'
                    '<nav aria-label="業務から探す"><h2>業務から探す</h2><ul>' + task_links + '</ul></nav>'
                    '<nav class="chapter-list" aria-labelledby="chapter-list-heading"><h2 id="chapter-list-heading">章の目次</h2><ol>' + "".join(chapter_links) +
                    '</ol></nav></article>')
            dest.write_text(pilot.html_page(service_label, body, "../../styles.css"), encoding="utf-8")
        group_nav = ''.join(
            f'<li><a href="#service-group-{g["id"]}" data-group-id="{pilot.escape(g["id"])}">{pilot.escape(g["label"])}</a></li>'
            for g in groups
        )
        sections = []
        for group in groups:
            units = []
            for unit in group['units']:
                items_html = []
                for i, sid in enumerate(unit['service_ids']):
                    link = f'<a href="./services/{sid}/index.html">{pilot.escape(labels[sid])}</a>'
                    prefix = '<span class="preventive-label">介護予防：</span>' if i else ''
                    alias_attr = f' data-aliases="{pilot.escape(SERVICE_ALIASES[sid])}"' if sid in SERVICE_ALIASES else ''
                    items_html.append(
                        f'<div class="service-option" data-service-id="{pilot.escape(sid)}"{alias_attr}>'
                        f'<span class="service-option-main">{prefix}{link}</span></div>'
                    )
                units.append('<li>' + ''.join(items_html) + '</li>')
            sections.append(
                f'<section id="service-group-{group["id"]}" class="service-group" data-group-id="{pilot.escape(group["id"])}">'
                f'<h3>{pilot.escape(group["label"])}</h3>'
                f'<p>{pilot.escape(group["description"])}</p><ul>{"".join(units)}</ul></section>'
            )
        index = (
            '<article class="handbook-page">'
            '<header class="home-hero">'
            '<h1>介護のきまり事典</h1>'
            '<p class="home-intro">介護法人の本部・事務・請求担当者、事業所管理者、現場職員向けに、全39サービスの人員・運営基準、介護報酬、国の公式資料を整理した専門リファレンスです。</p>'
            '<!-- home-search -->'
            '</header>'
            '<!-- work-purpose-hub -->'
            '<section id="my-services" class="my-services" aria-label="マイサービス" hidden>'
            '<div class="my-services-head"><h2 class="my-services-title">マイサービス</h2>'
            '<span class="my-services-note">この端末に保存</span></div>'
            '<ul class="my-services-list"></ul></section>'
            '<h2 class="home-section-heading">サービス別（39サービス）</h2>'
            '<div class="service-filter"><label for="service-name">サービス名で絞り込む</label>'
            '<input id="service-name" type="search" placeholder="例：デイサービス、サ責、ケアマネ、特養、老健、グルホ、小多機、看多機">'
            '<button type="button" hidden>絞り込みを解除</button><p id="service-filter-status" role="status"></p>'
            '<noscript><p class="meta">※サービス名の絞り込みはJavaScript有効時に利用できます。</p></noscript></div>'
            '<p>名前が分からない場合は、種類から探せます。</p>'
            '<nav class="service-groups" aria-label="サービスの種類"><ul>' + group_nav + '</ul></nav>'
            + ''.join(sections) + '<!-- search-links -->' + MY_SERVICES_ARIA_SYNC_SCRIPT + '</article>'
        )
        (out / "index.html").write_text(
            pilot.html_page(
                "サービス別手引",
                index,
                "./styles.css",
                description="介護法人の本部・事務・請求担当者、事業所管理者、現場職員向けに、全39サービスの人員・運営基準、介護報酬、国の公式資料を整理した専門リファレンス。",
            ),
            encoding="utf-8",
        )
        files = [p for p in out.rglob("*") if p.is_file()]
        return {"directory": str(out), "services": len(services), "chapters": len(pages),
                "files": len(files), "bytes": sum(p.stat().st_size for p in files),
                "links": sum(x["links"] for x in pages), "pages": pages}
    except BaseException:
        shutil.rmtree(out, ignore_errors=True)
        raise


if __name__ == "__main__":
    result = build()
    print(json.dumps({key: value for key, value in result.items() if key != "pages"}, ensure_ascii=False))
