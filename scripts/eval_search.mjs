#!/usr/bin/env node
/**
 * Search Precision Evaluation Harness for kaigo-rules.
 *
 * Builds the static search pilot via experiments/github-pages-db/build.mjs,
 * runs all queries in tests/search-eval-dataset.json against both the
 * handbook/guide index (guides.json) and the official DB shards (core.json + qa.json),
 * and reports Precision@5, MRR, Recall@10, 0-result accuracy on out-of-scope queries,
 * Q&A top-10 duplicate rate, and guides.json size.
 *
 * Usage:
 *   PATH="/tmp/bin:/tmp/node22/bin:$PATH" NODE_OPTIONS="--experimental-strip-types" \
 *     node scripts/eval_search.mjs [--json] [--out <path>]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { buildPilot } from "../experiments/github-pages-db/build.mjs";
import { decodeSearchDataset } from "../experiments/github-pages-db/codec.mjs";
import * as dbSearch from "../lib/database-search.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const datasetPath = path.join(root, "tests/search-eval-dataset.json");
const dataset = JSON.parse(fs.readFileSync(datasetPath, "utf8"));

const GROUPS = ["law", "ordinance", "unitPrice", "delegated", "notice", "qa"];

// Baseline fallback guide search (mirrors pre-upgrade app.mjs when rankGuideEntries is not exported)
const BASELINE_SYNONYMS = [
  ["サ責", "サービス提供責任者"],
  ["身体拘束", "身体的拘束", "身体拘束廃止"],
  ["処遇改善", "処遇改善加算", "介護職員等処遇改善加算"],
  ["bcp", "業務継続計画", "業務継続"],
  ["デイサービス", "通所介護"],
  ["デイケア", "通所リハビリテーション", "通所リハ"],
  ["特養", "介護老人福祉施設", "特別養護老人ホーム"],
  ["老健", "介護老人保健施設"],
  ["ケアマネ", "介護支援専門員", "ケアマネジャー"],
  ["グルホ", "認知症対応型共同生活介護", "グループホーム"],
  ["小多機", "小規模多機能型居宅介護"],
  ["看多機", "看護小規模多機能型居宅介護"],
  ["運営指導", "実地指導"],
  ["常勤換算", "常勤換算方法"],
  ["看護師", "看護職員", "准看護師"],
  ["相談員", "生活相談員"],
  ["計画書", "計画"],
  ["看取り", "ターミナルケア"],
  ["虐待", "虐待防止", "高齢者虐待"],
  ["訪問介護", "ホームヘルプ", "ヘルパー"],
];

function baselineNormalize(v) {
  return String(v || "").normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
}

function baselineExpandedGroups(rawQuery) {
  const baseTerms = baselineNormalize(rawQuery).split(" ").filter(Boolean);
  return baseTerms.map((term) => {
    const group = BASELINE_SYNONYMS.find((items) => items.some((x) => baselineNormalize(x) === term));
    return group ? [...new Set(group.map(baselineNormalize))] : [term];
  });
}

function baselineScoreGuideFields(fields, groups) {
  if (!groups.length) return 0;
  let total = 0;
  for (const alts of groups) {
    let best = 0;
    for (const [text, weight] of fields) {
      const hay = baselineNormalize(text);
      if (!hay) continue;
      for (const alt of alts) {
        if (!alt || !hay.includes(alt)) continue;
        best = Math.max(best, hay === alt ? weight * 3 : hay.startsWith(alt) ? weight * 2 : weight);
      }
    }
    if (!best) return 0;
    total += best;
  }
  return total;
}

function baselineSearchGuides(guideIndex, rawQuery) {
  const groups = baselineExpandedGroups(rawQuery);
  if (!groups.length) return [];
  const scored = [];
  for (const g of guideIndex.guides || []) {
    const score = baselineScoreGuideFields([
      [g.title, 10], [g.summary, 6], [g.keywords, 5], [g.tag, 4],
    ], groups);
    if (score > 0) {
      scored.push({
        source: "guide",
        score: score + 3,
        title: g.title,
        summary: g.summary || "",
        href: g.href,
      });
    }
  }
  for (const hb of guideIndex.handbooks || []) {
    for (const [slug, chTitle] of hb.chapters || []) {
      const combined = hb.label + " " + chTitle;
      const score = baselineScoreGuideFields([
        [combined, 8], [hb.label, 6], [chTitle, 7],
      ], groups);
      if (score > 0) {
        scored.push({
          source: "handbook",
          score,
          title: hb.label + "｜" + chTitle,
          summary: hb.label + "の整理ページ",
          href: "../../handbook/" + hb.sid + "/" + slug + ".html",
        });
      }
    }
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 5);
}

function isRelevant(item, patterns) {
  const hay = [item.title || "", item.summary || "", item.href || "", item.excerpt || ""].join(" ");
  return patterns.some((pat) => new RegExp(pat, "i").test(hay));
}

function evaluate() {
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

    const useUpgradedGuides = typeof dbSearch.rankGuideEntries === "function";
    const dedupeQa = typeof dbSearch.dedupeDatabaseSearchResults === "function";

    const details = [];
    let inScopeCount = 0;
    let p5Sum = 0;
    let mrrSum = 0;
    let r10Sum = 0;
    let outOfScopeCount = 0;
    let outOfScopeZero = 0;
    let qaDupQueries = 0;
    let qaTop10Checked = 0;
    let totalMs = 0;

    const byCategory = {};

    for (const qItem of dataset.queries) {
      const t0 = performance.now();
      const guideMatches = useUpgradedGuides
        ? dbSearch.rankGuideEntries(guideIndex, qItem.query, "")
        : baselineSearchGuides(guideIndex, qItem.query);

      const dbByGroup = {};
      for (const g of GROUPS) {
        let rows = dbSearch.rankDatabaseSearch(data[g] || [], qItem.query, (row) => row.fields);
        if (g === "qa" && dedupeQa) {
          rows = dbSearch.dedupeDatabaseSearchResults(rows);
        }
        dbByGroup[g] = rows;
      }
      const elapsed = performance.now() - t0;
      totalMs += elapsed;

      // Measure Q&A duplicate rate in top-10 Q&As
      const top10Qa = dbByGroup.qa.slice(0, 10);
      if (top10Qa.length >= 2) {
        qaTop10Checked += 1;
        const seenQ = new Set();
        let hasDup = false;
        for (const r of top10Qa) {
          const key = (r.title || "").replace(/\s+/g, "").slice(0, 60);
          if (seenQ.has(key)) { hasDup = true; break; }
          seenQ.add(key);
        }
        if (hasDup) qaDupQueries += 1;
      }

      // Combined visible ranking: up to 5 guides ("当サイトの整理") first, then top DB results
      // Interleave/order DB results by group order matching app.mjs (notice, ordinance, qa, law, delegated, unitPrice)
      // Wait: app.mjs renders GROUPS in order: law, ordinance, unitPrice, delegated, notice, qa
      // Let's keep app.mjs exact display order!
      const combined = [];
      for (const gm of guideMatches.slice(0, 5)) {
        combined.push({
          source: gm.badge || "guide",
          title: gm.title,
          summary: gm.summary || "",
          href: gm.href,
          excerpt: "",
        });
      }
      for (const g of GROUPS) {
        for (const row of dbByGroup[g].slice(0, 10)) {
          const ex = Number.isInteger(row.excerptField) ? (row.fields[row.excerptField]?.value || "") : (row.excerpt || "");
          combined.push({
            source: g,
            title: row.title,
            summary: "",
            href: row.href,
            excerpt: ex.slice(0, 200),
          });
        }
      }

      const cat = qItem.category;
      if (!byCategory[cat]) {
        byCategory[cat] = { count: 0, p5Sum: 0, mrrSum: 0, r10Sum: 0, zeroCorrect: 0 };
      }
      byCategory[cat].count += 1;

      if (qItem.expected_zero) {
        outOfScopeCount += 1;
        const isZero = combined.length === 0;
        if (isZero) {
          outOfScopeZero += 1;
          byCategory[cat].zeroCorrect += 1;
        }
        details.push({
          id: qItem.id,
          category: cat,
          query: qItem.query,
          expected_zero: true,
          total_results: combined.length,
          pass: isZero,
          top3: combined.slice(0, 3).map((x) => `[${x.source}] ${x.title}`),
        });
      } else {
        inScopeCount += 1;
        const top5 = combined.slice(0, 5);
        const top10 = combined.slice(0, 10);
        const rel5 = top5.filter((x) => isRelevant(x, qItem.relevant_patterns)).length;
        const p5 = top5.length > 0 ? rel5 / 5 : 0;
        const firstRelIdx = top10.findIndex((x) => isRelevant(x, qItem.relevant_patterns));
        const rr = firstRelIdx >= 0 ? 1 / (firstRelIdx + 1) : 0;
        const r10 = firstRelIdx >= 0 ? 1 : 0;

        p5Sum += p5;
        mrrSum += rr;
        r10Sum += r10;
        byCategory[cat].p5Sum += p5;
        byCategory[cat].mrrSum += rr;
        byCategory[cat].r10Sum += r10;

        details.push({
          id: qItem.id,
          category: cat,
          query: qItem.query,
          p5: Number(p5.toFixed(3)),
          rr: Number(rr.toFixed(3)),
          r10,
          guide_hits: guideMatches.length,
          db_hits: GROUPS.reduce((s, g) => s + dbByGroup[g].length, 0),
          top3: combined.slice(0, 3).map((x) => `[${x.source}] ${x.title.slice(0, 55)}`),
        });
      }
    }

    const summary = {
      timestamp: new Date().toISOString(),
      mode: useUpgradedGuides ? "upgraded" : "baseline",
      total_queries: dataset.queries.length,
      in_scope_queries: inScopeCount,
      out_of_scope_queries: outOfScopeCount,
      precision_at_5: Number((p5Sum / inScopeCount).toFixed(4)),
      mrr: Number((mrrSum / inScopeCount).toFixed(4)),
      recall_at_10: Number((r10Sum / inScopeCount).toFixed(4)),
      zero_result_accuracy: Number((outOfScopeZero / outOfScopeCount).toFixed(4)),
      qa_top10_duplicate_rate: qaTop10Checked ? Number((qaDupQueries / qaTop10Checked).toFixed(4)) : 0,
      avg_query_ms: Number((totalMs / dataset.queries.length).toFixed(2)),
      guides_json_bytes: guidesBytes,
      guides_json_gzip_bytes: guidesGzipBytes,
      by_category: Object.fromEntries(
        Object.entries(byCategory).map(([k, v]) => [
          k,
          k === "out_of_scope"
            ? { count: v.count, zero_result_accuracy: Number((v.zeroCorrect / v.count).toFixed(4)) }
            : {
                count: v.count,
                precision_at_5: Number((v.p5Sum / v.count).toFixed(4)),
                mrr: Number((v.mrrSum / v.count).toFixed(4)),
                recall_at_10: Number((v.r10Sum / v.count).toFixed(4)),
              },
        ]),
      ),
      details,
    };

    return summary;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const result = evaluate();
const args = process.argv.slice(2);
const outIdx = args.indexOf("--out");
if (outIdx >= 0 && args[outIdx + 1]) {
  fs.writeFileSync(args[outIdx + 1], JSON.stringify(result, null, 2));
}
if (args.includes("--json")) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log(`=== Search Evaluation (${result.mode}) ===`);
  console.log(`Queries: ${result.total_queries} (in-scope: ${result.in_scope_queries}, out-of-scope: ${result.out_of_scope_queries})`);
  console.log(`Precision@5:          ${(result.precision_at_5 * 100).toFixed(1)}%`);
  console.log(`MRR:                  ${result.mrr.toFixed(4)}`);
  console.log(`Recall@10:            ${(result.recall_at_10 * 100).toFixed(1)}%`);
  console.log(`0-Result Accuracy:    ${(result.zero_result_accuracy * 100).toFixed(1)}%`);
  console.log(`Q&A Top-10 Dup Rate:  ${(result.qa_top10_duplicate_rate * 100).toFixed(1)}%`);
  console.log(`Avg Query Latency:    ${result.avg_query_ms} ms`);
  console.log(`guides.json size:     ${(result.guides_json_bytes / 1024).toFixed(1)} KB (gzip ${(result.guides_json_gzip_bytes / 1024).toFixed(1)} KB)`);
  console.log("\nBy Category:");
  for (const [cat, stats] of Object.entries(result.by_category)) {
    console.log(`  ${cat.padEnd(14)}:`, JSON.stringify(stats));
  }
  const failures = result.details.filter((d) => (!d.expected_zero && d.r10 === 0) || (d.expected_zero && !d.pass));
  if (failures.length) {
    console.log(`\nFailures / 0-Recall (${failures.length}):`);
    for (const f of failures) {
      console.log(`  [${f.id}] "${f.query}" ->`, f.expected_zero ? `got ${f.total_results} results` : `top3=${JSON.stringify(f.top3)}`);
    }
  }
}
