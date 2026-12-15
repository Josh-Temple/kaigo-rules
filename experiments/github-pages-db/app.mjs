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
const copyUrlBtn = document.querySelector("#copy-search-url");
const resetBtn = document.querySelector("#reset-search");
const copyUrlStatus = document.querySelector("#copy-url-status");
const historySection = document.querySelector("#search-history");
const historyChips = document.querySelector("#history-chips");
const historyClear = document.querySelector("#history-clear");
const HISTORY_KEY = "kaigo_rules_search_history_v1";
const MAX_HISTORY = 5;
const HIGHLIGHT_SYNONYMS = [
  ["サ責", "サービス提供責任者"],
  ["身体拘束", "身体的拘束", "身体拘束廃止"],
  ["処遇改善", "処遇改善加算", "介護職員等処遇改善加算"],
  ["bcp", "業務継続計画", "業務継続"],
  ["デイサービス", "通所介護"],
  ["デイケア", "通所リハビリテーション", "通所リハ"],
  ["特養", "介護老人福祉施設", "特別養護老人ホーム"],
  ["老健", "介護老人保健施設"],
  ["ケアマネ", "介護支援専門員", "ケアマネジャー"],
  ["グルホ", "認知症対応型共同生活介護", "グループホーム"],
  ["小多機", "小規模多機能型居宅介護"],
  ["看多機", "看護小規模多機能型居宅介護"],
  ["運営指導", "実地指導"],
  ["常勤換算", "常勤換算方法"],
  ["看護師", "看護職員", "准看護師"],
  ["相談員", "生活相談員"],
  ["計画書", "計画"],
  ["看取り", "ターミナルケア"],
  ["虐待", "虐待防止", "高齢者虐待"],
  ["訪問介護", "ホームヘルプ", "ヘルパー"],
];
const FALLBACK_GUIDES = [
  { title: "介護職員等処遇改善加算", href: "../../guide/shogu-kaizen/index.html" },
  { title: "BCP・虐待防止・身体拘束・感染症", href: "../../guide/safety-compliance/index.html" },
  { title: "LIFE関連加算・生産性向上", href: "../../guide/life-productivity/index.html" },
  { title: "認知症関連加算・研修／口腔・栄養", href: "../../guide/dementia-oral-nutrition/index.html" },
  { title: "看取り介護・ターミナルケア・協力医療機関", href: "../../guide/end-of-life-medical/index.html" },
  { title: "居宅介護支援・ケアマネジメント", href: "../../guide/care-management/index.html" },
  { title: "全39サービス人員配置・改正時期比較", href: "../../compare/index.html" },
  { title: "サービス別手引一覧（トップ）", href: "../../index.html" },
];
const localLegalDetails = document.querySelector('meta[name="kaigo-legal-local-details"]')?.content === "true";
const localQaDetails = document.querySelector('meta[name="kaigo-qa-local-details"]')?.content === "true";
const cache = new Map();
let services = [];
let guideIndex = { guides: [], handbooks: [] };
let guideLoadPromise = null;
let latestSearch = 0;

async function json(file) {
  if (!cache.has(file)) {
    cache.set(file, await loadJson("./" + file));
  }
  return cache.get(file);
}

async function loadGuides() {
  if (typeof fetch !== "function") return guideIndex;
  if (!guideLoadPromise) {
    guideLoadPromise = fetch("./guides.json")
      .then((res) => (res && res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data === "object") {
          guideIndex = {
            guides: Array.isArray(data.guides) ? data.guides : [],
            handbooks: Array.isArray(data.handbooks) ? data.handbooks : [],
          };
        }
        return guideIndex;
      })
      .catch(() => guideIndex);
  }
  return guideLoadPromise;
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

function normalizeQuery(value) {
  return String(value || "").normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
}

function expandedQueryGroups(rawQuery) {
  const baseTerms = normalizeQuery(rawQuery).split(" ").filter(Boolean);
  return baseTerms.map((term) => {
    const group = HIGHLIGHT_SYNONYMS.find((items) => items.some((x) => normalizeQuery(x) === term));
    return group ? [...new Set(group.map(normalizeQuery))] : [term];
  });
}

function highlightTerms(rawQuery) {
  const expanded = new Set(expandedQueryGroups(rawQuery).flat());
  return [...expanded].filter(Boolean).sort((a, b) => b.length - a.length);
}

function scoreGuideFields(fields, groups) {
  if (!groups.length) return 0;
  let total = 0;
  for (const alts of groups) {
    let best = 0;
    for (const [text, weight] of fields) {
      const hay = normalizeQuery(text);
      if (!hay) continue;
      for (const alt of alts) {
        if (!alt || !hay.includes(alt)) continue;
        best = Math.max(best, hay === alt ? weight * 3 : hay.startsWith(alt) ? weight * 2 : weight);
      }
    }
    if (!best) return 0;
    total += best;
  }
  return total;
}

function searchGuides(rawQuery, selectedServiceId) {
  const groups = expandedQueryGroups(rawQuery);
  if (!groups.length) return [];
  const scored = [];
  for (const g of guideIndex.guides) {
    const score = scoreGuideFields([
      [g.title, 10],
      [g.summary, 6],
      [g.keywords, 5],
      [g.tag, 4],
    ], groups);
    if (score > 0) {
      scored.push({
        score: score + 3,
        badge: g.tag || "横断ガイド",
        title: g.title,
        summary: g.summary || "",
        href: g.href,
      });
    }
  }
  for (const hb of guideIndex.handbooks) {
    if (selectedServiceId && hb.sid !== selectedServiceId) continue;
    for (const [slug, chTitle] of hb.chapters || []) {
      const combined = hb.label + " " + chTitle;
      const score = scoreGuideFields([
        [combined, 8],
        [hb.label, 6],
        [chTitle, 7],
      ], groups);
      if (score > 0) {
        scored.push({
          score: score + (selectedServiceId && hb.sid === selectedServiceId ? 6 : 0),
          badge: "サービス別手引",
          title: hb.label + "｜" + chTitle,
          summary: hb.label + "の整理ページ（当サイトの解説・確認ポイント）",
          href: "../../handbook/" + hb.sid + "/" + slug + ".html",
        });
      }
    }
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 5);
}

function renderGuideSection(matches) {
  const section = document.createElement("section");
  section.className = "guide-results";
  if (typeof section.setAttribute === "function") {
    section.setAttribute("aria-label", "関連する横断ガイド・サービス別手引");
  }
  section.append(element("h2", "関連する横断ガイド・サービス別手引（当サイトの整理）"));
  const note = element("p", "※以下は当サイトが公式資料をもとに整理した解説・手引です。制度の最終適用は下の公式資料DBおよび原典でご確認ください。");
  note.className = "guide-results-note";
  section.append(note);
  const list = document.createElement("ul");
  list.className = "guide-result-list";
  for (const item of matches) {
    const li = document.createElement("li");
    li.className = "guide-result-item";
    const head = document.createElement("div");
    head.className = "guide-result-head";
    const badge = element("span", item.badge);
    badge.className = "guide-badge";
    const a = element("a", item.title);
    a.href = item.href;
    head.append(badge, a);
    li.append(head);
    if (item.summary) {
      const desc = element("p", item.summary);
      desc.className = "guide-result-desc";
      li.append(desc);
    }
    list.append(li);
  }
  section.append(list);
  return section;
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

function renderZeroResultBox(hasFilters) {
  const box = document.createElement("section");
  box.className = "zero-result-box";
  box.append(element("h2", "公式資料DBでは一致する資料が見つかりませんでした"));
  if (hasFilters) {
    const actions = document.createElement("div");
    actions.className = "zero-result-actions";
    const clearBtn = element("button", "絞り込み条件を解除して再検索");
    clearBtn.type = "button";
    clearBtn.className = "utility-btn";
    clearBtn.addEventListener("click", () => {
      service.value = "";
      category.value = "";
      syncUrlAndSearch();
    });
    actions.append(clearBtn);
    box.append(actions);
  }
  const tips = document.createElement("ul");
  tips.append(element("li", "語を短く区切る（例：「処遇改善加算の算定要件」→「処遇改善 要件」）"));
  tips.append(element("li", "略称・言い換え語を試す（例：サ責、BCP、特養、ケアマネ、身体拘束、運営指導）"));
  tips.append(element("li", "対象サービスを「全体」、資料種別を「すべて」に広げて再検索する"));
  box.append(tips);
  box.append(element("p", "横断ガイド・サービス別手引から探す："));
  const linksWrap = document.createElement("div");
  linksWrap.className = "zero-result-links";
  for (const item of FALLBACK_GUIDES) {
    const a = element("a", item.title);
    a.href = item.href;
    linksWrap.append(a);
  }
  box.append(linksWrap);
  return box;
}

function copyCurrentUrl() {
  const url = typeof location !== "undefined" && location.href ? location.href : "";
  if (!url) return;
  const notify = (msg) => {
    if (!copyUrlStatus) return;
    copyUrlStatus.textContent = msg;
    if (typeof setTimeout === "function") {
      setTimeout(() => {
        if (copyUrlStatus.textContent === msg) copyUrlStatus.textContent = "";
      }, 2500);
    }
  };
  if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    navigator.clipboard.writeText(url).then(() => notify("URLをコピーしました")).catch(() => notify("URLのコピーに失敗しました"));
  } else {
    notify("ブラウザのアドレスバーからURLをコピーしてください");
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
    [data] = await Promise.all([
      selected ? json(selected.file) : loadGlobalSearch(selectedCategory),
      loadGuides(),
    ]);
  } catch (error) {
    if (searchNumber !== latestSearch) return;
    throw error;
  }
  if (searchNumber !== latestSearch) return;
  const start = performance.now();
  const found = runSearch(data, q, selectedCategory);
  const guideMatches = searchGuides(q, service.value);
  const duration = performance.now() - start;
  results.replaceChildren();
  if (guideMatches.length) {
    results.append(renderGuideSection(guideMatches));
  }
  const emptyGroups = [];
  let count = 0;
  const dbSections = [];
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
      dbSections.push(section);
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
    dbSections.push(section);
  }
  if (guideMatches.length && dbSections.length) {
    const dbHeading = element("h2", "公式資料DB（法令・通知・国Q&A）");
    dbHeading.className = "db-results-heading";
    results.append(dbHeading);
  }
  for (const section of dbSections) results.append(section);
  if (emptyGroups.length) {
    const details = document.createElement("details");
    details.append(element("summary", "一致しなかった資料種別（" + emptyGroups.length + "）"));
    details.append(element("p", emptyGroups.join("、")));
    results.append(details);
    if (!count && typeof results.prepend === "function") {
      const zeroBox = renderZeroResultBox(Boolean(service.value || selectedCategory));
      if (guideMatches.length) results.append(zeroBox);
      else results.prepend(zeroBox);
    }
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
if (copyUrlBtn && typeof copyUrlBtn.addEventListener === "function") copyUrlBtn.addEventListener("click", copyCurrentUrl);
if (resetBtn && typeof resetBtn.addEventListener === "function") {
  resetBtn.addEventListener("click", () => {
    query.value = "";
    service.value = "";
    category.value = "";
    syncUrlAndSearch();
  });
}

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
  renderHistoryChips();
  await display();
} catch (error) { handleError(error); }
