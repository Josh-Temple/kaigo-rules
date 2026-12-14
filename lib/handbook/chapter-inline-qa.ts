import { mergedQaCorpus as qaCorpusData, type MergedQaItem } from "../qa-corpus.ts";
import qaMetaData from "../../data/qa-corpus-meta.json" with { type: "json" };
import qaRelationsData from "../../data/qa-service-relations.generated.json" with { type: "json" };
import {
  parseIssuedDateSortKey,
  type QaStandardCode,
  type RawQaItem,
} from "./service-qa-reader.ts";

type RawSharedGroupRelation = {
  service_code: string;
  group_id: string;
  scope_state: string;
  applicability_verification_state: string;
};

type RawServiceQaRelation = {
  service_id: string;
  direct_individual_service_codes: string[];
  individual_mapping_state: string;
  shared_group_relations: RawSharedGroupRelation[];
  candidate_query_service_codes: string[];
  scope_state: string;
  item_applicability_verification_state: string;
};

export type ChapterInlineQaScopeKind = "direct" | "shared";

export type ChapterInlineQaItem = {
  id: string;
  title: string;
  question: string;
  answer: string;
  issuedSource: string;
  issuedDateSortKey: number;
  number: string;
  serviceCode: string;
  serviceLabel: string;
  standardCode: QaStandardCode;
  standardLabel: string;
  scopeKind: ChapterInlineQaScopeKind;
  currentServiceScope: string;
  sourceId: string;
  ingestionStatus: string;
  workbookUrl: string;
  sourcePageUrl: string;
};

export type ChapterInlineQaOptions = {
  limit?: number;
  includeShared?: boolean;
  excludeIds?: readonly string[];
};

export type ChapterInlineQaResult = {
  serviceId: string;
  chapterId: string;
  items: ChapterInlineQaItem[];
  totalDirectCount: number;
  totalSharedCount: number;
  totalMatchedCount: number;
  qaSearchHref: string;
  primaryServiceCode: string | null;
  primaryServiceCodeLabel: string | null;
  cautionNote: string;
  corpusMeta: {
    reviewStatus: string;
    sourcePage: string;
    sourceWorkbook: string;
    workbookSheet: string;
    rowsIncluded: number;
  };
};

const DEFAULT_INLINE_LIMIT = 6;
const MAX_TITLE_CHARS = 72;
const MAX_ISSUED_CHARS = 96;

const STANDARD_LABEL_BY_CODE: Record<QaStandardCode, string> = {
  "1": "人員",
  "2": "設備",
  "3": "運営",
  "4": "報酬",
  "5": "その他",
};

const QA_PAGE_STANDARD_PARAM_BY_CODE: Record<QaStandardCode, string> = {
  "1": "1 人員",
  "2": "2 設備",
  "3": "3 運営",
  "4": "4 報酬",
  "5": "5 その他",
};

const SHARED_GROUP_SPECIFICITY: Record<string, number> = {
  "05": 3, // 訪問系サービス共通
  "06": 3, // 通所系サービス共通
  "02": 2, // 居宅サービス共通
  "03": 2, // 施設サービス共通
  "04": 2, // 地域密着型サービス共通
  "01": 1, // 全サービス共通
};

const QA_CAUTION_NOTE =
  "厚生労働省の公式Q&A集（収載済み・現行性未確認）から該当章に関連する問を抽出しています。問番号・発出日・後続の改正や修正Q&Aとの適用関係は、判断前に必ず原典で確認してください。";

const ADDITION_TOPIC_KEYWORDS = [
  "加算",
  "体制",
  "処遇改善",
  "機能訓練",
  "リハビリテーションマネジメント",
  "栄養マネジメント",
  "口腔機能",
  "口腔衛生",
  "科学的介護",
  "LIFE",
  "特定事業所",
  "サービス提供体制",
  "看取り",
  "認知症",
  "入浴介助",
  "個別機能訓練",
  "ADL維持",
  "排せつ支援",
  "褥瘡マネジメント",
] as const;

const ADDITION_QUESTION_KEYWORDS = ["加算", "処遇改善"] as const;

const DEDUCTION_TOPIC_KEYWORDS = [
  "減算",
  "定員超過",
  "人員基準欠如",
  "未策定",
  "未実施",
  "同一建物",
  "集合住宅",
  "虐待防止措置未実施",
  "業務継続計画未策定",
  "身体拘束廃止未実施",
  "情報公表未報告",
  "送迎減算",
] as const;

const DEDUCTION_QUESTION_KEYWORDS = [
  "減算",
  "定員超過",
  "人員基準欠如",
  "同一建物減算",
  "虐待防止措置未実施",
  "業務継続計画未策定",
  "身体拘束廃止未実施",
] as const;

const RECORDS_TOPIC_KEYWORDS = [
  "記録",
  "保存期間",
  "電磁的記録",
  "電磁的方法",
  "書面掲示",
  "押印",
  "署名",
] as const;

const RECORDS_QUESTION_KEYWORDS = [
  "記録の保存",
  "記録の整備",
  "保存期間",
  "電磁的記録",
  "電磁的方法による提供",
] as const;

const INCIDENT_EXCLUDED_TOPIC_KEYWORDS = ["居住費", "ユニット型個室"] as const;

const INCIDENT_TOPIC_KEYWORDS = [
  "感染症対策",
  "感染対策",
  "衛生管理",
  "事故防止",
  "事故発生",
  "事故報告",
  "食中毒",
] as const;

const INCIDENT_QUESTION_KEYWORDS = [
  "感染症対策委員会",
  "事故防止検討委員会",
  "衛生管理",
  "事故発生時の対応",
  "事故報告",
] as const;

const SAFEGUARDING_TOPIC_KEYWORDS = [
  "虐待防止",
  "身体拘束",
  "身体的拘束",
  "ハラスメント",
  "秘密保持",
  "個人情報",
  "苦情処理",
  "権利擁護",
] as const;

const SAFEGUARDING_QUESTION_KEYWORDS = [
  "虐待防止委員会",
  "虐待防止措置",
  "身体的拘束",
  "身体拘束",
  "ハラスメント対策",
  "苦情処理",
  "秘密保持",
] as const;

const BCP_TOPIC_KEYWORDS = [
  "業務継続",
  "BCP",
  "ＢＣＰ",
  "非常災害",
  "消防関係",
  "避難訓練",
  "防災",
] as const;

const BCP_QUESTION_KEYWORDS = [
  "業務継続計画",
  "BCP",
  "ＢＣＰ",
  "非常災害",
] as const;

const DESIGNATION_TOPIC_KEYWORDS = [
  "指定の更新",
  "指定更新",
  "指定申請",
  "指定事務",
  "事業所指定",
  "みなし指定",
  "共生型",
  "基準該当",
  "指定の扱い",
  "指定の有効期間",
  "他市町村の指定",
  "指定を受ける場合",
  "指定の遡及",
  "開設許可",
] as const;

const DESIGNATION_QUESTION_KEYWORDS = [
  "指定申請",
  "指定更新",
  "指定の更新",
  "みなし指定",
  "共生型サービス",
  "基準該当",
] as const;

const NOTIFICATIONS_TOPIC_KEYWORDS = [
  "届出",
  "変更届",
  "体制届",
  "加算届",
  "廃止届",
  "休止届",
  "体制等状況一覧表",
] as const;

const NOTIFICATIONS_QUESTION_KEYWORDS = [
  "変更届",
  "体制等に関する届出",
  "加算の届出",
  "休止・廃止届",
  "届出が必要",
] as const;

const qaCorpus = qaCorpusData as RawQaItem[];
const qaMeta = qaMetaData as {
  source_page: string;
  source_workbook: string;
  scope_by_code: Record<string, string>;
  workbook_sheets?: string[];
  rows_included: number;
  review_status: string;
};
const qaRelations = (qaRelationsData as { services: RawServiceQaRelation[] }).services;

const relationByServiceId = new Map<string, RawServiceQaRelation>(
  qaRelations.map((entry) => [entry.service_id, entry]),
);

const corpusByServiceCode = new Map<string, RawQaItem[]>();
for (const item of qaCorpus) {
  const code = item.service_code || "";
  const bucket = corpusByServiceCode.get(code);
  if (bucket) {
    bucket.push(item);
  } else {
    corpusByServiceCode.set(code, [item]);
  }
}

const CORPUS_META_SUMMARY = {
  reviewStatus: qaMeta.review_status || "INGESTED_UNREVIEWED",
  sourcePage: qaMeta.source_page || "",
  sourceWorkbook: qaMeta.source_workbook || "",
  workbookSheet: qaMeta.workbook_sheets?.[0] || "介護サービスQ＆A集",
  rowsIncluded: qaMeta.rows_included || qaCorpus.length,
};

function collapseWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function truncateText(value: string, maxChars: number): string {
  const cleaned = collapseWhitespace(value);
  if (cleaned.length <= maxChars) return cleaned;
  return `${cleaned.slice(0, maxChars).trimEnd()}…`;
}

function formatIssuedSourceCompact(issuedSource: string): string {
  const lines = (issuedSource || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (!lines.length) return "発出資料未記載";
  return truncateText(lines.join(" / "), MAX_ISSUED_CHARS);
}

function normalizeStandardCode(value: string): QaStandardCode {
  if (value === "1" || value === "2" || value === "3" || value === "4" || value === "5") {
    return value;
  }
  return "5";
}

function includesAny(text: string, keywords: readonly string[]): boolean {
  for (const keyword of keywords) {
    if (text.includes(keyword)) return true;
  }
  return false;
}

function isAdditionQa(item: RawQaItem, topic: string, question: string): boolean {
  if (normalizeStandardCode(item.standard_code) !== "4") return false;
  return (
    includesAny(topic, ADDITION_TOPIC_KEYWORDS) ||
    includesAny(question, ADDITION_QUESTION_KEYWORDS)
  );
}

function isDeductionQa(item: RawQaItem, topic: string, question: string): boolean {
  if (normalizeStandardCode(item.standard_code) !== "4") return false;
  return (
    includesAny(topic, DEDUCTION_TOPIC_KEYWORDS) ||
    includesAny(question, DEDUCTION_QUESTION_KEYWORDS)
  );
}

function matchesChapter(item: RawQaItem, chapterId: string): boolean {
  const std = normalizeStandardCode(item.standard_code);
  const topic = collapseWhitespace(item.topic || "");
  const question = collapseWhitespace(item.question || "");

  switch (chapterId) {
    case "staffing":
      return std === "1";
    case "equipment":
      return std === "2";
    case "operations":
      return std === "3";
    case "remuneration":
      return std === "4";
    case "additions":
      return isAdditionQa(item, topic, question);
    case "deductions":
      return isDeductionQa(item, topic, question);
    case "records":
      return (
        (std === "3" || std === "5") &&
        (includesAny(topic, RECORDS_TOPIC_KEYWORDS) ||
          includesAny(question, RECORDS_QUESTION_KEYWORDS))
      );
    case "incident_and_infection":
      if (std !== "3" && std !== "4" && std !== "5") return false;
      if (includesAny(topic, INCIDENT_EXCLUDED_TOPIC_KEYWORDS)) return false;
      return (
        includesAny(topic, INCIDENT_TOPIC_KEYWORDS) ||
        includesAny(question, INCIDENT_QUESTION_KEYWORDS)
      );
    case "safeguarding":
      return (
        (std === "3" || std === "4" || std === "5") &&
        (includesAny(topic, SAFEGUARDING_TOPIC_KEYWORDS) ||
          includesAny(question, SAFEGUARDING_QUESTION_KEYWORDS))
      );
    case "business_continuity":
      return (
        (std === "3" || std === "4" || std === "5") &&
        (includesAny(topic, BCP_TOPIC_KEYWORDS) ||
          includesAny(question, BCP_QUESTION_KEYWORDS))
      );
    case "designation":
      return (
        (std === "3" || std === "5") &&
        (includesAny(topic, DESIGNATION_TOPIC_KEYWORDS) ||
          includesAny(question, DESIGNATION_QUESTION_KEYWORDS))
      );
    case "notifications":
      return (
        (std === "3" || std === "4" || std === "5") &&
        (includesAny(topic, NOTIFICATIONS_TOPIC_KEYWORDS) ||
          includesAny(question, NOTIFICATIONS_QUESTION_KEYWORDS))
      );
    default:
      return false;
  }
}

function chapterRelevanceTier(item: RawQaItem, chapterId: string): number {
  if (chapterId === "remuneration") {
    const topic = collapseWhitespace(item.topic || "");
    const question = collapseWhitespace(item.question || "");
    // Prioritize general / base-fee Q&As ahead of addition or deduction Q&As.
    return !isAdditionQa(item, topic, question) && !isDeductionQa(item, topic, question) ? 1 : 0;
  }
  return 0;
}

function informativeScore(item: RawQaItem): number {
  let score = 0;
  if (collapseWhitespace(item.topic || "").length >= 4) score += 2;
  if (collapseWhitespace(item.question || "").length >= 25) score += 1;
  if (collapseWhitespace(item.answer || "").length >= 40) score += 1;
  if (item.standard_code && item.standard_code !== "5") score += 1;
  return score;
}

function toInlineQaItem(
  item: RawQaItem,
  scopeKind: ChapterInlineQaScopeKind,
): ChapterInlineQaItem {
  const cleanedTopic = collapseWhitespace(item.topic || "");
  const title = cleanedTopic
    ? truncateText(cleanedTopic, MAX_TITLE_CHARS)
    : truncateText(item.question || "国Q&A", MAX_TITLE_CHARS);
  const standardCode = normalizeStandardCode(item.standard_code);

  return {
    id: item.id,
    title,
    question: (item.question || "").trim(),
    answer: (item.answer || "").trim(),
    issuedSource: formatIssuedSourceCompact(item.issued_source || ""),
    issuedDateSortKey: parseIssuedDateSortKey(item.issued_source || ""),
    number: collapseWhitespace(item.number || ""),
    serviceCode: item.service_code || "",
    serviceLabel: qaMeta.scope_by_code[item.service_code] || item.scope || item.service_label,
    standardCode,
    standardLabel: STANDARD_LABEL_BY_CODE[standardCode],
    scopeKind,
    currentServiceScope: collapseWhitespace(item.current_service_scope || ""),
    sourceId: item.source_id || "mhlw-qa",
    ingestionStatus: item.ingestion_status || CORPUS_META_SUMMARY.reviewStatus,
    workbookUrl: (item as MergedQaItem).official_pdf_url || CORPUS_META_SUMMARY.sourceWorkbook,
    sourcePageUrl: CORPUS_META_SUMMARY.sourcePage,
  };
}

function buildQaSearchHref(
  relation: RawServiceQaRelation | undefined,
  chapterId: string,
): string {
  const params = new URLSearchParams();
  const primaryServiceCode =
    relation?.direct_individual_service_codes[0] ||
    relation?.shared_group_relations[0]?.service_code ||
    "";

  if (primaryServiceCode) {
    params.set("service", primaryServiceCode);
  }

  switch (chapterId) {
    case "staffing":
      params.set("standard", QA_PAGE_STANDARD_PARAM_BY_CODE["1"]);
      break;
    case "equipment":
      params.set("standard", QA_PAGE_STANDARD_PARAM_BY_CODE["2"]);
      break;
    case "operations":
      params.set("standard", QA_PAGE_STANDARD_PARAM_BY_CODE["3"]);
      break;
    case "remuneration":
      params.set("standard", QA_PAGE_STANDARD_PARAM_BY_CODE["4"]);
      break;
    case "additions":
      params.set("standard", QA_PAGE_STANDARD_PARAM_BY_CODE["4"]);
      params.set("q", "加算");
      break;
    case "deductions":
      params.set("standard", QA_PAGE_STANDARD_PARAM_BY_CODE["4"]);
      params.set("q", "減算");
      break;
    case "records":
      params.set("q", "記録");
      break;
    case "incident_and_infection":
      params.set("q", "感染症");
      break;
    case "safeguarding":
      params.set("q", "虐待");
      break;
    case "business_continuity":
      params.set("q", "業務継続計画");
      break;
    case "designation":
      params.set("q", "指定");
      break;
    case "notifications":
      params.set("q", "届出");
      break;
    default:
      break;
  }

  const query = params.toString();
  return query ? `/qa?${query}` : "/qa";
}

function rankMatchedItems(
  rawItems: RawQaItem[],
  scopeKind: ChapterInlineQaScopeKind,
  chapterId: string,
): ChapterInlineQaItem[] {
  const ranked = rawItems.map((raw) => ({
    raw,
    relevanceTier: chapterRelevanceTier(raw, chapterId),
    sortKey: parseIssuedDateSortKey(raw.issued_source || ""),
    specificity: scopeKind === "shared" ? (SHARED_GROUP_SPECIFICITY[raw.service_code] ?? 0) : 0,
    infoScore: informativeScore(raw),
  }));

  ranked.sort((a, b) => {
    if (b.relevanceTier !== a.relevanceTier) return b.relevanceTier - a.relevanceTier;
    if (b.sortKey !== a.sortKey) return b.sortKey - a.sortKey;
    if (b.specificity !== a.specificity) return b.specificity - a.specificity;
    if (b.infoScore !== a.infoScore) return b.infoScore - a.infoScore;
    return a.raw.id.localeCompare(b.raw.id);
  });

  return ranked.map((entry) => toInlineQaItem(entry.raw, scopeKind));
}

export function chapterInlineQaItems(
  serviceId: string,
  chapterId: string,
  options?: ChapterInlineQaOptions,
): ChapterInlineQaResult {
  const relation = serviceId ? relationByServiceId.get(serviceId) : undefined;
  const primaryServiceCode =
    relation?.direct_individual_service_codes[0] ||
    relation?.shared_group_relations[0]?.service_code ||
    null;
  const primaryServiceCodeLabel = primaryServiceCode
    ? qaMeta.scope_by_code[primaryServiceCode] || null
    : null;
  const limit = Math.max(0, options?.limit ?? DEFAULT_INLINE_LIMIT);
  const includeShared = options?.includeShared ?? true;
  const excludedIds = new Set(options?.excludeIds ?? []);
  const qaSearchHref = buildQaSearchHref(relation, chapterId);

  if (!relation || !chapterId) {
    return {
      serviceId,
      chapterId,
      items: [],
      totalDirectCount: 0,
      totalSharedCount: 0,
      totalMatchedCount: 0,
      qaSearchHref,
      primaryServiceCode,
      primaryServiceCodeLabel,
      cautionNote: QA_CAUTION_NOTE,
      corpusMeta: CORPUS_META_SUMMARY,
    };
  }

  const directMatched: RawQaItem[] = [];
  const directSeen = new Set<string>();
  for (const code of relation.direct_individual_service_codes) {
    for (const item of corpusByServiceCode.get(code) || []) {
      if (!excludedIds.has(item.id) && !directSeen.has(item.id) && matchesChapter(item, chapterId)) {
        directSeen.add(item.id);
        directMatched.push(item);
      }
    }
  }

  const sharedMatched: RawQaItem[] = [];
  const sharedSeen = new Set<string>();
  for (const group of relation.shared_group_relations) {
    for (const item of corpusByServiceCode.get(group.service_code) || []) {
      if (!excludedIds.has(item.id) && !directSeen.has(item.id) && !sharedSeen.has(item.id) && matchesChapter(item, chapterId)) {
        sharedSeen.add(item.id);
        sharedMatched.push(item);
      }
    }
  }

  const rankedDirect = rankMatchedItems(directMatched, "direct", chapterId);
  const rankedShared = includeShared ? rankMatchedItems(sharedMatched, "shared", chapterId) : [];

  // Strictly prioritize direct service Q&As before shared-group Q&As.
  const combined = [...rankedDirect, ...rankedShared].slice(0, limit);

  return {
    serviceId,
    chapterId,
    items: combined,
    totalDirectCount: directMatched.length,
    totalSharedCount: sharedMatched.length,
    totalMatchedCount: directMatched.length + sharedMatched.length,
    qaSearchHref,
    primaryServiceCode,
    primaryServiceCodeLabel,
    cautionNote: QA_CAUTION_NOTE,
    corpusMeta: CORPUS_META_SUMMARY,
  };
}
