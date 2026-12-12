import standards from "../../data/ordinance37-nodes.json" with { type: "json" };
import standards34 from "../../data/shared/standards/community-based-standards/nodes.json" with { type: "json" };
import standards35 from "../../data/shared/standards/preventive-services-standards/nodes.json" with { type: "json" };
import standards36 from "../../data/shared/standards/preventive-community-based-standards/nodes.json" with { type: "json" };
import standards38 from "../../data/shared/standards/care-management-standards/nodes.json" with { type: "json" };
import standardsPreventiveSupport from "../../data/shared/standards/preventive-support-standards/nodes.json" with { type: "json" };
import standards39 from "../../data/shared/standards/elderly-welfare-facility-standards/nodes.json" with { type: "json" };
import standards40 from "../../data/shared/standards/geriatric-health-services-facility-standards/nodes.json" with { type: "json" };
import standardsMedicalFacility from "../../data/shared/standards/long-term-care-medical-facility-standards/nodes.json" with { type: "json" };
import careAct from "../../data/care-insurance-act-nodes.json" with { type: "json" };
import personnel from "../../data/notice-personnel-current-text-candidates.json" with { type: "json" };
import equipment from "../../data/notice-equipment-current-text-candidates.json" with { type: "json" };
import operations from "../../data/notice-operation-modern-current-text-candidates.json" with { type: "json" };
import legacyOperations from "../../data/notice-operation-legacy-current-text-candidates.json" with { type: "json" };
import feeGuidance from "../../data/fee-guidance-current-text-candidates.json" with { type: "json" };
import fees from "../../data/remuneration-current-text.json" with { type: "json" };
import feeIndex from "../../data/remuneration-current-skeleton.json" with { type: "json" };
import qaCorpus from "../../data/qa-corpus.json" with { type: "json" };
import qaMeta from "../../data/qa-corpus-meta.json" with { type: "json" };
import sources from "../../data/sources.json" with { type: "json" };
import delegated from "../../data/remuneration-delegated-nodes.json" with { type: "json" };
import delegatedCorpus from "../../data/shared/remuneration-delegated/national-corpus.json" with { type: "json" };
import { conciseFeeLocator } from "./dayservice-source-layout.ts";

/** Shared data-driven national source reader engine reusable across all services. */
export type ReaderReference = {
  family: "law" | "standard" | "notice" | "fee" | "fee-guidance" | "delegated";
  id: string;
  label?: string;
  part?: string;
  readAcross?: boolean;
};

export type ReaderTopic = {
  id: string;
  title: string;
  basis: ReaderReference[];
  interpretation?: ReaderReference[];
  qa?: string[];
  local?: string;
  note?: string;
  criteria?: ReaderReference[];
  readerQuestions?: readonly string[];
  qaSearchQuery?: string;
  readerSummary?: string;
  readerConditions?: readonly string[];
  readerExceptions?: readonly string[];
  officialQaFurther?: { number: string; label: string; url: string; explanation?: string; issuedLabel?: string }[];
  regulatoryUpdate?: {
    message: string;
    officialLabel: string;
    officialUrl: string;
    relatedDocuments?: readonly { label: string; url: string }[];
  };
};

export type ReaderGroup = { title: string; topics: ReaderTopic[] };

export type ReaderExcerpt = {
  id: string;
  label: string;
  text: string;
  sourceTitle: string;
  locator: string;
  links: { label: string; url: string }[];
  caution?: string;
  readAcross: boolean;
};

export type ReaderExcerptOptions = {
  readAcrossLabel?: string;
};

export type QaLocator = {
  number: string;
  page?: number;
  url: string;
  collection?: boolean;
  issuedLabel?: string;
};

export type ResolvedNationalQa = (typeof qaCorpus)[number] & {
  number: string;
  originalUrl: string;
  workbookUrl: string;
  citationLabel: string;
  scopeNote?: string;
  issuedLabel: string;
};

export type QaIndexEntry = {
  chapterId: string;
  topicId: string;
  topicTitle: string;
  qa: ResolvedNationalQa;
};

type StandardNode = {
  id: string;
  caption?: string;
  official_text?: string;
  source_url?: string;
};

const allStandardNodes: StandardNode[] = [
  ...standards,
  ...standards34,
  ...standards35,
  ...standards36,
  ...standards38,
  ...standardsPreventiveSupport,
  ...standards39,
  ...standards40,
  ...standardsMedicalFacility,
];
const standardById = new Map(allStandardNodes.map(row => [row.id, row]));
const lawById = new Map(careAct.map(row => [row.id, row]));
const feeById = new Map(fees.map(row => [row.fee_id, row]));
const feeTitles = new Map(feeIndex.map(row => [row.id, row.title]));
const qaById = new Map(qaCorpus.map(row => [row.id, row]));
const sourceById = new Map(sources.map(row => [row.id, row]));
const noticeById = new Map(
  [...personnel.items, ...equipment.items, ...operations.items, ...legacyOperations.items].map(row => [row.notice_id, row]),
);
const feeGuidanceById = new Map(feeGuidance.items.map(row => [row.guidance_id, row]));
type SharedDelegatedNode = {
  canonical_node_id: string;
  source_id: string;
  item_label?: string;
  heading: string;
  source_locator?: { pages?: number[]; heading?: string };
  official_text?: string;
  text_storage?: { kind: string; legacy_node_id?: string };
};
type SharedDelegatedDoc = {
  source_id: string;
  title: string;
  official_url: string;
  pages?: { page: number; url: string }[];
};
const delegatedById = new Map(delegated.map(row => [row.id, row]));
const delegatedCorpusById = new Map(
  (delegatedCorpus.nodes as SharedDelegatedNode[]).map(node => [node.canonical_node_id, node]),
);
const delegatedDocById = new Map(
  (delegatedCorpus.documents as SharedDelegatedDoc[]).map(doc => [doc.source_id, doc]),
);
const standardUrl = "https://www.mhlw.go.jp/web/t_doc?dataId=82999404&dataType=0";

const standardCorpusMeta: Record<string, { sourceTitle: string; linkLabel: string; fixedUrl?: string }> = {
  ordinance37: {
    sourceTitle: "指定居宅サービス等の事業の人員、設備及び運営に関する基準（厚生省令第37号）",
    linkLabel: "厚生労働省の条文を確認",
    fixedUrl: standardUrl,
  },
  standards34: {
    sourceTitle: "指定地域密着型サービスの事業の人員、設備及び運営に関する基準（厚生労働省令第34号）",
    linkLabel: "e-Govの条文を確認",
  },
  standards35: {
    sourceTitle: "指定介護予防サービス等の事業の人員、設備及び運営並びに指定介護予防サービス等に係る介護予防のための効果的な支援の方法に関する基準（厚生労働省令第35号）",
    linkLabel: "e-Govの条文を確認",
  },
  standards36: {
    sourceTitle: "指定地域密着型介護予防サービスの事業の人員、設備及び運営並びに指定地域密着型介護予防サービスに係る介護予防のための効果的な支援の方法に関する基準（厚生労働省令第36号）",
    linkLabel: "e-Govの条文を確認",
  },
  standards38: {
    sourceTitle: "指定居宅介護支援等の事業の人員及び運営に関する基準（厚生省令第38号）",
    linkLabel: "e-Govの条文を確認",
  },
  "standards-preventive-support": {
    sourceTitle: "指定介護予防支援等の事業の人員及び運営並びに指定介護予防支援等に係る介護予防のための効果的な支援の方法に関する基準（厚生労働省令第37号）",
    linkLabel: "e-Govの条文を確認",
  },
  standards39: {
    sourceTitle: "指定介護老人福祉施設の人員、設備及び運営に関する基準（厚生省令第39号）",
    linkLabel: "e-Govの条文を確認",
  },
  standards40: {
    sourceTitle: "介護老人保健施設の人員、施設及び設備並びに運営に関する基準（厚生省令第40号）",
    linkLabel: "e-Govの条文を確認",
  },
  "standards-medical-facility": {
    sourceTitle: "介護医療院の人員、施設及び設備並びに運営に関する基準（厚生労働省令第5号）",
    linkLabel: "e-Govの条文を確認",
  },
};

export function nationalSourceUrl(value: string): string | null {
  if (value !== value.trim() || /[\u0000-\u0020\u007f\\]/u.test(value)) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.port &&
      (url.hostname === "mhlw.go.jp" || url.hostname.endsWith(".mhlw.go.jp") || url.hostname === "laws.e-gov.go.jp")
      ? url.href
      : null;
  } catch {
    return null;
  }
}

const iroha = "イロハニホヘトチリヌルヲ";
const standardIdPattern =
  /^(ordinance37|standards34|standards35|standards36|standards38|standards-preventive-support|standards39|standards40|standards-medical-facility)\.article\.([0-9-]+)(?:\.p\.(\d+))?(?:\.i\.(\d+))?(?:\.s1\.(\d+))?(?:\.s2\.(\d+))?$/;

function standardLocator(id: string): string {
  const match = standardIdPattern.exec(id);
  if (!match) throw new Error(`Unrecognised standard reference: ${id}`);
  const [article, branch] = match[2].split("-");
  const sub = match[5] ? iroha[Number(match[5]) - 1] || `(${match[5]})` : "";
  const sub2 = match[6] ? `(${match[6]})` : "";
  return `第${article}条${branch ? `の${branch}` : ""}${match[3] ? `第${match[3]}項` : ""}${match[4] ? `第${match[4]}号` : ""}${sub}${sub2}`;
}

/** Select a complete numbered paragraph; never cut at a fixed character count. */
export function numberedNoticePart(text: string, marker?: string): string {
  if (!marker) return text;
  const markers = "①②③④⑤⑥⑦⑧⑨⑩";
  const index = markers.indexOf(marker);
  if (marker.length !== 1 || index < 0) throw new Error(`Invalid notice marker: ${marker}`);
  const start = text.indexOf(marker);
  if (start < 0) throw new Error(`Missing notice marker: ${marker}`);
  // A paragraph may refer to itself (e.g. 「以下⑤について同じ」).
  const end = index < markers.length - 1 ? text.indexOf(markers[index + 1], start + 1) : -1;
  return end < 0 ? text.slice(start) : text.slice(start, end);
}

export function readerExcerpt(ref: ReaderReference, options?: ReaderExcerptOptions): ReaderExcerpt {
  if (ref.family === "delegated") {
    const legacyDirect = delegatedById.get(ref.id);
    if (legacyDirect?.official_text) {
      const source = sourceById.get(legacyDirect.source_id);
      return {
        id: legacyDirect.id,
        label: ref.label || legacyDirect.heading,
        text: legacyDirect.official_text,
        sourceTitle: source?.title || "厚生労働大臣が定める基準（別告示）",
        locator: legacyDirect.heading.split(" ")[0],
        links: [{ label: "厚生労働省の別告示を確認", url: legacyDirect.source_url }],
        caution: "別告示の掲載本文です。適用版・後続改正と、報酬告示・留意事項との照合は未完了です。",
        readAcross: false,
      };
    }
    const node = delegatedCorpusById.get(ref.id);
    if (!node) throw new Error(`Missing delegated node: ${ref.id}`);
    const legacyRef =
      node.text_storage?.kind === "LEGACY_REFERENCE" && node.text_storage.legacy_node_id
        ? delegatedById.get(node.text_storage.legacy_node_id)
        : undefined;
    const text = legacyRef?.official_text || node.official_text;
    if (!text) throw new Error(`Missing delegated text: ${ref.id}`);
    const doc = delegatedDocById.get(node.source_id);
    const source = sourceById.get(node.source_id);
    const firstPage = node.source_locator?.pages?.[0];
    const pageUrl = firstPage !== undefined ? doc?.pages?.find(p => p.page === firstPage)?.url : undefined;
    const url = legacyRef?.source_url || pageUrl || doc?.official_url || "https://www.mhlw.go.jp/";
    return {
      id: node.canonical_node_id,
      label: ref.label || node.heading,
      text,
      sourceTitle: source?.title || doc?.title || "厚生労働大臣が定める基準（別告示）",
      locator: node.item_label || node.heading.split(" ")[0],
      links: [{ label: "厚生労働省の別告示を確認", url }],
      caution: "別告示の掲載本文です。適用版・後続改正と、報酬告示・留意事項との照合は未完了です。",
      readAcross: false,
    };
  }
  if (ref.family === "law") {
    const row = lawById.get(ref.id);
    if (!row?.official_text) throw new Error(`Missing law text: ${ref.id}`);
    return {
      id: row.id,
      label: ref.label || "介護保険法",
      text: row.official_text,
      sourceTitle: "介護保険法",
      locator: row.source_locator,
      links: [{ label: "e-Govの条文を確認", url: row.source_url }],
      readAcross: false,
    };
  }
  if (ref.family === "standard") {
    const row = standardById.get(ref.id);
    if (!row?.official_text) throw new Error(`Missing standard text: ${ref.id}`);
    const prefix = ref.id.split(".article.")[0];
    const meta = standardCorpusMeta[prefix] || standardCorpusMeta.ordinance37;
    const linkUrl = meta.fixedUrl || row.source_url || standardUrl;
    const readAcrossSuffix = options?.readAcrossLabel || "第105条により準用";
    return {
      id: row.id,
      label: ref.label || row.caption || standardLocator(ref.id),
      text: row.official_text,
      sourceTitle: meta.sourceTitle,
      locator: `${standardLocator(ref.id)}${ref.readAcross ? `（${readAcrossSuffix}）` : ""}`,
      links: [{ label: meta.linkLabel, url: linkUrl }],
      readAcross: !!ref.readAcross,
    };
  }
  if (ref.family === "fee") {
    const row = feeById.get(ref.id);
    if (!row?.official_text) throw new Error(`Missing remuneration text: ${ref.id}`);
    return {
      id: row.fee_id,
      label: ref.label || feeTitles.get(ref.id) || "報酬告示",
      text: row.official_text,
      sourceTitle: "指定居宅サービスに要する費用の額の算定に関する基準",
      locator: conciseFeeLocator(row.source_locator),
      links: [{ label: "厚生労働省の報酬告示を確認", url: row.source_url }],
      caution: "掲載本文の適用版・改正附則と、参照される大臣基準・留意事項の照合は未完了です。",
      readAcross: false,
    };
  }
  const row = ref.family === "notice" ? noticeById.get(ref.id) : feeGuidanceById.get(ref.id);
  if (!row?.candidate_text) throw new Error(`Missing notice text: ${ref.id}`);
  const evidence = ref.id === "notice.dayservice.personnel.staffing" && ref.part
    ? row.evidence.filter(item =>
      ref.part === "⑥" ? item.source_id === "mhlw-2021-interpretation-redline" : "role" in item && item.role === "baseline")
    : row.evidence;
  const links = evidence.map(item => {
    const source = sourceById.get(item.source_id);
    if (!source?.url) throw new Error(`Missing source: ${item.source_id}`);
    // Physical pages checked in the H27 source: the broad staffing range starts
    // on p45, but the counselor passage starts on p46 and the care passage on p47.
    const page = ref.id === "notice.dayservice.personnel.staffing" && item.source_id === "mhlw-h27-interpretation-redline"
      ? ref.part === "④" ? 46 : ref.part === "⑤" ? 47 : item.page_start
      : item.page_start;
    return { label: source.title, url: `${source.url}#page=${page}` };
  }).filter((link, index, all) => all.findIndex(other => other.url === link.url) === index);
  return {
    id: ref.id,
    label: ref.label || row.title,
    text: numberedNoticePart(row.candidate_text, ref.part),
    sourceTitle: ref.family === "notice" ? "基準の解釈通知・改正資料（老企第25号）" : "報酬の算定上の留意事項・改正資料",
    locator: `${row.number_path.join("・")}${ref.part ? `・${ref.part}` : ""}`,
    links,
    caution: ref.id === "notice.dayservice.personnel.staffing" && ref.part === "⑤"
      ? "過去の改正資料の本文です。冒頭の「第2項の適用を受ける場合」は旧規定への参照を含みます。現行の配置要件は上の第93条も併せて確認してください。後続改正との照合は未完了です。"
      : "過去の改正資料から整理した掲載本文です。参照条番号・現行性・後続改正との照合は未完了です。",
    readAcross: false,
  };
}

export function resolveNationalQa(
  id: string,
  locators: Record<string, QaLocator>,
  allowedServiceCodes: readonly string[],
  scopeNoteById?: Record<string, string>,
): ResolvedNationalQa {
  const row = qaById.get(id);
  const locator = locators[id];
  if (!row || !locator || !allowedServiceCodes.includes(row.service_code)) {
    throw new Error(`Q&A has no scoped original locator: ${id}`);
  }
  return {
    ...row,
    number: locator.number,
    originalUrl: locator.page ? `${locator.url}#page=${locator.page}` : locator.url,
    workbookUrl: qaMeta.source_workbook,
    citationLabel: locator.collection ? "厚生労働省Q&A集で確認する" : "この問の発出資料",
    scopeNote: scopeNoteById?.[id],
    issuedLabel: locator.issuedLabel ||
      (locator.url.includes("000760502")
        ? "令和3年度介護報酬改定Q&A（Vol.3）／令和3年3月26日"
        : "令和6年度介護報酬改定Q&A（Vol.1）／令和6年3月15日"),
  };
}

export function buildServiceQaIndex(
  chapterGroups: Record<string, ReaderGroup[]>,
  resolveQa: (id: string) => ResolvedNationalQa,
): QaIndexEntry[] {
  const seen = new Set<string>();
  return Object.entries(chapterGroups).flatMap(([chapterId, groups]) =>
    groups.flatMap(group =>
      group.topics.flatMap(item =>
        (item.qa || [])
          .filter(id => {
            if (seen.has(id)) return false;
            seen.add(id);
            return true;
          })
          .map(id => ({ chapterId, topicId: item.id, topicTitle: item.title, qa: resolveQa(id) })),
      ),
    ),
  );
}

export { delegated, feeTitles, qaMeta };
