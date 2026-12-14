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
