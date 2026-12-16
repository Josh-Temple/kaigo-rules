#!/usr/bin/env node
/**
 * Search Quality Evaluation Harness v3 for kaigo-rules (Phase 3 Task C).
 *
 * Evaluates real-ID / graded-relevance datasets (default: tests/search-eval-independent-v3.json)
 * and supports legacy 60-query regression mode (--legacy-regression) with accurate Hit Rate@10 naming.
 *
 * Metrics (computed separately for `guide_plus_db` and `db_only`):
 *   - precision_at_5            (binary grade >= 2)
 *   - mrr_at_10                 (binary grade >= 2)
 *   - hit_rate_at_10            (binary grade >= 2; replaces legacy misnomer `recall_at_10`)
 *   - recall_at_10              (true recall over `exhaustive_relevance === true` queries only; null if n === 0)
 *   - ndcg_at_10                (graded 0..3, exponential gain (2^g - 1) / log2(rank + 1))
 *   - navigation_hit_rate_at_5  (grade >= 1: chapter/guide arrival)
 *   - answer_hit_rate_at_5      (grade >= 2: direct/partial answer arrival)
 *   - out_of_scope_false_positive_rate (false positive rate on out-of-scope queries)
 *
 * Usage:
 *   node --experimental-strip-types scripts/eval_search_v3.mjs [--dataset <path>] [--legacy-regression] [--json] [--out <path>]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

export const GROUPS = ["law", "ordinance", "unitPrice", "delegated", "notice", "qa"];

export const COMPARABILITY_NOTICE =
  "本ハーネス(v3)は実在ID・段階的関連性(0..3)に基づく再設計評価であり、旧 Phase 2 (eval_search.mjs) の正規表現パターン一致による報告値（旧 recall_at_10 は実質 Hit Rate@10）とは算出方法が異なるため直接比較不可です。";

/**
 * Normalize an internal href for robust matching across relative (`../../...`) and root-relative (`/...`) forms.
 */
export function normalizeHref(href) {
  let s = String(href || "").trim();
  if (!s) return "";
  try {
    s = decodeURIComponent(s);
  } catch {
    // Keep raw string if malformed percent-encoding
  }
  s = s.replace(/^(?:\.\.\/)+/, "").replace(/^\.\//, "").replace(/^\/+/, "");
  return s;
}

/**
 * Check whether a single search result item matches a relevance judgment entry.
 */
export function matchResultToJudgment(result, judgment) {
  if (!result || !judgment || !judgment.target_id_or_href) return false;
  const target = String(judgment.target_id_or_href).trim();
  const matchType = judgment.match_type || "id";

  if (matchType === "id") {
    const resId = String(result.id || "").trim();
    if (resId && resId === target) return true;
    return false;
  }

  if (matchType === "href") {
    const resHref = normalizeHref(result.href);
    const normTarget = normalizeHref(target);
    if (!resHref || !normTarget) return false;
    if (resHref === normTarget) return true;
    // If target does not specify a fragment, allow matching same path with fragment
    if (!normTarget.includes("#")) {
      const resBase = resHref.split("#")[0];
      if (resBase === normTarget) return true;
    }
    return false;
  }

  if (matchType === "anchor") {
    const resHref = normalizeHref(result.href);
    if (!resHref) return false;
    if (target.includes("#") && !target.startsWith("#")) {
      return resHref === normalizeHref(target);
    }
    const wantAnchor = target.replace(/^#/, "");
    const hashIdx = resHref.indexOf("#");
    if (hashIdx >= 0) {
      return resHref.slice(hashIdx + 1) === wantAnchor;
    }
    return false;
  }

  return false;
}

/**
 * Assign relevance grade (0..3) and matched canonical target key for a result.
 */
export function gradeResult(result, judgments) {
  let bestGrade = 0;
  let bestKey = null;
  for (const j of judgments || []) {
    if (matchResultToJudgment(result, j)) {
      const g = Number(j.grade) || 0;
      if (g > bestGrade || (g === bestGrade && bestKey === null)) {
        bestGrade = g;
        bestKey = `${j.match_type || "id"}:${j.target_id_or_href}`;
      }
    }
  }
  return { grade: bestGrade, key: bestKey };
}

/**
 * Precision@k with binary relevance threshold (default: k=5, grade >= 2).
 */
export function computePrecisionAtK(grades, k = 5, threshold = 2) {
  if (k <= 0) return 0;
  const top = grades.slice(0, k);
  const relevant = top.filter((g) => g >= threshold).length;
  return relevant / k;
}

/**
 * MRR@k with binary relevance threshold (default: k=10, grade >= 2).
 */
export function computeMRRAtK(grades, k = 10, threshold = 2) {
  const limit = Math.min(grades.length, k);
  for (let i = 0; i < limit; i += 1) {
    if (grades[i] >= threshold) return 1 / (i + 1);
  }
  return 0;
}

/**
 * Hit Rate@k with binary relevance threshold (default: k=10, grade >= 2).
 */
export function computeHitRateAtK(grades, k = 10, threshold = 2) {
  const limit = Math.min(grades.length, k);
  for (let i = 0; i < limit; i += 1) {
    if (grades[i] >= threshold) return 1;
  }
  return 0;
}

/**
 * Navigation Hit Rate@k (grade >= 1: chapter / guide arrival).
 */
export function computeNavigationHitRateAtK(grades, k = 5) {
  return computeHitRateAtK(grades, k, 1);
}

/**
 * Answer Hit Rate@k (grade >= 2: direct or partial answer arrival).
 */
export function computeAnswerHitRateAtK(grades, k = 5) {
  return computeHitRateAtK(grades, k, 2);
}

/**
 * Recall@k for exhaustive-relevance queries only.
 * Returns null if totalRelevantKeys is empty.
 */
export function computeRecallAtK(matchedRelevantKeys, allRelevantKeys) {
  const total = allRelevantKeys instanceof Set ? allRelevantKeys.size : allRelevantKeys.length;
  if (total === 0) return null;
  const matched = matchedRelevantKeys instanceof Set
    ? matchedRelevantKeys.size
    : new Set(matchedRelevantKeys).size;
  return matched / total;
}

/**
 * Discounted Cumulative Gain@k using exponential gain (2^grade - 1) / log2(rank + 1).
 */
export function computeDCGAtK(grades, k = 10) {
  const limit = Math.min(grades.length, k);
  let dcg = 0;
  for (let i = 0; i < limit; i += 1) {
    const g = Number(grades[i]) || 0;
    if (g > 0) {
      dcg += (Math.pow(2, g) - 1) / Math.log2(i + 2);
    }
  }
  return dcg;
}

/**
 * Normalized Discounted Cumulative Gain@k (graded 0..3).
 */
export function computeNDCGAtK(grades, idealGrades, k = 10) {
  const sortedIdeal = [...idealGrades].sort((a, b) => b - a);
  const idcg = computeDCGAtK(sortedIdeal, k);
  if (idcg === 0) return 0;
  const dcg = computeDCGAtK(grades, k);
  return Math.min(1, dcg / idcg);
}

/**
 * Out-of-scope false positive rate: fraction of out-of-scope queries returning >= 1 result.
 */
export function computeOutOfScopeFalsePositiveRate(resultCounts) {
  if (!resultCounts.length) return null;
  const fp = resultCounts.filter((c) => c > 0).length;
  return fp / resultCounts.length;
}

/**
 * Evaluate a single query's ranked result list against its relevance judgments.
 * Deduplicates repeated hits to the same canonical target so Recall and nDCG cannot exceed 1.0.
 */
export function evaluateSingleQuery(results, querySpec) {
  const judgments = Array.isArray(querySpec.relevance_judgments) ? querySpec.relevance_judgments : [];
  const top10 = results.slice(0, 10);

  const seenKeys = new Set();
  const dedupedGrades = [];
  const matchedRelevantKeys = new Set();

  for (const item of top10) {
    const { grade, key } = gradeResult(item, judgments);
    if (key && seenKeys.has(key)) {
      dedupedGrades.push(0);
    } else {
      if (key) seenKeys.add(key);
      dedupedGrades.push(grade);
      if (grade >= 2 && key) {
        matchedRelevantKeys.add(key);
      }
    }
  }

  // Unique judgment map (keep highest grade per canonical key)
  const uniqueJudgments = new Map();
  for (const j of judgments) {
    const key = `${j.match_type || "id"}:${j.target_id_or_href}`;
    const g = Number(j.grade) || 0;
    const prev = uniqueJudgments.get(key);
    if (prev === undefined || g > prev) {
      uniqueJudgments.set(key, g);
    }
  }

  const idealGrades = [...uniqueJudgments.values()].filter((g) => g > 0);
  const allRelevantKeys = new Set(
    [...uniqueJudgments.entries()].filter(([, g]) => g >= 2).map(([k]) => k),
  );

  const precision_at_5 = computePrecisionAtK(dedupedGrades, 5, 2);
  const mrr_at_10 = computeMRRAtK(dedupedGrades, 10, 2);
  const hit_rate_at_10 = computeHitRateAtK(dedupedGrades, 10, 2);
  const ndcg_at_10 = computeNDCGAtK(dedupedGrades, idealGrades, 10);
  const navigation_hit_rate_at_5 = computeNavigationHitRateAtK(dedupedGrades, 5);
  const answer_hit_rate_at_5 = computeAnswerHitRateAtK(dedupedGrades, 5);
  const recall_at_10 = querySpec.exhaustive_relevance === true
    ? computeRecallAtK(matchedRelevantKeys, allRelevantKeys)
    : null;

  return {
    precision_at_5,
    mrr_at_10,
    hit_rate_at_10,
    recall_at_10,
    ndcg_at_10,
    navigation_hit_rate_at_5,
    answer_hit_rate_at_5,
    grades_top10: dedupedGrades,
    matched_relevant_count: matchedRelevantKeys.size,
    total_relevant_count: allRelevantKeys.size,
  };
}

function round4(v) {
  return v === null || v === undefined ? null : Number(v.toFixed(4));
}

/**
 * Aggregate metrics across a set of queries for one ranking mode (`guide_plus_db` or `db_only`).
 */
export function aggregateModeMetrics(querySpecs, getResultsForQuery) {
  let inScopeCount = 0;
  let p5Sum = 0;
  let mrrSum = 0;
  let hit10Sum = 0;
  let ndcg10Sum = 0;
  let navHit5Sum = 0;
  let ansHit5Sum = 0;
  let recall10Sum = 0;
  let recall10N = 0;

  const outOfScopeCounts = [];
  const byDomain = {};
  const details = [];

  for (const qSpec of querySpecs) {
    const results = getResultsForQuery(qSpec) || [];
    const domain = qSpec.domain || qSpec.category || "unknown";
    if (!byDomain[domain]) {
      byDomain[domain] = {
        count: 0,
        inScope: 0,
        outOfScope: 0,
        p5Sum: 0,
        mrrSum: 0,
        hit10Sum: 0,
        ndcg10Sum: 0,
        navHit5Sum: 0,
        ansHit5Sum: 0,
        recall10Sum: 0,
        recall10N: 0,
        oosFp: 0,
      };
    }
    byDomain[domain].count += 1;

    if (qSpec.expected_zero) {
      outOfScopeCounts.push(results.length);
      byDomain[domain].outOfScope += 1;
      if (results.length > 0) byDomain[domain].oosFp += 1;
      details.push({
        id: qSpec.id,
        domain,
        query: qSpec.query,
        expected_zero: true,
        total_results: results.length,
        false_positive: results.length > 0,
        top3: results.slice(0, 3).map((x) => `[${x.source}] ${x.id || x.href}`),
      });
      continue;
    }

    const m = evaluateSingleQuery(results, qSpec);
    inScopeCount += 1;
    p5Sum += m.precision_at_5;
    mrrSum += m.mrr_at_10;
    hit10Sum += m.hit_rate_at_10;
    ndcg10Sum += m.ndcg_at_10;
    navHit5Sum += m.navigation_hit_rate_at_5;
    ansHit5Sum += m.answer_hit_rate_at_5;

    const d = byDomain[domain];
    d.inScope += 1;
    d.p5Sum += m.precision_at_5;
    d.mrrSum += m.mrr_at_10;
    d.hit10Sum += m.hit_rate_at_10;
    d.ndcg10Sum += m.ndcg_at_10;
    d.navHit5Sum += m.navigation_hit_rate_at_5;
    d.ansHit5Sum += m.answer_hit_rate_at_5;

    if (m.recall_at_10 !== null) {
      recall10Sum += m.recall_at_10;
      recall10N += 1;
      d.recall10Sum += m.recall_at_10;
      d.recall10N += 1;
    }

    details.push({
      id: qSpec.id,
      domain,
      query: qSpec.query,
      exhaustive_relevance: Boolean(qSpec.exhaustive_relevance),
      precision_at_5: round4(m.precision_at_5),
      mrr_at_10: round4(m.mrr_at_10),
      hit_rate_at_10: m.hit_rate_at_10,
      recall_at_10: round4(m.recall_at_10),
      ndcg_at_10: round4(m.ndcg_at_10),
      navigation_hit_rate_at_5: m.navigation_hit_rate_at_5,
      answer_hit_rate_at_5: m.answer_hit_rate_at_5,
      total_results: results.length,
      top3: results.slice(0, 3).map((x) => `[${x.source}] ${x.id || x.href}`),
    });
  }

  const by_domain = Object.fromEntries(
    Object.entries(byDomain).map(([dom, d]) => {
      if (d.inScope === 0 && d.outOfScope > 0) {
        return [
          dom,
          {
            count: d.count,
            out_of_scope_false_positive_rate: round4(d.oosFp / d.outOfScope),
          },
        ];
      }
      return [
        dom,
        {
          count: d.count,
          precision_at_5: round4(d.p5Sum / d.inScope),
          mrr_at_10: round4(d.mrrSum / d.inScope),
          hit_rate_at_10: round4(d.hit10Sum / d.inScope),
          recall_at_10: d.recall10N > 0 ? round4(d.recall10Sum / d.recall10N) : null,
          recall_at_10_n: d.recall10N,
          ndcg_at_10: round4(d.ndcg10Sum / d.inScope),
          navigation_hit_rate_at_5: round4(d.navHit5Sum / d.inScope),
          answer_hit_rate_at_5: round4(d.ansHit5Sum / d.inScope),
        },
      ];
    }),
  );

  return {
    in_scope_queries: inScopeCount,
    out_of_scope_queries: outOfScopeCounts.length,
    precision_at_5: inScopeCount > 0 ? round4(p5Sum / inScopeCount) : null,
    mrr_at_10: inScopeCount > 0 ? round4(mrrSum / inScopeCount) : null,
    hit_rate_at_10: inScopeCount > 0 ? round4(hit10Sum / inScopeCount) : null,
    recall_at_10: recall10N > 0 ? round4(recall10Sum / recall10N) : null,
    recall_at_10_n: recall10N,
    ndcg_at_10: inScopeCount > 0 ? round4(ndcg10Sum / inScopeCount) : null,
    navigation_hit_rate_at_5: inScopeCount > 0 ? round4(navHit5Sum / inScopeCount) : null,
    answer_hit_rate_at_5: inScopeCount > 0 ? round4(ansHit5Sum / inScopeCount) : null,
    out_of_scope_false_positive_rate: round4(computeOutOfScopeFalsePositiveRate(outOfScopeCounts)),
    by_domain,
    details,
  };
}

/**
 * Legacy 60-query regression evaluator (using accurate `hit_rate_at_10` naming instead of `recall_at_10`).
 */
function isLegacyPatternMatch(item, patterns) {
  const hay = [item.title || "", item.summary || "", item.href || "", item.excerpt || ""].join(" ");
  return (patterns || []).some((pat) => new RegExp(pat, "i").test(hay));
}

function evaluateLegacyMode(querySpecs, getResultsForQuery) {
  let inScopeCount = 0;
  let p5Sum = 0;
  let mrrSum = 0;
  let hit10Sum = 0;
  const oosCounts = [];
  const byCategory = {};

  for (const qItem of querySpecs) {
    const results = getResultsForQuery(qItem) || [];
    const cat = qItem.category || "unknown";
    if (!byCategory[cat]) {
      byCategory[cat] = { count: 0, p5Sum: 0, mrrSum: 0, hit10Sum: 0, oosFp: 0 };
    }
    byCategory[cat].count += 1;

    if (qItem.expected_zero) {
      oosCounts.push(results.length);
      if (results.length > 0) byCategory[cat].oosFp += 1;
      continue;
    }

    inScopeCount += 1;
    const top5 = results.slice(0, 5);
    const top10 = results.slice(0, 10);
    const rel5 = top5.filter((x) => isLegacyPatternMatch(x, qItem.relevant_patterns)).length;
    const p5 = rel5 / 5;
    const firstIdx = top10.findIndex((x) => isLegacyPatternMatch(x, qItem.relevant_patterns));
    const rr = firstIdx >= 0 ? 1 / (firstIdx + 1) : 0;
    const hit10 = firstIdx >= 0 ? 1 : 0;

    p5Sum += p5;
    mrrSum += rr;
    hit10Sum += hit10;
    byCategory[cat].p5Sum += p5;
    byCategory[cat].mrrSum += rr;
    byCategory[cat].hit10Sum += hit10;
  }

  return {
    in_scope_queries: inScopeCount,
    out_of_scope_queries: oosCounts.length,
    precision_at_5: inScopeCount > 0 ? round4(p5Sum / inScopeCount) : null,
    mrr_at_10: inScopeCount > 0 ? round4(mrrSum / inScopeCount) : null,
    hit_rate_at_10: inScopeCount > 0 ? round4(hit10Sum / inScopeCount) : null,
    recall_at_10: null,
    recall_at_10_n: 0,
    out_of_scope_false_positive_rate: round4(computeOutOfScopeFalsePositiveRate(oosCounts)),
    by_category: Object.fromEntries(
      Object.entries(byCategory).map(([k, v]) => [
        k,
        k === "out_of_scope"
          ? { count: v.count, out_of_scope_false_positive_rate: round4(v.oosFp / v.count) }
          : {
              count: v.count,
              precision_at_5: round4(v.p5Sum / v.count),
              mrr_at_10: round4(v.mrrSum / v.count),
              hit_rate_at_10: round4(v.hit10Sum / v.count),
            },
      ]),
    ),
  };
}

/**
 * Execute live search evaluation against buildPilot() + lib/database-search.ts.
 */
export async function runLiveEvaluation({ datasetPath, legacyRegression = false }) {
  // Register TS/JSON loader hook automatically so CLI works without --import
  await import("../experiments/github-pages-db/register.mjs");
  const { buildPilot } = await import("../experiments/github-pages-db/build.mjs");
  const { decodeSearchDataset } = await import("../experiments/github-pages-db/codec.mjs");
  const dbSearch = await import("../lib/database-search.ts");

  const dataset = JSON.parse(fs.readFileSync(datasetPath, "utf8"));
  const pilot = buildPilot();
  const dir = pilot.dir;

  try {
    const coreRaw = JSON.parse(fs.readFileSync(path.join(dir, "core.json"), "utf8"));
    const qaRaw = JSON.parse(fs.readFileSync(path.join(dir, "qa.json"), "utf8"));
    const guidesRawText = fs.readFileSync(path.join(dir, "guides.json"), "utf8");
    const guideIndex = JSON.parse(guidesRawText);
    const guidesBytes = Buffer.byteLength(guidesRawText, "utf8");
    const guidesGzipBytes = gzipSync(Buffer.from(guidesRawText, "utf8"), { level: 9 }).length;

    const core = decodeSearchDataset(coreRaw);
    const qaData = decodeSearchDataset(qaRaw);
    const data = { ...core, qa: qaData.qa };

    const guidePlusDbMap = new Map();
    const dbOnlyMap = new Map();
    let totalMs = 0;

    for (const qItem of dataset.queries) {
      const t0 = performance.now();
      const guideMatches = typeof dbSearch.rankGuideEntries === "function"
        ? dbSearch.rankGuideEntries(guideIndex, qItem.query, "")
        : [];

      const dbByGroup = {};
      for (const g of GROUPS) {
        let rows = dbSearch.rankDatabaseSearch(data[g] || [], qItem.query, (row) => row.fields);
        if (g === "qa" && typeof dbSearch.dedupeDatabaseSearchResults === "function") {
          rows = dbSearch.dedupeDatabaseSearchResults(rows);
        }
        dbByGroup[g] = rows;
      }
      totalMs += performance.now() - t0;

      const dbOnly = [];
      for (const g of GROUPS) {
        for (const row of dbByGroup[g].slice(0, 10)) {
          const ex = Number.isInteger(row.excerptField)
            ? (row.fields[row.excerptField]?.value || "")
            : (row.excerpt || "");
          dbOnly.push({
            id: row.id || "",
            source: g,
            title: row.title || "",
            summary: "",
            href: row.href || "",
            excerpt: ex.slice(0, 200),
          });
        }
      }

      const guideItems = guideMatches.slice(0, 5).map((gm) => ({
        id: gm.id || "",
        source: gm.badge || "guide",
        title: gm.title || "",
        summary: gm.summary || "",
        href: gm.href || "",
        excerpt: "",
      }));

      guidePlusDbMap.set(qItem.id, [...guideItems, ...dbOnly]);
      dbOnlyMap.set(qItem.id, dbOnly);
    }

    const avgQueryMs = Number((totalMs / Math.max(1, dataset.queries.length)).toFixed(2));

    if (legacyRegression) {
      return {
        evaluator_version: "3.0.0",
        mode: "legacy_regression",
        dataset_path: path.relative(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), datasetPath),
        dataset_version: dataset.version || "1.0.0",
        timestamp: new Date().toISOString(),
        comparability_notice:
          "既存60件セットの回帰実行結果です。旧 Phase 2 で `recall_at_10` と表記していた指標は実際には二値 Hit Rate@10 であるため、`hit_rate_at_10` として正確表記しています。",
        total_queries: dataset.queries.length,
        avg_query_ms: avgQueryMs,
        guides_json_bytes: guidesBytes,
        guides_json_gzip_bytes: guidesGzipBytes,
        guide_plus_db: evaluateLegacyMode(dataset.queries, (q) => guidePlusDbMap.get(q.id)),
        db_only: evaluateLegacyMode(dataset.queries, (q) => dbOnlyMap.get(q.id)),
      };
    }

    return {
      evaluator_version: "3.0.0",
      mode: "independent_graded_v3",
      dataset_path: path.relative(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), datasetPath),
      dataset_version: dataset.version || "3.0.0",
      dataset_purpose: dataset.purpose || "independent_evaluation",
      timestamp: new Date().toISOString(),
      comparability_notice: COMPARABILITY_NOTICE,
      total_queries: dataset.queries.length,
      avg_query_ms: avgQueryMs,
      guides_json_bytes: guidesBytes,
      guides_json_gzip_bytes: guidesGzipBytes,
      guide_plus_db: aggregateModeMetrics(dataset.queries, (q) => guidePlusDbMap.get(q.id)),
      db_only: aggregateModeMetrics(dataset.queries, (q) => dbOnlyMap.get(q.id)),
    };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function formatPct(v) {
  return v === null || v === undefined ? "N/A" : `${(v * 100).toFixed(1)}%`;
}

function formatNum(v) {
  return v === null || v === undefined ? "N/A" : v.toFixed(4);
}

function printHumanSummary(report) {
  console.log(`=== Search Evaluation v3 (${report.mode}) ===`);
  console.log(`Dataset: ${report.dataset_path} (v${report.dataset_version}, total=${report.total_queries})`);
  if (report.dataset_purpose) console.log(`Purpose: ${report.dataset_purpose}`);
  console.log(`Note:    ${report.comparability_notice}`);
  console.log(`Latency: ${report.avg_query_ms} ms/query | guides.json: ${(report.guides_json_bytes / 1024).toFixed(1)} KB (gzip ${(report.guides_json_gzip_bytes / 1024).toFixed(1)} KB)`);

  for (const [label, m] of [["guide_plus_db", report.guide_plus_db], ["db_only", report.db_only]]) {
    console.log(`\n--- ${label} (in-scope: ${m.in_scope_queries}, out-of-scope: ${m.out_of_scope_queries}) ---`);
    console.log(`  Precision@5 (grade>=2):      ${formatPct(m.precision_at_5)}`);
    console.log(`  MRR@10 (grade>=2):           ${formatNum(m.mrr_at_10)}`);
    console.log(`  Hit Rate@10 (grade>=2):      ${formatPct(m.hit_rate_at_10)}`);
    console.log(`  Recall@10 (exhaustive only): ${formatPct(m.recall_at_10)} (n=${m.recall_at_10_n})`);
    if (m.ndcg_at_10 !== undefined) {
      console.log(`  nDCG@10 (graded 0..3):       ${formatNum(m.ndcg_at_10)}`);
      console.log(`  Navigation Hit@5 (grade>=1): ${formatPct(m.navigation_hit_rate_at_5)}`);
      console.log(`  Answer Hit@5 (grade>=2):     ${formatPct(m.answer_hit_rate_at_5)}`);
    }
    console.log(`  Out-of-Scope FP Rate:        ${formatPct(m.out_of_scope_false_positive_rate)}`);
  }
}

async function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const args = process.argv.slice(2);
  const legacyRegression = args.includes("--legacy-regression");
  const jsonOutput = args.includes("--json");

  const dsIdx = args.indexOf("--dataset");
  const datasetPath = legacyRegression
    ? path.join(root, "tests/search-eval-dataset.json")
    : dsIdx >= 0 && args[dsIdx + 1]
      ? path.resolve(root, args[dsIdx + 1])
      : path.join(root, "tests/search-eval-independent-v3.json");

  const report = await runLiveEvaluation({ datasetPath, legacyRegression });

  const outIdx = args.indexOf("--out");
  if (outIdx >= 0 && args[outIdx + 1]) {
    fs.writeFileSync(path.resolve(root, args[outIdx + 1]), JSON.stringify(report, null, 2));
  }

  if (jsonOutput) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    printHumanSummary(report);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
