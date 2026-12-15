import { searchQaEntries, normalizeQa, expandQaTerm } from "./qa-core.mjs";
import { qaFromSearchRow } from "./qa-projection.mjs";
import { loadJson } from "./load-json.mjs";

const form = document.querySelector("#qa-search");
const query = document.querySelector("#qa-query");
const service = document.querySelector("#qa-service");
const standard = document.querySelector("#qa-standard");
const status = document.querySelector("#qa-status");
const results = document.querySelector("#qa-results");
const pageLabel = document.querySelector("#qa-page");
const prev = document.querySelector("#qa-prev");
const next = document.querySelector("#qa-next");
const copyUrlBtn = document.querySelector("#qa-copy-url");
const resetBtn = document.querySelector("#qa-reset");
const copyStatus = document.querySelector("#qa-copy-status");
const localDetails = document.querySelector('meta[name="kaigo-qa-local-details"]')?.content === "true";
const params = new URLSearchParams(location.search);
let current = { q: params.get("q") || "", service: params.get("service") || "",
  standard: params.get("standard") || "", page: params.get("page") || "1",
  reader: params.get("reader") === "1" };
let entries = [];

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function qaHighlightTerms(rawQuery) {
  const terms = normalizeQa(rawQuery).split(" ").filter(Boolean);
  const expanded = new Set();
  for (const term of terms) {
    for (const alt of expandQaTerm(term)) {
      if (alt) expanded.add(alt);
    }
  }
  return [...expanded].sort((a, b) => b.length - a.length);
}

function applyHighlight(node, text, rawQuery) {
  const str = String(text || "");
  const terms = qaHighlightTerms(rawQuery);
  if (!str || !terms.length) {
    node.textContent = str;
    return node;
  }
  const normChars = [];
  const origStarts = [];
  const origEnds = [];
  for (let i = 0; i < str.length; ) {
    const cp = str.codePointAt(i);
    const ch = String.fromCodePoint(cp);
    const nextIdx = i + ch.length;
    const mapped = ch.normalize("NFKC").toLowerCase();
    for (let j = 0; j < mapped.length; j += 1) {
      normChars.push(mapped[j]);
      origStarts.push(i);
      origEnds.push(nextIdx);
    }
    i = nextIdx;
  }
  const normalized = normChars.join("");
  const ranges = [];
  for (const term of terms) {
    let from = 0;
    while (from < normalized.length) {
      const idx = normalized.indexOf(term, from);
      if (idx < 0) break;
      ranges.push([origStarts[idx], origEnds[idx + term.length - 1]]);
      from = idx + term.length;
    }
  }
  if (!ranges.length) {
    node.textContent = str;
    return node;
  }
  ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const merged = [];
  for (const [s, e] of ranges) {
    if (!merged.length || s > merged[merged.length - 1][1]) {
      merged.push([s, e]);
    } else if (e > merged[merged.length - 1][1]) {
      merged[merged.length - 1][1] = e;
    }
  }
  node.textContent = "";
  let cursor = 0;
  for (const [s, e] of merged) {
    if (s > cursor) node.append(str.slice(cursor, s));
    const mark = element("mark", str.slice(s, e));
    mark.className = "search-hit";
    node.append(mark);
    cursor = e;
  }
  if (cursor < str.length) node.append(str.slice(cursor));
  return node;
}

function addOption(select, code, label) {
  const option = element("option", label);
  option.value = code;
  select.append(option);
}
function retainUnknown(select, value) {
  if (value && ![...select.options].some((option) => option.value === value)) {
    addOption(select, value, "指定された条件");
  }
  select.value = value;
}
function writeUrl() {
  const nextParams = new URLSearchParams();
  if (current.q.trim()) nextParams.set("q", current.q.trim());
  if (current.service) nextParams.set("service", current.service);
  if (current.standard) nextParams.set("standard", current.standard);
  if (current.reader) nextParams.set("reader", "1");
  if (current.page > 1) nextParams.set("page", String(current.page));
  history.replaceState(null, "", location.pathname + (nextParams.size ? "?" + nextParams : ""));
}
function copyCurrentUrl() {
  const url = typeof location !== "undefined" && location.href ? location.href : "";
  if (!url) return;
  const notify = (msg) => {
    if (!copyStatus) return;
    copyStatus.textContent = msg;
    if (typeof setTimeout === "function") {
      setTimeout(() => {
        if (copyStatus.textContent === msg) copyStatus.textContent = "";
      }, 2500);
    }
  };
  if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    navigator.clipboard.writeText(url).then(() => notify("URLをコピーしました")).catch(() => notify("URLのコピーに失敗しました"));
  } else {
    notify("ブラウザのアドレスバーからURLをコピーしてください");
  }
}
function renderZeroResult() {
  const box = document.createElement("section");
  box.className = "zero-result-box";
  box.append(element("h2", "該当するQ&Aが見つかりませんでした"));
  if (current.service || current.standard) {
    const actions = document.createElement("div");
    actions.className = "zero-result-actions";
    const clearBtn = element("button", "絞り込み条件を解除して再検索");
    clearBtn.type = "button";
    clearBtn.className = "utility-btn";
    clearBtn.addEventListener("click", () => {
      service.value = "";
      standard.value = "";
      current = { ...current, service: "", standard: "", page: 1 };
      render(); writeUrl();
    });
    actions.append(clearBtn);
    box.append(actions);
  }
  const tips = document.createElement("ul");
  tips.append(element("li", "語を短く区切るか、略称・言い換え語を試してください（例：サ責、BCP、特養、身体拘束）"));
  tips.append(element("li", "対象範囲や基準種別を「すべて」に広げると、関連する共通Q&Aが見つかることがあります"));
  box.append(tips);
  const linksWrap = document.createElement("div");
  linksWrap.className = "zero-result-links";
  const dbLink = element("a", "制度DB横断検索で法令・通知も探す");
  dbLink.href = "./index.html" + (current.q.trim() ? "?q=" + encodeURIComponent(current.q.trim()) : "");
  const homeLink = element("a", "サービス別手引一覧へ");
  homeLink.href = "../../index.html";
  linksWrap.append(dbLink, homeLink);
  box.append(linksWrap);
  return box;
}
function render() {
  const found = searchQaEntries(entries, current);
  current.page = found.page;
  status.textContent = found.total.toLocaleString("ja-JP") + "件見つかりました。";
  pageLabel.textContent = found.page + " / " + found.totalPages + "ページ";
  prev.disabled = found.page <= 1;
  next.disabled = found.page >= found.totalPages;
  results.replaceChildren();
  if (!found.total) {
    results.append(renderZeroResult());
    return;
  }
  for (const item of found.visible) {
    const card = document.createElement("section"); card.className = "result";
    const details = current.reader ? (item.standard_label || "介護サービスに関するQ&A") :
      (item.scope + " ・ " + (item.standard_label || "基準種別なし") +
       (item.current_service_scope ? " / 2019年以降の分類：" + item.current_service_scope : ""));
    card.append(element("p", details));
    if (item.topic) card.append(applyHighlight(document.createElement("p"), item.topic, current.q));
    const title = document.createElement("h2");
    const link = element("a", item.question);
    link.href = localDetails
      ? "./qa-details/" + encodeURIComponent(item.id) + (current.reader ? "/reader.html" : "/index.html")
      : "https://kaigo-rules.vercel.app/qa/" + encodeURIComponent(item.id) + (current.reader ? "?reader=1" : "");
    if (current.q.trim()) applyHighlight(link, link.textContent, current.q);
    title.append(link); card.append(title);
    card.append(element("p", [item.issued_source, item.number].filter(Boolean).join(" / ")));
    card.append(element("p", "収載済み・現行性未確認"));
    card.append(applyHighlight(document.createElement("p"), item.answer, current.q));
    results.append(card);
  }
}
form.addEventListener("submit", (event) => {
  event.preventDefault();
  current = { ...current, q: query.value, service: service.value, standard: standard.value, page: 1 };
  render(); writeUrl();
});
prev.addEventListener("click", () => { current.page -= 1; render(); writeUrl(); });
next.addEventListener("click", () => { current.page += 1; render(); writeUrl(); });
if (copyUrlBtn && typeof copyUrlBtn.addEventListener === "function") copyUrlBtn.addEventListener("click", copyCurrentUrl);
if (resetBtn && typeof resetBtn.addEventListener === "function") {
  resetBtn.addEventListener("click", () => {
    query.value = "";
    service.value = "";
    standard.value = "";
    current = { ...current, q: "", service: "", standard: "", page: 1 };
    render(); writeUrl();
  });
}

try {
  if (current.reader) document.querySelector("h1").textContent = "通所介護の関連Q&Aを探す";
  const [data, optionsResponse] = await Promise.all([loadJson("./qa.json"), fetch("./qa-options.json")]);
  if (!optionsResponse.ok) throw new Error("検索データを読み込めませんでした。");
  const options = await optionsResponse.json();
  entries = data.qa.map(qaFromSearchRow);
  options.sort(([a], [b]) => {
    const an = Number(a), bn = Number(b);
    if (Number.isFinite(an) && Number.isFinite(bn)) return an - bn;
    if (Number.isFinite(an)) return -1;
    if (Number.isFinite(bn)) return 1;
    return a.localeCompare(b, "ja");
  });
  for (const [code, label] of options) addOption(service, code, label);
  for (const value of [...new Set(entries.map((item) => item.standard_label).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ja"))) {
    addOption(standard, value, value);
  }
  query.value = current.q;
  retainUnknown(service, current.service);
  retainUnknown(standard, current.standard);
  render();
} catch (error) {
  results.replaceChildren();
  status.textContent = error.message || "検索データを読み込めませんでした。";
}
