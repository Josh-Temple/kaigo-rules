import baseQaCorpusData from "../data/qa-corpus.json" with { type: "json" };
import supplementalQaCorpusData from "../data/qa-corpus-supplemental.json" with { type: "json" };
import type { RawQaItem } from "./handbook/service-qa-reader.ts";

export type SupplementalQaItem = RawQaItem & {
  official_pdf_url: string;
  official_pdf_sha256: string;
  official_pdf_page: number;
  supersedes_qa_ids: string[];
  amends_qa_ids: string[];
};

export type MergedQaItem = RawQaItem & {
  official_pdf_url?: string;
  official_pdf_sha256?: string;
  official_pdf_page?: number;
  supersedes_qa_ids?: string[];
  amends_qa_ids?: string[];
};

export const baseQaCorpus = baseQaCorpusData as RawQaItem[];
export const supplementalQaCorpus = supplementalQaCorpusData as SupplementalQaItem[];

export const mergedQaCorpus: MergedQaItem[] = [
  ...baseQaCorpus,
  ...supplementalQaCorpus,
];

/** Map from superseded base QA ID -> newest superseding supplemental QA item(s). */
export const supersededBySupplementalMap = new Map<string, SupplementalQaItem[]>();
for (const item of supplementalQaCorpus) {
  for (const baseId of item.supersedes_qa_ids || []) {
    const list = supersededBySupplementalMap.get(baseId);
    if (list) list.push(item);
    else supersededBySupplementalMap.set(baseId, [item]);
  }
}

export function isSupplementalQaItem(item: MergedQaItem): item is SupplementalQaItem {
  return Boolean(item.official_pdf_url && item.id.startsWith("qa.mhlw.supp."));
}

export type QaVolBadgeInfo = {
  volNumber: number | null;
  volLabel: string | null;
  isSupplementalLatest: boolean;
  isRecentR6Plus: boolean;
};

function toHalfWidthDigits(value: string): string {
  return value.replace(/[０-９]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0xfee0),
  );
}

export function extractQaVolBadge(
  issuedSource: string,
  opts?: { id?: string; sourceId?: string },
): QaVolBadgeInfo {
  const text = issuedSource || "";
  const m =
    text.match(/介護保険最新情報\s*Vol\.?\s*([0-9０-９]+)/i) ||
    text.match(/Vol\.?\s*([0-9０-９]+)/i);
  const volNumber = m ? Number.parseInt(toHalfWidthDigits(m[1]), 10) : null;
  const isSupp =
    opts?.sourceId === "mhlw-qa-supplemental" ||
    Boolean(opts?.id?.startsWith("qa.mhlw.supp."));
  const isSupplementalLatest = isSupp || (volNumber !== null && volNumber >= 1501);
  const isRecentR6Plus = !isSupplementalLatest && volNumber !== null && volNumber >= 1200;
  return {
    volNumber,
    volLabel: volNumber !== null ? `Vol.${volNumber}` : null,
    isSupplementalLatest,
    isRecentR6Plus,
  };
}
