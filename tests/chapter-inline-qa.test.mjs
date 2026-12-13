import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chapterInlineQaItems } from "../lib/handbook/chapter-inline-qa.ts";
import { buildServiceNationalQaView } from "../lib/handbook/service-qa-reader.ts";

const relationsData = JSON.parse(
  readFileSync("data/qa-service-relations.generated.json", "utf8"),
);
const allServiceIds = relationsData.services.map((entry) => entry.service_id);
const nonDayserviceIds = allServiceIds.filter((id) => id !== "dayservice");
const noDirectServiceIds = relationsData.services
  .filter((entry) => entry.direct_individual_service_codes.length === 0)
  .map((entry) => entry.service_id);

const CORE_CHAPTER_STANDARD_MAP = {
  staffing: "1",
  equipment: "2",
  operations: "3",
  remuneration: "4",
  additions: "4",
  deductions: "4",
};

const MAPPED_CHAPTERS = [
  ...Object.keys(CORE_CHAPTER_STANDARD_MAP),
  "records",
  "incident_and_infection",
  "safeguarding",
  "business_continuity",
  "designation",
  "notifications",
];

test("dayservice is strictly isolated from generic chapter inline Q&A", () => {
  for (const chapterId of MAPPED_CHAPTERS) {
    const result = chapterInlineQaItems("dayservice", chapterId);
    assert.equal(
      result.items.length,
      0,
      `dayservice/${chapterId} must remain isolated on DayserviceHandbookChapter`,
    );
  }
});

test("unknown services and unmapped chapters fail closed with empty items", () => {
  assert.equal(chapterInlineQaItems("nonexistent-service", "staffing").items.length, 0);
  assert.equal(chapterInlineQaItems("", "staffing").items.length, 0);
  for (const unmapped of ["national_qa", "applicability", "sources_and_history", "unknown_chapter"]) {
    assert.equal(
      chapterInlineQaItems("homevisit", unmapped).items.length,
      0,
      `unmapped chapter ${unmapped} should return 0 items`,
    );
  }
});

test("core chapter-to-standard mapping filters items strictly to the expected standardCode", () => {
  for (const [chapterId, expectedCode] of Object.entries(CORE_CHAPTER_STANDARD_MAP)) {
    const result = chapterInlineQaItems("dayrehab", chapterId);
    assert.ok(result.items.length >= 1, `dayrehab/${chapterId} should have at least 1 Q&A`);
    for (const item of result.items) {
      assert.equal(
        item.standardCode,
        expectedCode,
        `${item.id} in dayrehab/${chapterId} must have standardCode ${expectedCode}`,
      );
    }
  }
});

test("direct Q&As are prioritized ahead of shared-group Q&As", () => {
  const result = chapterInlineQaItems("shortstay-life", "staffing", { limit: 6 });
  assert.ok(result.totalDirectCount >= 1, "shortstay-life/staffing should have direct Q&As");
  assert.ok(result.totalSharedCount >= 1, "shortstay-life/staffing should have shared Q&As");
  assert.ok(result.items.length > result.totalDirectCount, "should backfill with shared Q&As");

  let seenShared = false;
  for (const item of result.items) {
    if (item.scopeKind === "shared") {
      seenShared = true;
    } else {
      assert.equal(
        seenShared,
        false,
        `direct item ${item.id} appeared after a shared item`,
      );
    }
  }
});

test("services with zero direct Q&As fall back cleanly to shared candidates", () => {
  assert.equal(noDirectServiceIds.length, 13);
  for (const serviceId of noDirectServiceIds) {
    const result = chapterInlineQaItems(serviceId, "staffing");
    assert.equal(result.totalDirectCount, 0);
    assert.ok(result.items.length >= 1, `${serviceId}/staffing should have shared Q&As`);
    assert.ok(
      result.items.every((item) => item.scopeKind === "shared"),
      `${serviceId} must not emit direct items`,
    );
  }
});

test("service/chapter combinations with zero matching Q&As handle empty gracefully", () => {
  const result = chapterInlineQaItems("homevisit", "equipment");
  assert.equal(result.items.length, 0);
  assert.equal(result.totalMatchedCount, 0);
});

test("inline Q&A items are deduplicated by id and respect limit caps", () => {
  for (const serviceId of nonDayserviceIds) {
    for (const chapterId of MAPPED_CHAPTERS) {
      const result = chapterInlineQaItems(serviceId, chapterId, { limit: 3 });
      assert.ok(
        result.items.length <= 3,
        `${serviceId}/${chapterId} exceeded limit=3 (got ${result.items.length})`,
      );
      const ids = result.items.map((item) => item.id);
      assert.equal(
        new Set(ids).size,
        ids.length,
        `duplicate Q&A ids found in ${serviceId}/${chapterId}`,
      );
    }
  }

  const cappedZero = chapterInlineQaItems("homevisit", "operations", { limit: 0 });
  assert.equal(cappedZero.items.length, 0);
});

test("unreviewed caution wording is preserved and contains no forbidden internal tokens or confirmed claims", () => {
  const forbiddenInternal =
    /\bJSON\b|EVIDENCE_GAP|Research Mesh|\bscope\b|(?:data|docs|scripts|tests)\/[A-Za-z0-9_./-]+\.(?:json|md|ts|txt)|canonical ID:|corpus ID:/u;
  const sampleChecks = [
    ["homevisit", "staffing"],
    ["dayrehab", "additions"],
    ["preventive-homebath", "operations"],
  ];

  for (const [serviceId, chapterId] of sampleChecks) {
    const result = chapterInlineQaItems(serviceId, chapterId);
    assert.ok(result.items.length >= 1, `missing items for ${serviceId}/${chapterId}`);
    assert.match(result.cautionNote, /未確認|原典で確認/u);
    assert.doesNotMatch(result.cautionNote, /適用確認済み|現行性確認済み/u);
    assert.doesNotMatch(result.cautionNote, forbiddenInternal);
    assert.ok(result.qaSearchHref.startsWith("/qa"), `unexpected qaSearchHref: ${result.qaSearchHref}`);
    for (const item of result.items) {
      assert.ok(item.id.startsWith("qa."), `unexpected Q&A id format: ${item.id}`);
      assert.ok(item.question.length > 0);
      assert.ok(item.answer.length > 0);
      assert.doesNotMatch(item.title, forbiddenInternal);
    }
  }
});

test("buildServiceNationalQaView remains intact for all 39 services", () => {
  assert.equal(allServiceIds.length, 39);
  for (const serviceId of allServiceIds) {
    const view = buildServiceNationalQaView(serviceId);
    assert.ok(view, `missing national QA view for ${serviceId}`);
    assert.ok(view.sharedTotalCount > 0, `${serviceId} should have shared QA candidates`);
    assert.ok(view.cautionNote.length > 10, `${serviceId} should have cautionNote`);
  }
});
