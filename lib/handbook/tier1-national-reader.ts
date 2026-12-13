import type { ReaderReference, ReaderTopic } from "./national-reader.ts";
import { nonOrdinance37StaffingConfigs, ordinance37EquipmentConfigs, ordinance37OperationsConfigs } from "./national-chapter-configs.ts";
import { nonOrdinance37EquipmentConfigs, nonOrdinance37OperationsConfigs } from "./non-ord37-chapter-configs.ts";
import {
  nonDayserviceAdditionsConfigs,
  nonDayserviceDeductionsConfigs,
  nonDayserviceRemunerationConfigs,
} from "./national-remuneration-configs.ts";
import {
  nonDayserviceApplicabilityConfigs,
  nonDayserviceSafeguardingConfigs,
} from "./national-applicability-safeguarding-configs.ts";
import {
  nonDayserviceDesignationConfigs,
  nonDayserviceNotificationsConfigs,
  nonDayserviceSourcesAndHistoryConfigs,
} from "./national-governance-sources-configs.ts";
import {
  nonDayserviceBusinessContinuityConfigs,
  nonDayserviceIncidentAndInfectionConfigs,
  nonDayserviceRecordsConfigs,
} from "./national-safety-records-configs.ts";

const s = (article: string, label?: string): ReaderReference => ({
  family: "standard",
  id: `ordinance37.article.${article}`,
  label,
});

export type Tier1StaffingConfig = {
  serviceId: string;
  heading: string;
  intro: string;
  topics: ReaderTopic[];
};

const defaultHeading = "国の基準省令（第37号）を職種別に読む";
const defaultIntro =
  "指定居宅サービス等基準（厚生省令第37号）の該当条文を職種・区分ごとに掲載しています。解釈通知・条例・個別適用と併せて確認してください。";

const ordinance37StaffingConfigs: Record<string, Tier1StaffingConfig> = {
  homevisit: {
    serviceId: "homevisit",
    heading: defaultHeading,
    intro: "指定居宅サービス等基準（厚生省令第37号）の該当条文を職種ごとに掲載しています。解釈通知・条例・個別適用と併せて確認してください。",
    topics: [
      {
        id: "national-homevisit-workers",
        title: "訪問介護員等",
        readerSummary: "事業所ごとに常勤換算で2.5以上。第1号訪問事業と一体運営する場合の基準あり。",
        basis: [
          s("5.p.1", "常勤換算2.5以上の配置"),
          s("5.p.6", "第1号訪問事業との一体運営"),
        ],
      },
      {
        id: "national-homevisit-responsible",
        title: "サービス提供責任者",
        readerSummary: "常勤の訪問介護員等から利用者40人（または端数）ごとに1人以上。50人基準の特例は3条件を要確認。",
        basis: [
          s("5.p.2", "利用者40人ごとの配置"),
          s("5.p.3", "利用者数の算定（前3月平均）"),
          s("5.p.4", "資格要件と専従・兼務の原則"),
          s("5.p.5", "利用者50人ごとの配置特例"),
        ],
      },
      {
        id: "national-homevisit-manager",
        title: "管理者",
        readerSummary: "事業所ごとに常勤・原則専従。管理上支障がない場合のみ他職務との兼務が可能。",
        basis: [s("6.p.1", "常勤・専従の管理者と兼務条件")],
      },
    ],
  },
  dayrehab: {
    serviceId: "dayrehab",
    heading: defaultHeading,
    intro: "指定居宅サービス等基準（厚生省令第37号）の該当条文を職種ごとに掲載しています。病院・診療所・老健・介護医療院の区分と条例・個別適用を併せて確認してください。",
    topics: [
      {
        id: "national-dayrehab-physician",
        title: "医師",
        readerSummary: "提供に必要な1人以上の常勤医師を配置。老健・介護医療院のみなし指定は施設基準を参照。",
        basis: [
          s("111.p.1.i.1", "医師の配置（1以上）"),
          s("111.p.3", "医師の常勤要件"),
          s("111.p.4", "老健・介護医療院のみなし規定"),
        ],
      },
      {
        id: "national-dayrehab-rehab-staff",
        title: "理学療法士・作業療法士・言語聴覚士",
        readerSummary: "専従リハ専門職を利用者100人（または端数）ごとに1人以上。診療所には別基準あり。",
        basis: [
          s("111.p.1.i.2.s1.2", "専従リハ専門職（100:1以上）"),
          s("111.p.2.i.2", "診療所における特例（リハ専門職・経験者）"),
        ],
      },
      {
        id: "national-dayrehab-nursing-care",
        title: "看護職員・介護職員（提供単位ごとの配置）",
        readerSummary: "提供単位ごとに利用者10人以下は1以上・10人超は10:1以上。介護予防との一体運営規定あり。",
        basis: [
          s("111.p.1.i.2.s1.1", "提供単位ごとの従業者配置（10:1）"),
          s("111.p.2.i.1", "診療所における提供単位ごとの特例"),
          s("111.p.5", "介護予防通所リハとの一体運営"),
        ],
      },
    ],
  },
  homebath: {
    serviceId: "homebath",
    heading: defaultHeading,
    intro: defaultIntro,
    topics: [
      {
        id: "national-homebath-staff",
        title: "看護職員・介護職員",
        readerSummary: "看護職員1以上・介護職員2以上を配置し、うち1人以上は常勤。介護予防訪問入浴介護との一体運営みなし規定あり。",
        basis: [
          s("45.p.1.i.1", "看護職員（1以上）"),
          s("45.p.1.i.2", "介護職員（2以上）"),
          s("45.p.2", "従業者のうち1人以上の常勤要件"),
          s("45.p.3", "介護予防訪問入浴介護との一体運営"),
        ],
      },
      {
        id: "national-homebath-manager",
        title: "管理者",
        readerSummary: "事業所ごとに常勤・原則専従。管理上支障がない場合は他職務との兼務が可能。",
        basis: [s("46.p.1", "常勤・専従の管理者と兼務条件")],
      },
    ],
  },
  homenursing: {
    serviceId: "homenursing",
    heading: defaultHeading,
    intro: "指定居宅サービス等基準（厚生省令第37号）の該当条文をステーション・医療機関の区分別に掲載しています。解釈通知・条例・個別適用と併せて確認してください。",
    topics: [
      {
        id: "national-homenursing-nurses",
        title: "看護職員（ステーション・医療機関）",
        readerSummary: "ステーションは常勤換算2.5以上（うち1名は常勤）。病院・診療所は適当数を配置。",
        basis: [
          s("60.p.1.i.1.s1.1", "ステーションの看護職員（常勤換算2.5以上）"),
          s("60.p.2", "看護職員のうち1名の常勤要件"),
          s("60.p.1.i.2", "病院・診療所である事業所の看護職員（適当数）"),
        ],
      },
      {
        id: "national-homenursing-rehab-and-integrated",
        title: "理学療法士等・他サービスとの一体運営",
        readerSummary: "PT・OT・STはステーションの実情に応じた適当数。介護予防・定期巡回・看多機との一体運営みなし規定あり。",
        basis: [
          s("60.p.1.i.1.s1.2", "理学療法士・作業療法士・言語聴覚士（適当数）"),
          s("60.p.3", "介護予防訪問看護との一体運営"),
          s("60.p.4", "定期巡回・随時対応型訪問介護看護との一体運営"),
          s("60.p.5", "看護小規模多機能型居宅介護との一体運営"),
        ],
      },
      {
        id: "national-homenursing-manager",
        title: "管理者（訪問看護ステーション）",
        readerSummary: "ステーションごとに常勤・原則専従で、原則として保健師または看護師。必要な知識・技能要件あり。",
        basis: [
          s("61.p.1", "常勤・専従の管理者と兼務条件"),
          s("61.p.2", "保健師・看護師の資格要件とやむを得ない場合の例外"),
          s("61.p.3", "必要な知識・技能の要件"),
        ],
      },
    ],
  },
  homerehab: {
    serviceId: "homerehab",
    heading: defaultHeading,
    intro: defaultIntro,
    topics: [
      {
        id: "national-homerehab-physician",
        title: "医師",
        readerSummary: "提供に必要な1人以上の常勤医師を配置。みなし指定の老健・介護医療院は各施設基準を参照。",
        basis: [
          s("76.p.1.i.1", "医師の配置（1以上）"),
          s("76.p.2", "医師の常勤要件"),
          s("76.p.3", "老健・介護医療院のみなし規定"),
        ],
      },
      {
        id: "national-homerehab-therapist",
        title: "理学療法士・作業療法士・言語聴覚士",
        readerSummary: "PT・OT・STを1以上配置。介護予防訪問リハビリテーションとの一体運営みなし規定あり。",
        basis: [
          s("76.p.1.i.2", "理学療法士・作業療法士・言語聴覚士（1以上）"),
          s("76.p.4", "介護予防訪問リハビリテーションとの一体運営"),
        ],
      },
    ],
  },
  homecaremanagement: {
    serviceId: "homecaremanagement",
    heading: defaultHeading,
    intro: defaultIntro,
    topics: [
      {
        id: "national-homecaremanagement-clinic",
        title: "病院・診療所の従業者",
        readerSummary: "医師または歯科医師に加え、薬剤師・歯科衛生士・管理栄養士を提供内容に応じた適当数配置。",
        basis: [
          s("85.p.1.i.1.s1.1", "医師又は歯科医師"),
          s("85.p.1.i.1.s1.2", "薬剤師・歯科衛生士・管理栄養士（適当数）"),
        ],
      },
      {
        id: "national-homecaremanagement-pharmacy",
        title: "薬局の従業者・介護予防との一体運営",
        readerSummary: "薬局は薬剤師を配置。介護予防居宅療養管理指導との一体運営みなし規定あり。",
        basis: [
          s("85.p.1.i.2", "薬局の薬剤師"),
          s("85.p.2", "介護予防居宅療養管理指導との一体運営"),
        ],
      },
    ],
  },
  "shortstay-life": {
    serviceId: "shortstay-life",
    heading: defaultHeading,
    intro: "指定居宅サービス等基準（厚生省令第37号）の該当条文を職種・併設特例別に掲載しています。空床利用型・併設型・単独型の区分と条例を併せて確認してください。",
    topics: [
      {
        id: "national-shortstay-life-care-nurse",
        title: "介護職員・看護職員と常勤要件",
        readerSummary: "合計で常勤換算3:1以上（うち1人以上は常勤。定員20人未満の併設事業所には常勤例外あり）。看護職員未配置時の連携確保規定あり。",
        basis: [
          s("121.p.1.i.3", "介護職員又は看護職員（常勤換算3:1以上）"),
          s("121.p.3", "利用者数の算定（前年度平均）"),
          s("121.p.5", "生活相談員・介護/看護職員の常勤要件と併設特例"),
          s("121.p.6", "看護職員未配置時の医療機関等との連携"),
        ],
      },
      {
        id: "national-shortstay-life-other-roles",
        title: "医師・生活相談員・栄養士・機能訓練指導員・調理員等",
        readerSummary: "医師1以上、生活相談員100:1以上（1人以上常勤）、栄養士/管理栄養士1以上、機能訓練指導員1以上（他職務兼務可）、調理員等適当数。",
        basis: [
          s("121.p.1.i.1", "医師（1以上）"),
          s("121.p.1.i.2", "生活相談員（常勤換算100:1以上）"),
          s("121.p.1.i.4", "栄養士又は管理栄養士（1以上）"),
          s("121.p.1.i.5", "機能訓練指導員（1以上）"),
          s("121.p.7", "機能訓練指導員の能力要件と兼務"),
          s("121.p.1.i.6", "調理員その他の従業者（適当数）"),
        ],
      },
      {
        id: "national-shortstay-life-special-and-manager",
        title: "空床利用・併設事業所・介護予防一体運営・管理者",
        readerSummary: "特養空床利用型や併設事業所の特例、介護予防との一体運営みなし規定、および常勤専従の管理者を規定。",
        basis: [
          s("121.p.2", "特別養護老人ホームの空床利用特例"),
          s("121.p.4", "併設事業所の人員特例"),
          s("121.p.8", "介護予防短期入所生活介護との一体運営"),
          s("122.p.1", "常勤・専従の管理者と兼務条件"),
        ],
      },
    ],
  },
  "shortstay-medical": {
    serviceId: "shortstay-medical",
    heading: defaultHeading,
    intro: "指定居宅サービス等基準（厚生省令第37号）の該当条文を施設類型別に掲載しています。老健・介護医療院・療養病床・有床診療所の区分を確認してください。",
    topics: [
      {
        id: "national-shortstay-medical-facilities",
        title: "老健・療養病床を有する病院/診療所・介護医療院",
        readerSummary: "各施設（老健・医療法上の療養病床・介護医療院）として必要とされる従業者数を確保する基準。",
        basis: [
          s("142.p.1.i.1", "介護老人保健施設の人員基準"),
          s("142.p.1.i.2", "療養病床を有する病院・診療所の人員基準"),
          s("142.p.1.i.4", "介護医療院の人員基準"),
        ],
      },
      {
        id: "national-shortstay-medical-clinic-and-integrated",
        title: "有床診療所（療養病床以外）・介護予防一体運営",
        readerSummary: "看護・介護職員の合計が常勤換算3:1以上、かつ夜間緊急連絡体制の整備と看護・介護職員1人以上配置が必要。",
        basis: [
          s("142.p.1.i.3", "療養病床以外の診療所の配置と夜間体制"),
          s("142.p.2", "介護予防短期入所療養介護との一体運営"),
        ],
      },
    ],
  },
  "specific-facility": {
    serviceId: "specific-facility",
    heading: defaultHeading,
    intro: "指定居宅サービス等基準（厚生省令第37号）の該当条文を職種・特例別に掲載しています。介護予防との一体運営や介護機器活用特例の要件も併せて確認してください。",
    topics: [
      {
        id: "national-specific-facility-care-nurse",
        title: "看護職員・介護職員（3:1配置・0.9特例）",
        readerSummary: "看護・介護職員の合計は要介護者3:1以上、看護職員は利用者30人以下1以上（30人超は50人ごとに+1）、常時介護職員1以上。介護機器活用等の要件適合で0.9特例あり。",
        basis: [
          s("175.p.1.i.2.s1.1", "看護・介護職員の合計（要介護者3:1以上）"),
          s("175.p.1.i.2.s1.2.s2.1", "看護職員（利用者30人以下：常勤換算1以上）"),
          s("175.p.1.i.2.s1.2.s2.2", "看護職員（利用者30人超：50人ごとに+1）"),
          s("175.p.1.i.2.s1.3", "常時1以上の介護職員確保"),
          s("175.p.5", "看護職員・介護職員の常勤要件"),
          s("175.p.9", "生産性向上・介護機器活用による0.9配置特例"),
        ],
      },
      {
        id: "national-specific-facility-other-roles",
        title: "生活相談員・機能訓練指導員・計画作成担当者",
        readerSummary: "生活相談員100:1以上（1人以上常勤）、機能訓練指導員1以上（兼務可）、計画作成担当者1以上（介護支援専門員・100:1標準・処遇支障なければ兼務可）。",
        basis: [
          s("175.p.1.i.1", "生活相談員（常勤換算100:1以上）"),
          s("175.p.4", "生活相談員の常勤要件"),
          s("175.p.1.i.3", "機能訓練指導員（1以上）"),
          s("175.p.6", "機能訓練指導員の能力要件と兼務"),
          s("175.p.1.i.4", "計画作成担当者（1以上・100:1標準）"),
          s("175.p.7", "計画作成担当者の資格・専従と兼務条件"),
        ],
      },
      {
        id: "national-specific-facility-integrated-and-manager",
        title: "介護予防との一体運営・利用者数算定・管理者",
        readerSummary: "介護予防と一体運営する場合の算定（介護予防利用者×0.3合算）と常勤要件、前年度平均による算定、および専従管理者を規定。",
        basis: [
          s("175.p.2.i.2.s1.1", "介護予防一体運営時の看護・介護職員算定"),
          s("175.p.3", "利用者数の算定（前年度平均）"),
          s("175.p.8", "一体運営時の常勤要件"),
          s("176.p.1", "専従の管理者と兼務条件"),
        ],
      },
    ],
  },
  "welfare-equipment-rental": {
    serviceId: "welfare-equipment-rental",
    heading: defaultHeading,
    intro: defaultIntro,
    topics: [
      {
        id: "national-welfare-equipment-rental-specialist",
        title: "福祉用具専門相談員",
        readerSummary: "事業所ごとに常勤換算で2以上。介護予防貸与・特定福祉用具販売等との一体運営みなし規定あり。",
        basis: [
          s("194.p.1", "福祉用具専門相談員（常勤換算2以上）"),
          s("194.p.2", "介護予防貸与・販売事業との一体運営"),
        ],
      },
      {
        id: "national-welfare-equipment-rental-manager",
        title: "管理者",
        readerSummary: "事業所ごとに常勤・原則専従。管理上支障がない場合は他職務との兼務が可能。",
        basis: [s("195.p.1", "常勤・専従の管理者と兼務条件")],
      },
    ],
  },
  "specific-welfare-equipment-sale": {
    serviceId: "specific-welfare-equipment-sale",
    heading: defaultHeading,
    intro: defaultIntro,
    topics: [
      {
        id: "national-specific-welfare-equipment-sale-specialist",
        title: "福祉用具専門相談員",
        readerSummary: "事業所ごとに常勤換算で2以上。福祉用具貸与・介護予防事業との一体運営みなし規定あり。",
        basis: [
          s("208.p.1", "福祉用具専門相談員（常勤換算2以上）"),
          s("208.p.2", "福祉用具貸与・介護予防事業との一体運営"),
        ],
      },
      {
        id: "national-specific-welfare-equipment-sale-manager",
        title: "管理者",
        readerSummary: "事業所ごとに常勤・原則専従。管理上支障がない場合は他職務との兼務が可能。",
        basis: [s("209.p.1", "常勤・専従の管理者と兼務条件")],
      },
    ],
  },
};

export const tier1StaffingConfigs: Record<string, Tier1StaffingConfig> = {
  ...ordinance37StaffingConfigs,
  ...nonOrdinance37StaffingConfigs,
};

export const nationalChapterConfigs: Record<string, Partial<Record<string, Tier1StaffingConfig>>> = {
  staffing: tier1StaffingConfigs,
  equipment: {
    ...ordinance37EquipmentConfigs,
    ...nonOrdinance37EquipmentConfigs,
  },
  operations: {
    ...ordinance37OperationsConfigs,
    ...nonOrdinance37OperationsConfigs,
  },
  records: nonDayserviceRecordsConfigs,
  incident_and_infection: nonDayserviceIncidentAndInfectionConfigs,
  business_continuity: nonDayserviceBusinessContinuityConfigs,
  applicability: nonDayserviceApplicabilityConfigs,
  safeguarding: nonDayserviceSafeguardingConfigs,
  deductions: nonDayserviceDeductionsConfigs,
  additions: nonDayserviceAdditionsConfigs,
  designation: nonDayserviceDesignationConfigs,
  notifications: nonDayserviceNotificationsConfigs,
  sources_and_history: nonDayserviceSourcesAndHistoryConfigs,
  remuneration: nonDayserviceRemunerationConfigs,
};

export function nationalChapterConfig(serviceId: string, chapterId = "staffing"): Tier1StaffingConfig | undefined {
  return nationalChapterConfigs[chapterId]?.[serviceId];
}
