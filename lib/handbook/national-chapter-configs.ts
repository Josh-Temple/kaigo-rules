import type { ReaderReference, ReaderTopic } from "./national-reader.ts";
import type { Tier1StaffingConfig } from "./tier1-national-reader.ts";

const std = (prefix: string) => (article: string, label?: string): ReaderReference => ({
  family: "standard",
  id: `${prefix}.article.${article}`,
  label,
});

const s37 = std("ordinance37");
const s34 = std("standards34");
const s35 = std("standards35");
const s36 = std("standards36");
const s38 = std("standards38");
const sps = std("standards-preventive-support");
const s39 = std("standards39");
const s40 = std("standards40");
const smf = std("standards-medical-facility");

const ord37EquipmentHeading = "国の設備基準（厚生省令第37号）を読む";
const ord37EquipmentIntro =
  "指定居宅サービス等基準（厚生省令第37号）の設備・区画・備品に関する条文を掲載しています。自治体の条例・規則と併せて確認してください。";
const ord37OperationsHeading = "国の運営基準（厚生省令第37号）を項目別に読む";
const ord37OperationsIntro =
  "指定居宅サービス等基準（厚生省令第37号）の計画作成・運営規程・衛生管理・記録整備・準用規定を項目別に掲載しています。解釈通知・条例と併せて確認してください。";

const s34Intro =
  "指定地域密着型サービス基準（厚生労働省令第34号）の該当条文を職種・区分ごとに掲載しています。市町村の条例・独自基準と併せて確認してください。";
const s35Intro =
  "指定介護予防サービス等基準（厚生労働省令第35号）の該当条文を職種ごとに掲載しています。介護サービスとの一体運営や自治体の条例と併せて確認してください。";
const s36Intro =
  "指定地域密着型介護予防サービス基準（厚生労働省令第36号）の該当条文を職種・区分ごとに掲載しています。市町村の条例・独自基準と併せて確認してください。";
const facilityIntro =
  "国の施設基準省令の該当条文を職種ごとに掲載しています。都道府県・指定都市等の条例および解釈通知と併せて確認してください。";

export const nonOrdinance37StaffingConfigs: Record<string, Tier1StaffingConfig> = {
  "community-dayservice": {
    serviceId: "community-dayservice",
    heading: "国の基準省令（第34号）を職種別に読む",
    intro: s34Intro,
    topics: [
      {
        id: "national-community-dayservice-counselor",
        title: "生活相談員",
        readerSummary: "提供日ごとに提供時間を通じて1以上（専従）。地域密着型通所介護と療養通所介護の区分に留意。",
        basis: [s34("20.p.1.i.1", "生活相談員の配置基準"), s34("20.p.7", "常勤要件（相談員または介護職員1以上）")],
      },
      {
        id: "national-community-dayservice-nursing-care",
        title: "看護職員・介護職員",
        readerSummary: "単位ごとに看護職員1以上・介護職員は利用者15人まで1以上＋超過分は5人ごとに0.2増。",
        basis: [
          s34("20.p.1.i.2", "看護職員の配置基準"),
          s34("20.p.1.i.3", "介護職員の配置基準"),
          s34("20.p.2", "定員10人以下の特例"),
          s34("20.p.3", "提供時間帯を通じた介護職員配置"),
        ],
      },
      {
        id: "national-community-dayservice-rehab",
        title: "機能訓練指導員",
        readerSummary: "1以上配置。日常動作訓練に従事する資格要件を規定。",
        basis: [s34("20.p.1.i.4", "機能訓練指導員の配置"), s34("20.p.6", "職務内容と資格")],
      },
      {
        id: "national-community-dayservice-manager",
        title: "管理者（地域密着型・療養通所）",
        readerSummary: "事業所ごとに常勤・原則専従。療養通所介護の従業者・管理者要件（第40条・第40条の2）も併記。",
        basis: [
          s34("21.p.1", "地域密着型通所介護の管理者"),
          s34("40.p.1", "療養通所介護の従業者"),
          s34("40-2.p.1", "療養通所介護の管理者（看護師要件）"),
        ],
      },
    ],
  },
  "regular-round": {
    serviceId: "regular-round",
    heading: "国の基準省令（第34号）を職種別に読む",
    intro: s34Intro,
    topics: [
      {
        id: "national-regular-round-operator",
        title: "オペレーター",
        readerSummary: "提供時間帯を通じて1以上。看護師・介護福祉士等の資格要件と1人以上の常勤要件あり。",
        basis: [
          s34("3-4.p.1.i.1", "オペレーターの配置"),
          s34("3-4.p.2", "資格要件"),
          s34("3-4.p.3", "常勤要件"),
          s34("3-4.p.4", "専従原則と兼務範囲"),
        ],
      },
      {
        id: "national-regular-round-visit-workers",
        title: "定期巡回・随時訪問の訪問介護員等",
        readerSummary: "定期巡回は必要な数以上、随時訪問は提供時間帯を通じて専ら1以上（オペレーター兼務可）。",
        basis: [
          s34("3-4.p.1.i.2", "定期巡回サービスの訪問介護員等"),
          s34("3-4.p.1.i.3", "随時訪問サービスの訪問介護員等"),
          s34("3-4.p.6", "随時訪問員の専従と兼務"),
        ],
      },
      {
        id: "national-regular-round-nursing",
        title: "訪問看護を行う看護師等",
        readerSummary: "保健師・看護師・准看護師は常勤換算2.5以上（常勤の保健師・看護師1以上を含む）。",
        basis: [
          s34("3-4.p.1.i.4", "看護職員・リハ職の配置"),
          s34("3-4.p.9", "常勤の保健師・看護師"),
          s34("3-4.p.10", "連絡体制"),
        ],
      },
      {
        id: "national-regular-round-planner-manager",
        title: "計画作成責任者・管理者",
        readerSummary: "計画作成責任者は1以上、管理者は常勤・原則専従。",
        basis: [
          s34("3-4.p.11", "計画作成責任者"),
          s34("3-5.p.1", "常勤・専従の管理者"),
        ],
      },
    ],
  },
  "night-homevisit": {
    serviceId: "night-homevisit",
    heading: "国の基準省令（第34号）を職種別に読む",
    intro: s34Intro,
    topics: [
      {
        id: "national-night-homevisit-operator",
        title: "オペレーションセンター従業者",
        readerSummary: "提供時間帯を通じてオペレーター1以上。面接相談員は1以上（地域の実情に応じた適当数）。",
        basis: [
          s34("6.p.1.i.1", "オペレーションセンター従業者の配置"),
          s34("6.p.2", "オペレーターの資格要件"),
          s34("6.p.3", "専従原則と例外"),
        ],
      },
      {
        id: "national-night-homevisit-workers",
        title: "定期巡回・随時訪問の訪問介護員等",
        readerSummary: "定期巡回は必要な数、随時訪問は専ら1以上。",
        basis: [
          s34("6.p.1.i.2", "定期巡回サービスの訪問介護員等"),
          s34("6.p.1.i.3", "随時訪問サービスの訪問介護員等"),
          s34("6.p.5", "随時訪問員の専従原則"),
        ],
      },
      {
        id: "national-night-homevisit-manager",
        title: "管理者",
        readerSummary: "事業所ごとに常勤・原則専従。",
        basis: [s34("7.p.1", "常勤・専従の管理者")],
      },
    ],
  },
  "dementia-dayservice": {
    serviceId: "dementia-dayservice",
    heading: "国の基準省令（第34号）を職種別に読む",
    intro: s34Intro,
    topics: [
      {
        id: "national-dementia-dayservice-counselor",
        title: "生活相談員（単独型・併設型）",
        readerSummary: "提供日ごとに提供時間を通じて1以上。機能訓練指導員1以上と併せて配置。",
        basis: [
          s34("42.p.1.i.1", "生活相談員の配置"),
          s34("42.p.1.i.3", "機能訓練指導員の配置"),
          s34("42.p.6", "常勤要件"),
        ],
      },
      {
        id: "national-dementia-dayservice-care",
        title: "看護職員・介護職員（単独型・併設型／共用型）",
        readerSummary: "単独型・併設型は単位ごとに1以上（定員12人以下）。共用型は第45条に規定。",
        basis: [
          s34("42.p.1.i.2", "看護職員・介護職員の配置"),
          s34("42.p.2", "提供時間帯を通じた配置"),
          s34("45.p.1", "共用型の従業者基準"),
        ],
      },
      {
        id: "national-dementia-dayservice-manager",
        title: "管理者（単独型・併設型／共用型）",
        readerSummary: "常勤・原則専従に加え、認知症対応型サービス事業管理者研修の修了要件あり。",
        basis: [
          s34("43.p.1", "単独型・併設型の管理者"),
          s34("43.p.2", "管理者の研修・知識要件"),
          s34("47.p.1", "共用型の管理者"),
        ],
      },
    ],
  },
  "small-scale-multifunctional": {
    serviceId: "small-scale-multifunctional",
    heading: "国の基準省令（第34号）を職種別に読む",
    intro: s34Intro,
    topics: [
      {
        id: "national-small-scale-workers",
        title: "小規模多機能型居宅介護従業者",
        readerSummary: "日中（通い・訪問）と夜間の時間帯別の配置。常勤1以上・看護職員1以上を含む。",
        basis: [
          s34("63.p.1", "日中・夜間の従業者配置"),
          s34("63.p.3", "常勤要件（1以上）"),
          s34("63.p.4", "看護職員要件（1以上）"),
          s34("63.p.5", "宿泊サービスの配置"),
        ],
      },
      {
        id: "national-small-scale-caremanager",
        title: "介護支援専門員",
        readerSummary: "登録者の居宅サービス計画・小規模多機能型居宅介護計画の作成のため配置。所定研修の修了が必須。",
        basis: [
          s34("63.p.10", "介護支援専門員の配置"),
          s34("63.p.11", "研修修了要件"),
        ],
      },
      {
        id: "national-small-scale-manager",
        title: "管理者",
        readerSummary: "常勤・原則専従に加え、特養等の実務経験（3年以上）および所定研修修了が必要。",
        basis: [
          s34("64.p.1", "常勤・専従の管理者"),
          s34("64.p.3", "実務経験・研修修了要件"),
        ],
      },
    ],
  },
  "dementia-group-home": {
    serviceId: "dementia-group-home",
    heading: "国の基準省令（第34号）を職種別に読む",
    intro: s34Intro,
    topics: [
      {
        id: "national-group-home-care",
        title: "介護従業者",
        readerSummary: "共同生活住居ごとに夜間・深夜1以上、日中は利用者3人ごとに常勤換算1以上。うち1以上は常勤。",
        basis: [
          s34("90.p.1", "日中・夜間の介護従業者配置"),
          s34("90.p.3", "常勤要件（1以上）"),
        ],
      },
      {
        id: "national-group-home-planner",
        title: "計画作成担当者",
        readerSummary: "共同生活住居ごとに1以上（所定研修修了が必要）。うち1以上は原則として介護支援専門員。",
        basis: [
          s34("90.p.5", "計画作成担当者の配置"),
          s34("90.p.6", "研修修了要件"),
          s34("90.p.7", "介護支援専門員の配置"),
        ],
      },
      {
        id: "national-group-home-manager",
        title: "管理者",
        readerSummary: "共同生活住居ごとに常勤・原則専従。認知症介護従事経験（3年以上）と研修修了が必要。",
        basis: [
          s34("91.p.1", "常勤・専従の管理者"),
          s34("91.p.3", "経験・研修修了要件"),
        ],
      },
    ],
  },
  "community-specific-facility": {
    serviceId: "community-specific-facility",
    heading: "国の基準省令（第34号）を職種別に読む",
    intro: s34Intro,
    topics: [
      {
        id: "national-community-specific-counselor-rehab",
        title: "生活相談員・機能訓練指導員",
        readerSummary: "生活相談員1以上（1以上常勤）、機能訓練指導員1以上を配置。",
        basis: [
          s34("110.p.1.i.1", "生活相談員の配置"),
          s34("110.p.3", "生活相談員の常勤要件"),
          s34("110.p.1.i.3", "機能訓練指導員の配置"),
        ],
      },
      {
        id: "national-community-specific-nursing-care",
        title: "看護職員・介護職員",
        readerSummary: "看護職員・介護職員の配置比率と介護職員のうち1以上の常勤要件を規定。",
        basis: [
          s34("110.p.1.i.2", "看護職員・介護職員の配置"),
          s34("110.p.4", "看護・介護職員の勤務形態"),
        ],
      },
      {
        id: "national-community-specific-planner-manager",
        title: "計画作成担当者・管理者",
        readerSummary: "計画作成担当者（介護支援専門員）1以上、管理者は常勤・原則専従。",
        basis: [
          s34("110.p.1.i.4", "計画作成担当者の配置"),
          s34("110.p.6", "計画作成担当者の専従要件"),
          s34("111.p.1", "常勤・専従の管理者"),
        ],
      },
    ],
  },
  "community-elderly-facility": {
    serviceId: "community-elderly-facility",
    heading: "国の基準省令（第34号）を職種別に読む",
    intro: s34Intro,
    topics: [
      {
        id: "national-community-elderly-medical-counselor",
        title: "医師・生活相談員",
        readerSummary: "医師は必要数、生活相談員は1以上（原則常勤）。",
        basis: [
          s34("131.p.1.i.1", "医師の配置"),
          s34("131.p.1.i.2", "生活相談員の配置"),
          s34("131.p.5", "生活相談員の常勤要件"),
        ],
      },
      {
        id: "national-community-elderly-nursing-care",
        title: "介護職員・看護職員",
        readerSummary: "総数で入所者3人ごとに常勤換算1以上。看護職員・介護職員それぞれの常勤1以上を規定。",
        basis: [
          s34("131.p.1.i.3", "介護職員・看護職員の配置"),
          s34("131.p.6", "介護職員の常勤要件"),
          s34("131.p.7", "看護職員の常勤要件"),
        ],
      },
      {
        id: "national-community-elderly-specialists",
        title: "栄養士・機能訓練指導員・介護支援専門員",
        readerSummary: "栄養士または管理栄養士1以上、機能訓練指導員1以上、介護支援専門員1以上（専従常勤）。",
        basis: [
          s34("131.p.1.i.4", "栄養士・管理栄養士"),
          s34("131.p.1.i.5", "機能訓練指導員"),
          s34("131.p.1.i.6", "介護支援専門員"),
          s34("131.p.11", "介護支援専門員の専従常勤要件"),
        ],
      },
    ],
  },
  "nursing-small-scale-multifunctional": {
    serviceId: "nursing-small-scale-multifunctional",
    heading: "国の基準省令（第34号）を職種別に読む",
    intro: s34Intro,
    topics: [
      {
        id: "national-kantaki-workers",
        title: "看護小規模多機能型居宅介護従業者",
        readerSummary: "日中・夜間の配置に加え、常勤保健師・看護師1以上および看護職員常勤換算2.5以上が必要。",
        basis: [
          s34("171.p.1", "従業者の配置"),
          s34("171.p.3", "常勤の保健師・看護師（1以上）"),
          s34("171.p.4", "看護職員の常勤換算2.5以上"),
          s34("171.p.5", "通い・訪問における看護職員配置"),
        ],
      },
      {
        id: "national-kantaki-caremanager",
        title: "介護支援専門員",
        readerSummary: "計画作成のため配置。所定研修の修了が必要。",
        basis: [
          s34("171.p.11", "介護支援専門員の配置"),
          s34("171.p.12", "研修修了要件"),
        ],
      },
      {
        id: "national-kantaki-manager",
        title: "管理者",
        readerSummary: "常勤・原則専従に加え、保健師・看護師資格または特養等の経験・研修修了が必要。",
        basis: [
          s34("172.p.1", "常勤・専従の管理者"),
          s34("172.p.3", "管理者の資格・経験・研修要件"),
        ],
      },
    ],
  },
  "preventive-homebath": {
    serviceId: "preventive-homebath",
    heading: "国の基準省令（第35号）を職種別に読む",
    intro: s35Intro,
    topics: [
      {
        id: "national-prev-homebath-workers",
        title: "看護職員・介護職員",
        readerSummary: "看護職員1以上・介護職員1以上。うち1人以上は常勤（訪問入浴介護との一体運営特例あり）。",
        basis: [
          s35("47.p.1.i.1", "看護職員（1以上）"),
          s35("47.p.1.i.2", "介護職員（1以上）"),
          s35("47.p.2", "常勤要件（1以上）"),
          s35("47.p.3", "指定訪問入浴介護との一体運営"),
        ],
      },
      {
        id: "national-prev-homebath-manager",
        title: "管理者",
        readerSummary: "事業所ごとに常勤・原則専従。",
        basis: [s35("48.p.1", "常勤・専従の管理者")],
      },
    ],
  },
  "preventive-homenursing": {
    serviceId: "preventive-homenursing",
    heading: "国の基準省令（第35号）を職種別に読む",
    intro: s35Intro,
    topics: [
      {
        id: "national-prev-homenursing-staff",
        title: "看護職員・理学療法士等",
        readerSummary: "ステーションは看護職員常勤換算2.5以上（1名常勤）、医療機関は適当数。",
        basis: [
          s35("63.p.1.i.1", "ステーションの配置（常勤換算2.5以上）"),
          s35("63.p.1.i.2", "医療機関の配置"),
          s35("63.p.2", "常勤看護職員（1名以上）"),
          s35("63.p.3", "指定訪問看護との一体運営"),
        ],
      },
      {
        id: "national-prev-homenursing-manager",
        title: "管理者（ステーション）",
        readerSummary: "常勤・原則専従で、原則として保健師または看護師。",
        basis: [
          s35("64.p.1", "常勤・専従の管理者"),
          s35("64.p.2", "保健師・看護師の資格要件"),
        ],
      },
    ],
  },
  "preventive-homerehab": {
    serviceId: "preventive-homerehab",
    heading: "国の基準省令（第35号）を職種別に読む",
    intro: s35Intro,
    topics: [
      {
        id: "national-prev-homerehab-doctor",
        title: "医師",
        readerSummary: "必要な1以上かつ原則常勤。",
        basis: [
          s35("79.p.1.i.1", "医師の配置（1以上）"),
          s35("79.p.2", "医師の常勤要件"),
          s35("79.p.3", "みなし指定の場合"),
        ],
      },
      {
        id: "national-prev-homerehab-therapist",
        title: "理学療法士・作業療法士・言語聴覚士",
        readerSummary: "1以上配置。指定訪問リハビリテーションとの一体運営の取扱いあり。",
        basis: [
          s35("79.p.1.i.2", "PT・OT・STの配置（1以上）"),
          s35("79.p.4", "指定訪問リハビリテーションとの一体運営"),
        ],
      },
    ],
  },
  "preventive-homecaremanagement": {
    serviceId: "preventive-homecaremanagement",
    heading: "国の基準省令（第35号）を職種別に読む",
    intro: s35Intro,
    topics: [
      {
        id: "national-prev-hcm-medical",
        title: "病院・診療所の従業者",
        readerSummary: "医師または歯科医師に加え、薬剤師・歯科衛生士・管理栄養士を実情に応じた適当数配置。",
        basis: [s35("88.p.1.i.1", "病院・診療所の従業者")],
      },
      {
        id: "national-prev-hcm-pharmacy",
        title: "薬局の従業者と一体運営",
        readerSummary: "薬局は薬剤師を適当数配置。居宅療養管理指導との一体運営時の基準あり。",
        basis: [
          s35("88.p.1.i.2", "薬局の従業者"),
          s35("88.p.2", "居宅療養管理指導との一体運営"),
        ],
      },
    ],
  },
  "preventive-dayrehab": {
    serviceId: "preventive-dayrehab",
    heading: "国の基準省令（第35号）を職種別に読む",
    intro: s35Intro,
    topics: [
      {
        id: "national-prev-dayrehab-doctor",
        title: "医師",
        readerSummary: "必要な1以上（原則常勤）。みなし指定・一体運営の特例あり。",
        basis: [
          s35("117.p.1.i.1", "医師の配置（1以上）"),
          s35("117.p.3", "医師の常勤要件"),
        ],
      },
      {
        id: "national-prev-dayrehab-therapist",
        title: "理学療法士等・看護職員・介護職員",
        readerSummary: "提供時間を通じた配置と単位ごとのPT・OT・ST配置。診療所の特例規定あり。",
        basis: [
          s35("117.p.1.i.2", "PT・OT・ST・看護・介護職員"),
          s35("117.p.2", "診療所の場合の特例"),
          s35("117.p.5", "通所リハビリテーションとの一体運営"),
        ],
      },
    ],
  },
  "preventive-shortstay-life": {
    serviceId: "preventive-shortstay-life",
    heading: "国の基準省令（第35号）を職種別に読む",
    intro: s35Intro,
    topics: [
      {
        id: "national-prev-shortstay-life-medical",
        title: "医師・生活相談員・機能訓練指導員",
        readerSummary: "医師1以上、生活相談員100:1以上（1以上常勤）、機能訓練指導員1以上。",
        basis: [
          s35("129.p.1.i.1", "医師"),
          s35("129.p.1.i.2", "生活相談員"),
          s35("129.p.1.i.5", "機能訓練指導員"),
          s35("129.p.5", "生活相談員等の常勤要件"),
        ],
      },
      {
        id: "national-prev-shortstay-life-care",
        title: "介護職員・看護職員・栄養士等",
        readerSummary: "介護・看護職員は3:1以上。併設・特養空床利用・一体運営の特例を規定。",
        basis: [
          s35("129.p.1.i.3", "介護職員・看護職員"),
          s35("129.p.1.i.4", "栄養士・管理栄養士"),
          s35("129.p.8", "短期入所生活介護との一体運営"),
        ],
      },
      {
        id: "national-prev-shortstay-life-manager",
        title: "管理者",
        readerSummary: "事業所ごとに常勤・原則専従。",
        basis: [s35("130.p.1", "常勤・専従の管理者")],
      },
    ],
  },
  "preventive-shortstay-medical": {
    serviceId: "preventive-shortstay-medical",
    heading: "国の基準省令（第35号）を職種別に読む",
    intro: s35Intro,
    topics: [
      {
        id: "national-prev-shortstay-med-facility",
        title: "老健・介護医療院である事業所",
        readerSummary: "施設本体の基準を満たす人員を配置。",
        basis: [
          s35("187.p.1.i.1", "介護老人保健施設の場合"),
          s35("187.p.1.i.4", "介護医療院の場合"),
        ],
      },
      {
        id: "national-prev-shortstay-med-hospital",
        title: "療養病床を有する病院・診療所",
        readerSummary: "医療法上の人員配置および看護・介護職員の配置基準と一体運営規定。",
        basis: [
          s35("187.p.1.i.2", "療養病床を有する病院・診療所"),
          s35("187.p.1.i.3", "一般診療所の場合"),
          s35("187.p.2", "短期入所療養介護との一体運営"),
        ],
      },
    ],
  },
  "preventive-specific-facility": {
    serviceId: "preventive-specific-facility",
    heading: "国の基準省令（第35号）を職種別に読む",
    intro: s35Intro,
    topics: [
      {
        id: "national-prev-specific-counselor-rehab",
        title: "生活相談員・機能訓練指導員",
        readerSummary: "生活相談員100:1以上（1以上常勤）、機能訓練指導員1以上。",
        basis: [
          s35("231.p.1.i.1", "生活相談員"),
          s35("231.p.4", "生活相談員の常勤要件"),
          s35("231.p.1.i.3", "機能訓練指導員"),
        ],
      },
      {
        id: "national-prev-specific-care",
        title: "看護職員・介護職員",
        readerSummary: "要支援者10:1以上（特定施設と一体運営時は合算規定あり）。",
        basis: [
          s35("231.p.1.i.2", "看護・介護職員の配置"),
          s35("231.p.2", "指定特定施設との一体運営"),
        ],
      },
      {
        id: "national-prev-specific-planner-manager",
        title: "計画作成担当者・管理者",
        readerSummary: "計画作成担当者1以上（介護支援専門員・100:1標準）、管理者は常勤・原則専従。",
        basis: [
          s35("231.p.1.i.4", "計画作成担当者"),
          s35("231.p.7", "計画作成担当者の資格・専従"),
          s35("232.p.1", "常勤・専従の管理者"),
        ],
      },
    ],
  },
  "preventive-welfare-equipment-rental": {
    serviceId: "preventive-welfare-equipment-rental",
    heading: "国の基準省令（第35号）を職種別に読む",
    intro: s35Intro,
    topics: [
      {
        id: "national-prev-rental-specialist",
        title: "福祉用具専門相談員",
        readerSummary: "常勤換算2以上。福祉用具貸与や特定福祉用具販売との一体運営時の兼務規定あり。",
        basis: [
          s35("266.p.1", "常勤換算2以上の配置"),
          s35("266.p.2", "他事業との一体運営"),
        ],
      },
      {
        id: "national-prev-rental-manager",
        title: "管理者",
        readerSummary: "事業所ごとに常勤・原則専従。",
        basis: [s35("267.p.1", "常勤・専従の管理者")],
      },
    ],
  },
  "specific-preventive-welfare-equipment-sale": {
    serviceId: "specific-preventive-welfare-equipment-sale",
    heading: "国の基準省令（第35号）を職種別に読む",
    intro: s35Intro,
    topics: [
      {
        id: "national-prev-sale-specialist",
        title: "福祉用具専門相談員",
        readerSummary: "常勤換算2以上。福祉用具貸与等との一体運営時の兼務規定あり。",
        basis: [
          s35("282.p.1", "常勤換算2以上の配置"),
          s35("282.p.2", "他事業との一体運営"),
        ],
      },
      {
        id: "national-prev-sale-manager",
        title: "管理者",
        readerSummary: "事業所ごとに常勤・原則専従。",
        basis: [s35("283.p.1", "常勤・専従の管理者")],
      },
    ],
  },
  "preventive-dementia-dayservice": {
    serviceId: "preventive-dementia-dayservice",
    heading: "国の基準省令（第36号）を職種別に読む",
    intro: s36Intro,
    topics: [
      {
        id: "national-prev-dementia-day-counselor",
        title: "生活相談員・機能訓練指導員",
        readerSummary: "単独型・併設型は生活相談員1以上、機能訓練指導員1以上。",
        basis: [
          s36("5.p.1.i.1", "生活相談員の配置"),
          s36("5.p.1.i.3", "機能訓練指導員の配置"),
          s36("5.p.6", "常勤要件"),
        ],
      },
      {
        id: "national-prev-dementia-day-care",
        title: "看護職員・介護職員（単独・併設／共用）",
        readerSummary: "単独型・併設型は単位ごとに1以上。共用型は第8条に規定。",
        basis: [
          s36("5.p.1.i.2", "看護・介護職員の配置"),
          s36("8.p.1", "共用型の従業者基準"),
        ],
      },
      {
        id: "national-prev-dementia-day-manager",
        title: "管理者",
        readerSummary: "常勤・原則専従と研修修了要件（単独・併設は第6条、共用は第10条）。",
        basis: [
          s36("6.p.1", "単独型・併設型の管理者"),
          s36("10.p.1", "共用型の管理者"),
        ],
      },
    ],
  },
  "preventive-small-scale-multifunctional": {
    serviceId: "preventive-small-scale-multifunctional",
    heading: "国の基準省令（第36号）を職種別に読む",
    intro: s36Intro,
    topics: [
      {
        id: "national-prev-small-scale-workers",
        title: "介護予防小規模多機能型居宅介護従業者",
        readerSummary: "日中・夜間の時間帯別配置、常勤1以上、看護職員1以上。",
        basis: [
          s36("44.p.1", "日中・夜間の従業者配置"),
          s36("44.p.3", "常勤要件（1以上）"),
          s36("44.p.4", "看護職員要件（1以上）"),
        ],
      },
      {
        id: "national-prev-small-scale-caremanager",
        title: "介護支援専門員",
        readerSummary: "計画作成のため配置（所定研修修了が必要）。",
        basis: [
          s36("44.p.10", "介護支援専門員の配置"),
          s36("44.p.11", "研修修了要件"),
        ],
      },
      {
        id: "national-prev-small-scale-manager",
        title: "管理者",
        readerSummary: "常勤・原則専従、実務経験および研修修了が必要。",
        basis: [
          s36("45.p.1", "常勤・専従の管理者"),
          s36("45.p.3", "実務経験・研修修了要件"),
        ],
      },
    ],
  },
  "preventive-dementia-group-home": {
    serviceId: "preventive-dementia-group-home",
    heading: "国の基準省令（第36号）を職種別に読む",
    intro: s36Intro,
    topics: [
      {
        id: "national-prev-group-home-care",
        title: "介護従業者",
        readerSummary: "日中3:1以上・夜間1以上（常勤1以上）。",
        basis: [
          s36("70.p.1", "日中・夜間の介護従業者配置"),
          s36("70.p.3", "常勤要件（1以上）"),
        ],
      },
      {
        id: "national-prev-group-home-planner",
        title: "計画作成担当者",
        readerSummary: "共同生活住居ごとに1以上（うち1以上は介護支援専門員・研修修了要件あり）。",
        basis: [
          s36("70.p.5", "計画作成担当者の配置"),
          s36("70.p.6", "研修修了要件"),
          s36("70.p.7", "介護支援専門員の配置"),
        ],
      },
      {
        id: "national-prev-group-home-manager",
        title: "管理者",
        readerSummary: "共同生活住居ごとに常勤・原則専従。経験・研修修了が必要。",
        basis: [
          s36("71.p.1", "常勤・専従の管理者"),
          s36("71.p.3", "経験・研修修了要件"),
        ],
      },
    ],
  },
  "care-management": {
    serviceId: "care-management",
    heading: "国の基準省令（第38号）を職種別に読む",
    intro: "指定居宅介護支援等基準（厚生省令第38号）の従業者・管理者に関する条文を掲載しています。自治体の条例・解釈通知と併せて確認してください。",
    topics: [
      {
        id: "national-care-management-cm",
        title: "介護支援専門員",
        readerSummary: "常勤1以上。利用者数（44人または端数ごとに1を標準／居宅介護支援データ連携活用時は49人標準）を規定。",
        basis: [
          s38("2.p.1", "常勤介護支援専門員（1以上）"),
          s38("2.p.2", "標準担当件数（44人基準）"),
          s38("2.p.3", "データ連携活用時の特例（49人基準）"),
        ],
      },
      {
        id: "national-care-management-manager",
        title: "管理者（主任介護支援専門員）",
        readerSummary: "常勤・原則専従の主任介護支援専門員を配置。",
        basis: [
          s38("3.p.1", "常勤管理者の配置"),
          s38("3.p.2", "主任介護支援専門員要件"),
          s38("3.p.3", "専従原則と兼務範囲"),
        ],
      },
    ],
  },
  "preventive-support": {
    serviceId: "preventive-support",
    heading: "国の基準省令（第37号）を職種別に読む",
    intro: "指定介護予防支援等基準（厚生労働省令第37号）の従業者・管理者に関する条文を掲載しています。地域包括支援センター設置者と指定居宅介護支援事業者の区分に留意してください。",
    topics: [
      {
        id: "national-preventive-support-staff",
        title: "担当職員・介護支援専門員",
        readerSummary: "地域包括支援センター設置者は担当職員1以上、居宅介護支援事業者は介護支援専門員1以上。",
        basis: [
          sps("2.p.1", "地域包括支援センター設置者の場合"),
          sps("2.p.2", "居宅介護支援事業者の場合"),
        ],
      },
      {
        id: "national-preventive-support-manager",
        title: "管理者",
        readerSummary: "常勤・専従。居宅介護支援事業者が指定を受ける場合は原則として主任介護支援専門員。",
        basis: [
          sps("3.p.1", "常勤管理者の配置"),
          sps("3.p.2", "地域包括支援センターの管理者の専従"),
          sps("3.p.3", "居宅介護支援事業者の主任ケアマネ要件"),
          sps("3.p.4", "専従原則と兼務範囲"),
        ],
      },
    ],
  },
  "elderly-welfare-facility": {
    serviceId: "elderly-welfare-facility",
    heading: "国の基準省令（第39号）を職種別に読む",
    intro: facilityIntro,
    topics: [
      {
        id: "national-tokuyo-medical-counselor",
        title: "医師・生活相談員",
        readerSummary: "医師は必要数、生活相談員は100:1以上（常勤）。",
        basis: [
          s39("2.p.1.i.1", "医師の配置"),
          s39("2.p.1.i.2", "生活相談員の配置"),
          s39("2.p.5", "生活相談員の常勤要件"),
        ],
      },
      {
        id: "national-tokuyo-nursing-care",
        title: "介護職員・看護職員",
        readerSummary: "総数で入所者3:1以上。看護職員は1以上常勤（規模別の基準あり）。",
        basis: [
          s39("2.p.1.i.3", "介護職員・看護職員の配置"),
          s39("2.p.6", "看護職員の常勤要件"),
        ],
      },
      {
        id: "national-tokuyo-specialists-manager",
        title: "栄養士・機能訓練指導員・ケアマネ・管理者",
        readerSummary: "栄養士1以上、機能訓練指導員1以上、介護支援専門員1以上（専従常勤）、管理者は専従常勤。",
        basis: [
          s39("2.p.1.i.4", "栄養士・管理栄養士"),
          s39("2.p.1.i.5", "機能訓練指導員"),
          s39("2.p.1.i.6", "介護支援専門員"),
          s39("2.p.9", "介護支援専門員の専従常勤"),
          s39("21.p.1", "管理者の専従常勤"),
        ],
      },
    ],
  },
  "elderly-health-facility": {
    serviceId: "elderly-health-facility",
    heading: "国の基準省令（第40号）を職種別に読む",
    intro: facilityIntro,
    topics: [
      {
        id: "national-roken-medical",
        title: "医師・薬剤師・PT/OT/ST",
        readerSummary: "医師100:1以上、薬剤師は適当数、PT/OT/STは100:1以上。",
        basis: [
          s40("2.p.1.i.1", "医師の配置（100:1以上）"),
          s40("2.p.1.i.2", "薬剤師の配置"),
          s40("2.p.1.i.5", "PT・OT・STの配置（100:1以上）"),
        ],
      },
      {
        id: "national-roken-nursing-care",
        title: "看護職員・介護職員",
        readerSummary: "看護・介護職員の総数で入所者3:1以上（うち看護は2/7程度を標準）。",
        basis: [s40("2.p.1.i.3", "看護職員・介護職員の配置")],
      },
      {
        id: "national-roken-counselor-cm-manager",
        title: "支援相談員・栄養士・ケアマネ・管理者",
        readerSummary: "支援相談員1以上、栄養士（定員100以上は1以上）、介護支援専門員1以上、管理者は原則医師で専従常勤。",
        basis: [
          s40("2.p.1.i.4", "支援相談員"),
          s40("2.p.1.i.6", "栄養士・管理栄養士"),
          s40("2.p.1.i.7", "介護支援専門員"),
          s40("23.p.1", "管理者の専従常勤"),
        ],
      },
    ],
  },
  "care-medical-institution": {
    serviceId: "care-medical-institution",
    heading: "国の基準省令（平成30年第5号）を職種別に読む",
    intro: facilityIntro,
    topics: [
      {
        id: "national-kaigoiryoin-medical",
        title: "医師・薬剤師・リハビリ職・放射線技師",
        readerSummary: "Ⅰ型・Ⅱ型療養床の入所者数に応じた医師・薬剤師配置に加え、PT/OT/ST・診療放射線技師を配置。",
        basis: [
          smf("4.p.1.i.1", "医師の配置（Ⅰ型・Ⅱ型区分）"),
          smf("4.p.1.i.2", "薬剤師の配置"),
          smf("4.p.1.i.5", "PT・OT・STの配置"),
          smf("4.p.1.i.8", "診療放射線技師の配置"),
        ],
      },
      {
        id: "national-kaigoiryoin-nursing-care",
        title: "看護職員・介護職員",
        readerSummary: "看護職員は6:1以上、介護職員はⅠ型5:1・Ⅱ型6:1以上。",
        basis: [
          smf("4.p.1.i.3", "看護職員の配置（6:1以上）"),
          smf("4.p.1.i.4", "介護職員の配置（Ⅰ型5:1／Ⅱ型6:1）"),
        ],
      },
      {
        id: "national-kaigoiryoin-cm-manager",
        title: "栄養士・介護支援専門員・管理者",
        readerSummary: "栄養士（定員100以上は1以上）、介護支援専門員1以上（専従常勤）、管理者は原則医師で専従常勤。",
        basis: [
          smf("4.p.1.i.6", "栄養士・管理栄養士"),
          smf("4.p.1.i.7", "介護支援専門員"),
          smf("4.p.5", "介護支援専門員の専従常勤"),
          smf("26.p.1", "管理者の専従常勤"),
        ],
      },
    ],
  },
};

export const ordinance37EquipmentConfigs: Record<string, Tier1StaffingConfig> = {
  homevisit: {
    serviceId: "homevisit",
    heading: ord37EquipmentHeading,
    intro: ord37EquipmentIntro,
    topics: [
      {
        id: "national-homevisit-equipment",
        title: "専用区画・設備及び備品等",
        readerSummary: "事業の運営に必要な広さの専用区画と必要な設備・備品。第1号訪問事業との一体運営時の共用規定あり。",
        basis: [
          s37("7.p.1", "専用区画と設備・備品"),
          s37("7.p.2", "第1号訪問事業との一体運営時の共用"),
        ],
      },
    ],
  },
  homebath: {
    serviceId: "homebath",
    heading: ord37EquipmentHeading,
    intro: ord37EquipmentIntro,
    topics: [
      {
        id: "national-homebath-equipment",
        title: "専用区画・浴槽等の設備及び備品等",
        readerSummary: "事業の運営に必要な広さの専用区画と、入浴介護に必要な浴槽等の設備・備品。",
        basis: [
          s37("47.p.1", "専用区画と設備・備品"),
          s37("47.p.2", "介護予防訪問入浴介護との共用"),
        ],
      },
    ],
  },
  homenursing: {
    serviceId: "homenursing",
    heading: ord37EquipmentHeading,
    intro: ord37EquipmentIntro,
    topics: [
      {
        id: "national-homenursing-equipment",
        title: "専用事務室・必要な設備及び備品等",
        readerSummary: "訪問看護ステーションの専用事務室・設備備品と、医療機関の専用区画・設備備品を規定。",
        basis: [
          s37("62.p.1", "訪問看護ステーションの設備"),
          s37("62.p.2", "医療機関の設備"),
          s37("62.p.3", "介護予防訪問看護との共用"),
        ],
      },
    ],
  },
  homerehab: {
    serviceId: "homerehab",
    heading: ord37EquipmentHeading,
    intro: ord37EquipmentIntro,
    topics: [
      {
        id: "national-homerehab-equipment",
        title: "専用区画・必要な設備及び備品等",
        readerSummary: "病院・診療所・老健・介護医療院ごとに、事業の運営に必要な広さの専用区画と必要な設備・備品を規定。",
        basis: [
          s37("77.p.1", "専用区画と設備・備品"),
          s37("77.p.2", "介護予防訪問リハビリテーションとの共用"),
        ],
      },
    ],
  },
  homecaremanagement: {
    serviceId: "homecaremanagement",
    heading: ord37EquipmentHeading,
    intro: ord37EquipmentIntro,
    topics: [
      {
        id: "national-homecaremanagement-equipment",
        title: "病院・診療所・薬局の設備及び備品等",
        readerSummary: "病院・診療所・薬局において事業の運営に必要な広さを有し、必要な設備・備品を備えること。",
        basis: [
          s37("86.p.1", "必要な広さと設備・備品"),
          s37("86.p.2", "介護予防居宅療養管理指導との共用"),
        ],
      },
    ],
  },
  dayrehab: {
    serviceId: "dayrehab",
    heading: ord37EquipmentHeading,
    intro: ord37EquipmentIntro,
    topics: [
      {
        id: "national-dayrehab-equipment",
        title: "専用部屋等・消火設備・必要な機械器具",
        readerSummary: "利用者1人当たり3平方メートル以上の専用部屋等に加え、消火設備・必要な機械器具を規定。",
        basis: [
          s37("112.p.1", "専用部屋等（3㎡以上）"),
          s37("112.p.2", "消火設備・必要な機械器具"),
          s37("112.p.3", "介護予防通所リハビリテーションとの共用"),
        ],
      },
    ],
  },
  "shortstay-life": {
    serviceId: "shortstay-life",
    heading: ord37EquipmentHeading,
    intro: ord37EquipmentIntro,
    topics: [
      {
        id: "national-shortstay-life-capacity",
        title: "利用定員等",
        readerSummary: "原則として利用定員20人以上・専用居室。併設事業所や特養空床利用の特例あり。",
        basis: [
          s37("123.p.1", "利用定員20人以上"),
          s37("123.p.2", "併設事業所の特例"),
          s37("123.p.3", "介護予防短期入所生活介護との一体運営"),
        ],
      },
      {
        id: "national-shortstay-life-building",
        title: "建物構造・居室等の設備基準",
        readerSummary: "耐火・準耐火建築物要件と、居室・食堂・機能訓練室・浴室・便所等の設備基準。",
        basis: [
          s37("124.p.1", "耐火・準耐火建築物"),
          s37("124.p.3", "設けるべき設備（居室・食堂等）"),
        ],
      },
    ],
  },
  "shortstay-medical": {
    serviceId: "shortstay-medical",
    heading: ord37EquipmentHeading,
    intro: ord37EquipmentIntro,
    topics: [
      {
        id: "national-shortstay-medical-equipment",
        title: "施設類型ごとの設備基準・消火設備",
        readerSummary: "老健・療養病床病院等・診療所・介護医療院の区分ごとの設備基準と消火設備。",
        basis: [
          s37("143.p.1", "施設類型ごとの設備基準"),
          s37("143.p.2", "消火設備等"),
          s37("143.p.3", "介護予防短期入所療養介護との共用"),
        ],
      },
    ],
  },
  "specific-facility": {
    serviceId: "specific-facility",
    heading: ord37EquipmentHeading,
    intro: ord37EquipmentIntro,
    topics: [
      {
        id: "national-specific-facility-equipment",
        title: "建物構造・一時介護室・共用設備",
        readerSummary: "耐火・準耐火建築物要件に加え、一時介護室・浴室・便所・食堂・機能訓練室等の設備基準。",
        basis: [
          s37("177.p.1", "耐火・準耐火建築物"),
          s37("177.p.3", "一時介護室等の設備"),
        ],
      },
    ],
  },
  "welfare-equipment-rental": {
    serviceId: "welfare-equipment-rental",
    heading: ord37EquipmentHeading,
    intro: ord37EquipmentIntro,
    topics: [
      {
        id: "national-rental-equipment",
        title: "保管・消毒設備及び運営に必要な区画等",
        readerSummary: "福祉用具の保管・消毒に必要な設備・器材および運営に必要な広さの区画。",
        basis: [
          s37("196.p.1", "保管・消毒設備と区画"),
          s37("196.p.2", "保管・消毒設備の基準"),
          s37("196.p.3", "介護予防福祉用具貸与との共用"),
        ],
      },
    ],
  },
  "specific-welfare-equipment-sale": {
    serviceId: "specific-welfare-equipment-sale",
    heading: ord37EquipmentHeading,
    intro: ord37EquipmentIntro,
    topics: [
      {
        id: "national-sale-equipment",
        title: "区画・設備及び備品等",
        readerSummary: "事業の運営に必要な広さの区画と必要な設備・備品。",
        basis: [
          s37("210.p.1", "必要な広さの区画と設備・備品"),
          s37("210.p.2", "特定介護予防福祉用具販売との共用"),
        ],
      },
    ],
  },
};

export const ordinance37OperationsConfigs: Record<string, Tier1StaffingConfig> = {
  homevisit: {
    serviceId: "homevisit",
    heading: ord37OperationsHeading,
    intro: ord37OperationsIntro,
    topics: [
      {
        id: "national-homevisit-plan",
        title: "訪問介護計画の作成と責務",
        readerSummary: "サ責による訪問介護計画の作成・説明・交付と、管理者・サ責の責務。",
        basis: [
          s37("24.p.1", "訪問介護計画の作成"),
          s37("24.p.3", "説明と同意"),
          s37("28.p.1", "管理者の責務"),
          s37("28.p.3", "サ責の業務"),
        ],
      },
      {
        id: "national-homevisit-rules",
        title: "運営規程・勤務体制・BCP・衛生管理",
        readerSummary: "運営規程、勤務体制・研修、業務継続計画（BCP）、感染症対策を含む衛生管理。",
        basis: [
          s37("29.p.1", "運営規程"),
          s37("30.p.1", "勤務体制の確保等"),
          s37("30-2.p.1", "業務継続計画（BCP）の策定"),
          s37("31.p.3", "感染症予防・まん延防止"),
        ],
      },
      {
        id: "national-homevisit-records",
        title: "記録の整備",
        readerSummary: "諸記録および提供に関する記録の整備・2年間保存。",
        basis: [
          s37("39.p.1", "諸記録の整備"),
          s37("39.p.2", "提供記録の2年間保存"),
        ],
      },
    ],
  },
  homebath: {
    serviceId: "homebath",
    heading: ord37OperationsHeading,
    intro: ord37OperationsIntro,
    topics: [
      {
        id: "national-homebath-policy",
        title: "具体的取扱方針と管理者の責務",
        readerSummary: "医師の指示・協力医療機関との連携を含む具体的取扱方針と管理者の責務。",
        basis: [
          s37("50.p.1", "具体的取扱方針"),
          s37("52.p.1", "管理者の責務"),
        ],
      },
      {
        id: "national-homebath-rules",
        title: "運営規程・勤務体制・記録の整備・準用",
        readerSummary: "運営規程、勤務体制・研修、記録の2年間保存、BCP等の準用規定。",
        basis: [
          s37("53.p.1", "運営規程"),
          s37("53-2.p.1", "勤務体制の確保等"),
          s37("53-3.p.2", "記録の整備・保存"),
          s37("54.p.1", "準用規定（第30条の2等）"),
        ],
      },
    ],
  },
  homenursing: {
    serviceId: "homenursing",
    heading: ord37OperationsHeading,
    intro: ord37OperationsIntro,
    topics: [
      {
        id: "national-homenursing-doctor",
        title: "主治医との関係・計画書及び報告書",
        readerSummary: "主治医の文書指示と、訪問看護計画書・訪問看護報告書の作成・提出。",
        basis: [
          s37("69.p.1", "主治の医師との関係"),
          s37("69.p.2", "文書による指示"),
          s37("70.p.1", "訪問看護計画書・報告書の作成"),
        ],
      },
      {
        id: "national-homenursing-rules",
        title: "運営規程・記録の整備・準用",
        readerSummary: "運営規程、記録の2年間保存、BCP・衛生管理等の準用規定。",
        basis: [
          s37("73.p.1", "運営規程"),
          s37("73-2.p.2", "記録の整備・保存"),
          s37("74.p.1", "準用規定"),
        ],
      },
    ],
  },
  homerehab: {
    serviceId: "homerehab",
    heading: ord37OperationsHeading,
    intro: ord37OperationsIntro,
    topics: [
      {
        id: "national-homerehab-plan",
        title: "具体的取扱方針と計画の作成",
        readerSummary: "医師の診療に基づくリハビリ計画の作成・説明・交付と具体的取扱方針。",
        basis: [
          s37("80.p.1", "具体的取扱方針"),
          s37("81.p.1", "訪問リハビリテーション計画の作成"),
          s37("81.p.3", "説明と同意"),
        ],
      },
      {
        id: "national-homerehab-rules",
        title: "運営規程・記録の整備・準用",
        readerSummary: "運営規程、記録の2年間保存、勤務体制・BCP等の準用規定。",
        basis: [
          s37("82.p.1", "運営規程"),
          s37("82-2.p.2", "記録の整備・保存"),
          s37("83.p.1", "準用規定"),
        ],
      },
    ],
  },
  homecaremanagement: {
    serviceId: "homecaremanagement",
    heading: ord37OperationsHeading,
    intro: ord37OperationsIntro,
    topics: [
      {
        id: "national-homecaremanagement-policy",
        title: "具体的取扱方針（職種別）",
        readerSummary: "医師・歯科医師、薬剤師、歯科衛生士・管理栄養士それぞれの指導方針。",
        basis: [
          s37("89.p.1", "医師・歯科医師の方針"),
          s37("89.p.2", "薬剤師の方針"),
          s37("89.p.3", "歯科衛生士・管理栄養士の方針"),
        ],
      },
      {
        id: "national-homecaremanagement-rules",
        title: "運営規程・記録の整備・準用",
        readerSummary: "運営規程、記録の2年間保存、BCP・衛生管理等の準用規定。",
        basis: [
          s37("90.p.1", "運営規程"),
          s37("90-2.p.2", "記録の整備・保存"),
          s37("91.p.1", "準用規定"),
        ],
      },
    ],
  },
  dayrehab: {
    serviceId: "dayrehab",
    heading: ord37OperationsHeading,
    intro: ord37OperationsIntro,
    topics: [
      {
        id: "national-dayrehab-plan",
        title: "具体的取扱方針・計画作成・管理者責務",
        readerSummary: "医師の診療とPT等の協働による計画作成、管理者等の責務。",
        basis: [
          s37("114.p.1", "具体的取扱方針"),
          s37("115.p.1", "通所リハビリテーション計画の作成"),
          s37("116.p.1", "管理者等の責務"),
        ],
      },
      {
        id: "national-dayrehab-rules",
        title: "運営規程・衛生管理・記録の整備・準用",
        readerSummary: "運営規程、施設・飲用水等の衛生管理と感染症対策、記録保存、準用規定。",
        basis: [
          s37("117.p.1", "運営規程"),
          s37("118.p.1", "衛生管理等"),
          s37("118-2.p.2", "記録の整備・保存"),
          s37("119.p.1", "準用規定"),
        ],
      },
    ],
  },
  "shortstay-life": {
    serviceId: "shortstay-life",
    heading: ord37OperationsHeading,
    intro: ord37OperationsIntro,
    topics: [
      {
        id: "national-shortstay-life-plan",
        title: "計画作成と定員の遵守",
        readerSummary: "相当期間以上の継続入所予定者への計画作成と定員遵守の原則。",
        basis: [
          s37("129.p.1", "短期入所生活介護計画の作成"),
          s37("138.p.1", "定員の遵守"),
        ],
      },
      {
        id: "national-shortstay-life-rules",
        title: "運営規程・安全委員会・記録の整備・準用",
        readerSummary: "運営規程、利用者の安全・質の確保・負担軽減委員会、記録保存、準用規定。",
        basis: [
          s37("137.p.1", "運営規程"),
          s37("139-2.p.1", "安全・質確保・負担軽減委員会"),
          s37("139-3.p.2", "記録の整備・保存"),
          s37("140.p.1", "準用規定"),
        ],
      },
    ],
  },
  "shortstay-medical": {
    serviceId: "shortstay-medical",
    heading: ord37OperationsHeading,
    intro: ord37OperationsIntro,
    topics: [
      {
        id: "national-shortstay-medical-plan",
        title: "計画作成と定員の遵守",
        readerSummary: "相当期間以上の継続入所予定者への計画作成と定員遵守の原則。",
        basis: [
          s37("147.p.1", "短期入所療養介護計画の作成"),
          s37("154.p.1", "定員の遵守"),
        ],
      },
      {
        id: "national-shortstay-medical-rules",
        title: "運営規程・記録の整備・準用",
        readerSummary: "運営規程、記録の2年間保存、BCP・衛生管理等の準用規定。",
        basis: [
          s37("153.p.1", "運営規程"),
          s37("154-2.p.2", "記録の整備・保存"),
          s37("155.p.1", "準用規定"),
        ],
      },
    ],
  },
  "specific-facility": {
    serviceId: "specific-facility",
    heading: ord37OperationsHeading,
    intro: ord37OperationsIntro,
    topics: [
      {
        id: "national-specific-facility-plan",
        title: "特定施設サービス計画と勤務体制",
        readerSummary: "計画作成担当者によるサービス計画の作成と勤務体制の確保。",
        basis: [
          s37("184.p.1", "特定施設サービス計画の作成"),
          s37("190.p.1", "勤務体制の確保等"),
        ],
      },
      {
        id: "national-specific-facility-rules",
        title: "運営規程・協力医療機関・記録の整備・準用",
        readerSummary: "運営規程、協力医療機関との連携・年1回以上の確認、記録保存、準用規定。",
        basis: [
          s37("189.p.1", "運営規程"),
          s37("191.p.1", "協力医療機関の定め"),
          s37("191-3.p.2", "記録の整備・保存"),
          s37("192.p.1", "準用規定"),
        ],
      },
    ],
  },
  "welfare-equipment-rental": {
    serviceId: "welfare-equipment-rental",
    heading: ord37OperationsHeading,
    intro: ord37OperationsIntro,
    topics: [
      {
        id: "national-rental-plan-training",
        title: "福祉用具貸与計画と研修機会の確保",
        readerSummary: "福祉用具専門相談員による計画作成・説明・交付と研修・自己研鑽。",
        basis: [
          s37("199-2.p.1", "福祉用具貸与計画の作成"),
          s37("201.p.1", "研修機会の確保"),
        ],
      },
      {
        id: "national-rental-rules",
        title: "運営規程・衛生管理（消毒）・記録の整備・準用",
        readerSummary: "運営規程、回収用具の消毒・委託管理、記録保存、準用規定。",
        basis: [
          s37("200.p.1", "運営規程"),
          s37("203.p.2", "回収用具の消毒"),
          s37("204-2.p.2", "記録の整備・保存"),
          s37("205.p.1", "準用規定"),
        ],
      },
    ],
  },
  "specific-welfare-equipment-sale": {
    serviceId: "specific-welfare-equipment-sale",
    heading: ord37OperationsHeading,
    intro: ord37OperationsIntro,
    topics: [
      {
        id: "national-sale-policy-plan",
        title: "具体的取扱方針と販売計画の作成",
        readerSummary: "福祉用具専門相談員による販売方針と特定福祉用具販売計画の作成。",
        basis: [
          s37("214.p.1", "具体的取扱方針"),
          s37("214-2.p.1", "特定福祉用具販売計画の作成"),
        ],
      },
      {
        id: "national-sale-rules",
        title: "記録の整備・準用",
        readerSummary: "記録の2年間保存と、運営規程・BCP・衛生管理等の準用規定。",
        basis: [
          s37("215.p.2", "記録の整備・保存"),
          s37("216.p.1", "準用規定"),
        ],
      },
    ],
  },
};
