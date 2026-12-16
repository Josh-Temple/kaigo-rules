import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  normalizeHref,
  matchResultToJudgment,
  computePrecisionAtK,
  computeMRRAtK,
  computeHitRateAtK,
  computeNavigationHitRateAtK,
  computeAnswerHitRateAtK,
  computeRecallAtK,
  computeDCGAtK,
  computeNDCGAtK,
  computeOutOfScopeFalsePositiveRate,
  evaluateSingleQuery,
  aggregateModeMetrics,
} from "../scripts/eval_search_v3.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function approxEqual(actual, expected, eps = 1e-9, msg = "") {
  assert.ok(
    Math.abs(actual - expected) <= eps,
    `${msg} expected ${expected}, got ${actual} (diff=${Math.abs(actual - expected)})`,
  );
}

test("Precision@5, MRR@10, Hit Rate@10 match hand calculations (binary grade >= 2)", () => {
  // Synthetic ranking grades: rank1=3, rank2=0, rank3=2, rank4=1, rank5=0, rank6=3
  const grades = [3, 0, 2, 1, 0, 3];
  // Top 5 relevant (grade >= 2): rank1 (3) and rank3 (2) -> 2/5 = 0.4
  approxEqual(computePrecisionAtK(grades, 5, 2), 0.4, 1e-12, "P@5");
  // First grade >= 2 is at rank 1 -> MRR = 1/1 = 1.0
  approxEqual(computeMRRAtK(grades, 10, 2), 1.0, 1e-12, "MRR@10 rank1");
  assert.equal(computeHitRateAtK(grades, 10, 2), 1);

  // Delayed hit: rank1=0, rank2=1, rank3=2, rank4=3 -> first relevant at rank 3 -> MRR = 1/3
  const delayed = [0, 1, 2, 3];
  approxEqual(computePrecisionAtK(delayed, 5, 2), 2 / 5, 1e-12, "P@5 delayed");
  approxEqual(computeMRRAtK(delayed, 10, 2), 1 / 3, 1e-12, "MRR@10 rank3");
  assert.equal(computeHitRateAtK(delayed, 10, 2), 1);

  // Hit only at rank 11 (outside top-10) -> MRR@10 = 0, Hit Rate@10 = 0
  const outside10 = [0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 3];
  assert.equal(computeMRRAtK(outside10, 10, 2), 0);
  assert.equal(computeHitRateAtK(outside10, 10, 2), 0);
});

test("nDCG@10 matches hand-calculated exponential DCG/IDCG", () => {
  const grades = [2, 0, 3, 1];
  const idealGrades = [3, 2, 1];

  // Hand calculation:
  // DCG@10 = (2^2-1)/log2(2) + 0 + (2^3-1)/log2(4) + (2^1-1)/log2(5)
  //        = 3/1 + 7/2 + 1/log2(5) = 6.5 + 1/log2(5)
  const expectedDcg = 3 / Math.log2(2) + 7 / Math.log2(4) + 1 / Math.log2(5);
  // IDCG@10 = (2^3-1)/log2(2) + (2^2-1)/log2(3) + (2^1-1)/log2(4)
  //         = 7/1 + 3/log2(3) + 1/2 = 7.5 + 3/log2(3)
  const expectedIdcg = 7 / Math.log2(2) + 3 / Math.log2(3) + 1 / Math.log2(4);
  const expectedNdcg = expectedDcg / expectedIdcg;

  approxEqual(computeDCGAtK(grades, 10), expectedDcg, 1e-12, "DCG@10");
  approxEqual(computeNDCGAtK(grades, idealGrades, 10), expectedNdcg, 1e-12, "nDCG@10");

  // Perfect ranking -> nDCG = 1.0
  approxEqual(computeNDCGAtK([3, 2, 1], [1, 3, 2], 10), 1.0, 1e-12, "Perfect nDCG@10");
  // Empty/no relevant -> nDCG = 0
  assert.equal(computeNDCGAtK([0, 0, 0], [3, 2], 10), 0);
});

test("Navigation Hit@5 (grade >= 1) vs Answer Hit@5 (grade >= 2) separation", () => {
  // Only a grade-1 cross-service guide in top-5
  const navOnly = [0, 1, 0, 0, 0, 3];
  assert.equal(computeNavigationHitRateAtK(navOnly, 5), 1);
  assert.equal(computeAnswerHitRateAtK(navOnly, 5), 0);

  // Grade-3 answer at rank 4
  const answered = [0, 0, 0, 3, 0];
  assert.equal(computeNavigationHitRateAtK(answered, 5), 1);
  assert.equal(computeAnswerHitRateAtK(answered, 5), 1);
});

test("Recall@10 separates exhaustive_relevance true vs false, deduplicates, and returns null when n=0", () => {
  // Pure function check
  approxEqual(computeRecallAtK(["a", "b"], ["a", "b", "c"]), 2 / 3, 1e-12, "Recall 2/3");
  assert.equal(computeRecallAtK([], []), null);

  const qExhaustive = {
    id: "syn-1",
    domain: "staffing_standards",
    query: "synthetic exhaustive",
    exhaustive_relevance: true,
    relevance_judgments: [
      { target_id_or_href: "doc.1", grade: 3, match_type: "id", rationale: "direct" },
      { target_id_or_href: "doc.2", grade: 2, match_type: "id", rationale: "partial" },
      { target_id_or_href: "doc.3", grade: 2, match_type: "id", rationale: "partial" },
      { target_id_or_href: "guide/a.html", grade: 1, match_type: "href", rationale: "nav" },
    ],
  };

  const qNonExhaustive = {
    id: "syn-2",
    domain: "staffing_standards",
    query: "synthetic non-exhaustive",
    exhaustive_relevance: false,
    relevance_judgments: [
      { target_id_or_href: "doc.10", grade: 3, match_type: "id", rationale: "direct" },
    ],
  };

  const qOos1 = { id: "syn-oos-1", domain: "out_of_scope", query: "oos1", expected_zero: true, relevance_judgments: [] };
  const qOos2 = { id: "syn-oos-2", domain: "out_of_scope", query: "oos2", expected_zero: true, relevance_judgments: [] };

  // Include duplicate doc.1 to verify deduplication prevents Recall > 1 or inflated P@5/nDCG
  const rankingMap = new Map([
    ["syn-1", [
      { id: "doc.1", href: "/rules/1", source: "ordinance" },
      { id: "doc.1", href: "/rules/1", source: "ordinance" }, // duplicate
      { id: "", href: "../../guide/a.html", source: "guide" },
      { id: "doc.2", href: "/rules/2", source: "ordinance" },
    ]],
    ["syn-2", [
      { id: "doc.10", href: "/qa/10", source: "qa" },
    ]],
    ["syn-oos-1", []],
    ["syn-oos-2", [{ id: "noise", href: "/qa/noise", source: "qa" }]],
  ]);

  const single1 = evaluateSingleQuery(rankingMap.get("syn-1"), qExhaustive);
  // 2 of 3 relevant targets retrieved (doc.1, doc.2; doc.3 missed; duplicate doc.1 ignored)
  approxEqual(single1.recall_at_10, 2 / 3, 1e-12, "Single exhaustive Recall@10");
  // Grades after dedupe: [3, 0, 1, 2] -> P@5 = 2/5 = 0.4
  approxEqual(single1.precision_at_5, 0.4, 1e-12, "Single deduped P@5");

  const single2 = evaluateSingleQuery(rankingMap.get("syn-2"), qNonExhaustive);
  assert.equal(single2.recall_at_10, null, "Non-exhaustive query must return null recall");

  const agg = aggregateModeMetrics(
    [qExhaustive, qNonExhaustive, qOos1, qOos2],
    (q) => rankingMap.get(q.id),
  );
  assert.equal(agg.recall_at_10_n, 1, "Only 1 exhaustive query counted");
  approxEqual(agg.recall_at_10, Number((2 / 3).toFixed(4)), 1e-9, "Aggregate Recall@10");
  approxEqual(agg.out_of_scope_false_positive_rate, 0.5, 1e-12, "OOS FP rate 1/2");

  // When dataset has ZERO exhaustive queries, recall_at_10 must be null and recall_at_10_n === 0
  const aggNoExh = aggregateModeMetrics([qNonExhaustive], (q) => rankingMap.get(q.id));
  assert.equal(aggNoExh.recall_at_10, null);
  assert.equal(aggNoExh.recall_at_10_n, 0);
});

test("matchResultToJudgment handles id, href normalization, and anchor matching", () => {
  assert.equal(normalizeHref("../../guide/shogu-kaizen/index.html"), "guide/shogu-kaizen/index.html");
  assert.equal(normalizeHref("/rules/93"), "rules/93");

  assert.equal(
    matchResultToJudgment(
      { id: "ordinance37.article.93", href: "/rules/93" },
      { target_id_or_href: "ordinance37.article.93", match_type: "id" },
    ),
    true,
  );
  assert.equal(
    matchResultToJudgment(
      { id: "", href: "../../handbook/dayservice/staffing.html" },
      { target_id_or_href: "/handbook/dayservice/staffing.html", match_type: "href" },
    ),
    true,
  );
  assert.equal(
    matchResultToJudgment(
      { id: "notice.dayservice.operation.accident", href: "/notices?service=dayservice#notice.dayservice.operation.accident" },
      { target_id_or_href: "#notice.dayservice.operation.accident", match_type: "anchor" },
    ),
    true,
  );
  approxEqual(computeOutOfScopeFalsePositiveRate([0, 2, 0, 5]), 0.5, 1e-12, "OOS FP rate");
});

test("Independent (100) and Holdout (25) datasets have valid schema, 100% real IDs, and zero overlap with legacy (60)", async () => {
  await import("../experiments/github-pages-db/register.mjs");
  const { buildPilot } = await import("../experiments/github-pages-db/build.mjs");
  const { decodeSearchDataset } = await import("../experiments/github-pages-db/codec.mjs");

  const legacy = JSON.parse(fs.readFileSync(path.join(root, "tests/search-eval-dataset.json"), "utf8"));
  const independent = JSON.parse(fs.readFileSync(path.join(root, "tests/search-eval-independent-v3.json"), "utf8"));
  const holdout = JSON.parse(fs.readFileSync(path.join(root, "tests/search-eval-holdout-v3.json"), "utf8"));

  // Legacy 60-query set must remain untouched
  assert.equal(legacy.queries.length, 60);

  // Independent v3 structure checks
  assert.equal(independent.queries.length, 100);
  const indOos = independent.queries.filter((q) => q.expected_zero).length;
  assert.equal(indOos, 10, "Independent set must have 10 out-of-scope queries");
  const indDomains = new Set(independent.queries.map((q) => q.domain));
  assert.equal(indDomains.size, 15, "Independent set must cover all 15 domains");
  const indExh = independent.queries.filter((q) => !q.expected_zero && q.exhaustive_relevance === true).length;
  assert.ok(indExh >= 30, `Independent set must have >= 30 exhaustive_relevance queries, got ${indExh}`);

  // Holdout v3 structure checks
  assert.equal(holdout.queries.length, 25);
  assert.equal(holdout.purpose, "holdout_independent_review_only_do_not_optimize");
  const holdOos = holdout.queries.filter((q) => q.expected_zero).length;
  assert.equal(holdOos, 3, "Holdout set must have 3 out-of-scope queries");

  // Non-overlap across all three datasets
  const normQ = (s) => String(s || "").normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
  const legacySet = new Set(legacy.queries.map((q) => normQ(q.query)));
  const indSet = new Set();
  for (const q of independent.queries) {
    const nq = normQ(q.query);
    assert.ok(!legacySet.has(nq), `Independent query overlaps legacy set: ${q.query}`);
    assert.ok(!indSet.has(nq), `Duplicate independent query: ${q.query}`);
    indSet.add(nq);
  }
  const holdSet = new Set();
  for (const q of holdout.queries) {
    const nq = normQ(q.query);
    assert.ok(!legacySet.has(nq), `Holdout query overlaps legacy set: ${q.query}`);
    assert.ok(!indSet.has(nq), `Holdout query overlaps independent set: ${q.query}`);
    assert.ok(!holdSet.has(nq), `Duplicate holdout query: ${q.query}`);
    holdSet.add(nq);
  }

  // Build real ID / href / anchor registry from actual pilot & data files
  const pilot = buildPilot();
  const validIds = new Set();
  const validHrefs = new Set();
  const validAnchors = new Set();
  try {
    const core = decodeSearchDataset(JSON.parse(fs.readFileSync(path.join(pilot.dir, "core.json"), "utf8")));
    const qa = decodeSearchDataset(JSON.parse(fs.readFileSync(path.join(pilot.dir, "qa.json"), "utf8")));
    const guides = JSON.parse(fs.readFileSync(path.join(pilot.dir, "guides.json"), "utf8"));

    for (const grp of Object.values(core)) {
      for (const r of grp) {
        if (r.id) validIds.add(r.id);
        if (r.href) {
          validHrefs.add(normalizeHref(r.href));
          const hi = r.href.indexOf("#");
          if (hi >= 0) validAnchors.add(r.href.slice(hi + 1));
        }
      }
    }
    for (const r of qa.qa) {
      if (r.id) validIds.add(r.id);
      if (r.href) validHrefs.add(normalizeHref(r.href));
    }
    for (const g of guides.guides || []) {
      if (g.href) validHrefs.add(normalizeHref(g.href));
    }
    for (const r of guides.roles || []) {
      if (r.href) validHrefs.add(normalizeHref(r.href));
    }
    const delNodes = JSON.parse(fs.readFileSync(path.join(root, "data/remuneration-delegated-nodes.json"), "utf8"));
    for (const d of delNodes) {
      if (d.id) {
        validIds.add(d.id);
        validAnchors.add(d.id);
        validHrefs.add(normalizeHref(`/fees/criteria?service=dayservice#${d.id}`));
      }
    }
  } finally {
    fs.rmSync(pilot.dir, { recursive: true, force: true });
  }

  for (const [label, ds] of [["independent-v3", independent], ["holdout-v3", holdout]]) {
    for (const q of ds.queries) {
      assert.equal(typeof q.exhaustive_relevance, "boolean", `${label}:${q.id} missing boolean exhaustive_relevance`);
      for (const j of q.relevance_judgments || []) {
        assert.ok([0, 1, 2, 3].includes(j.grade), `${label}:${q.id} invalid grade ${j.grade}`);
        assert.ok(["id", "href", "anchor"].includes(j.match_type), `${label}:${q.id} invalid match_type ${j.match_type}`);
        assert.ok(typeof j.rationale === "string" && j.rationale.length > 0, `${label}:${q.id} missing rationale`);
        if (j.match_type === "id") {
          assert.ok(validIds.has(j.target_id_or_href), `${label}:${q.id} non-existent real ID: ${j.target_id_or_href}`);
        } else if (j.match_type === "href") {
          assert.ok(validHrefs.has(normalizeHref(j.target_id_or_href)), `${label}:${q.id} non-existent real href: ${j.target_id_or_href}`);
        } else if (j.match_type === "anchor") {
          const anchor = j.target_id_or_href.replace(/^#/, "");
          assert.ok(
            validAnchors.has(anchor) || validHrefs.has(normalizeHref(j.target_id_or_href)),
            `${label}:${q.id} non-existent real anchor: ${j.target_id_or_href}`,
          );
        }
      }
    }
  }
});
