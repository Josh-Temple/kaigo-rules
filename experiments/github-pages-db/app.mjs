import { runSearch, resultHref, GROUPS } from "./search.mjs";
import { databaseSearchExcerpt } from "./rank-core.mjs";
import { loadJson } from "./load-json.mjs";

const labels = {
  law: "介護保険法", ordinance: "基準省令", unitPrice: "一単位単価・地域区分",
  delegated: "報酬算定基準（別告示）", notice: "基準解釈通知", qa: "国Q&A",
};
const form = document.querySelector("#search");
const query = document.querySelector("#query");
const service = document.querySelector("#service");
const category = document.querySelector("#category");
const status = document.querySelector("#status");
const results = document.querySelector("#results");
const categoryChips = document.querySelector("#category-chips");
const serviceChips = document.querySelector("#service-chips");
const historySection = document.querySelector("#search-history");
const historyChips = document.querySelector("#history-chips");
const historyClear = document.querySelector("#history-clear");
const HISTORY_KEY = "kaigo_rules_search_history_v1";
const MAX_HISTORY = 5;
const QUICK_SERVICE_IDS = ["dayservice", "homevisit", "dayrehab", "shortstay", "care-management"];
const HIGHLIGHT_SYNONYMS = [
  ["bcp", "業務継続計画"],
  ["デイサービス", "通所介護"],
  ["デイケア", "通所リハビリテーション", "通所リハ"],
  ["看護師", "看護職員", "准看護師"],
  ["相談員", "生活相談員"],
  ["計画書", "計画"],
];
const localLegalDetails = document.querySelector('meta[name="kaigo-legal-local-details"]')?.content === "true";
const localQaDetails = document.querySelector('meta[name="kaigo-qa-local-details"]')?.content === "true";
const cache = new Map();
let services = [];
let latestSearch = 0;

async function json(file) {
  if (!cache.has(file)) {
    cache.set(file, await loadJson("./" + file));
  }
  return cache.get(file);
}

async function loadGlobalSearch(selectedCategory) {
  if (selectedCategory === "qa") {
    const qaData = await json("qa.json");
    return { qa: qaData.qa };
  }
  if (selectedCategory) {
    return await json("core.json");
  }
  const [coreData, qaData] = await Promise.all([json("core.json"), json("qa.json")]);
  return { ...coreData, qa: qaData.qa };
}

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function highlightTerms(rawQuery) {
  const norm = (s) => String(s || "").normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
  const baseTerms = norm(rawQuery).split(" ").filter(Boolean);
  const expanded = new Set();
  for (const term of baseTerms) {
    expanded.add(term);
    const group = HIGHLIGHT_SYNONYMS.find((items) => items.some((x) => norm(x) === term));
    if (group) {
      for (const alt of group) expanded.add(norm(alt));
    }
  }
  return [...expanded].filter(Boolean).sort((a, b) => b.length - a.length);
}

function renderHighlightedParagraph(text, rawQuery) {
  const p = document.createElement("p");
  const str = String(text || "");
  const terms = highlightTerms(rawQuery);
  if (!str || !terms.length) {
    p.textContent = str;
    return p;
  }
  const normChars = [];
  const origStarts = [];
  const origEnds = [];
  for (let i = 0; i < str.length; ) {
    const cp = str.codePointAt(i);
    const ch = String.fromCodePoint(cp);
    const next = i + ch.length;
    const mapped = ch.normalize("NFKC").toLowerCase();
    for (let j = 0; j < mapped.length; j += 1) {
      normChars.push(mapped[j]);
      origStarts.push(i);
      origEnds.push(next);
    }
    i = next;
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
    p.textContent = str;
    return p;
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
  let cursor = 0;
  for (const [s, e] of merged) {
    if (s > cursor) p.append(str.slice(cursor, s));
    const mark = element("mark", str.slice(s, e));
    mark.className = "search-hit";
    p.append(mark);
    cursor = e;
  }
  if (cursor < str.length) p.append(str.slice(cursor));
  return p;
}

function readHistory() {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter((x) => typeof x === "string" && x.trim()).slice(0, MAX_HISTORY);
  } catch {
    return [];
  }
}

function saveHistory(term) {
  const cleaned = String(term || "").trim();
  if (!cleaned || typeof localStorage === "undefined") return;
  const next = [cleaned, ...readHistory().filter((x) => x !== cleaned)].slice(0, MAX_HISTORY);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {}
  renderHistoryChips();
}

function clearHistory() {
  if (typeof localStorage !== "undefined") {
    try { localStorage.removeItem(HISTORY_KEY); } catch {}
  }
  renderHistoryChips();
}

function syncUrlAndSearch() {
  const params = new URLSearchParams();
  if (query.value.trim()) params.set("q", query.value.trim());
  if (service.value) params.set("service", service.value);
  if (category.value) params.set("category", category.value);
  history.replaceState(null, "", location.pathname + (params.size ? "?" + params : ""));
  updateActiveChips();
  display().catch(handleError);
}

function updateActiveChips() {
  if (categoryChips && typeof categoryChips.querySelectorAll === "function") {
    for (const btn of categoryChips.querySelectorAll("button[data-category]")) {
      const active = btn.dataset.category === category.value;
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      btn.className = active ? "search-chip is-active" : "search-chip";
    }
  }
  if (serviceChips && typeof serviceChips.querySelectorAll === "function") {
    for (const btn of serviceChips.querySelectorAll("button[data-service]")) {
      const active = btn.dataset.service === service.value;
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      btn.className = active ? "search-chip is-active" : "search-chip";
    }
  }
}

function renderCategoryChips() {
  if (!categoryChips) return;
  const entries = [["", "すべて"], ...GROUPS.map((g) => [g, labels[g] || g])];
  categoryChips.replaceChildren();
  for (const [value, label] of entries) {
    const btn = element("button", label);
    btn.type = "button";
    btn.className = "search-chip";
    btn.dataset.category = value;
    btn.addEventListener("click", () => {
      category.value = value;
      syncUrlAndSearch();
    });
    categoryChips.append(btn);
  }
  updateActiveChips();
}

function renderServiceChips() {
  if (!serviceChips) return;
  serviceChips.replaceChildren();
  const quick = services.filter((s) => QUICK_SERVICE_IDS.includes(s.id));
  const picked = quick.length ? quick : services.slice(0, 5);
  const entries = [{ id: "", label: "全サービス" }, ...picked];
  for (const item of entries) {
    const btn = element("button", item.label);
    btn.type = "button";
    btn.className = "search-chip";
    btn.dataset.service = item.id;
    btn.addEventListener("click", () => {
      service.value = item.id;
      syncUrlAndSearch();
    });
    serviceChips.append(btn);
  }
  updateActiveChips();
}

function renderHistoryChips() {
  if (!historySection || !historyChips) return;
  const items = readHistory();
  historySection.hidden = !items.length;
  historyChips.replaceChildren();
  for (const term of items) {
    const btn = element("button", term);
    btn.type = "button";
    btn.className = "search-chip history-chip";
    btn.addEventListener("click", () => {
      query.value = term;
      syncUrlAndSearch();
    });
    historyChips.append(btn);
  }
}

function internalLink(label, href) {
  if (!href.startsWith("/") || href.startsWith("//")) throw new Error("不正なリンクを検出しました。");
  const destination = new URL(href, "https://kaigo-rules.vercel.app");
  if (destination.origin !== "https://kaigo-rules.vercel.app") throw new Error("不正なリンクを検出しました。");
  const link = element("a", label);
  const legal = destination.pathname.match(/^\/(law|rules)\/([0-9]+(?:-[0-9]+)*(?::[0-9]+(?:-[0-9]+)*)?)\/?$/);
  const params = [...destination.searchParams.keys()];
  const selectedService = destination.searchParams.get("service") || "";
  const qa = destination.pathname.match(/^\/qa\/([A-Za-z0-9][A-Za-z0-9._-]{0,120})\/?$/);
  if (localQaDetails && qa && !destination.hash &&
      params.every((key) => key === "reader") && params.length <= 1 &&
      (!destination.searchParams.has("reader") || destination.searchParams.get("reader") === "1")) {
    link.href = "./qa-details/" + encodeURIComponent(qa[1]) +
      (destination.searchParams.get("reader") === "1" ? "/reader.html" : "/index.html");
  } else if (localLegalDetails && legal && !destination.hash &&
      params.every((key) => key === "service") && params.length <= 1 &&
      (!selectedService || /^[a-z0-9-]+$/.test(selectedService))) {
    link.href = "./legal/" + legal[1] + "/" + (selectedService || "all") + "/" +
      legal[2].replace(":", "__range__") + ".html";
  } else {
    link.href = destination.href;
  }
  return link;
}

function appendSource(card, url) {
  if (!url) return;
  const source = new URL(url);
  if (!["https:", "http:"].includes(source.protocol) || source.username || source.password) {
    throw new Error("不正な原典リンクを検出しました。");
  }
  const original = element("a", "原典を見る");
  original.href = source.href;
  original.rel = "noopener noreferrer";
  card.append(original);
}

async function display() {
  const searchNumber = ++latestSearch;
  const q = query.value.trim();
  const selectedCategory = category.value;
  if (!q) { results.replaceChildren(); status.textContent = "キーワードを入力してください。"; return; }
  const selected = services.find((x) => x.id === service.value);
  if (service.value && !selected) {
    results.replaceChildren(); status.textContent = "このサービスは現在の検索対象ではありません。"; return;
  }
  status.textContent = "検索しています。";
  let data;
  try {
    data = selected ? await json(selected.file) : await loadGlobalSearch(selectedCategory);
  } catch (error) {
    if (searchNumber !== latestSearch) return;
    throw error;
  }
  if (searchNumber !== latestSearch) return;
  const start = performance.now();
  const found = runSearch(data, q, selectedCategory);
  const duration = performance.now() - start;
  results.replaceChildren();
  const emptyGroups = [];
  let count = 0;
  for (const group of GROUPS) {
    if (selectedCategory && selectedCategory !== group) continue;
    const rows = found[group];
    if (!rows.length) {
      emptyGroups.push(labels[group]);
      continue;
    }
    count += rows.length;
    const section = document.createElement("section");
    if (group === "unitPrice") {
      const services = new Map();
      for (const row of rows) {
        const matches = services.get(row.serviceId) || [];
        matches.push(row);
        services.set(row.serviceId, matches);
      }
      section.append(element("h2", labels[group] + "（" + rows.length.toLocaleString("ja-JP") +
        "件 / " + services.size.toLocaleString("ja-JP") + "サービス）"));
      for (const matches of services.values()) {
        const first = matches[0];
        const card = document.createElement("article"); card.className = "result";
        card.append(internalLink(first.serviceLabel, resultHref(group, first, q)));
        card.append(element("p", matches.length + "区分が検索条件に一致 / " +
          matches.slice(0, 3).map((r) => r.regionClass + "：" + r.unitPrice.toFixed(2) + "円").join("、") +
          (matches.length > 3 ? " ほか" : "")));
        card.append(element("p", "現行性：公開条件を満たした現行資料" +
          (first.checkedAt ? " / 公式表示確認日：" + first.checkedAt : "")));
        appendSource(card, first.sourceUrl);
        section.append(card);
      }
      results.append(section);
      continue;
    }
    section.append(element("h2", labels[group] + "（" + rows.length.toLocaleString("ja-JP") + "件）"));
    let shown = 0;
    const more = element("button", "さらに表示");
    more.type = "button";
    function showMore() {
    for (const row of rows.slice(shown, shown + 10)) {
      const card = document.createElement("article");
      card.className = "result";
      // This prototype does not include destination pages. Keep navigation on
      // the current site, and do not trust a row with an off-origin URL.
      card.append(internalLink(row.title, resultHref(group, row, q)));
      const excerpt = Number.isInteger(row.excerptField) ? row.fields[row.excerptField]?.value : row.excerpt;
      if (excerpt) card.append(renderHighlightedParagraph(databaseSearchExcerpt(excerpt, q), q));
      if (row.statusText) card.append(element("p", row.statusText));
      appendSource(card, row.sourceUrl);
      section.insertBefore(card, more);
    }
    shown += 10;
    more.hidden = shown >= rows.length;
    }
    more.addEventListener("click", showMore);
    section.append(more);
    showMore();
    results.append(section);
  }
  if (emptyGroups.length) {
    const details = document.createElement("details");
    details.append(element("summary", "一致しなかった資料種別（" + emptyGroups.length + "）"));
    details.append(element("p", emptyGroups.join("、")));
    results.append(details);
    if (!count && typeof results.prepend === "function") results.prepend(element("p", "語を短くするか、サービス・資料種別を広げて検索してください。"));
  }
  status.textContent = count.toLocaleString("ja-JP") + "件見つかりました。";
  saveHistory(q);
  status.dataset.searchMs = String(duration);
}

function handleError(error) {
  results.replaceChildren(); status.textContent = error.message || "検索できませんでした。";
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  syncUrlAndSearch();
});
if (service && typeof service.addEventListener === "function") service.addEventListener("change", updateActiveChips);
if (category && typeof category.addEventListener === "function") category.addEventListener("change", updateActiveChips);
if (historyClear && typeof historyClear.addEventListener === "function") historyClear.addEventListener("click", clearHistory);

try {
  services = await json("services.json");
  for (const item of services) {
    const option = element("option", item.label); option.value = item.id; service.append(option);
  }
  const params = new URLSearchParams(location.search);
  query.value = params.get("q") || "";
  const requestedService = params.get("service") || "";
  if (requestedService && !services.some((x) => x.id === requestedService)) {
    const unknown = element("option", "指定されたサービスは検索対象ではありません");
    unknown.value = requestedService;
    service.append(unknown);
  }
  service.value = requestedService;
  const requestedCategory = params.get("category") || "";
  category.value = GROUPS.includes(requestedCategory) ? requestedCategory : "";
  renderCategoryChips();
  renderServiceChips();
  renderHistoryChips();
  await display();
} catch (error) { handleError(error); }
