import type { ReaderReference, ReaderTopic } from "./national-reader.ts";
import type { Tier1StaffingConfig } from "./tier1-national-reader.ts";

type StandardsPrefix =
  | "ordinance37"
  | "standards34"
  | "standards35"
  | "standards36"
  | "standards38"
  | "standards-preventive-support"
  | "standards39"
  | "standards40"
  | "standards-medical-facility";

type StatutoryFamilySpec = {
  familyName: string;
  ordinanceName: string;
  prefix: StandardsPrefix;
  serviceIds: readonly string[];
  definitionArticle: string;
  definitionLabel: string;
  designationArticle: string;
  designationLabel: string;
  renewalRefs: readonly ReaderReference[];
  standardsDelegationArticle: string;
  standardsDelegationLabel: string;
  notificationArticle: string;
  notificationLabel: string;
};

const lawRef = (article: string, label: string, readAcross = false): ReaderReference => ({
  family: "law",
  id: `careact.article.${article}`,
  label,
  ...(readAcross ? { readAcross: true } : {}),
});

const stdRef = (prefix: StandardsPrefix, article: string, label: string): ReaderReference => ({
  family: "standard",
  id: `${prefix}.article.${article}`,
  label,
});

const STATUTORY_FAMILIES: readonly StatutoryFamilySpec[] = [
  {
    familyName: "指定居宅サービス",
    ordinanceName: "指定居宅サービス等基準（厚生省令第37号）",
    prefix: "ordinance37",
    serviceIds: [
      "homevisit",
      "homebath",
      "homenursing",
      "homerehab",
      "homecaremanagement",
      "dayrehab",
      "shortstay-life",
      "shortstay-medical",
      "specific-facility",
      "welfare-equipment-rental",
      "specific-welfare-equipment-sale",
    ],
    definitionArticle: "8",
    definitionLabel: "介護保険法第8条（居宅サービスの定義）",
    designationArticle: "70",
    designationLabel: "指定居宅サービス事業者の指定（法第70条）",
    renewalRefs: [lawRef("70-2", "指定の更新・6年ごとの更新（法第70条の2）")],
    standardsDelegationArticle: "74",
    standardsDelegationLabel: "指定居宅サービスの事業の基準・条例委任（法第74条）",
    notificationArticle: "75",
    notificationLabel: "変更の届出・廃止休止の届出（法第75条）",
  },
  {
    familyName: "指定地域密着型サービス",
    ordinanceName: "指定地域密着型サービス基準（厚生労働省令第34号）",
    prefix: "standards34",
    serviceIds: [
      "regular-round",
      "night-homevisit",
      "community-dayservice",
      "dementia-dayservice",
      "small-scale-multifunctional",
      "dementia-group-home",
      "community-specific-facility",
      "community-elderly-facility",
      "nursing-small-scale-multifunctional",
    ],
    definitionArticle: "8",
    definitionLabel: "介護保険法第8条（地域密着型サービスの定義）",
    designationArticle: "78-2",
    designationLabel: "指定地域密着型サービス事業者の指定（法第78条の2）",
    renewalRefs: [
      lawRef("78-12", "指定の更新に係る準用規定（法第78条の12）"),
      lawRef("70-2", "指定の更新・6年ごとの更新（法第78条の12による準用）", true),
    ],
    standardsDelegationArticle: "78-4",
    standardsDelegationLabel: "指定地域密着型サービスの事業の基準・市町村条例委任（法第78条の4）",
    notificationArticle: "78-5",
    notificationLabel: "変更の届出・廃止休止の届出（法第78条の5）",
  },
  {
    familyName: "指定介護予防サービス",
    ordinanceName: "指定介護予防サービス等基準（厚生労働省令第35号）",
    prefix: "standards35",
    serviceIds: [
      "preventive-homebath",
      "preventive-homenursing",
      "preventive-homerehab",
      "preventive-homecaremanagement",
      "preventive-dayrehab",
      "preventive-shortstay-life",
      "preventive-shortstay-medical",
      "preventive-specific-facility",
      "preventive-welfare-equipment-rental",
      "specific-preventive-welfare-equipment-sale",
    ],
    definitionArticle: "8-2",
    definitionLabel: "介護保険法第8条の2（介護予防サービスの定義）",
    designationArticle: "115-2",
    designationLabel: "指定介護予防サービス事業者の指定（法第115条の2）",
    renewalRefs: [
      lawRef("115-11", "指定の更新に係る準用規定（法第115条の11）"),
      lawRef("70-2", "指定の更新・6年ごとの更新（法第115条の11による準用）", true),
    ],
    standardsDelegationArticle: "115-4",
    standardsDelegationLabel: "指定介護予防サービスの事業の基準・条例委任（法第115条の4）",
    notificationArticle: "115-5",
    notificationLabel: "変更の届出・廃止休止の届出（法第115条の5）",
  },
  {
    familyName: "指定地域密着型介護予防サービス",
    ordinanceName: "指定地域密着型介護予防サービス基準（厚生労働省令第36号）",
    prefix: "standards36",
    serviceIds: [
      "preventive-dementia-dayservice",
      "preventive-small-scale-multifunctional",
      "preventive-dementia-group-home",
    ],
    definitionArticle: "8-2",
    definitionLabel: "介護保険法第8条の2（地域密着型介護予防サービスの定義）",
    designationArticle: "115-12",
    designationLabel: "指定地域密着型介護予防サービス事業者の指定（法第115条の12）",
    renewalRefs: [
      lawRef("115-21", "指定の更新に係る準用規定（法第115条の21）"),
      lawRef("70-2", "指定の更新・6年ごとの更新（法第115条の21による準用）", true),
    ],
    standardsDelegationArticle: "115-14",
    standardsDelegationLabel: "指定地域密着型介護予防サービスの事業の基準・市町村条例委任（法第115条の14）",
    notificationArticle: "115-15",
    notificationLabel: "変更の届出・廃止休止の届出（法第115条の15）",
  },
  {
    familyName: "指定居宅介護支援",
    ordinanceName: "指定居宅介護支援等基準（厚生省令第38号）",
    prefix: "standards38",
    serviceIds: ["care-management"],
    definitionArticle: "8",
    definitionLabel: "介護保険法第8条（居宅介護支援の定義）",
    designationArticle: "79",
    designationLabel: "指定居宅介護支援事業者の指定（法第79条）",
    renewalRefs: [lawRef("79-2", "指定の更新・6年ごとの更新（法第79条の2）")],
    standardsDelegationArticle: "81",
    standardsDelegationLabel: "指定居宅介護支援の事業の基準・市町村条例委任（法第81条）",
    notificationArticle: "82",
    notificationLabel: "変更の届出・廃止休止の届出（法第82条）",
  },
  {
    familyName: "指定介護予防支援",
    ordinanceName: "指定介護予防支援等基準（厚生労働省令第37号）",
    prefix: "standards-preventive-support",
    serviceIds: ["preventive-support"],
    definitionArticle: "8-2",
    definitionLabel: "介護保険法第8条の2（介護予防支援の定義）",
    designationArticle: "115-22",
    designationLabel: "指定介護予防支援事業者の指定（法第115条の22）",
    renewalRefs: [
      lawRef("115-31", "指定の更新に係る準用規定（法第115条の31）"),
      lawRef("70-2", "指定の更新・6年ごとの更新（法第115条の31による準用）", true),
    ],
    standardsDelegationArticle: "115-24",
    standardsDelegationLabel: "指定介護予防支援の事業の基準・市町村条例委任（法第115条の24）",
    notificationArticle: "115-25",
    notificationLabel: "変更の届出・廃止休止の届出（法第115条の25）",
  },
  {
    familyName: "指定介護老人福祉施設",
    ordinanceName: "指定介護老人福祉施設基準（厚生省令第39号）",
    prefix: "standards39",
    serviceIds: ["elderly-welfare-facility"],
    definitionArticle: "8",
    definitionLabel: "介護保険法第8条（介護老人福祉施設の定義）",
    designationArticle: "86",
    designationLabel: "指定介護老人福祉施設の指定（法第86条）",
    renewalRefs: [lawRef("86-2", "指定の更新・6年ごとの更新（法第86条の2）")],
    standardsDelegationArticle: "88",
    standardsDelegationLabel: "指定介護老人福祉施設の基準・条例委任（法第88条）",
    notificationArticle: "89",
    notificationLabel: "変更の届出（法第89条）",
  },
  {
    familyName: "介護老人保健施設",
    ordinanceName: "介護老人保健施設基準（厚生省令第40号）",
    prefix: "standards40",
    serviceIds: ["elderly-health-facility"],
    definitionArticle: "8",
    definitionLabel: "介護保険法第8条（介護老人保健施設の定義）",
    designationArticle: "94",
    designationLabel: "介護老人保健施設の開設許可（法第94条）",
    renewalRefs: [lawRef("94-2", "許可の更新・6年ごとの更新（法第94条の2）")],
    standardsDelegationArticle: "97",
    standardsDelegationLabel: "介護老人保健施設の基準・条例委任（法第97条）",
    notificationArticle: "99",
    notificationLabel: "変更の届出等（法第99条）",
  },
  {
    familyName: "介護医療院",
    ordinanceName: "介護医療院基準（厚生労働省令第5号）",
    prefix: "standards-medical-facility",
    serviceIds: ["care-medical-institution"],
    definitionArticle: "8",
    definitionLabel: "介護保険法第8条（介護医療院の定義）",
    designationArticle: "107",
    designationLabel: "介護医療院の開設許可（法第107条）",
    renewalRefs: [lawRef("108", "許可の更新・6年ごとの更新（法第108条）")],
    standardsDelegationArticle: "111",
    standardsDelegationLabel: "介護医療院の基準・条例委任（法第111条）",
    notificationArticle: "113",
    notificationLabel: "変更の届出等（法第113条）",
  },
];

function buildDesignationConfig(serviceId: string, family: StatutoryFamilySpec): Tier1StaffingConfig {
  const topics: ReaderTopic[] = [
    {
      id: `national-designation-${serviceId}-grant`,
      title: "指定・開設許可の根拠（介護保険法）",
      readerSummary: `${family.familyName}の指定・許可申請、欠格事由および指定権者の審査基準を定める法律根拠。`,
      basis: [lawRef(family.designationArticle, family.designationLabel)],
    },
    {
      id: `national-designation-${serviceId}-renewal`,
      title: "指定・許可の更新（6年ごとの更新）",
      readerSummary: "原則6年ごとの更新を受けなければ効力を失う規定。更新申請の期限・様式は指定権者の手引も確認。",
      basis: [...family.renewalRefs],
    },
    {
      id: `national-designation-${serviceId}-standards`,
      title: "人員・設備・運営基準の条例委任",
      readerSummary: "国が定める基準省令を踏まえ、都道府県・市町村の条例で具体的な指定基準を定める委任根拠。",
      basis: [lawRef(family.standardsDelegationArticle, family.standardsDelegationLabel)],
    },
  ];
  return {
    serviceId,
    heading: "介護保険法の指定・更新・基準委任条文を読む",
    intro: `${family.familyName}に適用される介護保険法の指定・許可、6年更新、基準条例委任の該当条文です。実際の申請様式・事前協議・期限は指定権者（都道府県・市町村）の最新案内を確認してください。`,
    topics,
  };
}

function buildNotificationsConfig(serviceId: string, family: StatutoryFamilySpec): Tier1StaffingConfig {
  const topics: ReaderTopic[] = [
    {
      id: `national-notifications-${serviceId}-changes`,
      title: "変更の届出・廃止休止の届出（介護保険法）",
      readerSummary: "事業所名称・所在地その他の省令事項の変更届（原則10日以内）や廃止・休止届（原則1月前まで）の法律根拠。",
      basis: [lawRef(family.notificationArticle, family.notificationLabel)],
    },
    {
      id: `national-notifications-${serviceId}-compliance`,
      title: "業務管理体制の整備・届出（介護保険法第115条の32）",
      readerSummary: "事業所数に応じた法令遵守責任者の選任、法令遵守規程の整備、業務執行状況の監査および行政庁への届出義務。",
      basis: [lawRef("115-32", "業務管理体制の整備及び届出（法第115条の32）")],
    },
  ];
  return {
    serviceId,
    heading: "介護保険法の変更届・廃止休止届・業務管理体制届出を読む",
    intro: `${family.familyName}に適用される変更届・廃止休止届および業務管理体制の届出に関する介護保険法の該当条文です。加算届（体制等状況一覧表）の締切日や電子申請・届出システムの運用は指定権者の案内を確認してください。`,
    topics,
  };
}

function buildSourcesAndHistoryConfig(serviceId: string, family: StatutoryFamilySpec): Tier1StaffingConfig {
  const topics: ReaderTopic[] = [
    {
      id: `national-sources-${serviceId}-act`,
      title: "根拠法律（介護保険法の定義・基準委任）",
      readerSummary: `${family.familyName}の法律上の定義と、人員・設備・運営基準を条例・厚生労働省令へ委任する根拠条文。`,
      basis: [
        lawRef(family.definitionArticle, family.definitionLabel),
        lawRef(family.standardsDelegationArticle, family.standardsDelegationLabel),
      ],
    },
    {
      id: `national-sources-${serviceId}-ordinance`,
      title: `基準省令の趣旨（${family.ordinanceName}）`,
      readerSummary: `${family.ordinanceName}第1条（趣旨）。法改正・令和6年（2024年）度改定以降の改正経過はe-Gov法令検索および厚労省最新通知で必ず照合してください。`,
      basis: [stdRef(family.prefix, "1", `${family.ordinanceName} 第1条（趣旨）`)],
    },
  ];
  return {
    serviceId,
    heading: "根拠法令（介護保険法・基準省令）の位置づけを読む",
    intro: `${family.familyName}の基準体系の出発点となる介護保険法および${family.ordinanceName}の根拠条文です。施行日・経過措置・最新改正はe-Gov法令検索および厚生労働省の最新通知と併せて確認してください。`,
    topics,
  };
}

export const nonDayserviceDesignationConfigs: Record<string, Tier1StaffingConfig> = Object.fromEntries(
  STATUTORY_FAMILIES.flatMap(family =>
    family.serviceIds.map(serviceId => [serviceId, buildDesignationConfig(serviceId, family)]),
  ),
);

export const nonDayserviceNotificationsConfigs: Record<string, Tier1StaffingConfig> = Object.fromEntries(
  STATUTORY_FAMILIES.flatMap(family =>
    family.serviceIds.map(serviceId => [serviceId, buildNotificationsConfig(serviceId, family)]),
  ),
);

export const nonDayserviceSourcesAndHistoryConfigs: Record<string, Tier1StaffingConfig> = Object.fromEntries(
  STATUTORY_FAMILIES.flatMap(family =>
    family.serviceIds.map(serviceId => [serviceId, buildSourcesAndHistoryConfig(serviceId, family)]),
  ),
);
