// Private feasibility experiment. This is NOT a deployable Pages export.
// Run with: node --import ./experiments/github-pages-db/register.mjs ...
// Search content is written only under the OS temporary directory.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stripTypeScriptTypes } from "node:module";
import { gzipSync } from "node:zlib";
import { encodeSearchShard } from "./codec.mjs";
import care from "../../data/care-insurance-act-nodes.json" with { type: "json" };
import ordinance from "../../data/ordinance37-nodes.json" with { type: "json" };
import qa from "../../data/qa-corpus.json" with { type: "json" };
import qaMeta from "../../data/qa-corpus-meta.json" with { type: "json" };
import qaSupplemental from "../../data/qa-corpus-supplemental.json" with { type: "json" };
import qaSupplementalMeta from "../../data/qa-corpus-supplemental-meta.json" with { type: "json" };
import { publicNoticeRecords } from "../../lib/notice-database.ts";
import { listServices } from "../../lib/service-catalog.ts";
import { publicUnitPriceRows } from "../../lib/unit-price-discovery.ts";
import { publicVerificationLabel } from "../../lib/public-verification.ts";
import {
  filterProgressivePublishedRecords, getProgressiveSourceRecords,
} from "../../lib/publication-policy.ts";
import {
  DELEGATED_REMUNERATION_SOURCE_FAMILY as DELEGATED,
  GOVERNING_STANDARDS_SOURCE_FAMILY as STANDARDS,
  publicSourceFamiliesForService,
} from "../../lib/public-source-navigation.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const groups = ["law", "ordinance", "unitPrice", "delegated", "notice", "qa"];
const join = (a) => a.filter(Boolean).join(" ");

const VERIFIED_GUIDES = [
  {
    tag: "加算・処遇",
    title: "介護職員等処遇改善加算",
    summary: "区分・キャリアパス要件・届出・公式PDF・国Q&Aを横断整理",
    keywords: "処遇改善 処遇改善加算 介護職員等処遇改善加算 一本化 キャリアパス 職場環境等要件 実績報告書 計画書 賃金改善",
    href: "../../guide/shogu-kaizen/index.html",
  },
  {
    tag: "義務化・減算",
    title: "BCP・虐待防止・身体拘束・感染症",
    summary: "義務化項目・減算要件・研修・委員会・公式マニュアルPDFを整理",
    keywords: "bcp 業務継続計画 業務継続 虐待 虐待防止 高齢者虐待 身体拘束 身体的拘束 身体拘束廃止 感染症 減算 委員会 研修 訓練 ハラスメント",
    href: "../../guide/safety-compliance/index.html",
  },
  {
    tag: "LIFE・DX",
    title: "LIFE関連加算（ADL維持等加算等）・生産性向上",
    summary: "科学的介護推進体制加算・BI評価・提出頻度・生産性向上推進体制加算を整理",
    keywords: "life 科学的介護 科学的介護推進体制加算 adl維持等加算 バーセルインデックス bi 生産性向上 生産性向上推進体制加算 見守り機器 ict 業務改善",
    href: "../../guide/life-productivity/index.html",
  },
  {
    tag: "認知症・口腔栄養",
    title: "認知症関連加算・研修／口腔・栄養",
    summary: "認知症介護基礎研修・認知症チームケア推進加算・口腔栄養一体的取組を整理",
    keywords: "認知症 認知症加算 認知症専門ケア加算 認知症介護基礎研修 認知症チームケア 口腔 口腔衛生 口腔機能 栄養 栄養マネジメント 経口維持 一体的取組",
    href: "../../guide/dementia-oral-nutrition/index.html",
  },
  {
    tag: "看取り・医療連携",
    title: "看取り介護・ターミナルケア・協力医療機関",
    summary: "令和6年改正の協力医療機関義務化・連携会議・看取り介護加算・配置医師対応を整理",
    keywords: "看取り 看取り介護 ターミナルケア 協力医療機関 医療連携 配置医師 緊急時 急変 人生の最終段階 acp",
    href: "../../guide/end-of-life-medical/index.html",
  },
  {
    tag: "ケアマネ",
    title: "居宅介護支援・ケアマネジメント",
    summary: "特定事業所加算・入院時情報連携・退院退所加算・モニタリング・ケアプランを整理",
    keywords: "ケアマネ ケアマネジャー 介護支援専門員 居宅介護支援 ケアマネジメント 特定事業所加算 入退院連携 モニタリング ケアプラン サービス担当者会議",
    href: "../../guide/care-management/index.html",
  },
  {
    tag: "横断比較",
    title: "全39サービス人員配置・改正時期比較",
    summary: "全39介護サービスの人員配置基準・管理者・兼務・改正時期を一覧で比較",
    keywords: "比較 一覧 全39サービス 人員配置 人員基準 改正時期 管理者 常勤換算 兼務 看護師 生活相談員 サ責 サービス提供責任者",
    href: "../../compare/index.html",
  },
];

function buildGuideIndex() {
  const handbooks = [];
  const handbookPath = path.join(root, "data/handbook.generated.json");
  if (fs.existsSync(handbookPath)) {
    const parsed = JSON.parse(fs.readFileSync(handbookPath, "utf8"));
    const list = Array.isArray(parsed?.services) ? parsed.services : [];
    for (const svc of list) {
      const sid = String(svc?.service_id || "");
      const label = String(svc?.label || "").trim();
      if (!/^[a-z0-9-]+$/.test(sid) || !label || !Array.isArray(svc.chapters)) continue;
      const chapters = [];
      for (const ch of svc.chapters) {
        const slug = String(ch?.section_id || "").replace(/_/g, "-");
        const title = String(ch?.title || "").trim();
        if (!/^[a-z0-9-]+$/.test(slug) || !title) continue;
        chapters.push([slug, title]);
      }
      if (chapters.length) handbooks.push({ sid, label, chapters });
    }
  }
  return { guides: VERIFIED_GUIDES, handbooks };
}

function groupArticles(nodes) {
  const byArticle = new Map();
  for (const node of nodes) {
    const array = byArticle.get(node.article_num) || [];
    array.push(node);
    byArticle.set(node.article_num, array);
  }
  return byArticle;
}

function articles(nodes, serviceId = "", filtered = null) {
  const byArticle = groupArticles(nodes);
  return (filtered || nodes.filter((x) => x.node_type === "article")).map((a) => ({
    id: String(a.id),
    title: join([a.article_title, a.caption]) || "条文",
    href: (serviceId || nodes === ordinance ? "/rules/" : "/law/") + a.article_num +
      (serviceId ? "?service=" + encodeURIComponent(serviceId) : ""),
    excerpt: "", sourceUrl: "",
    fields: [
      { value: join((byArticle.get(a.article_num) || []).map((n) => n.official_text)), weight: 10 },
      { value: join([a.article_title, a.caption]), weight: 9 },
      { value: join([...(a.path || []), a.service_scope]), weight: 5 },
      { value: a.source_locator || "", weight: 2 },
    ],
  }));
}

function unitRows(serviceId) {
  return publicUnitPriceRows(serviceId || undefined).map((r) => ({
    id: r.id, title: r.service_label + " / " + r.region_class,
    href: "/fees/unit-price?service=" + encodeURIComponent(r.service_id),
    excerpt: r.region_class + "：" + r.unit_price_yen.toFixed(2) + "円",
    sourceUrl: r.source_url,
    serviceId: r.service_id,
    serviceLabel: r.service_label, regionClass: r.region_class,
    unitPrice: r.unit_price_yen, checkedAt: r.checked_at,
    fields: [
      { value: [r.region_class, r.service_label].join(" "), weight: 10 },
      { value: [r.ratio_text, String(r.unit_price_yen) + "円"].join(" "), weight: 8 },
      { value: "地域区分 一単位単価 単価", weight: 4 },
      { value: r.source_locator, weight: 1 },
    ],
  }));
}

function notices() {
  return publicNoticeRecords.map((n) => ({
    id: n.id, title: n.title,
    href: "/notices?service=" + n.service_id + "#" + n.id,
    excerptField: 0, sourceUrl: "",
    statusText: "本文：" + publicVerificationLabel(n.content_verification, "content") +
      " / 現行性：" + publicVerificationLabel(n.currentness_state, "currentness") +
      " / 人手確認：" + publicVerificationLabel(n.human_review_state, "human"),
    fields: [
      { value: n.body_text, weight: 10 }, { value: n.title, weight: 9 },
      { value: join([n.service_label, n.section]), weight: 5 },
      { value: (n.number_path || []).join(" "), weight: 2 },
    ],
  }));
}

function questions() {
  return [...qa, ...qaSupplemental].map((q) => ({
    id: q.id, title: q.question,
    href: "/qa/" + encodeURIComponent(q.id),
    excerptField: 1, sourceUrl: "",
    serviceCode: q.service_code || "", serviceLabel: q.service_label || "",
    scope: q.scope || "", currentServiceScope: q.current_service_scope || "",
    issuedSource: q.issued_source || "", number: q.number || "",
    fields: [
      { value: q.question || "", weight: 10 }, { value: q.answer || "", weight: 8 },
      { value: q.topic || "", weight: 6 },
      { value: join([q.scope, q.service_label, q.current_service_scope]), weight: 5 },
      { value: q.standard_label || "", weight: 3 },
      { value: join([q.issued_source, q.number]), weight: 1 },
    ],
  }));
}

function delegatedRows(records, serviceId) {
  return records.map((r) => ({
    id: String(r.id), title: r.heading || r.item_label || r.id,
    href: "/fees/criteria?service=" + encodeURIComponent(serviceId) + "#" + r.id,
    excerptField: 0, sourceUrl: r.source_url || "",
    fields: [
      { value: r.official_text || "", weight: 10 }, { value: r.heading || "", weight: 9 },
      { value: join([r.item_label, r.source_document_title]), weight: 5 },
      { value: r.source_locator || "", weight: 2 },
    ],
  }));
}

function empty() { return Object.fromEntries(groups.map((key) => [key, []])); }

function validate(rows) {
  const allowed = new Set(["id", "title", "href", "excerpt", "excerptField", "sourceUrl", "serviceId",
    "serviceLabel", "regionClass", "unitPrice", "checkedAt", "statusText", "fields",
    "serviceCode", "scope", "currentServiceScope", "issuedSource", "number"]);
  for (const group of groups) {
    for (const row of rows[group]) {
      if (!row.id || !row.title || typeof row.href !== "string" || !row.href.startsWith("/") ||
          row.href.startsWith("//") || Object.keys(row).some((key) => !allowed.has(key))) {
        throw new Error("Invalid search projection: " + group + " / " + row.id);
      }
      const internal = new URL(row.href, "https://kaigo-rules.vercel.app");
      if (internal.origin !== "https://kaigo-rules.vercel.app") {
        throw new Error("Invalid internal link: " + group + " / " + row.id);
      }
      if (row.sourceUrl) {
        const source = new URL(row.sourceUrl);
        if (!["https:", "http:"].includes(source.protocol) || source.username || source.password) {
          throw new Error("Invalid source link: " + group + " / " + row.id);
        }
      }
      if (row.fields.some((field) => typeof field.value !== "string" || !Number.isFinite(field.weight))) {
        throw new Error("Invalid search field: " + group + " / " + row.id);
      }
    }
  }
}

export function buildPilot() {
  if (!Array.isArray(qa) || qa.length !== qaMeta.rows_included ||
      qaMeta.review_status !== "INGESTED_UNREVIEWED") {
    throw new Error("Q&A corpus or review-status contract changed; reassess before producing a pilot");
  }
  if (!Array.isArray(qaSupplemental) || qaSupplemental.length !== qaSupplementalMeta.rows_included ||
      qaSupplementalMeta.review_status !== "INGESTED_UNREVIEWED") {
    throw new Error("Supplemental Q&A corpus contract changed; reassess before producing a pilot");
  }
  const temporaryRoot = fs.realpathSync(os.tmpdir());
  const sourceRoot = fs.realpathSync(root);
  if (temporaryRoot === sourceRoot || temporaryRoot.startsWith(sourceRoot + path.sep)) {
    throw new Error("Temporary output cannot be inside the source repository");
  }
  const dir = fs.mkdtempSync(path.join(temporaryRoot, "kaigo-db-search-private-"));
  const global = empty();
  global.law = articles(care);
  global.ordinance = articles(ordinance);
  global.unitPrice = unitRows("");
  global.notice = notices();
  global.qa = questions();
  validate(global);
  const coreJson = Buffer.from(JSON.stringify(encodeSearchShard({
    law: global.law,
    ordinance: global.ordinance,
    unitPrice: global.unitPrice,
    delegated: global.delegated,
    notice: global.notice,
  })));
  fs.writeFileSync(path.join(dir, "core.json"), coreJson);
  fs.writeFileSync(path.join(dir, "core.json.gz"), gzipSync(coreJson, { level: 9 }));
  const qaJson = Buffer.from(JSON.stringify(encodeSearchShard({ qa: global.qa })));
  fs.writeFileSync(path.join(dir, "qa.json"), qaJson);
  fs.writeFileSync(path.join(dir, "qa.json.gz"), gzipSync(qaJson, { level: 9 }));
  const services = [];
  let delegatedUnsafe = 0;
  let checkedServiceNodes = 0;
  for (const item of listServices()) {
    const families = publicSourceFamiliesForService(item.service_id);
    if (!families.length) continue;
    if (!/^[a-z0-9-]+$/.test(item.service_id)) throw new Error("Invalid service id");
    const rows = empty();
    if (families.some((x) => x.source_family === STANDARDS)) {
      const nodes = getProgressiveSourceRecords(item.service_id);
      const permitted = filterProgressivePublishedRecords(item.service_id, STANDARDS, nodes, (n) => n.id);
      const permittedIds = new Set(permitted.map((n) => n.id));
      const selected = nodes.filter((n) => n.node_type === "article" && permittedIds.has(n.id));
      const articleNumbers = new Set(selected.map((n) => n.article_num));
      const usedNodes = nodes.filter((n) => articleNumbers.has(n.article_num));
      if (usedNodes.some((n) => !permittedIds.has(n.id))) {
        throw new Error("A scoped article would expose a node outside its publication gate: " + item.service_id);
      }
      checkedServiceNodes += usedNodes.length;
      rows.ordinance = articles(nodes, item.service_id, selected);
    }
    rows.unitPrice = unitRows(item.service_id);
    if (families.some((x) => x.source_family === DELEGATED)) {
      const source = getProgressiveSourceRecords(item.service_id, DELEGATED);
      const checked = filterProgressivePublishedRecords(item.service_id, DELEGATED, source, (r) => r.id);
      delegatedUnsafe += source.length - checked.length;
      // Fail closed: do not put a record that did not pass the shared policy in the pilot.
      if (source.length !== checked.length) throw new Error("Delegated search requires publication review");
      rows.delegated = delegatedRows(checked, item.service_id);
    }
    validate(rows);
    const file = "service-" + item.service_id + ".json";
    fs.writeFileSync(path.join(dir, file), JSON.stringify(rows));
    services.push({ id: item.service_id, label: item.label, file });
  }
  fs.writeFileSync(path.join(dir, "services.json"), JSON.stringify(services));
  fs.writeFileSync(path.join(dir, "guides.json"), JSON.stringify(buildGuideIndex()));
  const qaOptions = Object.entries(qaMeta.scope_by_code || {}).map(([code, label]) => [code, String(label)]);
  fs.writeFileSync(path.join(dir, "qa-options.json"), JSON.stringify(qaOptions));
  // The browser receives a direct stripped-JS copy of the current ranking logic,
  // so synonyms, normalisation, weights and tie-breaking stay in one source.
  const ranking = fs.readFileSync(path.join(root, "lib/database-search.ts"), "utf8");
  fs.writeFileSync(path.join(dir, "rank-core.mjs"), stripTypeScriptTypes(ranking, { mode: "strip" }));
  for (const name of ["index.html", "app.mjs", "search.mjs", "style.css", "qa.html", "qa-app.mjs", "qa-projection.mjs", "codec.mjs", "load-json.mjs"]) {
    fs.copyFileSync(path.join(root, "experiments/github-pages-db", name), path.join(dir, name));
  }
  fs.copyFileSync(path.join(root, "experiments/github-pages-qa/search-core.mjs"), path.join(dir, "qa-core.mjs"));
  const files = fs.readdirSync(dir).map((name) => ({ name, bytes: fs.statSync(path.join(dir, name)).size }));
  return { dir, files, bytes: files.reduce((a, b) => a + b.bytes, 0),
    services: services.length, globalCounts: Object.fromEntries(groups.map((k) => [k, global[k].length])),
    delegatedUnsafe, checkedServiceNodes };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = buildPilot();
  console.log(JSON.stringify(result, null, 2));
}
