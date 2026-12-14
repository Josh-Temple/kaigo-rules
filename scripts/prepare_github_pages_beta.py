#!/usr/bin/env python3
"""Prepare a clearly labeled, noindex GitHub Pages public beta.

This does not certify any legal information or make the site a production release.
It intentionally retains the pilot's noindex safety markers.
"""
from __future__ import annotations
import re
import sys
import json
from pathlib import Path

FALSE_PRIVATE = "静的移行の検証版（一般公開していません）"
BETA_LABEL = "Kaigo Rules 試験公開版"
NOTICE = ("試験公開版です。最新の基準・ローカルルール・届出様式は、"
          "必ず国の原典および所管の指定権者・保険者（自治体）にご確認ください。")
NAV_TARGETS = (
    ("index.html", "サービス別手引"),
    ("databases/search/index.html", "制度DB検索"),
    ("databases/search/qa.html", "国Q&amp;A"),
    ("legislation/index.html", "条文順"),
    ("start/index.html", "はじめての方へ"),
)


FONT_SIZE_SCRIPT = (
    '<script>(function(){var k="kaigo-font-size-v1",r=document.documentElement;'
    'function apply(v){var lg=v==="large";if(lg)r.setAttribute("data-font-size","large");'
    'else r.removeAttribute("data-font-size");'
    'document.querySelectorAll("[data-font-size-btn]").forEach(function(b){'
    'var on=b.getAttribute("data-font-size-btn")===(lg?"large":"normal");'
    'b.setAttribute("aria-pressed",on?"true":"false");});}'
    'try{if(localStorage.getItem(k)==="large")r.setAttribute("data-font-size","large");}catch(e){}'
    'document.addEventListener("DOMContentLoaded",function(){'
    'apply(r.getAttribute("data-font-size")==="large"?"large":"normal");'
    'function act(ev){var b=ev.target&&ev.target.closest&&ev.target.closest("[data-font-size-btn]");'
    'if(!b)return;if(ev.type==="keydown"&&ev.key!=="Enter"&&ev.key!==" ")return;'
    'if(ev.type==="keydown")ev.preventDefault();var v=b.getAttribute("data-font-size-btn");'
    'apply(v);try{localStorage.setItem(k,v);}catch(e){}}'
    'document.addEventListener("click",act);document.addEventListener("keydown",act);});})();</script>'
)

FONT_SIZE_TOGGLE = (
    '<div class="font-size-toggle" role="group" aria-label="文字サイズ">'
    '<span class="font-size-toggle-label">文字</span>'
    '<span class="font-size-btn" role="button" tabindex="0" data-font-size-btn="normal" aria-pressed="true">標準</span>'
    '<span class="font-size-btn" role="button" tabindex="0" data-font-size-btn="large" aria-pressed="false">大</span>'
    '</div>'
)


def site_header(prefix: str, available: set[str] | None = None) -> str:
    home = prefix + "index.html"
    links = []
    for target, label in NAV_TARGETS:
        if available is not None and target not in available:
            continue
        if target == "databases/search/index.html":
            links.append(
                f'<a class="site-nav-search" href="{prefix}{target}">'
                '<span aria-hidden="true">&#x1F50D;</span> 制度DB検索</a>'
            )
        else:
            links.append(f'<a href="{prefix}{target}">{label}</a>')
    nav_html = (
        '<nav class="site-nav" aria-label="主要メニュー">' + "".join(links) + "</nav>"
        if links else ""
    )
    return (
        '<header class="site-header"><div class="site-header-inner">'
        f'<a class="site-brand" href="{home}">' + BETA_LABEL + "</a>"
        + nav_html + FONT_SIZE_TOGGLE + "</div></header>"
    )


BODY = re.compile(r"<body(?=[\s>])[^>]*>",re.I)
HEAD_END = re.compile(r"</head\s*>", re.I)
FALSE_PRIVATE_RE = re.compile(re.escape(FALSE_PRIVATE))

def prepare(root: Path) -> dict:
    if not root.is_dir() or root.is_symlink():
        raise RuntimeError("Invalid beta candidate path")
    files=list(root.rglob("*.html"))
    if len(files) < 9000:
        raise RuntimeError("Incomplete beta export")
    if any(p.is_symlink() for p in files):
        raise RuntimeError("Symlink in beta output")
    changed=0
    private_replaced=0
    noindex_count=0
    available_nav = {target for target, _ in NAV_TARGETS if (root / target).is_file()}
    for page in files:
        source=page.read_text(encoding="utf-8")
        if 'name="robots" content="noindex' not in source:
            raise RuntimeError("Beta page must remain noindex: "+page.name)
        noindex_count+=1
        content, n=FALSE_PRIVATE_RE.subn(BETA_LABEL,source)
        private_replaced+=n
        # The beta banner is written to every page, including ones with no
        # previous private-preview label.
        depth=len(page.relative_to(root).parts)-1
        prefix="../"*depth or "./"
        content = HEAD_END.sub(lambda m: FONT_SIZE_SCRIPT + m.group(0), content, count=1)
        content, n=BODY.subn(lambda m: m.group(0)+site_header(prefix, available_nav),content,count=1)
        if n!=1 or FALSE_PRIVATE in content:
            raise RuntimeError("Cannot visibly identify beta output: "+page.name)
        report = ('<footer class="site-footer"><p class="site-footer-caution">' + NOTICE + '</p><p><a href="https://github.com/Josh-Temple/kaigo-rules/issues/new">内容の誤り・更新漏れを報告</a>（該当ページのURLをお知らせください。個人情報は記載しないでください。）</p></footer>')
        content = re.sub(r"</body\s*>", lambda m: report + m.group(0), content, count=1, flags=re.I)
        if content!=source:
            page.write_text(content,encoding="utf-8")
            changed+=1
    return {"html_pages":len(files),"changed":changed,
            "private_labels_replaced":private_replaced,
            "noindex_retained":noindex_count}

if __name__=="__main__":
    if len(sys.argv)!=2:
        raise SystemExit("Usage: prepare_github_pages_beta.py OUTPUT_DIRECTORY")
    print(json.dumps(prepare(Path(sys.argv[1])),ensure_ascii=False))
