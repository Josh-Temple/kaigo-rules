const synonymGroups = [
  ["サ責", "サービス提供責任者"],
  ["身体拘束", "身体的拘束", "身体拘束廃止", "身体拘束廃止未実施減算"],
  ["処遇改善", "処遇改善加算", "介護職員等処遇改善加算", "処遇改善加算i", "処遇改善加算1"],
  ["bcp", "業務継続計画", "業務継続", "業務継続計画未策定減算"],
  ["デイ", "デイサービス", "通所介護"],
  ["デイケア", "通所リハビリテーション", "通所リハ"],
  ["特養", "介護老人福祉施設", "特別養護老人ホーム"],
  ["老健", "介護老人保健施設"],
  ["ケアマネ", "介護支援専門員", "ケアマネジャー", "ケアマネージャー"],
  ["グルホ", "認知症対応型共同生活介護", "グループホーム"],
  ["小多機", "小規模多機能型居宅介護"],
  ["看多機", "看護小規模多機能型居宅介護"],
  ["地密デイ", "地域密着型通所介護"],
  ["運営指導", "実地指導"],
  ["常勤換算", "常勤換算方法"],
  ["看護師", "看護職員", "准看護師"],
  ["相談員", "生活相談員"],
  ["計画書", "計画"],
  ["看取り", "看取り介護", "看取り介護加算", "ターミナルケア"],
  ["虐待", "虐待防止", "高齢者虐待", "高齢者虐待防止", "高齢者虐待防止措置未実施減算"],
  ["訪問介護", "ホームヘルプ", "ヘルパー", "訪問介護員"],
  ["人員不足", "人員基準欠如", "人員欠如", "人員欠如減算", "人員基準欠如減算"],
  ["保存期間", "記録の整備", "2年間", "二年間", "保存"],
  ["事故報告", "事故発生時の対応", "事故発生時", "事故"],
  ["ハンコ", "判子", "押印", "捺印", "印鑑"],
  ["サイン", "署名", "自署"],
  ["機能訓練室", "機能訓練", "機能訓練指導員"],
  ["重要事項説明書", "重要事項", "内容及び手続の説明及び同意"],
  ["感染症", "感染対策", "感染症対策"],
  ["life", "科学的介護", "科学的介護推進体制加算"],
  ["3要件", "三要件", "緊急やむを得ない", "切迫性"],
  ["認められる", "緊急やむを得ない", "例外"],
  ["開催頻度", "定期的", "委員会"],
  ["提出頻度", "提出", "データ提出"],
  ["義務化", "義務", "義務付け"],
  ["配置人数", "員数", "配置", "人員基準"],
  ["対象者", "対象", "受講"],
  ["要件", "算定要件", "基準"],
] as const;

export type DatabaseSearchField = {
  value: string;
  weight?: number;
};

export type GuideEntry = {
  tag?: string;
  title: string;
  summary?: string;
  keywords?: string;
  href: string;
  sid?: string;
  priority?: number;
};

export type HandbookChapterTuple = [string, string, string?];

export type HandbookEntry = {
  sid: string;
  label: string;
  aliases?: string;
  chapters: HandbookChapterTuple[];
};

export type GuideRoleEntry = {
  sid: string;
  serviceLabel: string;
  badge?: string;
  title: string;
  summary?: string;
  keywords?: string;
  href: string;
};

export type GuideIndexData = {
  guides?: GuideEntry[];
  handbooks?: HandbookEntry[];
  roles?: GuideRoleEntry[];
};

export type RankedGuideEntry = {
  score: number;
  badge: string;
  title: string;
  summary: string;
  href: string;
};

export const normalizeDatabaseSearch = (value: string) =>
  String(value || "").normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();

const normalizedSynonymGroups: string[][] = synonymGroups.map((group) => [
  ...new Set(group.map((item) => normalizeDatabaseSearch(item)).filter(Boolean)),
]);

const synonymLookup = new Map<string, string[]>();
for (const group of normalizedSynonymGroups) {
  for (const term of group) {
    const existing = synonymLookup.get(term);
    if (existing) {
      synonymLookup.set(term, [...new Set([...existing, ...group])]);
    } else {
      synonymLookup.set(term, group);
    }
  }
}

const COMPOUND_VOCAB: string[] = [
  "高齢者虐待防止措置未実施減算",
  "看護小規模多機能型居宅介護",
  "小規模多機能型居宅介護",
  "認知症対応型共同生活介護",
  "介護職員等処遇改善加算",
  "身体拘束廃止未実施減算",
  "業務継続計画未策定減算",
  "通所リハビリテーション",
  "サービス提供責任者",
  "地域密着型通所介護",
  "認知症介護基礎研修",
  "特別養護老人ホーム",
  "介護老人福祉施設",
  "介護老人保健施設",
  "特定事業所加算",
  "重要事項説明書",
  "機能訓練指導員",
  "介護支援専門員",
  "看取り介護加算",
  "人員基準欠如",
  "協力医療機関",
  "処遇改善加算",
  "業務継続計画",
  "虐待防止委員会",
  "生活相談員",
  "居宅介護支援",
  "訪問介護員",
  "人員欠如減算",
  "常勤換算方法",
  "高齢者虐待",
  "身体拘束廃止",
  "身体的拘束",
  "身体拘束",
  "虐待防止",
  "処遇改善",
  "常勤換算",
  "人員基準",
  "設備基準",
  "運営基準",
  "人員不足",
  "人員欠如",
  "通所介護",
  "訪問介護",
  "訪問看護",
  "訪問入浴",
  "看護職員",
  "介護職員",
  "介護福祉士",
  "運営指導",
  "実地指導",
  "事故報告",
  "保存期間",
  "配置人数",
  "開催頻度",
  "提出頻度",
  "対象者",
  "義務化",
  "委員会",
  "感染症",
  "管理者",
  "看護師",
  "3要件",
  "三要件",
  "重要事項",
  "看取り",
  "life",
  "bcp",
  "減算",
  "加算",
  "兼務",
  "資格",
  "要件",
  "研修",
  "訓練",
  "記録",
  "保存",
  "同意",
  "計画",
  "策定",
]
  .map(normalizeDatabaseSearch)
  .sort((a, b) => b.length - a.length);

const TYPO_VOCAB: string[] = [
  "サービス提供責任者",
  "認知症介護基礎研修",
  "介護職員等処遇改善加算",
  "特定事業所加算",
  "重要事項説明書",
  "機能訓練指導員",
  "介護支援専門員",
  "協力医療機関",
  "看取り介護加算",
  "介護老人福祉施設",
  "介護老人保健施設",
  "業務継続計画",
  "処遇改善加算",
  "人員基準欠如",
  "生活相談員",
  "高齢者虐待",
  "身体拘束",
  "身体的拘束",
  "常勤換算",
  "運営指導",
  "通所介護",
  "訪問介護",
  "看護職員",
  "介護職員",
  "人員基準",
  "虐待防止",
].map(normalizeDatabaseSearch);

const QUERY_STOPWORDS = new Set([
  "場合",
  "できるか",
  "できる",
  "ですか",
  "ますか",
  "について",
  "とは",
  "年何回",
  "何回",
  "何年",
  "しないと",
  "策定しないと",
  "どう",
  "いつ",
  "どこ",
  "なに",
  "何",
]);

const PROTECTED_PHRASES = new Set([
  "記録の整備",
  "管理者の責務",
  "内容及び手続の説明及び同意",
  "人生の最終段階",
  "事故発生時の対応",
  "事業者の代表者",
].map(normalizeDatabaseSearch));

function charBigrams(text: string): Set<string> {
  const grams = new Set<string>();
  for (let i = 0; i < text.length - 1; i += 1) {
    grams.add(text.slice(i, i + 2));
  }
  return grams;
}

function bigramDice(a: string, b: string): number {
  if (a.length < 2 || b.length < 2) return 0;
  const ga = charBigrams(a);
  const gb = charBigrams(b);
  let overlap = 0;
  for (const g of ga) {
    if (gb.has(g)) overlap += 1;
  }
  return (2 * overlap) / (ga.size + gb.size);
}

function findTypoCorrection(token: string): string | null {
  if (token.length < 4 || synonymLookup.has(token)) return null;
  let bestCandidate: string | null = null;
  let bestScore = 0;
  for (const candidate of TYPO_VOCAB) {
    if (Math.abs(token.length - candidate.length) > 2) continue;
    const score = bigramDice(token, candidate);
    if (score >= 0.6 && score > bestScore) {
      bestScore = score;
      bestCandidate = candidate;
    }
  }
  return bestCandidate;
}

function splitCompoundByVocab(token: string): string[] | null {
  if (token.length < 5 || synonymLookup.has(token)) return null;
  const parts: string[] = [];
  let i = 0;
  let matchedChars = 0;
  while (i < token.length) {
    let matched = "";
    for (const word of COMPOUND_VOCAB) {
      if (word.length < 2 || word.length === token.length) continue;
      if (token.startsWith(word, i)) {
        matched = word;
        break;
      }
    }
    if (matched) {
      parts.push(matched);
      matchedChars += matched.length;
      i += matched.length;
    } else {
      i += 1;
    }
  }
  if (parts.length >= 2 && matchedChars / token.length >= 0.72) {
    return parts;
  }
  return null;
}

function segmentSingleToken(rawToken: string): string[] {
  const token = normalizeDatabaseSearch(rawToken);
  if (!token) return [];
  if (synonymLookup.has(token) || PROTECTED_PHRASES.has(token)) {
    return [token];
  }

  // Rewrite common natural-language query patterns into clean content tokens
  let cleaned = token
    .replace(/が認められる場合$/u, " 認められる")
    .replace(/はできるか$/u, "")
    .replace(/できるか$/u, "")
    .replace(/策定しないと/u, " ")
    .replace(/しないと/u, " ")
    .replace(/は年何回$/u, "")
    .replace(/年何回$/u, "")
    .replace(/は何年/u, " ")
    .replace(/何年/u, " ")
    .replace(/について$/u, "")
    .replace(/ですか$/u, "")
    .replace(/ますか$/u, "")
    .replace(/とは$/u, "")
    .replace(/の場合$/u, "")
    .trim();

  if (!cleaned) return [token];

  // Split on whitespace introduced above and Japanese particles between content chunks
  const coarsePieces = cleaned
    .split(/[\s、。・「」『』（）()？?！!]+/u)
    .filter(Boolean)
    .flatMap((piece) => {
      if (synonymLookup.has(piece) || PROTECTED_PHRASES.has(piece)) return [piece];
      // Split on particles only if piece has >= 4 chars and contains a particle separating >= 2-char chunks
      if (piece.length >= 4 && /[のがはをにでと]/u.test(piece)) {
        const sub = piece.split(/[のがはをにでと]+/u).filter((s) => s.length >= 2);
        if (sub.length >= 1) return sub;
      }
      return [piece];
    });

  const result: string[] = [];
  for (const piece of coarsePieces) {
    if (!piece || QUERY_STOPWORDS.has(piece)) continue;
    if (synonymLookup.has(piece)) {
      result.push(piece);
      continue;
    }
    const compound = splitCompoundByVocab(piece);
    if (compound) {
      for (const c of compound) {
        if (!QUERY_STOPWORDS.has(c)) result.push(c);
      }
    } else {
      result.push(piece);
    }
  }

  return result.length ? [...new Set(result)] : [token];
}

const expandTerm = (term: string) => {
  const normalized = normalizeDatabaseSearch(term);
  const group = synonymLookup.get(normalized);
  if (group) return group;
  const corrected = findTypoCorrection(normalized);
  if (corrected) {
    const correctedGroup = synonymLookup.get(corrected) || [corrected];
    return [...new Set([normalized, ...correctedGroup])];
  }
  return [normalized];
};

export const databaseSearchTerms = (query: string) => {
  const normalized = normalizeDatabaseSearch(query);
  if (!normalized) return [];
  const rawTokens = normalized.split(" ").filter(Boolean);
  const segmented = rawTokens.flatMap(segmentSingleToken);
  const uniqueTokens = [...new Set(segmented)].filter(Boolean);
  return uniqueTokens.map(expandTerm);
};

export const databaseHighlightTerms = (query: string) => {
  const expanded = new Set(databaseSearchTerms(query).flat());
  return [...expanded].filter(Boolean).sort((a, b) => b.length - a.length);
};

function countOccurrences(haystack: string, needle: string, cap = 5): number {
  let count = 0;
  let pos = 0;
  while (count < cap) {
    const idx = haystack.indexOf(needle, pos);
    if (idx < 0) break;
    count += 1;
    pos = idx + needle.length;
  }
  return count;
}

const fieldScoreForAlternatives = (
  field: DatabaseSearchField,
  alternatives: string[],
) => {
  const haystack = normalizeDatabaseSearch(field.value || "");
  if (!haystack) return 0;
  const weight = field.weight ?? 1;
  const lenRatio = Math.min(8, Math.max(0.25, haystack.length / 80));

  let best = 0;
  for (const alternative of alternatives) {
    if (!alternative || !haystack.includes(alternative)) continue;
    if (haystack === alternative) {
      best = Math.max(best, weight * 4.5);
    } else if (haystack.startsWith(alternative)) {
      best = Math.max(best, weight * 2.5);
    } else {
      const tf = countOccurrences(haystack, alternative, 5);
      // BM25-inspired TF saturation and field-length normalization
      const k1 = 1.2;
      const b = 0.45;
      const tfNorm = (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * lenRatio));
      best = Math.max(best, weight * (0.75 + 0.75 * tfNorm));
    }
  }
  return best;
};

export function scoreDatabaseSearch(
  fields: DatabaseSearchField[],
  query: string,
) {
  const terms = databaseSearchTerms(query);
  if (!terms.length) return 0;

  let score = 0;
  for (const alternatives of terms) {
    const best = Math.max(
      0,
      ...fields.map((field) =>
        fieldScoreForAlternatives(field, alternatives),
      ),
    );
    if (!best) return 0;
    score += best;
  }

  const normalizedQuery = normalizeDatabaseSearch(query);
  if (normalizedQuery) {
    const phraseBonus = Math.max(
      0,
      ...fields.map((field) => {
        const haystack = normalizeDatabaseSearch(field.value || "");
        const weight = field.weight ?? 1;
        return haystack.includes(normalizedQuery) ? weight * 2 : 0;
      }),
    );
    score += phraseBonus;
  }

  return score;
}

export function rankDatabaseSearch<T>(
  records: T[],
  query: string,
  fieldsForRecord: (record: T) => DatabaseSearchField[],
) {
  if (!query.trim()) return [];

  return records
    .map((record, index) => ({
      record,
      index,
      score: scoreDatabaseSearch(fieldsForRecord(record), query),
    }))
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((row) => row.record);
}

export type QaGroupedItem = {
  id: string;
  href: string;
  serviceCode: string;
  serviceLabel: string;
  scope: string;
  issuedSource: string;
  number: string;
};

export type QaRelatedRevision = {
  id: string;
  href: string;
  title: string;
  answer: string;
  serviceCode: string;
  serviceLabel: string;
  scope: string;
  issuedSource: string;
  number: string;
  relation: "superseded" | "amended" | "older_revision" | "different_answer" | "deleted";
  isDeleted?: boolean;
  groupedServices?: string[];
  groupedItems?: QaGroupedItem[];
};

export type DatabaseSearchDedupeInput = {
  id?: string;
  title?: string;
  question?: string;
  answer?: string;
  excerpt?: string;
  excerptField?: number;
  fields?: DatabaseSearchField[];
  href?: string;
  serviceCode?: string;
  service_code?: string;
  serviceLabel?: string;
  service_label?: string;
  scope?: string;
  currentServiceScope?: string;
  current_service_scope?: string;
  issuedSource?: string;
  issued_source?: string;
  number?: string;
  supersedesQaIds?: string[];
  supersedes_qa_ids?: string[];
  amendsQaIds?: string[];
  amends_qa_ids?: string[];
  isDeleted?: boolean;
  is_deleted?: boolean;
};

export type DedupedDatabaseSearchResult<T extends DatabaseSearchDedupeInput> = T & {
  groupedItems?: QaGroupedItem[];
  groupedDuplicates?: QaGroupedItem[];
  groupedServices?: string[];
  mergedServiceLabels?: string[];
  relatedRevisions?: QaRelatedRevision[];
  relatedVersions?: QaRelatedRevision[];
};

function normalizeFullQaText(value: string): string {
  return normalizeDatabaseSearch(value).replace(
    /[\s「」『』（）()、。・.,:;!?？！]/gu,
    "",
  );
}

function normalizeQaNumber(value: string): string {
  return normalizeDatabaseSearch(value)
    .replace(/[‐‑–—―−]/gu, "-")
    .replace(/\s+/gu, "");
}

function extractRowQuestion(row: DatabaseSearchDedupeInput): string {
  return String(row.question ?? row.title ?? "");
}

function extractRowAnswer(row: DatabaseSearchDedupeInput): string {
  if (typeof row.answer === "string") return row.answer;
  if (
    Number.isInteger(row.excerptField) &&
    Array.isArray(row.fields) &&
    row.fields[row.excerptField as number]
  ) {
    return String(row.fields[row.excerptField as number]?.value || "");
  }
  if (typeof row.excerpt === "string") return row.excerpt;
  return "";
}

function extractRowIssuedSource(row: DatabaseSearchDedupeInput): string {
  return String(row.issuedSource ?? row.issued_source ?? "");
}

function extractRowServiceCode(row: DatabaseSearchDedupeInput): string {
  return String(row.serviceCode ?? row.service_code ?? "");
}

function extractRowServiceLabel(row: DatabaseSearchDedupeInput): string {
  return String(
    row.serviceLabel ??
      row.service_label ??
      row.scope ??
      row.currentServiceScope ??
      row.current_service_scope ??
      row.serviceCode ??
      row.service_code ??
      "",
  ).trim();
}

function extractRowHref(row: DatabaseSearchDedupeInput): string {
  if (typeof row.href === "string" && row.href) return row.href;
  if (row.id) return "/qa/" + encodeURIComponent(String(row.id));
  return "";
}

function extractIdList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => String(item || "").trim()).filter(Boolean);
}

function isContinuationQaRow(question: string, answer: string): boolean {
  const a = normalizeDatabaseSearch(answer);
  const q = normalizeDatabaseSearch(question);
  return (
    /^[（(]?\s*(上の行の続き|前の行の続き|続き|前項の続き)\s*[）)]?/u.test(a) ||
    /^[（(]?\s*(上の行の続き|前の行の続き)\s*[）)]?/u.test(q)
  );
}

function isDeletedQaRow(row: DatabaseSearchDedupeInput, answer: string): boolean {
  if (row.isDeleted === true || row.is_deleted === true) return true;
  const a = normalizeDatabaseSearch(answer);
  if (!a) return false;
  if (/^[（(]?\s*削除(済み?)?\s*[）)]?$/u.test(a)) return true;
  if (/^(※\s*)?(本(問|q&a|qa)は)?[^\n。]{0,80}により削除/u.test(a)) return true;
  if (/本(問|q&a|qa)は[^\n。]{0,80}(により削除|削除され|廃止され)/u.test(a)) return true;
  if (
    /(により削除(され|済み?|しました)?|削除済み)[。.\s]*$/u.test(a) &&
    !/問\s*\d+[^\n。]{0,30}により削除されたが/u.test(a)
  ) {
    return true;
  }
  return false;
}

function extractIssuedRecency(issuedSource: string): { dateNum: number; volNum: number } {
  const s = normalizeDatabaseSearch(issuedSource);
  let dateNum = 0;
  let m = s.match(/令和\s*(元|\d+)\s*年\s*(\d+)\s*月\s*(\d+)\s*日/u);
  if (m) {
    const y = m[1] === "元" ? 1 : Number(m[1]);
    dateNum = (2018 + y) * 10000 + Number(m[2]) * 100 + Number(m[3]);
  } else if ((m = s.match(/平成\s*(元|\d+)\s*年\s*(\d+)\s*月\s*(\d+)\s*日/u))) {
    const y = m[1] === "元" ? 1 : Number(m[1]);
    dateNum = (1988 + y) * 10000 + Number(m[2]) * 100 + Number(m[3]);
  } else if ((m = s.match(/(20\d{2})\s*[年./-]\s*(\d{1,2})\s*[月./-]\s*(\d{1,2})/u))) {
    dateNum = Number(m[1]) * 10000 + Number(m[2]) * 100 + Number(m[3]);
  } else if ((m = s.match(/^(元|\d{1,2})\s*\.\s*(\d{1,2})\s*\.\s*(\d{1,2})/u))) {
    const y = m[1] === "元" ? 1 : Number(m[1]);
    const year = m[1] === "元" || y <= 11 ? 2018 + y : 1988 + y;
    dateNum = year * 10000 + Number(m[2]) * 100 + Number(m[3]);
  } else if ((m = s.match(/令和\s*(元|\d+)\s*年度/u))) {
    const y = m[1] === "元" ? 1 : Number(m[1]);
    dateNum = (2018 + y) * 10000;
  } else if ((m = s.match(/平成\s*(元|\d+)\s*年度/u))) {
    const y = m[1] === "元" ? 1 : Number(m[1]);
    dateNum = (1988 + y) * 10000;
  } else if ((m = s.match(/(20\d{2})\s*年度/u))) {
    dateNum = Number(m[1]) * 10000;
  }

  const vm = s.match(/(?:vol|voi)[.,\s]*(\d+)/u);
  const volNum = vm ? Number(vm[1]) : 0;
  return { dateNum, volNum };
}

function toGroupedItem(row: DatabaseSearchDedupeInput): QaGroupedItem {
  return {
    id: String(row.id || ""),
    href: extractRowHref(row),
    serviceCode: extractRowServiceCode(row),
    serviceLabel: extractRowServiceLabel(row),
    scope: String(row.scope || ""),
    issuedSource: extractRowIssuedSource(row),
    number: String(row.number || ""),
  };
}

export function dedupeDatabaseSearchResults<T extends DatabaseSearchDedupeInput>(
  records: T[],
): DedupedDatabaseSearchResult<T>[] {
  if (!Array.isArray(records) || records.length <= 1) {
    return Array.isArray(records) ? [...records] : [];
  }

  type TierAGroup = {
    rep: T;
    items: T[];
    firstIndex: number;
    continuation: boolean;
    qNorm: string;
    aNorm: string;
    srcNorm: string;
    numNorm: string;
    isDeleted: boolean;
    recency: { dateNum: number; volNum: number };
  };

  // Stage 1: Exact ID dedupe + Tier A (exact same issuedSource + number + full question + full answer)
  const seenExactIds = new Set<string>();
  const tierAGroups: TierAGroup[] = [];
  const tierAIndexByKey = new Map<string, number>();

  for (let idx = 0; idx < records.length; idx += 1) {
    const row = records[idx];
    const rowId = String(row.id || "").trim();
    if (rowId) {
      if (seenExactIds.has(rowId)) continue;
      seenExactIds.add(rowId);
    }

    const question = extractRowQuestion(row);
    const answer = extractRowAnswer(row);
    const issuedSource = extractRowIssuedSource(row);
    const number = String(row.number || "");
    const continuation = isContinuationQaRow(question, answer);
    const qNorm = normalizeFullQaText(question);
    const aNorm = normalizeFullQaText(answer);
    const srcNorm = normalizeFullQaText(issuedSource);
    const numNorm = normalizeQaNumber(number);

    if (!continuation && qNorm && aNorm) {
      const tierAKey = `${srcNorm}\u0000${numNorm}\u0000${qNorm}\u0000${aNorm}`;
      const existingIdx = tierAIndexByKey.get(tierAKey);
      if (existingIdx !== undefined) {
        tierAGroups[existingIdx].items.push(row);
        continue;
      }
      tierAIndexByKey.set(tierAKey, tierAGroups.length);
    }

    tierAGroups.push({
      rep: row,
      items: [row],
      firstIndex: idx,
      continuation,
      qNorm,
      aNorm,
      srcNorm,
      numNorm,
      isDeleted: isDeletedQaRow(row, answer),
      recency: extractIssuedRecency(issuedSource),
    });
  }

  // Stage 2: Tier B (explicit supersedes/amends relations or identical full question with different source/answer)
  const parent = tierAGroups.map((_, i) => i);
  const find = (x: number): number => {
    let cur = x;
    while (parent[cur] !== cur) {
      parent[cur] = parent[parent[cur]];
      cur = parent[cur];
    }
    return cur;
  };
  const union = (x: number, y: number) => {
    const rx = find(x);
    const ry = find(y);
    if (rx !== ry) parent[ry] = rx;
  };

  const groupIndexById = new Map<string, number>();
  for (let gi = 0; gi < tierAGroups.length; gi += 1) {
    for (const item of tierAGroups[gi].items) {
      const id = String(item.id || "").trim();
      if (id) groupIndexById.set(id, gi);
    }
  }

  const supersededGroupIndices = new Set<number>();
  const amendedGroupIndices = new Set<number>();

  for (let gi = 0; gi < tierAGroups.length; gi += 1) {
    const g = tierAGroups[gi];
    if (g.continuation) continue;
    for (const item of g.items) {
      const supIds = [
        ...extractIdList(item.supersedesQaIds),
        ...extractIdList(item.supersedes_qa_ids),
      ];
      for (const targetId of supIds) {
        const targetGi = groupIndexById.get(targetId);
        if (targetGi !== undefined && targetGi !== gi && !tierAGroups[targetGi].continuation) {
          union(gi, targetGi);
          supersededGroupIndices.add(targetGi);
        }
      }
      const amendIds = [
        ...extractIdList(item.amendsQaIds),
        ...extractIdList(item.amends_qa_ids),
      ];
      for (const targetId of amendIds) {
        const targetGi = groupIndexById.get(targetId);
        if (targetGi !== undefined && targetGi !== gi && !tierAGroups[targetGi].continuation) {
          union(gi, targetGi);
          amendedGroupIndices.add(targetGi);
        }
      }
    }
  }

  const groupsByFullQuestion = new Map<string, number[]>();
  for (let gi = 0; gi < tierAGroups.length; gi += 1) {
    const g = tierAGroups[gi];
    if (g.continuation || !g.qNorm) continue;
    const list = groupsByFullQuestion.get(g.qNorm);
    if (list) list.push(gi);
    else groupsByFullQuestion.set(g.qNorm, [gi]);
  }

  for (const indices of groupsByFullQuestion.values()) {
    if (indices.length <= 1) continue;
    for (let i = 0; i < indices.length; i += 1) {
      for (let j = i + 1; j < indices.length; j += 1) {
        const g1 = tierAGroups[indices[i]];
        const g2 = tierAGroups[indices[j]];
        // Keep distinct question numbers in the same issued document completely independent (Tier C)
        if (g1.srcNorm === g2.srcNorm && g1.numNorm && g2.numNorm && g1.numNorm !== g2.numNorm) {
          continue;
        }
        union(indices[i], indices[j]);
      }
    }
  }

  const components = new Map<number, number[]>();
  for (let gi = 0; gi < tierAGroups.length; gi += 1) {
    const root = find(gi);
    const list = components.get(root);
    if (list) list.push(gi);
    else components.set(root, [gi]);
  }

  const compareRepresentative = (aIdx: number, bIdx: number): number => {
    const a = tierAGroups[aIdx];
    const b = tierAGroups[bIdx];
    // 1. Non-deleted rows always beat deleted rows
    if (a.isDeleted !== b.isDeleted) return a.isDeleted ? 1 : -1;
    // 2. Non-superseded rows beat explicitly superseded rows
    const aSup = supersededGroupIndices.has(aIdx);
    const bSup = supersededGroupIndices.has(bIdx);
    if (aSup !== bSup) return aSup ? 1 : -1;
    // 3. Newer issued date wins
    if (a.recency.dateNum !== b.recency.dateNum) return b.recency.dateNum - a.recency.dateNum;
    // 4. Higher Vol number wins
    if (a.recency.volNum !== b.recency.volNum) return b.recency.volNum - a.recency.volNum;
    // 5. Preserve original search ranking order
    return a.firstIndex - b.firstIndex;
  };

  const assembled: { order: number; row: DedupedDatabaseSearchResult<T> }[] = [];

  for (const memberIndices of components.values()) {
    const sortedMembers = [...memberIndices].sort(compareRepresentative);
    const repGroupIdx = sortedMembers[0];
    const repGroup = tierAGroups[repGroupIdx];
    const minFirstIndex = Math.min(...memberIndices.map((gi) => tierAGroups[gi].firstIndex));

    const otherTierAItems = repGroup.items.slice(1).map(toGroupedItem);
    const groupedServices = [
      ...new Set(otherTierAItems.map((item) => item.serviceLabel).filter(Boolean)),
    ];
    const mergedServiceLabels = [
      ...new Set(repGroup.items.map((item) => extractRowServiceLabel(item)).filter(Boolean)),
    ];

    const relatedRevisions: QaRelatedRevision[] = sortedMembers.slice(1).map((gi) => {
      const g = tierAGroups[gi];
      const answer = extractRowAnswer(g.rep);
      const itemServices = [
        ...new Set(g.items.map((item) => extractRowServiceLabel(item)).filter(Boolean)),
      ];
      const revGroupedItems = g.items.slice(1).map(toGroupedItem);
      let relation: QaRelatedRevision["relation"];
      if (g.isDeleted) {
        relation = "deleted";
      } else if (supersededGroupIndices.has(gi)) {
        relation = "superseded";
      } else if (amendedGroupIndices.has(gi)) {
        relation = "amended";
      } else if (g.srcNorm !== repGroup.srcNorm) {
        relation = "older_revision";
      } else {
        relation = "different_answer";
      }
      return {
        id: String(g.rep.id || ""),
        href: extractRowHref(g.rep),
        title: extractRowQuestion(g.rep),
        answer,
        serviceCode: extractRowServiceCode(g.rep),
        serviceLabel: extractRowServiceLabel(g.rep),
        scope: String(g.rep.scope || ""),
        issuedSource: extractRowIssuedSource(g.rep),
        number: String(g.rep.number || ""),
        relation,
        ...(g.isDeleted ? { isDeleted: true } : {}),
        ...(itemServices.length > 1 ? { groupedServices: itemServices } : {}),
        ...(revGroupedItems.length > 0 ? { groupedItems: revGroupedItems } : {}),
      };
    });

    if (otherTierAItems.length === 0 && relatedRevisions.length === 0) {
      assembled.push({ order: minFirstIndex, row: repGroup.rep });
    } else {
      const enriched: DedupedDatabaseSearchResult<T> = { ...repGroup.rep };
      if (otherTierAItems.length > 0) {
        enriched.groupedItems = otherTierAItems;
        enriched.groupedDuplicates = otherTierAItems;
        enriched.groupedServices = groupedServices;
        enriched.mergedServiceLabels = mergedServiceLabels;
      }
      if (relatedRevisions.length > 0) {
        enriched.relatedRevisions = relatedRevisions;
        enriched.relatedVersions = relatedRevisions;
      }
      assembled.push({ order: minFirstIndex, row: enriched });
    }
  }

  assembled.sort((a, b) => a.order - b.order);
  return assembled.map((entry) => entry.row);
}

export function rankGuideEntries(
  guideIndex: GuideIndexData,
  rawQuery: string,
  selectedServiceId = "",
): RankedGuideEntry[] {
  const terms = databaseSearchTerms(rawQuery);
  if (!terms.length) return [];

  const scored: RankedGuideEntry[] = [];
  const seenHref = new Set<string>();

  for (const g of guideIndex.guides || []) {
    if (selectedServiceId && g.sid && g.sid !== selectedServiceId) continue;
    const score = scoreDatabaseSearch(
      [
        { value: g.title, weight: 12 },
        { value: g.summary || "", weight: 7 },
        { value: g.keywords || "", weight: 6 },
        { value: g.tag || "", weight: 4 },
      ],
      rawQuery,
    );
    if (score > 0) {
      scored.push({
        score: score + (g.priority ?? 6),
        badge: g.tag || "横断ガイド",
        title: g.title,
        summary: g.summary || "",
        href: g.href,
      });
    }
  }

  for (const r of guideIndex.roles || []) {
    if (selectedServiceId && r.sid !== selectedServiceId) continue;
    const score = scoreDatabaseSearch(
      [
        { value: r.title, weight: 11 },
        { value: r.serviceLabel, weight: 7 },
        { value: r.summary || "", weight: 6 },
        { value: r.keywords || "", weight: 6 },
      ],
      rawQuery,
    );
    if (score > 0) {
      scored.push({
        score: score + 4 + (selectedServiceId && r.sid === selectedServiceId ? 6 : 0),
        badge: r.badge || "職種・要件",
        title: r.title,
        summary: r.summary || "",
        href: r.href,
      });
    }
  }

  for (const hb of guideIndex.handbooks || []) {
    if (selectedServiceId && hb.sid !== selectedServiceId) continue;
    const aliases = hb.aliases || "";
    for (const ch of hb.chapters || []) {
      const slug = ch[0];
      const chTitle = ch[1];
      const chSummary = ch[2] || "";
      const combined = hb.label + " " + chTitle;
      const score = scoreDatabaseSearch(
        [
          { value: combined, weight: 9 },
          { value: hb.label + " " + aliases, weight: 6 },
          { value: chTitle, weight: 8 },
          { value: chSummary, weight: 4 },
        ],
        rawQuery,
      );
      if (score > 0) {
        scored.push({
          score: score + (selectedServiceId && hb.sid === selectedServiceId ? 6 : 0),
          badge: "サービス別手引",
          title: hb.label + "｜" + chTitle,
          summary: chSummary || hb.label + "の整理ページ（当サイトの解説・確認ポイント）",
          href: "../../handbook/" + hb.sid + "/" + slug + ".html",
        });
      }
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const top: RankedGuideEntry[] = [];
  for (const item of scored) {
    if (seenHref.has(item.href)) continue;
    seenHref.add(item.href);
    top.push(item);
    if (top.length >= 5) break;
  }
  return top;
}

export function databaseSearchExcerpt(
  value: string,
  query: string,
  max = 180,
) {
  const clean = String(value || "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;

  const normalized = normalizeDatabaseSearch(clean);
  const alternatives = databaseSearchTerms(query).flat();
  const hitIndexes = alternatives
    .map((term) => normalized.indexOf(term))
    .filter((index) => index >= 0);
  const firstHit = hitIndexes.length ? Math.min(...hitIndexes) : -1;

  if (firstHit < 0) return clean.slice(0, max) + "…";

  const contextBefore = Math.floor(max * 0.35);
  let start = Math.max(0, firstHit - contextBefore);
  let end = Math.min(clean.length, start + max);

  if (end === clean.length) {
    start = Math.max(0, end - max);
  }

  return [
    start > 0 ? "…" : "",
    clean.slice(start, end),
    end < clean.length ? "…" : "",
  ].join("");
}

export function matchesDatabaseSearch(value: string, query: string) {
  return scoreDatabaseSearch([{ value }], query) > 0;
}
