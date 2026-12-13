import qaCorpusData from "../../data/qa-corpus.json" with { type: "json" };
import qaMetaData from "../../data/qa-corpus-meta.json" with { type: "json" };
import qaRelationsData from "../../data/qa-service-relations.generated.json" with { type: "json" };
import serviceManifestData from "../../data/services/manifest.json" with { type: "json" };

export type QaStandardCode = "1" | "2" | "3" | "4" | "5";

export type RawQaItem = {
  id: string;
  service_code: string;
  service_label: string;
  scope: string;
  current_service_scope?: string;
  standard_code: string;
  standard_label: string;
  topic: string;
  question: string;
  answer: string;
  issued_source: string;
  number: string;
  source_id: string;
  ingestion_status: string;
};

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

type RawServiceManifestEntry = {
  service_id: string;
  label: string;
  service_class: string;
};

export type ServiceQaCodeSummary = {
  code: string;
  label: string;
  count: number;
};

export type ServiceQaSharedGroupSummary = {
  code: string;
  groupId: string;
  label: string;
  count: number;
};

export type ServiceQaStandardCount = {
  code: QaStandardCode;
  label: string;
  directCount: number;
  sharedCount: number;
  totalCount: number;
};

export type ServiceQaPreviewItem = {
  id: string;
  title: string;
  questionPreview: string;
  answerPreview: string;
  issued_source: string;
  issuedDateSortKey: number;
  service_code: string;
  service_label: string;
  standard_code: string;
  standard_label: string;
  current_service_scope: string;
  relationKind: "direct" | "shared";
};

export type ParentServiceQaRef = {
  serviceId: string;
  label: string;
  directCodes: ServiceQaCodeSummary[];
};

export type ServiceNationalQaView = {
  serviceId: string;
  serviceLabel: string;
  hasDirectCode: boolean;
  individualMappingState: string;
  directCodes: ServiceQaCodeSummary[];
  sharedGroups: ServiceQaSharedGroupSummary[];
  directTotalCount: number;
  sharedTotalCount: number;
  totalCandidateCount: number;
  standardCounts: ServiceQaStandardCount[];
  directItems: ServiceQaPreviewItem[];
  sharedItems: ServiceQaPreviewItem[];
  directLimit: number;
  sharedLimit: number;
  parentService: ParentServiceQaRef | null;
  noDirectCodeNote: string | null;
  cautionNote: string;
  corpusMeta: {
    reviewStatus: string;
    sourcePage: string;
    sourceWorkbook: string;
    workbookSheet: string;
    rowsIncluded: number;
  };
};

export type BuildServiceNationalQaOptions = {
  maxDirect?: number;
  maxShared?: number;
};

const DEFAULT_MAX_DIRECT = 24;
const DEFAULT_MAX_SHARED = 16;
const MAX_TITLE_CHARS = 72;
const MAX_QUESTION_CHARS = 140;
const MAX_ANSWER_CHARS = 180;
const MAX_ISSUED_CHARS = 96;

const STANDARD_DEFINITIONS: ReadonlyArray<{ code: QaStandardCode; label: string }> = [
  { code: "1", label: "人員" },
  { code: "2", label: "設備" },
  { code: "3", label: "運営" },
  { code: "4", label: "報酬" },
  { code: "5", label: "その他" },
];

const STANDARD_LABEL_BY_CODE: Record<string, string> = {
  "1": "人員",
  "2": "設備",
  "3": "運営",
  "4": "報酬",
  "5": "その他",
};

const PREVENTIVE_PARENT_MAP: Record<string, string> = {
  "preventive-homebath": "homebath",
  "preventive-homenursing": "homenursing",
  "preventive-homerehab": "homerehab",
  "preventive-homecaremanagement": "homecaremanagement",
  "preventive-dayrehab": "dayrehab",
  "preventive-shortstay-life": "shortstay-life",
  "preventive-shortstay-medical": "shortstay-medical",
  "preventive-specific-facility": "specific-facility",
  "preventive-welfare-equipment-rental": "welfare-equipment-rental",
  "specific-preventive-welfare-equipment-sale": "specific-welfare-equipment-sale",
  "preventive-dementia-dayservice": "dementia-dayservice",
  "preventive-small-scale-multifunctional": "small-scale-multifunctional",
  "preventive-dementia-group-home": "dementia-group-home",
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
  "厚生労働省の公式Q&A集（収載済み・現行性未確認／INGESTED_UNREVIEWED）から抽出して表示しています。問番号・原典PDFの該当頁・発出後の改正や修正Q&Aとの適用関係は、判断前に必ず原典で確認してください。";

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
const serviceManifest = (serviceManifestData as { services: RawServiceManifestEntry[] }).services;

const relationByServiceId = new Map<string, RawServiceQaRelation>(
  qaRelations.map((entry) => [entry.service_id, entry]),
);

const labelByServiceId = new Map<string, string>(
  serviceManifest.map((entry) => [entry.service_id, entry.label]),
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

function collapseWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function truncateText(value: string, maxChars: number): string {
  const cleaned = collapseWhitespace(value);
  if (cleaned.length <= maxChars) return cleaned;
  return `${cleaned.slice(0, maxChars).trimEnd()}…`;
}

function toAsciiDigitsAndDots(value: string): string {
  return value
    .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/．/g, ".");
}

/**
 * Parses MHLW Q&A `issued_source` dates into a YYYYMMDD integer for sorting.
 * Long-term care insurance Q&As start in Heisei 12 (2000), so 1..11 map to Reiwa
 * (2019..2029) and 12..31 map to Heisei (2000..2019).
 */
export function parseIssuedDateSortKey(issuedSource: string): number {
  const normalized = toAsciiDigitsAndDots(issuedSource || "").trim();
  if (!normalized) return 0;

  const shortMatch = normalized.match(/^(\d{1,2})\.(\d{1,2})\.(\d{1,2})/);
  if (shortMatch) {
    const rawYear = Number.parseInt(shortMatch[1], 10);
    const month = Number.parseInt(shortMatch[2], 10);
    const day = Number.parseInt(shortMatch[3], 10);
    const westernYear = rawYear <= 11 ? 2018 + rawYear : 1988 + rawYear;
    return westernYear * 10000 + month * 100 + day;
  }

  const eraMatch = normalized.match(/(令和|平成)\s*(\d{1,2}|元)\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/);
  if (eraMatch) {
    const eraYear = eraMatch[2] === "元" ? 1 : Number.parseInt(eraMatch[2], 10);
    const month = Number.parseInt(eraMatch[3], 10);
    const day = Number.parseInt(eraMatch[4], 10);
    const westernYear = eraMatch[1] === "令和" ? 2018 + eraYear : 1988 + eraYear;
    return westernYear * 10000 + month * 100 + day;
  }

  return 0;
}

function formatIssuedSourceCompact(issuedSource: string): string {
  const lines = (issuedSource || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (!lines.length) return "発出資料未記載";
  return truncateText(lines.join(" / "), MAX_ISSUED_CHARS);
}

function informativeScore(item: RawQaItem): number {
  let score = 0;
  if (collapseWhitespace(item.topic || "").length >= 4) score += 2;
  if (collapseWhitespace(item.question || "").length >= 25) score += 1;
  if (collapseWhitespace(item.answer || "").length >= 40) score += 1;
  if (item.standard_code && item.standard_code !== "5") score += 1;
  return score;
}

function toPreviewItem(item: RawQaItem, relationKind: "direct" | "shared"): ServiceQaPreviewItem {
  const cleanedTopic = collapseWhitespace(item.topic || "");
  const fallbackTitle = truncateText(item.question || "国Q&A", MAX_TITLE_CHARS);
  const title = cleanedTopic ? truncateText(cleanedTopic, MAX_TITLE_CHARS) : fallbackTitle;

  return {
    id: item.id,
    title,
    questionPreview: truncateText(item.question || "", MAX_QUESTION_CHARS),
    answerPreview: truncateText(item.answer || "", MAX_ANSWER_CHARS),
    issued_source: formatIssuedSourceCompact(item.issued_source || ""),
    issuedDateSortKey: parseIssuedDateSortKey(item.issued_source || ""),
    service_code: item.service_code,
    service_label: qaMeta.scope_by_code[item.service_code] || item.scope || item.service_label,
    standard_code: item.standard_code || "5",
    standard_label: STANDARD_LABEL_BY_CODE[item.standard_code] || item.standard_label || "その他",
    current_service_scope: collapseWhitespace(item.current_service_scope || ""),
    relationKind,
  };
}

function sortAndBoundItems(
  rawItems: RawQaItem[],
  relationKind: "direct" | "shared",
  limit: number,
): ServiceQaPreviewItem[] {
  const ranked = rawItems.map((raw) => ({
    raw,
    sortKey: parseIssuedDateSortKey(raw.issued_source || ""),
    infoScore: informativeScore(raw),
    specificity: relationKind === "shared" ? (SHARED_GROUP_SPECIFICITY[raw.service_code] ?? 0) : 0,
  }));

  ranked.sort((a, b) => {
    if (b.sortKey !== a.sortKey) return b.sortKey - a.sortKey;
    if (b.specificity !== a.specificity) return b.specificity - a.specificity;
    if (b.infoScore !== a.infoScore) return b.infoScore - a.infoScore;
    return a.raw.id.localeCompare(b.raw.id);
  });

  return ranked.slice(0, Math.max(0, limit)).map((entry) => toPreviewItem(entry.raw, relationKind));
}

function resolveParentServiceRef(serviceId: string): ParentServiceQaRef | null {
  const parentId = PREVENTIVE_PARENT_MAP[serviceId];
  if (!parentId) return null;
  const parentRelation = relationByServiceId.get(parentId);
  const parentLabel = labelByServiceId.get(parentId) || parentId;
  const directCodes: ServiceQaCodeSummary[] = (parentRelation?.direct_individual_service_codes || []).map((code) => ({
    code,
    label: qaMeta.scope_by_code[code] || code,
    count: (corpusByServiceCode.get(code) || []).length,
  }));
  return {
    serviceId: parentId,
    label: parentLabel,
    directCodes,
  };
}

export function buildServiceNationalQaView(
  serviceId: string,
  options?: BuildServiceNationalQaOptions,
): ServiceNationalQaView | null {
  if (!serviceId) return null;
  const relation = relationByServiceId.get(serviceId);
  if (!relation) return null;

  const directLimit = options?.maxDirect ?? DEFAULT_MAX_DIRECT;
  const sharedLimit = options?.maxShared ?? DEFAULT_MAX_SHARED;
  const serviceLabel = labelByServiceId.get(serviceId) || serviceId;

  const directCodes: ServiceQaCodeSummary[] = relation.direct_individual_service_codes.map((code) => ({
    code,
    label: qaMeta.scope_by_code[code] || code,
    count: (corpusByServiceCode.get(code) || []).length,
  }));

  const sharedGroups: ServiceQaSharedGroupSummary[] = relation.shared_group_relations.map((group) => ({
    code: group.service_code,
    groupId: group.group_id,
    label: qaMeta.scope_by_code[group.service_code] || group.service_code,
    count: (corpusByServiceCode.get(group.service_code) || []).length,
  }));

  const directRaw: RawQaItem[] = [];
  const directSeen = new Set<string>();
  for (const { code } of directCodes) {
    for (const item of corpusByServiceCode.get(code) || []) {
      if (!directSeen.has(item.id)) {
        directSeen.add(item.id);
        directRaw.push(item);
      }
    }
  }

  const sharedRaw: RawQaItem[] = [];
  const sharedSeen = new Set<string>();
  for (const { code } of sharedGroups) {
    for (const item of corpusByServiceCode.get(code) || []) {
      if (!directSeen.has(item.id) && !sharedSeen.has(item.id)) {
        sharedSeen.add(item.id);
        sharedRaw.push(item);
      }
    }
  }

  const standardDirectCounts: Record<QaStandardCode, number> = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 };
  const standardSharedCounts: Record<QaStandardCode, number> = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 };

  for (const item of directRaw) {
    const code = (STANDARD_LABEL_BY_CODE[item.standard_code] ? item.standard_code : "5") as QaStandardCode;
    standardDirectCounts[code] += 1;
  }
  for (const item of sharedRaw) {
    const code = (STANDARD_LABEL_BY_CODE[item.standard_code] ? item.standard_code : "5") as QaStandardCode;
    standardSharedCounts[code] += 1;
  }

  const standardCounts: ServiceQaStandardCount[] = STANDARD_DEFINITIONS.map(({ code, label }) => ({
    code,
    label,
    directCount: standardDirectCounts[code],
    sharedCount: standardSharedCounts[code],
    totalCount: standardDirectCounts[code] + standardSharedCounts[code],
  }));

  const hasDirectCode = directCodes.length > 0;
  const parentService = hasDirectCode ? null : resolveParentServiceRef(serviceId);

  const noDirectCodeNote = hasDirectCode
    ? null
    : parentService
      ? `${serviceLabel}には厚生労働省Q&A集の個別サービス分類コードが設けられていません。全サービス共通のQ&Aに加えて、対応する本体サービス（${parentService.label}）のQ&Aもあわせて確認してください。`
      : `${serviceLabel}には厚生労働省Q&A集の個別サービス分類コードが設けられていません。全サービス共通のQ&Aや関連サービスのQ&Aもあわせて確認してください。`;

  return {
    serviceId,
    serviceLabel,
    hasDirectCode,
    individualMappingState: relation.individual_mapping_state,
    directCodes,
    sharedGroups,
    directTotalCount: directRaw.length,
    sharedTotalCount: sharedRaw.length,
    totalCandidateCount: directRaw.length + sharedRaw.length,
    standardCounts,
    directItems: sortAndBoundItems(directRaw, "direct", directLimit),
    sharedItems: sortAndBoundItems(sharedRaw, "shared", sharedLimit),
    directLimit,
    sharedLimit,
    parentService,
    noDirectCodeNote,
    cautionNote: QA_CAUTION_NOTE,
    corpusMeta: {
      reviewStatus: qaMeta.review_status || "INGESTED_UNREVIEWED",
      sourcePage: qaMeta.source_page || "",
      sourceWorkbook: qaMeta.source_workbook || "",
      workbookSheet: qaMeta.workbook_sheets?.[0] || "介護サービスQ＆A集",
      rowsIncluded: qaMeta.rows_included || qaCorpus.length,
    },
  };
}
