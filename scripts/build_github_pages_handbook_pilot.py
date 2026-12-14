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
PRINT_JS = r'''document.addEventListener("click",function(e){if(e.target.closest("[data-handbook-print]"))window.print()});
document.addEventListener("DOMContentLoaded", function () {
  const filter = document.querySelector(".service-filter");
  if (!filter) return;
  const input = filter.querySelector("input");
  const status = filter.querySelector("[role=status]");
  const nav = document.querySelector(".service-groups");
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
  function update() {
    const terms = normalize(input.value).split(/\s+/).filter(Boolean);
    let total = 0;
    for (const section of sections) {
      let count = 0;
      for (const item of section.querySelectorAll("li")) {
        let matches = 0;
        for (const option of item.querySelectorAll(".service-option")) {
          const name = option.querySelector("a").textContent.trim();
          const label = normalize(option.textContent + " " + (aliases[name] || ""));
          option.hidden = !terms.every(term => label.includes(term));
          if (!option.hidden) matches++;
        }
        item.hidden = matches === 0;
        count += matches;
      }
      section.hidden = count === 0;
      const groupLink = nav.querySelector('a[href="#' + section.id + '"]');
      groupLink.closest("li").hidden = section.hidden;
      total += count;
    }
    nav.hidden = total === 0;
    clear.hidden = !input.value;
    status.textContent = terms.length
      ? (total ? total + "件のサービスが見つかりました。" : "一致するサービスがありません。別の名前で検索するか、絞り込みを解除して種類から探してください。")
      : "";
  }
  clear.addEventListener("click", () => {
    input.value = "";
    update();
    input.focus();
  });
  input.addEventListener("input", update);
  update();
  filter.hidden = false;
});
document.addEventListener("DOMContentLoaded", function () {
  const boxes = Array.from(document.querySelectorAll('article.handbook-page input[type="checkbox"]'));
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
    const note = document.createElement("p");
    note.textContent = "チェック状態はこの端末のブラウザに保存されます。共有端末では使用後に消去してください。";
    const clear = document.createElement("button");
    clear.type = "button";
    clear.textContent = "この章のチェックを消去";
    clear.addEventListener("click", () => {
      boxes.forEach(box => { box.checked = false; });
      try { localStorage.removeItem(key); } catch { note.textContent = "保存状態を消去できませんでした。ブラウザのサイトデータを削除してください。"; }
    });
    const old = document.querySelector("article.handbook-page .handbook-checklist-storage-note");
    if (old) old.replaceWith(note, clear); else boxes[0].parentNode.before(note, clear);
  } catch { /* Keep the print and PDF instructions when browser storage is unavailable. */ }
});
'''
STYLES = """
*{box-sizing:border-box}html{scroll-behavior:smooth}body{font-family:system-ui,-apple-system,"Noto Sans JP",sans-serif;margin:0;line-height:1.75;color:#25332d;background:#f6f8f7}
main{max-width:1050px;margin:0 auto;padding:16px 18px 80px;background:#fff}
h1{font-size:clamp(1.5rem,4.5vw,2.1rem);line-height:1.35;margin-top:.5rem}h2{font-size:1.3rem;margin-top:2rem;line-height:1.4}h3{font-size:1.12rem;margin-top:1.4rem;line-height:1.45}
section,article,aside,blockquote{max-width:100%}p,li,td,th,dt,dd,code,pre{overflow-wrap:anywhere}pre{white-space:pre-wrap}a{color:#005a47;text-underline-offset:3px}
a:focus-visible,summary:focus-visible,input:focus-visible,button:focus-visible,select:focus-visible{outline:3px solid #ba7000;outline-offset:2px}
.site-header{background:#16263a;color:#fff;border-bottom:3px solid #4078ae}
.site-header-inner{max-width:1050px;margin:0 auto;padding:10px 18px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 18px}
.site-brand{display:inline-block;padding:6px 0;color:#fff;font:700 20px/1.4 system-ui,sans-serif;text-decoration:underline;text-underline-offset:.2em}
.site-nav{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center}
.site-nav a{color:#e6f0fa;font-size:.92rem;font-weight:600;padding:8px 4px;min-height:44px;display:inline-flex;align-items:center;text-decoration:underline;text-underline-offset:.18em}
.site-nav a:hover{color:#fff}
.site-caution{background:#f3f5f7;color:#263443;border-bottom:1px solid #d5dfe6}
.site-caution p{max-width:1050px;margin:0 auto;padding:8px 18px;font:normal 13.5px/1.55 system-ui,sans-serif}
.site-footer{max-width:1050px;margin:0 auto;padding:18px;font-size:.9rem;color:#40554a;border-top:1px solid #d5dfd8}
.site-footer p{margin:.35rem 0}.site-footer-caution{font-size:.86rem;color:#4a5d53}
table{border-collapse:collapse;display:block;overflow-x:auto;width:100%;margin:16px 0}th,td{border:1px solid #c6d1cc;padding:7px 10px;text-align:left;min-width:75px}
th{background:#f0f6f2}caption{text-align:left;font-weight:bold}
.handbook-role,.dayservice-reading-topic,.section{margin:14px 0;padding:12px 0;border-bottom:1px solid #d9e3dd}
.handbook-working-note,.handbook-role-warning,.dayservice-source-caution,.notice,.pilot-banner,.scope-note{border-left:4px solid #927500;background:#fffbea;padding:10px 14px;margin:12px 0;border-radius:0 6px 6px 0;font-size:.94rem}
.dayservice-original,.handbook-original,blockquote{white-space:pre-wrap}.dayservice-original p,.handbook-original p{white-space:pre-wrap}blockquote{margin:10px 0;padding:14px;background:#f5f7f5;border-left:3px solid #9ab0a4}
.dayservice-excerpt,.dayservice-source-item,.handbook-source{padding:12px 14px;margin:12px 0;border:1px solid #dae4dd;border-radius:8px;background:#fbfdfc}
.dayservice-excerpt-label,.handbook-source-label,.handbook-status{display:inline-block;font-size:.82rem;font-weight:700;color:#2e4a3d;background:#e6f0ea;padding:2px 8px;border-radius:4px;margin-bottom:6px}
.dayservice-source-citation,.dayservice-qa-citation{font-size:.88rem;color:#40554a;margin-top:6px}
.handbook-breadcrumb{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;font-size:.9rem;color:#4a5d53;margin:0 0 10px}
.handbook-breadcrumb a{padding:4px 0}
.handbook-topic-navigation{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 18px;padding:10px 0;border-block:1px solid #d5dfd8}
.handbook-topic-navigation a{display:inline-flex;align-items:center;min-height:40px;padding:6px 12px;border:1px solid #bfd0c6;border-radius:999px;background:#f4f8f6;color:#174c92;font-size:.92rem;font-weight:600;text-decoration:none}
.handbook-topic-navigation a:hover{background:#e6f0eb;text-decoration:underline}
.handbook-topic-navigation a[aria-current="page"]{background:#16263a;border-color:#16263a;color:#fff}
.dayservice-topic-navigation,.handbook-role-navigation{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.dayservice-topic-navigation a,.handbook-role-navigation a{display:inline-flex;align-items:center;min-height:40px;padding:6px 12px;border:1px solid #bfd0c6;border-radius:999px;background:#f4f8f6;color:#174c92;font-size:.9rem;font-weight:600;text-decoration:none}.handbook-role-return{display:inline-block;margin-top:8px;font-size:.9rem;color:#174c92}.handbook-calculation-example,.staffing-reading-guide,.dayservice-staffing-overview{margin:14px 0;padding:12px 14px;border:1px solid #d5dfd8;border-radius:8px;background:#f8fbf9}.handbook-source-content{margin-top:6px}
.handbook-inline-links,.dayservice-source-navigation{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;margin:16px 0}
.handbook-inline-links a,.dayservice-source-navigation a,.handbook-quick-link,.handbook-return-link,.home-more-link{display:inline-flex;align-items:center;min-height:40px;padding:4px 0;color:#174c92;font-weight:600}
.handbook-chapter-sequence{justify-content:space-between;padding-top:14px;margin-top:24px;border-top:2px solid #d5dfd8}
.handbook-print-action{margin:18px 0}
.handbook-print-action button{background:#16263a;color:#fff;border:0;border-radius:6px;padding:10px 16px;min-height:44px;font-weight:600}
.handbook-empty{color:#54665b;font-style:italic}
.handbook-reader-paragraph,.dayservice-applied-text{margin:.75rem 0}
.lead{font-size:1.03rem;color:#35473e;max-width:44em;margin:.6rem 0 1.2rem}
.dayservice-reader-overview,.dayservice-reader-questions,.dayservice-read-across,.dayservice-local,.dayservice-checks{margin:14px 0;padding:12px 14px;border:1px solid #d5dfd8;border-radius:8px;background:#f8fbf9}
.dayservice-reader-question-note,.dayservice-example-note{font-size:.9rem;color:#40554a}
.dayservice-example-contrast{display:grid;gap:12px;margin:12px 0}
.dayservice-example-result{font-weight:700;color:#16263a}
.dayservice-qa{display:grid;gap:12px;margin:14px 0}
.dayservice-qa-topic{border:1px solid #d5dfd8;border-radius:8px;padding:12px 14px;background:#fff}
.dayservice-qa-question{font-weight:700;margin:0 0 6px;color:#16263a}
.dayservice-qa-answer{margin:6px 0}
.dayservice-qa-search-link{display:inline-block;margin-top:8px;font-weight:600}
.dayservice-qa-print-url{display:none}
.chapter-qa-section{margin:24px 0 28px;padding-top:14px;border-top:2px solid #d5dfd8;scroll-margin-top:24px}
.chapter-qa-list{display:grid;gap:12px;margin:14px 0}
.chapter-qa-card{padding:12px 14px;border:1px solid #c7d8d1;border-radius:8px;background:#f4f8f6;overflow-wrap:anywhere;word-break:break-word}
.chapter-qa-card-shared{background:#faf8f2;border-color:#d8cbb0}
.chapter-qa-head{display:grid;gap:6px;margin-bottom:8px}
.chapter-qa-badges{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.chapter-qa-badge{display:inline-block;font-size:.78rem;font-weight:700;padding:2px 8px;border-radius:999px;line-height:1.4}
.chapter-qa-badge-direct{background:#e2f0e8;color:#1b4d38;border:1px solid #9ec2ae}
.chapter-qa-badge-shared{background:#fff4db;color:#7a4f06;border:1px solid #d9be82}
.chapter-qa-badge-status{background:#fff;color:#40554a;border:1px solid #c6d1cc}
.chapter-qa-meta{display:flex;flex-wrap:wrap;gap:4px 12px;margin:0;font-size:.84rem;color:#40554a}
.chapter-qa-meta strong{color:#16263a}
.chapter-qa-scope-note{font-size:.84rem;line-height:1.6;margin:6px 0 8px;padding:6px 10px;border-left:3px solid #927500;background:#fffbea;color:#5c3d06}
.chapter-qa-topic{font-size:.84rem;font-weight:700;color:#234c41;margin:4px 0 6px}
.chapter-qa-question{margin:6px 0 10px;line-height:1.75;font-weight:600;color:#16263a}
.chapter-qa-label{display:inline-block;font-size:.78rem;color:#234c41;margin-right:6px}
.chapter-qa-answer-details{margin:8px 0 0;padding:6px 10px;background:#fff}
.chapter-qa-answer-details>summary{min-height:44px;display:flex;align-items:center;color:#174c92;font-size:.9rem}
.chapter-qa-answer{padding:6px 0 2px;font-size:.94rem;line-height:1.85;white-space:pre-line}
.chapter-qa-citation{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center;font-size:.84rem;color:#40554a;margin-top:8px}
[class*="handbook-checklist-module"][class*="checklist"]{margin:14px 0;padding:12px 14px;border:1px solid #d5dfd8;border-radius:8px;background:#fbfdfc}
[class*="handbook-checklist-module"][class*="items"]{list-style:none;margin:10px 0;padding:0;display:grid;gap:8px}
[class*="handbook-checklist-module"][class*="item"] label{display:flex;align-items:flex-start;gap:10px;padding:6px 4px;min-height:44px;cursor:pointer}
[class*="handbook-checklist-module"][class*="copy"]{flex:1;min-width:0}
[class*="handbook-checklist-module"][class*="actions"]{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
[class*="handbook-checklist-module"][class*="notice"],.handbook-checklist-storage-note{font-size:.88rem;color:#40554a;margin:8px 0}
[class*="handbook-checklist-module"][class*="printMark"]{display:none}
.foundation-list{display:grid;gap:10px;margin:16px 0;padding:0;list-style:none}
.foundation-row,.foundation-row-static{display:grid;grid-template-columns:auto 1fr auto;gap:8px 12px;align-items:baseline;padding:12px 14px;border:1px solid #d5dfd8;border-radius:8px;background:#fbfdfc;text-decoration:none;color:inherit}
.foundation-number{font-weight:700;color:#16263a;min-width:2rem}
.foundation-main strong{display:block;color:#174c92}
.foundation-state{font-size:.82rem;color:#40554a;background:#eef3f0;padding:2px 8px;border-radius:999px;white-space:nowrap}
@media screen and (max-width:600px){.foundation-row,.foundation-row-static{grid-template-columns:auto 1fr}.foundation-state{grid-column:2;justify-self:start}}
nav ul{display:flex;gap:6px 18px;flex-wrap:wrap;list-style:none;padding-left:0}
nav li{margin:4px 0}.dayservice-source-block{margin:12px 0 22px}details{margin:10px 0;padding:10px 12px;border:1px solid #d5dfd8;border-radius:6px;background:#fbfdfc}details summary{cursor:pointer;font-weight:600;padding:4px 0}
.service-filter{margin:1.25rem 0}.service-filter label{display:block;font-weight:700;margin-bottom:4px}.service-filter input{box-sizing:border-box;width:min(100%,32rem);min-height:44px;font:inherit;padding:8px 12px;border:1px solid #6e8477;border-radius:6px}.service-filter button{margin-top:8px;min-height:44px;padding:6px 14px;border:1px solid #6e8477;border-radius:6px;background:#f4f8f6;color:#25332d}.service-filter p{margin:.35rem 0}.service-filter p:empty{display:none}.service-groups [hidden]{display:none}
.home-intro{max-width:42em;color:#40554a}
.home-actions ul,.service-group ul{display:block;list-style:none;margin:0;padding:0}
.home-actions li,.service-group li{margin:0;border-bottom:1px solid #d5dfd8;padding:.6rem 0}
.home-actions li[hidden],.service-group li[hidden],.service-option[hidden]{display:none}
.home-actions a,.service-groups a,.service-group a,.chapter-list a,.entry-row{color:#174c92;text-decoration:underline;text-underline-offset:.16em}
.home-actions a,.service-group a,.chapter-list a{display:inline-block;padding:.3rem 0}
.home-actions a{font-weight:650}
.home-actions p,.service-group h3 + p{margin:0;color:#40554a}
.home-section-heading{border-top:1px solid #d5dfd8;padding-top:1rem}
.home-footer-links{margin-top:2rem;padding-top:1rem;border-top:1px solid #d5dfd8}
.home-footer-links ul{display:flex;flex-wrap:wrap;gap:6px 16px;list-style:none;margin:8px 0 0;padding:0}
.service-badge{display:inline-block;margin-inline-start:8px;padding:1px 8px;font-size:.78rem;font-weight:600;border-radius:999px;background:#e6f0ea;color:#1f4d3b;vertical-align:middle}
.service-groups a{display:inline-flex;align-items:center;min-height:40px;padding:4px 10px;border:1px solid #cfdcd4;border-radius:999px;background:#f4f8f6;text-decoration:none}
.service-groups a:hover{background:#e6f0eb;text-decoration:underline}
.service-group{margin-block:1.75rem;scroll-margin-top:1rem}
.service-group h3{margin:0 0 .25rem}
.service-option + .service-option{padding-inline-start:1em}
.preventive-label{font-size:.85rem;color:#54665b;margin-inline-end:.25rem}
.chapter-list ol{padding-inline-start:2rem}.chapter-list li{padding:.25rem 0;border-bottom:1px solid #d5dfd8}
.entry-links{display:block}.entry-row{display:block;padding:.65rem 0;border-bottom:1px solid #d5dfd8}
.entry-row span,.entry-row small{display:block}.entry-row small{color:#40554a;margin-top:3px}
figure{max-width:100%;margin:18px 0}figcaption{font-weight:650}.meta,.eyebrow{font-size:.88rem;color:#54665b}
.dayservice-staffing-example{min-width:0;max-width:100%}.dayservice-staffing-example figcaption{overflow-wrap:anywhere;word-break:break-all}
.dayservice-service-timeline{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,1fr) minmax(0,5fr);font-size:.9rem;line-height:1.6;margin-top:14px}
.dayservice-service-period{display:grid;min-width:0;overflow-wrap:anywhere;align-content:center;gap:4px;text-align:center;padding:10px 4px;background:#c7ded1;border:1px solid #597b6e}
.dayservice-service-gap{border-block:1px dashed #8a978f;background:repeating-linear-gradient(135deg,transparent,transparent 5px,#dce4de 5px,#dce4de 7px)}
.dayservice-counselor-comparison{display:grid;grid-template-columns:3fr 1fr 4fr 1fr;gap:2px;margin-top:10px;font-size:.78rem}
.dayservice-counselor-comparison span{background:#dce9e0;border:1px solid #9baca2;padding:8px 4px;text-align:center;min-width:0;overflow-wrap:anywhere}
.dayservice-counselor-comparison strong{display:block}.dayservice-counselor-comparison .dayservice-missing-hour{background:#faf0e8;border-color:#ac725a}
@media screen and (max-width:760px){.dayservice-counselor-comparison{grid-template-columns:repeat(2,minmax(0,1fr))}}
input[type=checkbox]{width:1.2rem;height:1.2rem;margin-inline-end:.3rem;flex:0 0 auto}button{font:inherit;padding:.6rem;cursor:pointer}
.additions-toc{display:block;max-width:100%;margin:16px 0 24px;padding:14px 16px;background:#f4f8f6;border:1px solid #cfdcd4;border-left:4px solid #366858;border-radius:6px;overflow-wrap:anywhere;word-break:break-word}
.additions-toc-title{margin:0 0 10px;font-size:1rem;line-height:1.5;color:#16263a}
.additions-toc-title span{font-size:.86rem;font-weight:400;color:#40554a;margin-left:4px}
.additions-toc-group+.additions-toc-group{margin-top:14px;padding-top:12px;border-top:1px solid #d5dfd8}
.additions-toc-group-title{margin:0 0 6px;font-size:.94rem;line-height:1.5}
.additions-toc-group-title a{color:#16263a;text-decoration:none}
.additions-toc-group-title a:hover{text-decoration:underline}
.additions-toc ul{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 18px;margin:0;padding-left:1.25em;list-style:disc}
.additions-toc li{min-width:0;margin:0}
.additions-toc ul a{display:inline-flex;align-items:center;min-height:44px;padding:4px 0;color:#174c92;line-height:1.55;max-width:100%;overflow-wrap:anywhere}
.additions-toc-jumps{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:12px;padding-top:10px;border-top:1px solid #d5dfd8}
.additions-toc-jumps a{display:inline-flex;align-items:center;min-height:44px;padding:4px 0;color:#174c92;font-size:.92rem;font-weight:600;overflow-wrap:anywhere}
.dayservice-excerpt,.handbook-source{scroll-margin-top:24px}
@media screen and (max-width:760px){.additions-toc{padding:12px 14px}.additions-toc ul{grid-template-columns:1fr;gap:2px}}
.answer-page{max-width:760px;margin:0 auto}.answer-page.wide-page,.wide-page{max-width:900px}
.handbook-checkpoints{padding-left:1.35rem;margin:10px 0 18px}
.handbook-checkpoints li{margin:8px 0;line-height:1.7;overflow-wrap:anywhere}
.handbook-checkpoints:has(input[type=checkbox]){list-style:none;padding:12px 14px;border:1px solid #d5dfd8;border-radius:8px;background:#fbfdfc}
.handbook-checkpoints:has(input[type=checkbox]) li{margin:0;border-bottom:1px solid #d5dfd8}
.handbook-checkpoints:has(input[type=checkbox]) li:last-child{border-bottom:0}
.handbook-checkpoints label{display:flex;align-items:flex-start;gap:10px;min-height:44px;padding:9px 2px;cursor:pointer}
.handbook-checkpoints input[type=checkbox]{margin:.25rem 0 0;accent-color:#16263a}
.source-list{list-style:none;padding:0;margin:12px 0 18px;border-top:1px solid #d5dfd8}
.source-list li{padding:10px 0;border-bottom:1px solid #d5dfd8;line-height:1.65;overflow-wrap:anywhere}
.source-list a{display:inline-block;padding:2px 0;color:#174c92;font-weight:600}
.steps{padding-left:1.5rem;margin:12px 0 18px}
.steps li{margin:10px 0;padding-left:4px;line-height:1.75;overflow-wrap:anywhere}
.steps li::marker{font-weight:700;color:#40554a}
.handbook-source>p{white-space:pre-wrap;margin:.6rem 0}
@media screen and (max-width:760px){.handbook-checkpoints:has(input[type=checkbox]){padding:8px 12px}.source-list li{padding:9px 0}}
.pilot-banner{max-width:1050px;margin:0 auto;border-color:#6b756b}
@media print{.dayservice-treatment-period-tables>div,.dayservice-treatment-eligibility li{break-inside:avoid}.dayservice-treatment-period-tables table{display:table;overflow:visible}h2,h3,caption{break-after:avoid}body,main{background:#fff}nav,.pilot-banner,button,.site-nav{display:none}details{display:block}.dayservice-counselor-comparison{grid-template-columns:repeat(2,minmax(0,1fr))}[class*="handbook-checklist-module"][class*="printMark"]{display:inline}.dayservice-qa-print-url{display:inline;font-size:.82rem}}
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
        if tag == "button":
            if self.button_text is not None:
                raise RuntimeError("Nested buttons are unsupported")
            self.button_text = []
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
        if tag == "button":
            if self.button_text is None or "".join(self.button_text).strip() not in {
                "この章のページを印刷・PDF保存", "この章を印刷・PDF保存",
            }:
                raise RuntimeError("Unknown handbook button; refusing to guess its behavior")
            self.button_text = None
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


def html_page(title: str, body: str, css_path: str, *, description: str = "") -> str:
    description_tag = f'<meta name="description" content="{escape(description)}">' if description else ""
    return (f'<!doctype html><html lang="ja"><head><meta charset="utf-8">'
            f'<meta name="viewport" content="width=device-width,initial-scale=1">'
            f'<meta name="robots" content="noindex,nofollow,noarchive">'
            f'{description_tag}<title>{escape(title)} — 静的移行検証</title>'
            f'<link rel="stylesheet" href="{css_path}">'
            f'<script defer src="{css_path.replace("styles.css", "print.js")}"></script></head><body>'
            '<div class="pilot-banner"><strong>静的移行の検証版（一般公開していません）</strong>'
            '<p>現在の本番とは別の試作品です。法令の現行性・適用条件・自治体の基準を必ず原典で確認してください。'
            'この試作品では印刷・対話操作やサイト内リンクの一部が本番と異なる場合があります。</p></div>'
            f'<main>{body}</main></body></html>')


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
