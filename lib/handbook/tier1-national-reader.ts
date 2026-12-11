import type { ReaderReference, ReaderTopic } from "./national-reader.ts";

const s = (article: string, label?: string): ReaderReference => ({
  family: "standard",
  id: `ordinance37.article.${article}`,
  label,
});

export type Tier1StaffingConfig = {
  serviceId: "homevisit" | "dayrehab";
  heading: string;
  intro: string;
  topics: ReaderTopic[];
};

export const tier1StaffingConfigs: Record<string, Tier1StaffingConfig> = {
  homevisit: {
    serviceId: "homevisit",
    heading: "国の基準省令（第37号）を職種別に読む",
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
    heading: "国の基準省令（第37号）を職種別に読む",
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
};
