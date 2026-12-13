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

type ArticleSpec = {
  article: string;
  label: string;
  readAcross?: boolean;
};

type ServiceSafetyRecordsSpec = {
  serviceId: string;
  ordinanceName: string;
  prefix: StandardsPrefix;
  bcp: ArticleSpec;
  hygiene?: ArticleSpec;
  accident: ArticleSpec;
  abuse: ArticleSpec;
  records: ArticleSpec;
  confidentiality: ArticleSpec;
};

const ref = (prefix: StandardsPrefix, spec: ArticleSpec): ReaderReference => ({
  family: "standard",
  id: `${prefix}.article.${spec.article}`,
  label: spec.label,
  ...(spec.readAcross ? { readAcross: true } : {}),
});

const ORD37 = "指定居宅サービス等基準（厚生省令第37号）";
const ORD34 = "指定地域密着型サービス基準（厚生労働省令第34号）";
const ORD35 = "指定介護予防サービス等基準（厚生労働省令第35号）";
const ORD36 = "指定地域密着型介護予防サービス基準（厚生労働省令第36号）";
const ORD38 = "指定居宅介護支援等基準（厚生省令第38号）";
const PREV_SUP = "指定介護予防支援等基準（厚生労働省令第37号）";
const ORD39 = "指定介護老人福祉施設基準（厚生省令第39号）";
const ORD40 = "介護老人保健施設基準（厚生省令第40号）";
const MED_FAC = "介護医療院基準（厚生労働省令第5号）";

const SERVICE_SPECS: readonly ServiceSafetyRecordsSpec[] = [
  // --- 省令第37号（居宅サービス・通所介護以外 11サービス） ---
  {
    serviceId: "homevisit",
    ordinanceName: ORD37,
    prefix: "ordinance37",
    bcp: { article: "30-2", label: "業務継続計画の策定等（研修・訓練・見直し）" },
    hygiene: { article: "31", label: "衛生管理等（清潔保持・感染症予防措置）" },
    accident: { article: "37", label: "事故発生時の対応（市町村・家族連絡・記録・賠償）" },
    abuse: { article: "37-2", label: "虐待の防止（委員会・指針・研修・担当者）" },
    records: { article: "39", label: "記録の整備・2年間保存" },
    confidentiality: { article: "33", label: "秘密保持等（従業者・退職後・サービス担当者会議）" },
  },
  {
    serviceId: "homebath",
    ordinanceName: ORD37,
    prefix: "ordinance37",
    bcp: { article: "30-2", label: "業務継続計画の策定等（第54条による準用）", readAcross: true },
    hygiene: { article: "31", label: "衛生管理等（第54条による準用）", readAcross: true },
    accident: { article: "37", label: "事故発生時の対応（第54条による準用）", readAcross: true },
    abuse: { article: "37-2", label: "虐待の防止（第54条による準用）", readAcross: true },
    records: { article: "53-3", label: "記録の整備・2年間保存" },
    confidentiality: { article: "33", label: "秘密保持等（第54条による準用）", readAcross: true },
  },
  {
    serviceId: "homenursing",
    ordinanceName: ORD37,
    prefix: "ordinance37",
    bcp: { article: "30-2", label: "業務継続計画の策定等（第74条による準用）", readAcross: true },
    hygiene: { article: "31", label: "衛生管理等（第74条による準用）", readAcross: true },
    accident: { article: "37", label: "事故発生時の対応（第74条による準用）", readAcross: true },
    abuse: { article: "37-2", label: "虐待の防止（第74条による準用）", readAcross: true },
    records: { article: "73-2", label: "記録の整備・2年間保存" },
    confidentiality: { article: "33", label: "秘密保持等（第74条による準用）", readAcross: true },
  },
  {
    serviceId: "homerehab",
    ordinanceName: ORD37,
    prefix: "ordinance37",
    bcp: { article: "30-2", label: "業務継続計画の策定等（第83条による準用）", readAcross: true },
    hygiene: { article: "31", label: "衛生管理等（第83条による準用）", readAcross: true },
    accident: { article: "37", label: "事故発生時の対応（第83条による準用）", readAcross: true },
    abuse: { article: "37-2", label: "虐待の防止（第83条による準用）", readAcross: true },
    records: { article: "82-2", label: "記録の整備・2年間保存" },
    confidentiality: { article: "33", label: "秘密保持等（第83条による準用）", readAcross: true },
  },
  {
    serviceId: "homecaremanagement",
    ordinanceName: ORD37,
    prefix: "ordinance37",
    bcp: { article: "30-2", label: "業務継続計画の策定等（第91条による準用）", readAcross: true },
    hygiene: { article: "31", label: "衛生管理等（第91条による準用）", readAcross: true },
    accident: { article: "37", label: "事故発生時の対応（第91条による準用）", readAcross: true },
    abuse: { article: "37-2", label: "虐待の防止（第91条による準用）", readAcross: true },
    records: { article: "90-2", label: "記録の整備・2年間保存" },
    confidentiality: { article: "33", label: "秘密保持等（第91条による準用）", readAcross: true },
  },
  {
    serviceId: "dayrehab",
    ordinanceName: ORD37,
    prefix: "ordinance37",
    bcp: { article: "30-2", label: "業務継続計画の策定等（第119条による準用）", readAcross: true },
    hygiene: { article: "118", label: "衛生管理等（施設・食器・医薬品・医療機器・感染症対策）" },
    accident: { article: "37", label: "事故発生時の対応（第119条による準用）", readAcross: true },
    abuse: { article: "37-2", label: "虐待の防止（第119条による準用）", readAcross: true },
    records: { article: "118-2", label: "記録の整備・2年間保存" },
    confidentiality: { article: "33", label: "秘密保持等（第119条による準用）", readAcross: true },
  },
  {
    serviceId: "shortstay-life",
    ordinanceName: ORD37,
    prefix: "ordinance37",
    bcp: { article: "30-2", label: "業務継続計画の策定等（第140条による準用）", readAcross: true },
    hygiene: { article: "104", label: "衛生管理等（第140条による準用）", readAcross: true },
    accident: { article: "37", label: "事故発生時の対応（第140条による準用）", readAcross: true },
    abuse: { article: "37-2", label: "虐待の防止（第140条による準用）", readAcross: true },
    records: { article: "139-3", label: "記録の整備・2年間保存" },
    confidentiality: { article: "33", label: "秘密保持等（第140条による準用）", readAcross: true },
  },
  {
    serviceId: "shortstay-medical",
    ordinanceName: ORD37,
    prefix: "ordinance37",
    bcp: { article: "30-2", label: "業務継続計画の策定等（第155条による準用）", readAcross: true },
    hygiene: { article: "118", label: "衛生管理等（第155条による準用）", readAcross: true },
    accident: { article: "37", label: "事故発生時の対応（第155条による準用）", readAcross: true },
    abuse: { article: "37-2", label: "虐待の防止（第155条による準用）", readAcross: true },
    records: { article: "154-2", label: "記録の整備・2年間保存" },
    confidentiality: { article: "33", label: "秘密保持等（第155条による準用）", readAcross: true },
  },
  {
    serviceId: "specific-facility",
    ordinanceName: ORD37,
    prefix: "ordinance37",
    bcp: { article: "30-2", label: "業務継続計画の策定等（第192条による準用）", readAcross: true },
    hygiene: { article: "104", label: "衛生管理等（第192条による準用）", readAcross: true },
    accident: { article: "37", label: "事故発生時の対応（第192条による準用）", readAcross: true },
    abuse: { article: "37-2", label: "虐待の防止（第192条による準用）", readAcross: true },
    records: { article: "191-3", label: "記録の整備・2年間保存" },
    confidentiality: { article: "33", label: "秘密保持等（第192条による準用）", readAcross: true },
  },
  {
    serviceId: "welfare-equipment-rental",
    ordinanceName: ORD37,
    prefix: "ordinance37",
    bcp: { article: "30-2", label: "業務継続計画の策定等（第205条による準用）", readAcross: true },
    hygiene: { article: "203", label: "衛生管理等（福祉用具の消毒・保管・感染症対策）" },
    accident: { article: "37", label: "事故発生時の対応（第205条による準用）", readAcross: true },
    abuse: { article: "37-2", label: "虐待の防止（第205条による準用）", readAcross: true },
    records: { article: "204-2", label: "記録の整備・2年間保存" },
    confidentiality: { article: "33", label: "秘密保持等（第205条による準用）", readAcross: true },
  },
  {
    serviceId: "specific-welfare-equipment-sale",
    ordinanceName: ORD37,
    prefix: "ordinance37",
    bcp: { article: "30-2", label: "業務継続計画の策定等（第216条による準用）", readAcross: true },
    hygiene: { article: "31", label: "衛生管理等（第216条による準用）", readAcross: true },
    accident: { article: "37", label: "事故発生時の対応（第216条による準用）", readAcross: true },
    abuse: { article: "37-2", label: "虐待の防止（第216条による準用）", readAcross: true },
    records: { article: "215", label: "記録の整備・2年間保存" },
    confidentiality: { article: "33", label: "秘密保持等（第216条による準用）", readAcross: true },
  },

  // --- 省令第34号（地域密着型サービス 9サービス） ---
  {
    serviceId: "regular-round",
    ordinanceName: ORD34,
    prefix: "standards34",
    bcp: { article: "3-30-2", label: "業務継続計画の策定等（研修・訓練・見直し）" },
    hygiene: { article: "3-31", label: "衛生管理等（清潔保持・感染症予防措置）" },
    accident: { article: "3-38", label: "事故発生時の対応（市町村・家族連絡・記録・賠償）" },
    abuse: { article: "3-38-2", label: "虐待の防止（委員会・指針・研修・担当者）" },
    records: { article: "3-40", label: "記録の整備・2年間保存" },
    confidentiality: { article: "3-33", label: "秘密保持等（従業者・退職後・サービス担当者会議）" },
  },
  {
    serviceId: "night-homevisit",
    ordinanceName: ORD34,
    prefix: "standards34",
    bcp: { article: "3-30-2", label: "業務継続計画の策定等（第18条による準用）", readAcross: true },
    hygiene: { article: "3-31", label: "衛生管理等（第18条による準用）", readAcross: true },
    accident: { article: "3-38", label: "事故発生時の対応（第18条による準用）", readAcross: true },
    abuse: { article: "3-38-2", label: "虐待の防止（第18条による準用）", readAcross: true },
    records: { article: "17", label: "記録の整備・2年間保存" },
    confidentiality: { article: "3-33", label: "秘密保持等（第18条による準用）", readAcross: true },
  },
  {
    serviceId: "community-dayservice",
    ordinanceName: ORD34,
    prefix: "standards34",
    bcp: { article: "3-30-2", label: "業務継続計画の策定等（第37条による準用）", readAcross: true },
    hygiene: { article: "33", label: "衛生管理等（施設・食器・感染症対策）" },
    accident: { article: "35", label: "事故発生時の対応（市町村・家族連絡・記録・賠償）" },
    abuse: { article: "3-38-2", label: "虐待の防止（第37条による準用）", readAcross: true },
    records: { article: "36", label: "記録の整備・2年間保存" },
    confidentiality: { article: "3-33", label: "秘密保持等（第37条による準用）", readAcross: true },
  },
  {
    serviceId: "dementia-dayservice",
    ordinanceName: ORD34,
    prefix: "standards34",
    bcp: { article: "3-30-2", label: "業務継続計画の策定等（第61条による準用）", readAcross: true },
    hygiene: { article: "33", label: "衛生管理等（第61条による準用）", readAcross: true },
    accident: { article: "35", label: "事故発生時の対応（第61条による準用）", readAcross: true },
    abuse: { article: "3-38-2", label: "虐待の防止（第61条による準用）", readAcross: true },
    records: { article: "60", label: "記録の整備・2年間保存" },
    confidentiality: { article: "3-33", label: "秘密保持等（第61条による準用）", readAcross: true },
  },
  {
    serviceId: "small-scale-multifunctional",
    ordinanceName: ORD34,
    prefix: "standards34",
    bcp: { article: "3-30-2", label: "業務継続計画の策定等（第88条による準用）", readAcross: true },
    hygiene: { article: "33", label: "衛生管理等（第88条による準用）", readAcross: true },
    accident: { article: "3-38", label: "事故発生時の対応（第88条による準用）", readAcross: true },
    abuse: { article: "3-38-2", label: "虐待の防止（第88条による準用）", readAcross: true },
    records: { article: "87", label: "記録の整備・2年間保存" },
    confidentiality: { article: "3-33", label: "秘密保持等（第88条による準用）", readAcross: true },
  },
  {
    serviceId: "dementia-group-home",
    ordinanceName: ORD34,
    prefix: "standards34",
    bcp: { article: "3-30-2", label: "業務継続計画の策定等（第108条による準用）", readAcross: true },
    hygiene: { article: "33", label: "衛生管理等（第108条による準用）", readAcross: true },
    accident: { article: "3-38", label: "事故発生時の対応（第108条による準用）", readAcross: true },
    abuse: { article: "3-38-2", label: "虐待の防止（第108条による準用）", readAcross: true },
    records: { article: "107", label: "記録の整備・2年間保存" },
    confidentiality: { article: "3-33", label: "秘密保持等（第108条による準用）", readAcross: true },
  },
  {
    serviceId: "community-specific-facility",
    ordinanceName: ORD34,
    prefix: "standards34",
    bcp: { article: "3-30-2", label: "業務継続計画の策定等（第129条による準用）", readAcross: true },
    hygiene: { article: "33", label: "衛生管理等（第129条による準用）", readAcross: true },
    accident: { article: "3-38", label: "事故発生時の対応（第129条による準用）", readAcross: true },
    abuse: { article: "3-38-2", label: "虐待の防止（第129条による準用）", readAcross: true },
    records: { article: "128", label: "記録の整備・2年間保存" },
    confidentiality: { article: "3-33", label: "秘密保持等（第129条による準用）", readAcross: true },
  },
  {
    serviceId: "community-elderly-facility",
    ordinanceName: ORD34,
    prefix: "standards34",
    bcp: { article: "3-30-2", label: "業務継続計画の策定等（第157条による準用）", readAcross: true },
    hygiene: { article: "151", label: "衛生管理等（食器・飲用水・医薬品・感染症対策委員会）" },
    accident: { article: "155", label: "事故発生の防止及び発生時の対応（指針・委員会・研修・担当者）" },
    abuse: { article: "3-38-2", label: "虐待の防止（第157条による準用）", readAcross: true },
    records: { article: "156", label: "記録の整備・2年間保存" },
    confidentiality: { article: "153", label: "秘密保持等（入所者・家族の秘密保持）" },
  },
  {
    serviceId: "nursing-small-scale-multifunctional",
    ordinanceName: ORD34,
    prefix: "standards34",
    bcp: { article: "3-30-2", label: "業務継続計画の策定等（第182条による準用）", readAcross: true },
    hygiene: { article: "33", label: "衛生管理等（第182条による準用）", readAcross: true },
    accident: { article: "3-38", label: "事故発生時の対応（第182条による準用）", readAcross: true },
    abuse: { article: "3-38-2", label: "虐待の防止（第182条による準用）", readAcross: true },
    records: { article: "181", label: "記録の整備・2年間保存" },
    confidentiality: { article: "3-33", label: "秘密保持等（第182条による準用）", readAcross: true },
  },

  // --- 省令第35号（介護予防サービス 10サービス） ---
  {
    serviceId: "preventive-homebath",
    ordinanceName: ORD35,
    prefix: "standards35",
    bcp: { article: "53-2-2", label: "業務継続計画の策定等（研修・訓練・見直し）" },
    hygiene: { article: "53-3", label: "衛生管理等（清潔保持・感染症予防措置）" },
    accident: { article: "53-10", label: "事故発生時の対応（市町村・家族連絡・記録・賠償）" },
    abuse: { article: "53-10-2", label: "虐待の防止（委員会・指針・研修・担当者）" },
    records: { article: "54", label: "記録の整備・2年間保存" },
    confidentiality: { article: "53-5", label: "秘密保持等（従業者・退職後・担当者会議）" },
  },
  {
    serviceId: "preventive-homenursing",
    ordinanceName: ORD35,
    prefix: "standards35",
    bcp: { article: "53-2-2", label: "業務継続計画の策定等（第74条による準用）", readAcross: true },
    hygiene: { article: "53-3", label: "衛生管理等（第74条による準用）", readAcross: true },
    accident: { article: "53-10", label: "事故発生時の対応（第74条による準用）", readAcross: true },
    abuse: { article: "53-10-2", label: "虐待の防止（第74条による準用）", readAcross: true },
    records: { article: "73", label: "記録の整備・2年間保存" },
    confidentiality: { article: "53-5", label: "秘密保持等（第74条による準用）", readAcross: true },
  },
  {
    serviceId: "preventive-homerehab",
    ordinanceName: ORD35,
    prefix: "standards35",
    bcp: { article: "53-2-2", label: "業務継続計画の策定等（第84条による準用）", readAcross: true },
    hygiene: { article: "53-3", label: "衛生管理等（第84条による準用）", readAcross: true },
    accident: { article: "53-10", label: "事故発生時の対応（第84条による準用）", readAcross: true },
    abuse: { article: "53-10-2", label: "虐待の防止（第84条による準用）", readAcross: true },
    records: { article: "83", label: "記録の整備・2年間保存" },
    confidentiality: { article: "53-5", label: "秘密保持等（第84条による準用）", readAcross: true },
  },
  {
    serviceId: "preventive-homecaremanagement",
    ordinanceName: ORD35,
    prefix: "standards35",
    bcp: { article: "53-2-2", label: "業務継続計画の策定等（第93条による準用）", readAcross: true },
    hygiene: { article: "53-3", label: "衛生管理等（第93条による準用）", readAcross: true },
    accident: { article: "53-10", label: "事故発生時の対応（第93条による準用）", readAcross: true },
    abuse: { article: "53-10-2", label: "虐待の防止（第93条による準用）", readAcross: true },
    records: { article: "92", label: "記録の整備・2年間保存" },
    confidentiality: { article: "53-5", label: "秘密保持等（第93条による準用）", readAcross: true },
  },
  {
    serviceId: "preventive-dayrehab",
    ordinanceName: ORD35,
    prefix: "standards35",
    bcp: { article: "53-2-2", label: "業務継続計画の策定等（第123条による準用）", readAcross: true },
    hygiene: { article: "121", label: "衛生管理等（施設・食器・医薬品・医療機器・感染症対策）" },
    accident: { article: "53-10", label: "事故発生時の対応（第123条による準用）", readAcross: true },
    abuse: { article: "53-10-2", label: "虐待の防止（第123条による準用）", readAcross: true },
    records: { article: "122", label: "記録の整備・2年間保存" },
    confidentiality: { article: "53-5", label: "秘密保持等（第123条による準用）", readAcross: true },
  },
  {
    serviceId: "preventive-shortstay-life",
    ordinanceName: ORD35,
    prefix: "standards35",
    bcp: { article: "53-2-2", label: "業務継続計画の策定等（第142条による準用）", readAcross: true },
    hygiene: { article: "139-2", label: "衛生管理等（施設・食器・飲用水・感染症対策）" },
    accident: { article: "53-10", label: "事故発生時の対応（第142条による準用）", readAcross: true },
    abuse: { article: "53-10-2", label: "虐待の防止（第142条による準用）", readAcross: true },
    records: { article: "141", label: "記録の整備・2年間保存" },
    confidentiality: { article: "53-5", label: "秘密保持等（第142条による準用）", readAcross: true },
  },
  {
    serviceId: "preventive-shortstay-medical",
    ordinanceName: ORD35,
    prefix: "standards35",
    bcp: { article: "53-2-2", label: "業務継続計画の策定等（第195条による準用）", readAcross: true },
    hygiene: { article: "121", label: "衛生管理等（第195条による準用）", readAcross: true },
    accident: { article: "53-10", label: "事故発生時の対応（第195条による準用）", readAcross: true },
    abuse: { article: "53-10-2", label: "虐待の防止（第195条による準用）", readAcross: true },
    records: { article: "194", label: "記録の整備・2年間保存" },
    confidentiality: { article: "53-5", label: "秘密保持等（第195条による準用）", readAcross: true },
  },
  {
    serviceId: "preventive-specific-facility",
    ordinanceName: ORD35,
    prefix: "standards35",
    bcp: { article: "53-2-2", label: "業務継続計画の策定等（第245条による準用）", readAcross: true },
    hygiene: { article: "139-2", label: "衛生管理等（第245条による準用）", readAcross: true },
    accident: { article: "53-10", label: "事故発生時の対応（第245条による準用）", readAcross: true },
    abuse: { article: "53-10-2", label: "虐待の防止（第245条による準用）", readAcross: true },
    records: { article: "244", label: "記録の整備・2年間保存" },
    confidentiality: { article: "53-5", label: "秘密保持等（第245条による準用）", readAcross: true },
  },
  {
    serviceId: "preventive-welfare-equipment-rental",
    ordinanceName: ORD35,
    prefix: "standards35",
    bcp: { article: "53-2-2", label: "業務継続計画の策定等（第276条による準用）", readAcross: true },
    hygiene: { article: "273", label: "衛生管理等（福祉用具の消毒・保管・感染症対策）" },
    accident: { article: "53-10", label: "事故発生時の対応（第276条による準用）", readAcross: true },
    abuse: { article: "53-10-2", label: "虐待の防止（第276条による準用）", readAcross: true },
    records: { article: "275", label: "記録の整備・2年間保存" },
    confidentiality: { article: "53-5", label: "秘密保持等（第276条による準用）", readAcross: true },
  },
  {
    serviceId: "specific-preventive-welfare-equipment-sale",
    ordinanceName: ORD35,
    prefix: "standards35",
    bcp: { article: "53-2-2", label: "業務継続計画の策定等（第289条による準用）", readAcross: true },
    hygiene: { article: "53-3", label: "衛生管理等（第289条による準用）", readAcross: true },
    accident: { article: "53-10", label: "事故発生時の対応（第289条による準用）", readAcross: true },
    abuse: { article: "53-10-2", label: "虐待の防止（第289条による準用）", readAcross: true },
    records: { article: "288", label: "記録の整備・2年間保存" },
    confidentiality: { article: "53-5", label: "秘密保持等（第289条による準用）", readAcross: true },
  },

  // --- 省令第36号（地域密着型介護予防サービス 3サービス） ---
  {
    serviceId: "preventive-dementia-dayservice",
    ordinanceName: ORD36,
    prefix: "standards36",
    bcp: { article: "28-2", label: "業務継続計画の策定等（研修・訓練・見直し）" },
    hygiene: { article: "31", label: "衛生管理等（施設・食器・感染症対策）" },
    accident: { article: "37", label: "事故発生時の対応（市町村・家族連絡・記録・賠償）" },
    abuse: { article: "37-2", label: "虐待の防止（委員会・指針・研修・担当者）" },
    records: { article: "40", label: "記録の整備・2年間保存" },
    confidentiality: { article: "33", label: "秘密保持等（従業者・退職後・担当者会議）" },
  },
  {
    serviceId: "preventive-small-scale-multifunctional",
    ordinanceName: ORD36,
    prefix: "standards36",
    bcp: { article: "28-2", label: "業務継続計画の策定等（第64条による準用）", readAcross: true },
    hygiene: { article: "31", label: "衛生管理等（第64条による準用）", readAcross: true },
    accident: { article: "37", label: "事故発生時の対応（第64条による準用）", readAcross: true },
    abuse: { article: "37-2", label: "虐待の防止（第64条による準用）", readAcross: true },
    records: { article: "63", label: "記録の整備・2年間保存" },
    confidentiality: { article: "33", label: "秘密保持等（第64条による準用）", readAcross: true },
  },
  {
    serviceId: "preventive-dementia-group-home",
    ordinanceName: ORD36,
    prefix: "standards36",
    bcp: { article: "28-2", label: "業務継続計画の策定等（第85条による準用）", readAcross: true },
    hygiene: { article: "31", label: "衛生管理等（第85条による準用）", readAcross: true },
    accident: { article: "37", label: "事故発生時の対応（第85条による準用）", readAcross: true },
    abuse: { article: "37-2", label: "虐待の防止（第85条による準用）", readAcross: true },
    records: { article: "84", label: "記録の整備・2年間保存" },
    confidentiality: { article: "33", label: "秘密保持等（第85条による準用）", readAcross: true },
  },

  // --- 居宅介護支援・介護予防支援（2サービス） ---
  {
    serviceId: "care-management",
    ordinanceName: ORD38,
    prefix: "standards38",
    bcp: { article: "19-2", label: "業務継続計画の策定等（研修・訓練・見直し）" },
    accident: { article: "27", label: "事故発生時の対応（市町村・家族連絡・記録・賠償）" },
    abuse: { article: "27-2", label: "虐待の防止（委員会・指針・研修・担当者）" },
    records: { article: "29", label: "記録の整備・2年間保存" },
    confidentiality: { article: "23", label: "秘密保持（介護支援専門員・退職後・サービス担当者会議）" },
  },
  {
    serviceId: "preventive-support",
    ordinanceName: PREV_SUP,
    prefix: "standards-preventive-support",
    bcp: { article: "18-2", label: "業務継続計画の策定等（研修・訓練・見直し）" },
    accident: { article: "26", label: "事故発生時の対応（市町村・家族連絡・記録・賠償）" },
    abuse: { article: "26-2", label: "虐待の防止（委員会・指針・研修・担当者）" },
    records: { article: "28", label: "記録の整備・2年間保存" },
    confidentiality: { article: "22", label: "秘密保持（担当職員・退職後・サービス担当者会議）" },
  },

  // --- 施設サービス（3サービス） ---
  {
    serviceId: "elderly-welfare-facility",
    ordinanceName: ORD39,
    prefix: "standards39",
    bcp: { article: "24-2", label: "業務継続計画の策定等（研修・訓練・見直し）" },
    hygiene: { article: "27", label: "衛生管理等（食器・飲用水・医薬品・感染症対策委員会）" },
    accident: { article: "35", label: "事故発生の防止及び発生時の対応（指針・委員会・研修・担当者）" },
    abuse: { article: "35-2", label: "虐待の防止（委員会・指針・研修・担当者）" },
    records: { article: "37", label: "記録の整備・2年間保存" },
    confidentiality: { article: "30", label: "秘密保持等（入所者・家族の秘密保持）" },
  },
  {
    serviceId: "elderly-health-facility",
    ordinanceName: ORD40,
    prefix: "standards40",
    bcp: { article: "26-2", label: "業務継続計画の策定等（研修・訓練・見直し）" },
    hygiene: { article: "29", label: "衛生管理等（食器・飲用水・医薬品・感染症対策委員会）" },
    accident: { article: "36", label: "事故発生の防止及び発生時の対応（指針・委員会・研修・担当者）" },
    abuse: { article: "36-2", label: "虐待の防止（委員会・指針・研修・担当者）" },
    records: { article: "38", label: "記録の整備・2年間保存" },
    confidentiality: { article: "32", label: "秘密保持等（入所者・家族の秘密保持）" },
  },
  {
    serviceId: "care-medical-institution",
    ordinanceName: MED_FAC,
    prefix: "standards-medical-facility",
    bcp: { article: "30-2", label: "業務継続計画の策定等（研修・訓練・見直し）" },
    hygiene: { article: "33", label: "衛生管理等（食器・飲用水・医薬品・感染症対策委員会）" },
    accident: { article: "40", label: "事故発生の防止及び発生時の対応（指針・委員会・研修・担当者）" },
    abuse: { article: "40-2", label: "虐待の防止（委員会・指針・研修・担当者）" },
    records: { article: "42", label: "記録の整備・2年間保存" },
    confidentiality: { article: "36", label: "秘密保持等（入所者・家族の秘密保持）" },
  },
];

function buildBusinessContinuityConfig(spec: ServiceSafetyRecordsSpec): Tier1StaffingConfig {
  return {
    serviceId: spec.serviceId,
    heading: `国の基準省令で読む業務継続計画（BCP）`,
    intro: `${spec.ordinanceName}の業務継続計画（BCP）に関する該当条文を掲載しています。感染症・非常災害の両計画の策定、定期的な研修・訓練および見直しと併せて、指定権者の最新案内を確認してください。`,
    topics: [
      {
        id: `national-${spec.serviceId}-bcp`,
        title: "業務継続計画（BCP）の策定・研修・訓練・見直し",
        readerSummary: "感染症や非常災害の発生時にサービス提供を継続・早期再開するための計画策定、従業者への周知、定期的な研修・訓練、計画の見直しが義務付けられています。",
        basis: [ref(spec.prefix, spec.bcp)],
      },
    ],
  };
}

function buildIncidentAndInfectionConfig(spec: ServiceSafetyRecordsSpec): Tier1StaffingConfig {
  const topics: ReaderTopic[] = [];
  if (spec.hygiene) {
    topics.push({
      id: `national-${spec.serviceId}-hygiene`,
      title: "感染症予防・衛生管理等",
      readerSummary: "従業者の清潔保持・健康管理や設備・食器等の衛生管理に加え、感染症の予防・まん延防止のための指針整備、研修・訓練等の措置を確認します。",
      basis: [ref(spec.prefix, spec.hygiene)],
    });
  }
  topics.push({
    id: `national-${spec.serviceId}-accident`,
    title: "事故発生時の対応・再発防止",
    readerSummary: "事故発生時の市町村・家族・居宅介護支援事業者等への連絡、必要な措置、状況と処置の記録および損害賠償の対応を確認します。",
    basis: [ref(spec.prefix, spec.accident)],
  });
  topics.push({
    id: `national-${spec.serviceId}-abuse`,
    title: "虐待の防止",
    readerSummary: "虐待防止検討委員会の定期開催、指針の整備、従業者への定期的な研修、および専任の担当者の配置が義務付けられています。",
    basis: [ref(spec.prefix, spec.abuse)],
  });
  return {
    serviceId: spec.serviceId,
    heading: "国の基準省令で読む事故・感染症・虐待防止",
    intro: `${spec.ordinanceName}の衛生管理・事故対応・虐待防止に関する該当条文を掲載しています。解釈通知・指定権者の報告様式・減算要件と併せて確認してください。`,
    topics,
  };
}

function buildRecordsConfig(spec: ServiceSafetyRecordsSpec): Tier1StaffingConfig {
  return {
    serviceId: spec.serviceId,
    heading: "国の基準省令で読む記録・秘密保持",
    intro: `${spec.ordinanceName}の記録の整備・保存期間および秘密保持に関する該当条文を掲載しています。条例で保存期間が5年等と定められる自治体もあるため、指定権者の基準も確認してください。`,
    topics: [
      {
        id: `national-${spec.serviceId}-records-keeping`,
        title: "記録の整備と保存期間",
        readerSummary: "従業者・設備・備品・会計に関する諸記録およびサービス提供に関する記録を整備し、完結の日から原則2年間保存します（条例により延長される場合あり）。",
        basis: [ref(spec.prefix, spec.records)],
      },
      {
        id: `national-${spec.serviceId}-confidentiality`,
        title: "秘密保持・個人情報管理",
        readerSummary: "従業者（退職後を含む）の守秘義務と、サービス担当者会議等で利用者・家族の個人情報を用いる際の文書同意を確認します。",
        basis: [ref(spec.prefix, spec.confidentiality)],
      },
    ],
  };
}

export const nonDayserviceBusinessContinuityConfigs: Record<string, Tier1StaffingConfig> = Object.fromEntries(
  SERVICE_SPECS.map(spec => [spec.serviceId, buildBusinessContinuityConfig(spec)]),
);

export const nonDayserviceIncidentAndInfectionConfigs: Record<string, Tier1StaffingConfig> = Object.fromEntries(
  SERVICE_SPECS.map(spec => [spec.serviceId, buildIncidentAndInfectionConfig(spec)]),
);

export const nonDayserviceRecordsConfigs: Record<string, Tier1StaffingConfig> = Object.fromEntries(
  SERVICE_SPECS.map(spec => [spec.serviceId, buildRecordsConfig(spec)]),
);
