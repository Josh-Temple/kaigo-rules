import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  dedupeDatabaseSearchResults,
  normalizeDatabaseSearch,
} from "../lib/database-search.ts";
import {
  dedupeQaEntries,
  searchQaEntries,
} from "../experiments/github-pages-qa/search-core.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const qaCorpus = JSON.parse(
  fs.readFileSync(path.join(root, "data/qa-corpus.json"), "utf8"),
);
const qaSupplemental = JSON.parse(
  fs.readFileSync(path.join(root, "data/qa-corpus-supplemental.json"), "utf8"),
);
const allQa = [...qaCorpus, ...qaSupplemental];
const byId = new Map(allQa.map((row) => [row.id, row]));

function normalizeFull(value) {
  return normalizeDatabaseSearch(value).replace(
    /[\s「」『』（）()、。・.,:;!?？！]/gu,
    "",
  );
}

// =========================================================================
// Case 1: 完全に同一のQ&A（同一質問IDまたは完全一致の別経路取り込み）
// =========================================================================
test("Case 1: exact same Q&A (same ID or exact duplicate ingestion) is safely collapsed", () => {
  const sameIdRows = [
    {
      id: "qa.dup.001",
      title: "業務継続計画（BCP）の訓練頻度はどの程度必要か。",
      answer: "通所介護では年1回以上、施設系では年2回以上の訓練が必要である。",
      issuedSource: "令和6年3月15日 介護保険最新情報Vol.1225",
      number: "問10",
      serviceCode: "16",
      serviceLabel: "通所介護",
    },
    {
      id: "qa.dup.001",
      title: "業務継続計画（BCP）の訓練頻度はどの程度必要か。",
      answer: "通所介護では年1回以上、施設系では年2回以上の訓練が必要である。",
      issuedSource: "令和6年3月15日 介護保険最新情報Vol.1225",
      number: "問10",
      serviceCode: "16",
      serviceLabel: "通所介護",
    },
  ];
  const resSameId = dedupeDatabaseSearchResults(sameIdRows);
  assert.equal(resSameId.length, 1);
  assert.equal(resSameId[0].id, "qa.dup.001");

  const altPathRows = [
    { ...sameIdRows[0] },
    { ...sameIdRows[0], id: "qa.dup.001.alt" },
  ];
  const resAltPath = dedupeDatabaseSearchResults(altPathRows);
  assert.equal(resAltPath.length, 1);
  assert.equal(resAltPath[0].id, "qa.dup.001");
  assert.equal(resAltPath[0].groupedItems?.length, 1);
  assert.equal(resAltPath[0].groupedDuplicates?.length, 1);
  assert.equal(resAltPath[0].groupedItems[0].id, "qa.dup.001.alt");

  const coreRes = dedupeQaEntries(altPathRows.map((r) => ({ ...r, question: r.title, issued_source: r.issuedSource, service_label: r.serviceLabel })));
  assert.equal(coreRes.length, 1);
  assert.equal(coreRes[0].groupedItems?.length, 1);
});

// =========================================================================
// Case 2: タイトル（質問文）が同じで回答が異なるQ&A（削除せず展開可能）
// =========================================================================
test("Case 2: identical question with different answers is NOT deleted and kept expandable", () => {
  const rows = [
    {
      id: "qa.diffans.1",
      title: "管理者の兼務は認められるか。",
      answer: "通所介護においては、管理上支障がない場合は同一敷地内の他職種と兼務可能である。",
      issuedSource: "令和6年3月15日 介護保険最新情報Vol.1225",
      number: "",
      serviceLabel: "通所介護",
    },
    {
      id: "qa.diffans.2",
      title: "管理者の兼務は認められるか。",
      answer: "居宅介護支援においては、管理者は主任介護支援専門員である必要があり、兼務範囲に制限がある。",
      issuedSource: "令和6年3月15日 介護保険最新情報Vol.1225",
      number: "",
      serviceLabel: "居宅介護支援",
    },
  ];

  const deduped = dedupeDatabaseSearchResults(rows);
  assert.equal(deduped.length, 1);
  assert.equal(deduped[0].id, "qa.diffans.1");
  assert.equal(deduped[0].relatedRevisions?.length, 1);
  assert.equal(deduped[0].relatedVersions?.length, 1);
  assert.equal(deduped[0].relatedRevisions[0].id, "qa.diffans.2");
  assert.equal(deduped[0].relatedRevisions[0].relation, "different_answer");
  assert.match(deduped[0].relatedRevisions[0].answer, /主任介護支援専門員/);

  const coreDeduped = dedupeQaEntries(
    rows.map((r) => ({
      ...r,
      question: r.title,
      issued_source: r.issuedSource,
      service_label: r.serviceLabel,
    })),
  );
  assert.equal(coreDeduped.length, 1);
  assert.equal(coreDeduped[0].relatedRevisions?.length, 1);
  assert.equal(coreDeduped[0].relatedRevisions[0].id, "qa.diffans.2");
});

// =========================================================================
// Case 3: 冒頭50文字が同じで後半が異なるQ&A（実例：Vol.238一部ユニット型等 — 両方独立表示）
// =========================================================================
test("Case 3: same first 50 chars with different tail (Vol.238 一部ユニット型) stays independent", () => {
  const vol238Ids = [
    "qa.mhlw.86129614600999a21b13", // 兼務する職員
    "qa.mhlw.0e58c9aa06ec0308cbfa", // 異動した入所者
    "qa.mhlw.d7bf758e44a67d540818", // サービス提供体制強化加算
    "qa.mhlw.32881a8c60a53dd67749", // 専従要件や利用者の数
    "qa.mhlw.162446fcf3d672d081a6", // 事業所番号の再設定
  ];
  const samples = vol238Ids.map((id) => byId.get(id)).filter(Boolean);
  assert.equal(samples.length, 5, "All 5 Vol.238 一部ユニット型 real corpus rows must exist");

  // Confirm all 5 share the exact same 50-char normalized prefix (proving old logic would lose 4 of 5)
  const prefixes = new Set(samples.map((r) => normalizeFull(r.question).slice(0, 50)));
  assert.equal(prefixes.size, 1, "All 5 Vol.238 rows share the exact same 50-char prefix");

  const dbRes = dedupeDatabaseSearchResults(samples);
  assert.equal(dbRes.length, 5, "All 5 distinct Vol.238 questions must remain independent");
  assert.deepEqual(
    new Set(dbRes.map((r) => r.id)),
    new Set(vol238Ids),
  );

  const qaRes = searchQaEntries(samples, { q: "一部ユニット型" });
  assert.equal(qaRes.total, 5, "searchQaEntries must keep all 5 distinct Vol.238 questions");
});

// =========================================================================
// Case 4: 対象サービスだけが異なるQ&A（対象サービス情報を失わず展開可能）
// =========================================================================
test("Case 4: same Q&A across different services preserves all service labels and links", () => {
  const rows = [
    {
      id: "qa.svc.dayservice",
      title: "認知症介護基礎研修の受講義務の対象者は誰か。",
      answer: "医療・福祉関係の資格を有さない無資格の直接処遇職員が対象となる。",
      issuedSource: "令和6年3月15日 介護保険最新情報Vol.1225",
      number: "問155",
      serviceCode: "16",
      serviceLabel: "通所介護",
    },
    {
      id: "qa.svc.community-dayservice",
      title: "認知症介護基礎研修の受講義務の対象者は誰か。",
      answer: "医療・福祉関係の資格を有さない無資格の直接処遇職員が対象となる。",
      issuedSource: "令和6年3月15日 介護保険最新情報Vol.1225",
      number: "問155",
      serviceCode: "78",
      serviceLabel: "地域密着型通所介護",
    },
    {
      id: "qa.svc.shortstay",
      title: "認知症介護基礎研修の受講義務の対象者は誰か。",
      answer: "医療・福祉関係の資格を有さない無資格の直接処遇職員が対象となる。",
      issuedSource: "令和6年3月15日 介護保険最新情報Vol.1225",
      number: "問155",
      serviceCode: "21",
      serviceLabel: "短期入所生活介護",
    },
  ];

  const deduped = dedupeDatabaseSearchResults(rows);
  assert.equal(deduped.length, 1);
  assert.equal(deduped[0].id, "qa.svc.dayservice");
  assert.equal(deduped[0].groupedItems?.length, 2);
  assert.deepEqual(deduped[0].groupedServices, ["地域密着型通所介護", "短期入所生活介護"]);
  assert.deepEqual(deduped[0].mergedServiceLabels, [
    "通所介護",
    "地域密着型通所介護",
    "短期入所生活介護",
  ]);
  assert.equal(deduped[0].groupedItems[0].href, "/qa/qa.svc.community-dayservice");
  assert.equal(deduped[0].groupedItems[1].href, "/qa/qa.svc.shortstay");
});

// =========================================================================
// Case 5: 発出時期が異なるQ&A（最新版を優先代表とし旧版を展開保持）
// =========================================================================
test("Case 5: different issued dates picks newest as representative and folds older revisions", () => {
  // Intentionally put OLDER version FIRST in input order
  const rows = [
    {
      id: "qa.rev.h27",
      title: "記録の保存期間は何年間か。",
      answer: "完結の日から2年間である（平成27年時点の回答）。",
      issuedSource: "27.4.1 事務連絡 介護保険最新情報vol.454 「平成27年度介護報酬改定に関するQ&A（平成27年4月1日）」",
      number: "問12",
      serviceLabel: "通所介護",
    },
    {
      id: "qa.rev.r3",
      title: "記録の保存期間は何年間か。",
      answer: "完結の日から2年間である（令和3年時点の回答）。",
      issuedSource: "3.3.26 事務連絡 介護保険最新情報vol.952 「令和3年度介護報酬改定に関するQ&A（vol.3）（令和3年3月26日）」",
      number: "問12",
      serviceLabel: "通所介護",
    },
    {
      id: "qa.rev.r6",
      title: "記録の保存期間は何年間か。",
      answer: "完結の日から2年間である。電磁的記録による保存も可能（令和6年最新回答）。",
      issuedSource: "6.3.15 事務連絡 介護保険最新情報Vol.1225 「令和６年度介護報酬改定に関するＱ＆Ａ（Vol.1）（令和６年３月15日）」",
      number: "問12",
      serviceLabel: "通所介護",
    },
  ];

  const deduped = dedupeDatabaseSearchResults(rows);
  assert.equal(deduped.length, 1);
  assert.equal(deduped[0].id, "qa.rev.r6", "Newest issuedSource (R6) must be representative");
  assert.equal(deduped[0].relatedRevisions?.length, 2);
  assert.deepEqual(
    deduped[0].relatedRevisions.map((r) => r.id),
    ["qa.rev.r3", "qa.rev.h27"],
    "Older revisions should be ordered newest-first",
  );
  assert.ok(deduped[0].relatedRevisions.every((r) => r.relation === "older_revision"));
});

// =========================================================================
// Case 6: 後続のQ&Aによって取扱いが変わったケース（supersedes_qa_ids 実例：法定福利費 / 協力医療機関連携加算）
// =========================================================================
test("Case 6: supersedes_qa_ids real cases (法定福利費 & 協力医療機関連携加算) keep latest as representative", () => {
  // 6a: 法定福利費 (Vol.1558 supersedes Vol.1479 + older Vol.1367/Vol.1353/Vol.1277)
  const houteiIds = [
    "qa.mhlw.20b3c10ad62ec690fdd6", // R6.6.20 Vol.1277
    "qa.mhlw.736677c4a22298fa22ff", // R7.2.10 Vol.1353
    "qa.mhlw.ad59e81c91d3f2d40ff3", // R7.3.18 Vol.1367
    "qa.mhlw.a874ea205a8086428474", // R8.3.13 Vol.1479 (explicitly superseded)
    "qa.mhlw.supp.76e40c05a001396d27ad", // R8.12.4 Vol.1558 (latest)
  ];
  const houteiRows = houteiIds.map((id) => byId.get(id)).filter(Boolean);
  assert.equal(houteiRows.length, 5);

  const houteiRes = dedupeDatabaseSearchResults(houteiRows);
  assert.equal(houteiRes.length, 1);
  assert.equal(
    houteiRes[0].id,
    "qa.mhlw.supp.76e40c05a001396d27ad",
    "Latest Vol.1558 法定福利費 Q&A must be representative even when old rows appear first",
  );
  assert.equal(houteiRes[0].relatedRevisions?.length, 4);
  const supersededEntry = houteiRes[0].relatedRevisions.find(
    (r) => r.id === "qa.mhlw.a874ea205a8086428474",
  );
  assert.ok(supersededEntry, "Explicitly superseded Vol.1479 must be preserved in relatedRevisions");
  assert.equal(supersededEntry.relation, "superseded");

  // 6b: 協力医療機関連携加算 (question wording changed from 年３回以上 to 年１回以上!)
  const kyoryokuIds = [
    "qa.mhlw.76763f0699a2e642b1e8", // R6.3.29 Vol.1245 (old, service A)
    "qa.mhlw.90e1c6493cce3f086768", // R6.3.29 Vol.1245 (old, service B)
    "qa.mhlw.supp.8aa062855c41e3215e0d", // R8.5.8 Vol.1502 (latest, supersedes both)
  ];
  const kyoryokuRows = kyoryokuIds.map((id) => byId.get(id)).filter(Boolean);
  assert.equal(kyoryokuRows.length, 3);

  const kyoryokuRes = dedupeDatabaseSearchResults(kyoryokuRows);
  assert.equal(kyoryokuRes.length, 1);
  assert.equal(
    kyoryokuRes[0].id,
    "qa.mhlw.supp.8aa062855c41e3215e0d",
    "Latest Vol.1502 協力医療機関連携加算 Q&A must be representative",
  );
  assert.ok(kyoryokuRes[0].relatedRevisions?.length >= 1);
  assert.ok(
    kyoryokuRes[0].relatedRevisions.every((r) => r.relation === "superseded"),
    "Old Vol.1245 entries must be labeled superseded",
  );

  // Also verify via searchQaEntries
  const qaSearchRes = searchQaEntries(kyoryokuRows, { q: "協力医療機関連携加算" });
  assert.equal(qaSearchRes.total, 1);
  assert.equal(qaSearchRes.visible[0].id, "qa.mhlw.supp.8aa062855c41e3215e0d");
  assert.ok(qaSearchRes.visible[0].relatedRevisions?.length >= 1);
});

// =========================================================================
// Case 7: 旧制度と現行制度に関するQ&A（削除済み旧版「〜により削除」が現行版を潰さないこと）
// =========================================================================
test("Case 7: deleted legacy Q&A ('〜により削除') never suppresses active current Q&A", () => {
  // Put deleted old row FIRST (even with a newer-looking or missing date to test priority #1)
  const rows = [
    {
      id: "qa.legacy.deleted",
      title: "旧制度の経過措置における人員配置の取扱いについて。",
      answer: "令和6年度介護報酬改定に関するQ&A（Vol.1）問42により削除。",
      issuedSource: "令和3年3月26日 介護保険最新情報Vol.952",
      number: "問42",
      serviceLabel: "介護老人福祉施設",
    },
    {
      id: "qa.current.active",
      title: "旧制度の経過措置における人員配置の取扱いについて。",
      answer: "現行基準においては、入所者3対1以上の配置を満たす必要がある。",
      issuedSource: "令和6年3月15日 介護保険最新情報Vol.1225",
      number: "問42",
      serviceLabel: "介護老人福祉施設",
    },
  ];

  const deduped = dedupeDatabaseSearchResults(rows);
  assert.equal(deduped.length, 1);
  assert.equal(deduped[0].id, "qa.current.active", "Active Q&A must beat deleted Q&A");
  assert.equal(deduped[0].relatedRevisions?.length, 1);
  assert.equal(deduped[0].relatedRevisions[0].id, "qa.legacy.deleted");
  assert.equal(deduped[0].relatedRevisions[0].relation, "deleted");
  assert.equal(deduped[0].relatedRevisions[0].isDeleted, true);

  // Even when dates are absent/equal, deleted row must still lose to active row
  const noDateRows = [
    { ...rows[0], issuedSource: "" },
    { ...rows[1], issuedSource: "" },
  ];
  const noDateRes = dedupeDatabaseSearchResults(noDateRows);
  assert.equal(noDateRes[0].id, "qa.current.active");
  assert.equal(noDateRes[0].relatedRevisions[0].relation, "deleted");
});

// =========================================================================
// Additional Safety: continuation rows & distinct question numbers in same doc
// =========================================================================
test("Safety: continuation rows ('（上の行の続き）') and distinct numbers in same doc are never merged", () => {
  const contRows = [
    {
      id: "qa.cont.1",
      title: "リハビリテーション・個別機能訓練、栄養、口腔の実施及び一体的取組について。",
      answer: "（上の行の続き）\nパターン①の計算例を示す。",
      issuedSource: "6.3.15 介護保険最新情報Vol.1225",
      number: "",
      serviceLabel: "通所介護",
    },
    {
      id: "qa.cont.2",
      title: "リハビリテーション・個別機能訓練、栄養、口腔の実施及び一体的取組について。",
      answer: "（上の行の続き）\nパターン①の計算例を示す。",
      issuedSource: "6.3.15 介護保険最新情報Vol.1225",
      number: "",
      serviceLabel: "通所リハビリテーション",
    },
  ];
  const contRes = dedupeDatabaseSearchResults(contRows);
  assert.equal(contRes.length, 2, "Continuation rows must never be collapsed");

  const distinctNumRows = [
    {
      id: "qa.num.1",
      title: "算定要件について。",
      answer: "問1の回答内容。",
      issuedSource: "6.3.15 介護保険最新情報Vol.1225",
      number: "問1",
      serviceLabel: "通所介護",
    },
    {
      id: "qa.num.2",
      title: "算定要件について。",
      answer: "問2の回答内容。",
      issuedSource: "6.3.15 介護保険最新情報Vol.1225",
      number: "問2",
      serviceLabel: "通所介護",
    },
  ];
  const numRes = dedupeDatabaseSearchResults(distinctNumRows);
  assert.equal(numRes.length, 2, "Distinct question numbers in the same source must remain independent");
});

// =========================================================================
// Full Real Corpus Verification (3,714 rows)
// =========================================================================
test("Real corpus (3,714 rows): 0 lost records and 0 false 50-char prefix collisions", () => {
  assert.equal(allQa.length, 3714);

  const deduped = dedupeDatabaseSearchResults(allQa);
  const coreDeduped = dedupeQaEntries(allQa);
  assert.equal(deduped.length, coreDeduped.length, "database-search and search-core must agree on corpus grouping count");

  // Every single one of the 3,714 rows must be accounted for (either top-level, in groupedItems, or in relatedRevisions)
  const seenIds = new Set();
  let tierAMerged = 0;
  let tierBFolded = 0;
  const distinctFullQuestionsAfter = new Set();

  for (const row of deduped) {
    seenIds.add(row.id);
    distinctFullQuestionsAfter.add(normalizeFull(row.question || row.title || ""));
    for (const g of row.groupedItems || []) {
      seenIds.add(g.id);
      tierAMerged += 1;
    }
    for (const rev of row.relatedRevisions || []) {
      seenIds.add(rev.id);
      distinctFullQuestionsAfter.add(normalizeFull(rev.title || ""));
      tierBFolded += 1;
      for (const rg of rev.groupedItems || []) {
        seenIds.add(rg.id);
        tierAMerged += 1;
      }
    }
  }

  const allDistinctFullQuestionsBefore = new Set(allQa.map((r) => normalizeFull(r.question || "")));
  assert.equal(
    distinctFullQuestionsAfter.size,
    allDistinctFullQuestionsBefore.size,
    "Every single distinct full question across 3,714 rows must be preserved (0 lost)",
  );
  assert.equal(
    seenIds.size,
    allQa.length,
    "Every single one of the 3,714 Q&A IDs must be reachable (0 silently deleted)",
  );
  console.log(
    `Real corpus 3,714 verification: topLevel=${deduped.length}, tierAMerged=${tierAMerged}, tierBFolded=${tierBFolded}, totalReachableIds=${seenIds.size}/${allQa.length}, distinctQuestions=${distinctFullQuestionsAfter.size}/${allDistinctFullQuestionsBefore.size}`,
  );
});

// =========================================================================
// Regression Guard: no 50-char slice & safe expandable UI in app.mjs
// =========================================================================
test("Guard: no 50-char truncation remains and UI renders expandable details without innerHTML", () => {
  const dbSearchSrc = fs.readFileSync(path.join(root, "lib/database-search.ts"), "utf8");
  const qaCoreSrc = fs.readFileSync(path.join(root, "experiments/github-pages-qa/search-core.mjs"), "utf8");
  const dbAppSrc = fs.readFileSync(path.join(root, "experiments/github-pages-db/app.mjs"), "utf8");
  const qaAppSrc = fs.readFileSync(path.join(root, "experiments/github-pages-qa/app.mjs"), "utf8");

  assert.doesNotMatch(dbSearchSrc, /\.slice\(\s*0\s*,\s*50\s*\)/);
  assert.doesNotMatch(qaCoreSrc, /\.slice\(\s*0\s*,\s*50\s*\)/);
  assert.match(dbAppSrc, /qa-group-details/);
  assert.match(dbAppSrc, /他対象サービス/);
  assert.match(dbAppSrc, /relatedRevisions/);
  assert.doesNotMatch(dbAppSrc, /innerHTML/);
  assert.match(qaAppSrc, /qa-group-details/);
  assert.match(qaAppSrc, /他対象サービス/);
  assert.match(qaAppSrc, /relatedRevisions/);
  assert.doesNotMatch(qaAppSrc, /innerHTML/);
});
