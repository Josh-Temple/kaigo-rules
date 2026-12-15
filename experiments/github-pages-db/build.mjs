// Private feasibility experiment. This is NOT a deployable Pages export.
// Run with: node --import ./experiments/github-pages-db/register.mjs ...
// Search content is written only under the OS temporary directory.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stripTypeScriptTypes } from "node:module";
import { gzipSync } from "node:zlib";
import { encodeSearchShard } from "./codec.mjs";
import care from "../../data/care-insurance-act-nodes.json" with { type: "json" };
import ordinance from "../../data/ordinance37-nodes.json" with { type: "json" };
import qa from "../../data/qa-corpus.json" with { type: "json" };
import qaMeta from "../../data/qa-corpus-meta.json" with { type: "json" };
import qaSupplemental from "../../data/qa-corpus-supplemental.json" with { type: "json" };
import qaSupplementalMeta from "../../data/qa-corpus-supplemental-meta.json" with { type: "json" };
import { publicNoticeRecords } from "../../lib/notice-database.ts";
import { listServices } from "../../lib/service-catalog.ts";
import { publicUnitPriceRows } from "../../lib/unit-price-discovery.ts";
import { publicVerificationLabel } from "../../lib/public-verification.ts";
import {
  filterProgressivePublishedRecords, getProgressiveSourceRecords,
} from "../../lib/publication-policy.ts";
import {
  DELEGATED_REMUNERATION_SOURCE_FAMILY as DELEGATED,
  GOVERNING_STANDARDS_SOURCE_FAMILY as STANDARDS,
  publicSourceFamiliesForService,
} from "../../lib/public-source-navigation.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const groups = ["law", "ordinance", "unitPrice", "delegated", "notice", "qa"];
const join = (a) => a.filter(Boolean).join(" ");

const SERVICE_ALIASES = {
  dayservice: "デイ デイサービス 通所介護",
  "community-dayservice": "地密デイ 地域密着型通所介護 デイサービス 定員18人以下",
  dayrehab: "デイケア 通所リハ 通所リハビリテーション",
  homevisit: "ホームヘルプ ヘルパー サ責 サービス提供責任者 訪問介護",
  "elderly-welfare-facility": "特養 特別養護老人ホーム 介護老人福祉施設",
  "elderly-health-facility": "老健 介護老人保健施設",
  "care-medical-institution": "介護医療院",
  "dementia-group-home": "グルホ グループホーム 認知症対応型共同生活介護",
  "small-scale-multifunctional": "小多機 小規模多機能型居宅介護",
  "nursing-small-scale-multifunctional": "看多機 看護小規模多機能型居宅介護",
  "care-management": "ケアマネ ケアマネジャー 介護支援専門員 居宅介護支援",
  "dementia-dayservice": "認知症デイ 認知症対応型通所介護",
  homenursing: "訪看 訪問看護",
  homebath: "訪問入浴 訪問入浴介護",
  homerehab: "訪リハ 訪問リハビリテーション",
};

const VERIFIED_GUIDES = [
  {
    tag: "加算・処遇",
    title: "介護職員等処遇改善加算",
    summary: "区分（Ⅰ〜Ⅳ）・キャリアパス要件・届出・公式PDF・国Q&Aを横断整理",
    keywords: "処遇改善 処遇改善加算 介護職員等処遇改善加算 処遇改善加算i 処遇改善加算1 一本化 キャリアパス 職場環境等要件 実績報告書 計画書 賃金改善 要件 算定要件",
    href: "../../guide/shogu-kaizen/index.html",
    priority: 10,
  },
  {
    tag: "義務化・減算",
    title: "BCP・虐待防止・身体拘束・感染症（義務化・減算・研修・訓練）",
    summary: "身体拘束の3要件（緊急やむを得ない場合・切迫性・非代替性・一時性）、高齢者虐待防止委員会・研修、BCP策定・訓練、感染症対策・未実施減算を横断整理",
    keywords: "bcp 業務継続計画 業務継続 業務継続計画未策定減算 虐待 虐待防止 高齢者虐待 高齢者虐待防止措置未実施減算 虐待防止委員会 開催頻度 身体拘束 身体的拘束 身体拘束廃止 身体拘束廃止未実施減算 3要件 三要件 緊急やむを得ない 例外 認められる 切迫性 非代替性 一時性 感染症 感染対策 感染症対策 減算 委員会 研修 訓練 年何回 ハラスメント 事故 事故報告",
    href: "../../guide/safety-compliance/index.html",
    priority: 10,
  },
  {
    tag: "LIFE・DX",
    title: "LIFE関連加算（ADL維持等加算等）・生産性向上",
    summary: "科学的介護推進体制加算・BI評価・LIFEデータ提出頻度・生産性向上推進体制加算を整理",
    keywords: "life 科学的介護 科学的介護推進体制加算 adl維持等加算 バーセルインデックス bi 提出頻度 提出 データ提出 生産性向上 生産性向上推進体制加算 見守り機器 ict 業務改善",
    href: "../../guide/life-productivity/index.html",
    priority: 9,
  },
  {
    tag: "認知症・口腔栄養",
    title: "認知症関連加算・研修／口腔・栄養",
    summary: "認知症介護基礎研修の対象者・認知症チームケア推進加算・口腔栄養一体的取組を整理",
    keywords: "認知症 認知症加算 認知症専門ケア加算 認知症介護基礎研修 対象者 受講 無資格 認知症チームケア 口腔 口腔衛生 口腔機能 栄養 栄養マネジメント 経口維持 一体的取組",
    href: "../../guide/dementia-oral-nutrition/index.html",
    priority: 9,
  },
  {
    tag: "看取り・医療連携",
    title: "看取り介護・ターミナルケア・協力医療機関",
    summary: "令和6年改正の協力医療機関義務化・連携会議・看取り介護加算の要件・配置医師対応を整理",
    keywords: "看取り 看取り介護 看取り介護加算 要件 算定要件 ターミナルケア 協力医療機関 義務化 義務 医療連携 配置医師 緊急時 急変 人生の最終段階 acp",
    href: "../../guide/end-of-life-medical/index.html",
    priority: 9,
  },
  {
    tag: "ケアマネ",
    title: "居宅介護支援・ケアマネジメント（特定事業所加算・ケアプラン）",
    summary: "居宅介護支援の特定事業所加算・入院時情報連携・退院退所加算・モニタリング・ケアプランを整理",
    keywords: "ケアマネ ケアマネジャー ケアマネージャー 介護支援専門員 居宅介護支援 ケアマネジメント 特定事業所加算 入退院連携 モニタリング ケアプラン サービス担当者会議",
    href: "../../guide/care-management/index.html",
    priority: 9,
  },
  {
    tag: "横断比較",
    title: "全39サービス人員配置・管理者兼務・常勤換算・改正時期比較",
    summary: "全39介護サービスの人員配置基準・管理者兼務・常勤換算方法・改正時期を一覧で比較",
    keywords: "比較 一覧 全39サービス 人員配置 人員基準 改正時期 管理者 常勤換算 常勤換算方法 兼務 看護師 看護職員 生活相談員 サ責 サービス提供責任者 特養 老健",
    href: "../../compare/index.html",
    priority: 9,
  },
  {
    tag: "実務トピック",
    title: "記録の整備・保存期間（2年間／自治体条例5年）と運営指導の備え",
    summary: "国の基準省令は完結の日から2年間保存（自治体条例で5年の場合あり）。運営指導（旧・実地指導）・電磁的記録・押印見直しを確認",
    keywords: "記録 記録の整備 保存期間 保存 2年間 二年間 2年 5年 自治体条例 運営指導 実地指導 電磁的記録 押印 署名 ハンコ 印鑑 サイン",
    href: "../../handbook/dayservice/records.html",
    priority: 8,
  },
  {
    tag: "実務トピック",
    title: "人員基準欠如減算・定員超過利用減算（人員不足時の取扱い）",
    summary: "看護職員・介護職員等の人員不足（人員基準欠如）や定員超過に該当した場合の減算要件・判定月・改善手続を確認",
    keywords: "人員不足 人員基準欠如 人員欠如 人員欠如減算 人員基準欠如減算 定員超過 減算 算定 判定",
    href: "../../handbook/dayservice/deductions.html",
    priority: 8,
  },
  {
    tag: "実務トピック",
    title: "事故発生時の対応・事故報告・緊急時連絡",
    summary: "サービス提供中の事故発生時の市町村・家族等への連絡、事故状況・処置の記録、再発防止策の整理",
    keywords: "事故 事故報告 事故発生時の対応 事故発生時 緊急時 急変 転倒 誤嚥 市町村報告 再発防止 ヒヤリハット",
    href: "../../handbook/dayservice/incident-and-infection.html",
    priority: 8,
  },
  {
    tag: "実務トピック",
    title: "訪問介護の特定事業所加算・加算要件",
    summary: "訪問介護における特定事業所加算（体制要件・人材要件・重度利用者対応要件）や各種加算の根拠を整理",
    keywords: "訪問介護 特定事業所加算 加算 要件 算定要件 サ責 サービス提供責任者 ヘルパー 介護福祉士",
    href: "../../handbook/homevisit/additions.html",
    sid: "homevisit",
    priority: 8,
  },
  {
    tag: "実務トピック",
    title: "重要事項説明書の説明と同意・押印見直し（電磁的方法）",
    summary: "サービス提供開始前の重要事項説明と利用者の同意、電磁的記録・書面交付・押印・署名の取扱いを整理",
    keywords: "重要事項 重要事項説明書 内容及び手続の説明及び同意 同意 説明 押印 署名 ハンコ 印鑑 サイン 電磁的記録",
    href: "../../handbook/dayservice/operations.html",
    priority: 7,
  },
];

// Verified reader staffing enhancements registered in scripts/handbook_reader_enhancements.py
const VERIFIED_READER_STAFFING_TOPICS = [
  {
    sid: "dayservice",
    serviceLabel: "通所介護（デイサービス）",
    badge: "人員基準整理",
    title: "通所介護（デイサービス）｜生活相談員・看護職員・介護職員・機能訓練指導員・管理者",
    summary: "生活相談員の資格要件（社会福祉士・精神保健福祉士・社会福祉主事任用資格等／自治体認定）・配置・兼務、看護職員の配置・連携体制を整理",
    keywords: "デイ デイサービス 通所介護 生活相談員 相談員 資格 資格要件 社会福祉士 精神保健福祉士 社会福祉主事 看護職員 看護師 兼務 機能訓練指導員 管理者 人員基準",
    href: "../../handbook/dayservice/staffing.html",
  },
  {
    sid: "elderly-welfare-facility",
    serviceLabel: "介護老人福祉施設（特養）",
    badge: "人員基準整理",
    title: "介護老人福祉施設（特養）｜人員基準（医師・生活相談員・介護職員・看護職員・管理者）",
    summary: "特養の配置基準（入所者3:1、看護職員・生活相談員・栄養士・機能訓練指導員・介護支援専門員・管理者の常勤・兼務・常勤換算）",
    keywords: "特養 特別養護老人ホーム 介護老人福祉施設 人員基準 配置 管理者 常勤換算 兼務 看護職員 介護職員 生活相談員 医師",
    href: "../../handbook/elderly-welfare-facility/staffing.html",
  },
  {
    sid: "elderly-health-facility",
    serviceLabel: "介護老人保健施設（老健）",
    badge: "人員基準整理",
    title: "介護老人保健施設（老健）｜人員基準（医師・管理者・看護職員・介護職員・リハ職）",
    summary: "老健の管理者（原則医師）・常勤・非常勤・専従・兼務・常勤換算・看護介護3:1・PT/OT/ST配置基準を整理",
    keywords: "老健 介護老人保健施設 人員基準 管理者 医師 看護職員 介護職員 リハ 理学療法士 作業療法士 常勤換算 兼務",
    href: "../../handbook/elderly-health-facility/staffing.html",
  },
  {
    sid: "community-dayservice",
    serviceLabel: "地域密着型通所介護",
    badge: "人員基準整理",
    title: "地域密着型通所介護｜人員基準（定員18人以下・生活相談員・看護職員・介護職員・管理者）",
    summary: "定員18人以下の地域密着型通所介護における生活相談員・看護職員・介護職員・機能訓練指導員・管理者の配置と兼務",
    keywords: "地密デイ 地域密着型通所介護 定員18人以下 人員基準 生活相談員 看護職員 看護師 介護職員 機能訓練指導員 管理者 兼務",
    href: "../../handbook/community-dayservice/staffing.html",
  },
  {
    sid: "dementia-group-home",
    serviceLabel: "認知症対応型共同生活介護（グループホーム）",
    badge: "人員基準整理",
    title: "認知症対応型共同生活介護（グループホーム）｜人員基準（介護従業者・計画作成担当者・管理者）",
    summary: "グループホーム（グルホ）の共同生活住居ごとの人員配置、夜勤体制、計画作成担当者・管理者の研修・兼務要件",
    keywords: "グルホ グループホーム 認知症対応型共同生活介護 認知症 人員基準 管理者 計画作成担当者 夜勤 兼務",
    href: "../../handbook/dementia-group-home/staffing.html",
  },
  {
    sid: "nursing-small-scale-multifunctional",
    serviceLabel: "看護小規模多機能型居宅介護（看多機）",
    badge: "人員基準整理",
    title: "看護小規模多機能型居宅介護（看多機）｜人員基準（看護職員・介護従業者・管理者）",
    summary: "看多機における看護職員（常勤換算2.5以上・うち保健師又は看護師1以上）・介護従業者・計画作成担当者・管理者の配置",
    keywords: "看多機 看護小規模多機能型居宅介護 看護職員 看護師 准看護師 人員基準 管理者 兼務 常勤換算",
    href: "../../handbook/nursing-small-scale-multifunctional/staffing.html",
  },
  {
    sid: "care-management",
    serviceLabel: "居宅介護支援",
    badge: "人員基準整理",
    title: "居宅介護支援｜人員基準（介護支援専門員・主任ケアマネ管理者）",
    summary: "居宅介護支援事業所の介護支援専門員（ケアマネ）配置基準・管理者要件（主任介護支援専門員）と兼務",
    keywords: "ケアマネ ケアマネジャー ケアマネージャー 介護支援専門員 居宅介護支援 人員基準 管理者 主任介護支援専門員 兼務",
    href: "../../handbook/care-management/staffing.html",
  },
  {
    sid: "homebath",
    serviceLabel: "訪問入浴介護",
    badge: "人員基準整理",
    title: "訪問入浴介護｜人員基準（看護職員・介護職員・管理者）",
    summary: "訪問入浴介護の看護職員1以上・介護職員2以上・管理者の常勤専従・兼務要件を整理",
    keywords: "訪問入浴 訪問入浴介護 人員基準 看護職員 看護師 介護職員 管理者 兼務",
    href: "../../handbook/homebath/staffing.html",
  },
  {
    sid: "care-medical-institution",
    serviceLabel: "介護医療院",
    badge: "人員基準整理",
    title: "介護医療院｜人員基準（医師・管理者・看護職員・介護職員）",
    summary: "介護医療院の管理者・医師・看護職員・介護職員・薬剤師・リハ職の配置基準を整理",
    keywords: "介護医療院 人員基準 管理者 医師 看護職員 介護職員 常勤換算",
    href: "../../handbook/care-medical-institution/staffing.html",
  },
];

// Publication boundary quarantine rule (mirrors scripts/prepare_handbook_publication_boundary.py)
function isQuarantinedRequirement(req) {
  const id = String(req?.id || "");
  const desc = String(req?.description || "");
  return id.startsWith("mesh-") || (desc.includes("Research Mesh") && desc.includes("隔離候補"));
}

function compactSummary(text, max = 96) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max) + "…";
}

function buildGuideIndex() {
  const handbooks = [];
  const serviceLabels = new Map();
  const handbookPath = path.join(root, "data/handbook.generated.json");
  if (fs.existsSync(handbookPath)) {
    const parsed = JSON.parse(fs.readFileSync(handbookPath, "utf8"));
    const list = Array.isArray(parsed?.services) ? parsed.services : [];
    for (const svc of list) {
      const sid = String(svc?.service_id || "");
      const label = String(svc?.label || "").trim();
      if (!/^[a-z0-9-]+$/.test(sid) || !label || !Array.isArray(svc.chapters)) continue;
      serviceLabels.set(sid, label);
      const chapters = [];
      for (const ch of svc.chapters) {
        const slug = String(ch?.section_id || "").replace(/_/g, "-");
        const title = String(ch?.title || "").trim();
        if (!/^[a-z0-9-]+$/.test(slug) || !title) continue;
        const summary = compactSummary(ch?.summary || "", 80);
        chapters.push(summary ? [slug, title, summary] : [slug, title]);
      }
      if (chapters.length) {
        const entry = { sid, label, chapters };
        if (SERVICE_ALIASES[sid]) entry.aliases = SERVICE_ALIASES[sid];
        handbooks.push(entry);
      }
    }
  }

  // Granular public role/requirement entries from data/handbook-content.json
  // STRICTLY excluding quarantined mesh-* items (0 leaks guaranteed).
  const roles = [...VERIFIED_READER_STAFFING_TOPICS];
  const contentPath = path.join(root, "data/handbook-content.json");
  if (fs.existsSync(contentPath)) {
    const content = JSON.parse(fs.readFileSync(contentPath, "utf8"));
    const servicesObj = content?.services || {};
    for (const [sid, sdata] of Object.entries(servicesObj)) {
      if (!/^[a-z0-9-]+$/.test(sid)) continue;
      const serviceLabel = serviceLabels.get(sid) || sid;
      const aliases = SERVICE_ALIASES[sid] || "";
      const chaptersObj = sdata?.chapters || {};
      for (const [cid, cdata] of Object.entries(chaptersObj)) {
        const slug = String(cid).replace(/_/g, "-");
        if (!/^[a-z0-9-]+$/.test(slug)) continue;
        for (const secKey of ["role_sections", "rule_sections"]) {
          const sections = Array.isArray(cdata?.[secKey]) ? cdata[secKey] : [];
          for (const sec of sections) {
            const reqs = (Array.isArray(sec?.requirements) ? sec.requirements : [])
              .filter((r) => !isQuarantinedRequirement(r));
            if (!reqs.length) continue;
            const secTitle = String(sec?.title || "").trim();
            if (!secTitle) continue;
            const reqTitles = reqs.map((r) => String(r?.title || "").trim()).filter(Boolean);
            const firstDesc = compactSummary(reqs[0]?.description || "", 100);
            roles.push({
              sid,
              serviceLabel,
              badge: "職種・要件",
              title: serviceLabel + "｜" + secTitle + (reqTitles.length ? "（" + reqTitles[0] + "）" : ""),
              summary: reqTitles.length > 1
                ? reqTitles.slice(0, 3).join("／")
                : firstDesc || (serviceLabel + "の" + secTitle + "に関する確認ポイント"),
              keywords: join([
                serviceLabel,
                aliases,
                secTitle,
                reqTitles.join(" "),
                reqs.map((r) => compactSummary(r?.description || "", 80)).join(" "),
              ]),
              href: "../../handbook/" + sid + "/" + slug + ".html",
            });
          }
        }
      }
    }
  }

  return { guides: VERIFIED_GUIDES, roles, handbooks };
}

function groupArticles(nodes) {
  const byArticle = new Map();
  for (const node of nodes) {
    const array = byArticle.get(node.article_num) || [];
    array.push(node);
    byArticle.set(node.article_num, array);
  }
  return byArticle;
}

function articles(nodes, serviceId = "", filtered = null) {
  const byArticle = groupArticles(nodes);
  return (filtered || nodes.filter((x) => x.node_type === "article")).map((a) => ({
    id: String(a.id),
    title: join([a.article_title, a.caption]) || "条文",
    href: (serviceId || nodes === ordinance ? "/rules/" : "/law/") + a.article_num +
      (serviceId ? "?service=" + encodeURIComponent(serviceId) : ""),
    excerpt: "", sourceUrl: "",
    fields: [
      { value: join((byArticle.get(a.article_num) || []).map((n) => n.official_text)), weight: 10 },
      { value: join([a.article_title, a.caption]), weight: 9 },
      { value: join([...(a.path || []), a.service_scope]), weight: 5 },
      { value: a.source_locator || "", weight: 2 },
    ],
  }));
}

function unitRows(serviceId) {
  return publicUnitPriceRows(serviceId || undefined).map((r) => ({
    id: r.id, title: r.service_label + " / " + r.region_class,
    href: "/fees/unit-price?service=" + encodeURIComponent(r.service_id),
    excerpt: r.region_class + "：" + r.unit_price_yen.toFixed(2) + "円",
    sourceUrl: r.source_url,
    serviceId: r.service_id,
    serviceLabel: r.service_label, regionClass: r.region_class,
    unitPrice: r.unit_price_yen, checkedAt: r.checked_at,
    fields: [
      { value: [r.region_class, r.service_label].join(" "), weight: 10 },
      { value: [r.ratio_text, String(r.unit_price_yen) + "円"].join(" "), weight: 8 },
      { value: "地域区分 一単位単価 単価", weight: 4 },
      { value: r.source_locator, weight: 1 },
    ],
  }));
}

function notices() {
  return publicNoticeRecords.map((n) => ({
    id: n.id, title: n.title,
    href: "/notices?service=" + n.service_id + "#" + n.id,
    excerptField: 0, sourceUrl: "",
    statusText: "本文：" + publicVerificationLabel(n.content_verification, "content") +
      " / 現行性：" + publicVerificationLabel(n.currentness_state, "currentness") +
      " / 人手確認：" + publicVerificationLabel(n.human_review_state, "human"),
    fields: [
      { value: n.body_text, weight: 10 }, { value: n.title, weight: 9 },
      { value: join([n.service_label, n.section]), weight: 5 },
      { value: (n.number_path || []).join(" "), weight: 2 },
    ],
  }));
}

function questions() {
  return [...qa, ...qaSupplemental].map((q) => ({
    id: q.id, title: q.question,
    href: "/qa/" + encodeURIComponent(q.id),
    excerptField: 1, sourceUrl: "",
    serviceCode: q.service_code || "", serviceLabel: q.service_label || "",
    scope: q.scope || "", currentServiceScope: q.current_service_scope || "",
    issuedSource: q.issued_source || "", number: q.number || "",
    fields: [
      { value: q.question || "", weight: 10 }, { value: q.answer || "", weight: 8 },
      { value: q.topic || "", weight: 6 },
      { value: join([q.scope, q.service_label, q.current_service_scope]), weight: 5 },
      { value: q.standard_label || "", weight: 3 },
      { value: join([q.issued_source, q.number]), weight: 1 },
    ],
  }));
}

function delegatedRows(records, serviceId) {
  return records.map((r) => ({
    id: String(r.id), title: r.heading || r.item_label || r.id,
    href: "/fees/criteria?service=" + encodeURIComponent(serviceId) + "#" + r.id,
    excerptField: 0, sourceUrl: r.source_url || "",
    fields: [
      { value: r.official_text || "", weight: 10 }, { value: r.heading || "", weight: 9 },
      { value: join([r.item_label, r.source_document_title]), weight: 5 },
      { value: r.source_locator || "", weight: 2 },
    ],
  }));
}

function empty() { return Object.fromEntries(groups.map((key) => [key, []])); }

function validate(rows) {
  const allowed = new Set(["id", "title", "href", "excerpt", "excerptField", "sourceUrl", "serviceId",
    "serviceLabel", "regionClass", "unitPrice", "checkedAt", "statusText", "fields",
    "serviceCode", "scope", "currentServiceScope", "issuedSource", "number"]);
  for (const group of groups) {
    for (const row of rows[group]) {
      if (!row.id || !row.title || typeof row.href !== "string" || !row.href.startsWith("/") ||
          row.href.startsWith("//") || Object.keys(row).some((key) => !allowed.has(key))) {
        throw new Error("Invalid search projection: " + group + " / " + row.id);
      }
      const internal = new URL(row.href, "https://kaigo-rules.vercel.app");
      if (internal.origin !== "https://kaigo-rules.vercel.app") {
        throw new Error("Invalid internal link: " + group + " / " + row.id);
      }
      if (row.sourceUrl) {
        const source = new URL(row.sourceUrl);
        if (!["https:", "http:"].includes(source.protocol) || source.username || source.password) {
          throw new Error("Invalid source link: " + group + " / " + row.id);
        }
      }
      if (row.fields.some((field) => typeof field.value !== "string" || !Number.isFinite(field.weight))) {
        throw new Error("Invalid search field: " + group + " / " + row.id);
      }
    }
  }
}

export function buildPilot() {
  if (!Array.isArray(qa) || qa.length !== qaMeta.rows_included ||
      qaMeta.review_status !== "INGESTED_UNREVIEWED") {
    throw new Error("Q&A corpus or review-status contract changed; reassess before producing a pilot");
  }
  if (!Array.isArray(qaSupplemental) || qaSupplemental.length !== qaSupplementalMeta.rows_included ||
      qaSupplementalMeta.review_status !== "INGESTED_UNREVIEWED") {
    throw new Error("Supplemental Q&A corpus contract changed; reassess before producing a pilot");
  }
  const temporaryRoot = fs.realpathSync(os.tmpdir());
  const sourceRoot = fs.realpathSync(root);
  if (temporaryRoot === sourceRoot || temporaryRoot.startsWith(sourceRoot + path.sep)) {
    throw new Error("Temporary output cannot be inside the source repository");
  }
  const dir = fs.mkdtempSync(path.join(temporaryRoot, "kaigo-db-search-private-"));
  const global = empty();
  global.law = articles(care);
  global.ordinance = articles(ordinance);
  global.unitPrice = unitRows("");
  global.notice = notices();
  global.qa = questions();
  validate(global);
  const coreJson = Buffer.from(JSON.stringify(encodeSearchShard({
    law: global.law,
    ordinance: global.ordinance,
    unitPrice: global.unitPrice,
    delegated: global.delegated,
    notice: global.notice,
  })));
  fs.writeFileSync(path.join(dir, "core.json"), coreJson);
  fs.writeFileSync(path.join(dir, "core.json.gz"), gzipSync(coreJson, { level: 9 }));
  const qaJson = Buffer.from(JSON.stringify(encodeSearchShard({ qa: global.qa })));
  fs.writeFileSync(path.join(dir, "qa.json"), qaJson);
  fs.writeFileSync(path.join(dir, "qa.json.gz"), gzipSync(qaJson, { level: 9 }));
  const services = [];
  let delegatedUnsafe = 0;
  let checkedServiceNodes = 0;
  for (const item of listServices()) {
    const families = publicSourceFamiliesForService(item.service_id);
    if (!families.length) continue;
    if (!/^[a-z0-9-]+$/.test(item.service_id)) throw new Error("Invalid service id");
    const rows = empty();
    if (families.some((x) => x.source_family === STANDARDS)) {
      const nodes = getProgressiveSourceRecords(item.service_id);
      const permitted = filterProgressivePublishedRecords(item.service_id, STANDARDS, nodes, (n) => n.id);
      const permittedIds = new Set(permitted.map((n) => n.id));
      const selected = nodes.filter((n) => n.node_type === "article" && permittedIds.has(n.id));
      const articleNumbers = new Set(selected.map((n) => n.article_num));
      const usedNodes = nodes.filter((n) => articleNumbers.has(n.article_num));
      if (usedNodes.some((n) => !permittedIds.has(n.id))) {
        throw new Error("A scoped article would expose a node outside its publication gate: " + item.service_id);
      }
      checkedServiceNodes += usedNodes.length;
      rows.ordinance = articles(nodes, item.service_id, selected);
    }
    rows.unitPrice = unitRows(item.service_id);
    if (families.some((x) => x.source_family === DELEGATED)) {
      const source = getProgressiveSourceRecords(item.service_id, DELEGATED);
      const checked = filterProgressivePublishedRecords(item.service_id, DELEGATED, source, (r) => r.id);
      delegatedUnsafe += source.length - checked.length;
      // Fail closed: do not put a record that did not pass the shared policy in the pilot.
      if (source.length !== checked.length) throw new Error("Delegated search requires publication review");
      rows.delegated = delegatedRows(checked, item.service_id);
    }
    validate(rows);
    const file = "service-" + item.service_id + ".json";
    fs.writeFileSync(path.join(dir, file), JSON.stringify(rows));
    services.push({ id: item.service_id, label: item.label, file });
  }
  fs.writeFileSync(path.join(dir, "services.json"), JSON.stringify(services));
  fs.writeFileSync(path.join(dir, "guides.json"), JSON.stringify(buildGuideIndex()));
  const qaOptions = Object.entries(qaMeta.scope_by_code || {}).map(([code, label]) => [code, String(label)]);
  fs.writeFileSync(path.join(dir, "qa-options.json"), JSON.stringify(qaOptions));
  // The browser receives a direct stripped-JS copy of the current ranking logic,
  // so synonyms, normalisation, weights and tie-breaking stay in one source.
  const ranking = fs.readFileSync(path.join(root, "lib/database-search.ts"), "utf8");
  fs.writeFileSync(path.join(dir, "rank-core.mjs"), stripTypeScriptTypes(ranking, { mode: "strip" }));
  for (const name of ["index.html", "app.mjs", "search.mjs", "style.css", "qa.html", "qa-app.mjs", "qa-projection.mjs", "codec.mjs", "load-json.mjs"]) {
    fs.copyFileSync(path.join(root, "experiments/github-pages-db", name), path.join(dir, name));
  }
  fs.copyFileSync(path.join(root, "experiments/github-pages-qa/search-core.mjs"), path.join(dir, "qa-core.mjs"));
  const files = fs.readdirSync(dir).map((name) => ({ name, bytes: fs.statSync(path.join(dir, name)).size }));
  return { dir, files, bytes: files.reduce((a, b) => a + b.bytes, 0),
    services: services.length, globalCounts: Object.fromEntries(groups.map((k) => [k, global[k].length])),
    delegatedUnsafe, checkedServiceNodes };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = buildPilot();
  console.log(JSON.stringify(result, null, 2));
}
