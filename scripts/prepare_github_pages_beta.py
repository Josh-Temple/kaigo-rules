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
NOTICE = ("試験公開版です。未確認の法令情報や旧サイトへのリンクが含まれます。"
          "制度の現行性・適用条件は必ず国の原典と指定権者に確認してください。")
NAV_TARGETS = (
    ("index.html", "サービス別手引"),
    ("databases/search/index.html", "制度DB検索"),
    ("databases/search/qa.html", "国Q&amp;A"),
    ("legislation/index.html", "条文順"),
    ("start/index.html", "はじめての方へ"),
)


def site_header(prefix: str, available: set[str] | None = None) -> str:
    home = prefix + "index.html"
    links = [
        f'<a href="{prefix}{target}">{label}</a>'
        for target, label in NAV_TARGETS
        if available is None or target in available
    ]
    nav_html = (
        '<nav class="site-nav" aria-label="主要メニュー">' + "".join(links) + "</nav>"
        if links else ""
    )
    return (
        '<header class="site-header"><div class="site-header-inner">'
        f'<a class="site-brand" href="{home}">' + BETA_LABEL + "</a>"
        + nav_html + "</div></header>"
        '<aside class="site-caution" role="note" aria-label="制度情報の利用上の注意">'
        "<p>" + NOTICE + "</p></aside>"
    )


BODY = re.compile(r"<body(?=[\s>])[^>]*>",re.I)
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
        content, n=BODY.subn(lambda m: m.group(0)+site_header(prefix, available_nav),content,count=1)
        if n!=1 or FALSE_PRIVATE in content:
            raise RuntimeError("Cannot visibly identify beta output: "+page.name)
        report = ('<footer class="site-footer"><a href="https://github.com/Josh-Temple/kaigo-rules/issues/new">内容の誤り・更新漏れを報告</a>（該当ページのURLをお知らせください。個人情報は記載しないでください。）</footer>')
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
