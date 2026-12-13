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

type ServiceApplicabilitySafeguardingSpec = {
  serviceId: string;
  ordinanceName: string;
  prefix: StandardsPrefix;
  basicPolicy: readonly ArticleSpec[];
  restraint: readonly ArticleSpec[];
  complaint: ArticleSpec;
  abuse: ArticleSpec;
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

const SERVICE_SPECS: readonly ServiceApplicabilitySafeguardingSpec[] = [
  // --- 省令第37号（居宅サービス・通所介護以外 11サービス） ---
  {
    serviceId: "homevisit",
    ordinanceName: ORD37,
    prefix: "ordinance37",
    basicPolicy: [{ article: "4", label: "基本方針（訪問介護）" }],
    restraint: [{ article: "23", label: "具体的取扱方針（身体的拘束等の原則禁止・記録）" }],
    complaint: { article: "36", label: "苦情処理（窓口設置・記録・市町村／国保連調査協力）" },
    abuse: { article: "37-2", label: "虐待の防止（委員会・指針・研修・担当者）" },
  },
  {
    serviceId: "homebath",
    ordinanceName: ORD37,
    prefix: "ordinance37",
    basicPolicy: [{ article: "44", label: "基本方針（訪問入浴介護）" }],
    restraint: [{ article: "50", label: "具体的取扱方針（身体的拘束等の原則禁止・記録）" }],
    complaint: { article: "36", label: "苦情処理（第54条による準用）", readAcross: true },
    abuse: { article: "37-2", label: "虐待の防止（第54条による準用）", readAcross: true },
  },
  {
    serviceId: "homenursing",
    ordinanceName: ORD37,
    prefix: "ordinance37",
    basicPolicy: [{ article: "59", label: "基本方針（訪問看護）" }],
    restraint: [{ article: "68", label: "具体的取扱方針（身体的拘束等の原則禁止・記録）" }],
    complaint: { article: "36", label: "苦情処理（第74条による準用）", readAcross: true },
    abuse: { article: "37-2", label: "虐待の防止（第74条による準用）", readAcross: true },
  },
  {
    serviceId: "homerehab",
    ordinanceName: ORD37,
    prefix: "ordinance37",
    basicPolicy: [{ article: "75", label: "基本方針（訪問リハビリテーション）" }],
    restraint: [{ article: "80", label: "具体的取扱方針（身体的拘束等の原則禁止・記録）" }],
    complaint: { article: "36", label: "苦情処理（第83条による準用）", readAcross: true },
    abuse: { article: "37-2", label: "虐待の防止（第83条による準用）", readAcross: true },
  },
  {
    serviceId: "homecaremanagement",
    ordinanceName: ORD37,
    prefix: "ordinance37",
    basicPolicy: [{ article: "84", label: "基本方針（居宅療養管理指導）" }],
    restraint: [{ article: "89", label: "具体的取扱方針（身体的拘束等の原則禁止・記録）" }],
    complaint: { article: "36", label: "苦情処理（第91条による準用）", readAcross: true },
    abuse: { article: "37-2", label: "虐待の防止（第91条による準用）", readAcross: true },
  },
  {
    serviceId: "dayrehab",
    ordinanceName: ORD37,
    prefix: "ordinance37",
    basicPolicy: [{ article: "110", label: "基本方針（通所リハビリテーション）" }],
    restraint: [{ article: "114", label: "具体的取扱方針（身体的拘束等の原則禁止・記録）" }],
    complaint: { article: "36", label: "苦情処理（第119条による準用）", readAcross: true },
    abuse: { article: "37-2", label: "虐待の防止（第119条による準用）", readAcross: true },
  },
  {
    serviceId: "shortstay-life",
    ordinanceName: ORD37,
    prefix: "ordinance37",
    basicPolicy: [
      { article: "120", label: "基本方針（短期入所生活介護）" },
      { article: "140-3", label: "基本方針（ユニット型短期入所生活介護）" },
    ],
    restraint: [
      { article: "128", label: "取扱方針（身体的拘束等の禁止・記録・委員会・指針・研修）" },
      { article: "140-7", label: "取扱方針（ユニット型・身体的拘束等の禁止等）" },
    ],
    complaint: { article: "36", label: "苦情処理（第140条による準用）", readAcross: true },
    abuse: { article: "37-2", label: "虐待の防止（第140条による準用）", readAcross: true },
  },
  {
    serviceId: "shortstay-medical",
    ordinanceName: ORD37,
    prefix: "ordinance37",
    basicPolicy: [
      { article: "141", label: "基本方針（短期入所療養介護）" },
      { article: "155-3", label: "基本方針（ユニット型短期入所療養介護）" },
    ],
    restraint: [
      { article: "146", label: "取扱方針（身体的拘束等の禁止・記録・委員会・指針・研修）" },
      { article: "155-6", label: "取扱方針（ユニット型・身体的拘束等の禁止等）" },
    ],
    complaint: { article: "36", label: "苦情処理（第155条による準用）", readAcross: true },
    abuse: { article: "37-2", label: "虐待の防止（第155条による準用）", readAcross: true },
  },
  {
    serviceId: "specific-facility",
    ordinanceName: ORD37,
    prefix: "ordinance37",
    basicPolicy: [
      { article: "174", label: "基本方針（特定施設入居者生活介護）" },
      { article: "192-3", label: "基本方針（外部サービス利用型）" },
    ],
    restraint: [{ article: "183", label: "取扱方針（身体的拘束等の禁止・記録・委員会・指針・研修）" }],
    complaint: { article: "36", label: "苦情処理（第192条による準用）", readAcross: true },
    abuse: { article: "37-2", label: "虐待の防止（第192条による準用）", readAcross: true },
  },
  {
    serviceId: "welfare-equipment-rental",
    ordinanceName: ORD37,
    prefix: "ordinance37",
    basicPolicy: [{ article: "193", label: "基本方針（福祉用具貸与）" }],
    restraint: [{ article: "199", label: "具体的取扱方針（身体的拘束等の原則禁止・記録）" }],
    complaint: { article: "36", label: "苦情処理（第205条による準用）", readAcross: true },
    abuse: { article: "37-2", label: "虐待の防止（第205条による準用）", readAcross: true },
  },
  {
    serviceId: "specific-welfare-equipment-sale",
    ordinanceName: ORD37,
    prefix: "ordinance37",
    basicPolicy: [{ article: "207", label: "基本方針（特定福祉用具販売）" }],
    restraint: [{ article: "214", label: "具体的取扱方針（身体的拘束等の原則禁止・記録）" }],
    complaint: { article: "36", label: "苦情処理（第216条による準用）", readAcross: true },
    abuse: { article: "37-2", label: "虐待の防止（第216条による準用）", readAcross: true },
  },

  // --- 省令第34号（地域密着型サービス 9サービス） ---
  {
    serviceId: "regular-round",
    ordinanceName: ORD34,
    prefix: "standards34",
    basicPolicy: [{ article: "3-2", label: "基本方針（定期巡回・随時対応型訪問介護看護）" }],
    restraint: [{ article: "3-22", label: "具体的取扱方針（身体的拘束等の原則禁止・記録）" }],
    complaint: { article: "3-36", label: "苦情処理（窓口設置・記録・市町村／国保連調査協力）" },
    abuse: { article: "3-38-2", label: "虐待の防止（委員会・指針・研修・担当者）" },
  },
  {
    serviceId: "night-homevisit",
    ordinanceName: ORD34,
    prefix: "standards34",
    basicPolicy: [{ article: "4", label: "基本方針（夜間対応型訪問介護）" }],
    restraint: [{ article: "10", label: "具体的取扱方針（身体的拘束等の原則禁止・記録）" }],
    complaint: { article: "3-36", label: "苦情処理（第18条による準用）", readAcross: true },
    abuse: { article: "3-38-2", label: "虐待の防止（第18条による準用）", readAcross: true },
  },
  {
    serviceId: "community-dayservice",
    ordinanceName: ORD34,
    prefix: "standards34",
    basicPolicy: [
      { article: "19", label: "基本方針（地域密着型通所介護）" },
      { article: "39", label: "基本方針（療養通所介護）" },
    ],
    restraint: [
      { article: "26", label: "具体的取扱方針（身体的拘束等の原則禁止・記録）" },
      { article: "40-8", label: "具体的取扱方針（療養通所介護・身体的拘束等の原則禁止）" },
    ],
    complaint: { article: "3-36", label: "苦情処理（第37条による準用）", readAcross: true },
    abuse: { article: "3-38-2", label: "虐待の防止（第37条による準用）", readAcross: true },
  },
  {
    serviceId: "dementia-dayservice",
    ordinanceName: ORD34,
    prefix: "standards34",
    basicPolicy: [{ article: "41", label: "基本方針（認知症対応型通所介護）" }],
    restraint: [{ article: "51", label: "具体的取扱方針（身体的拘束等の原則禁止・記録）" }],
    complaint: { article: "3-36", label: "苦情処理（第61条による準用）", readAcross: true },
    abuse: { article: "3-38-2", label: "虐待の防止（第61条による準用）", readAcross: true },
  },
  {
    serviceId: "small-scale-multifunctional",
    ordinanceName: ORD34,
    prefix: "standards34",
    basicPolicy: [{ article: "62", label: "基本方針（小規模多機能型居宅介護）" }],
    restraint: [{ article: "73", label: "具体的取扱方針（身体的拘束等の禁止・記録・委員会・指針・研修）" }],
    complaint: { article: "3-36", label: "苦情処理（第88条による準用）", readAcross: true },
    abuse: { article: "3-38-2", label: "虐待の防止（第88条による準用）", readAcross: true },
  },
  {
    serviceId: "dementia-group-home",
    ordinanceName: ORD34,
    prefix: "standards34",
    basicPolicy: [{ article: "89", label: "基本方針（認知症対応型共同生活介護）" }],
    restraint: [{ article: "97", label: "取扱方針（身体的拘束等の禁止・記録・委員会・指針・研修）" }],
    complaint: { article: "3-36", label: "苦情処理（第108条による準用）", readAcross: true },
    abuse: { article: "3-38-2", label: "虐待の防止（第108条による準用）", readAcross: true },
  },
  {
    serviceId: "community-specific-facility",
    ordinanceName: ORD34,
    prefix: "standards34",
    basicPolicy: [{ article: "109", label: "基本方針（地域密着型特定施設入居者生活介護）" }],
    restraint: [{ article: "118", label: "取扱方針（身体的拘束等の禁止・記録・委員会・指針・研修）" }],
    complaint: { article: "3-36", label: "苦情処理（第129条による準用）", readAcross: true },
    abuse: { article: "3-38-2", label: "虐待の防止（第129条による準用）", readAcross: true },
  },
  {
    serviceId: "community-elderly-facility",
    ordinanceName: ORD34,
    prefix: "standards34",
    basicPolicy: [
      { article: "130", label: "基本方針（地域密着型介護老人福祉施設入所者生活介護）" },
      { article: "159", label: "基本方針（ユニット型地域密着型介護老人福祉施設）" },
    ],
    restraint: [
      { article: "137", label: "取扱方針（身体的拘束等の禁止・記録・委員会・指針・研修）" },
      { article: "162", label: "取扱方針（ユニット型・身体的拘束等の禁止等）" },
    ],
    complaint: { article: "3-36", label: "苦情処理（第157条による準用）", readAcross: true },
    abuse: { article: "3-38-2", label: "虐待の防止（第157条による準用）", readAcross: true },
  },
  {
    serviceId: "nursing-small-scale-multifunctional",
    ordinanceName: ORD34,
    prefix: "standards34",
    basicPolicy: [{ article: "170", label: "基本方針（看護小規模多機能型居宅介護）" }],
    restraint: [{ article: "177", label: "具体的取扱方針（身体的拘束等の禁止・記録・委員会・指針・研修）" }],
    complaint: { article: "3-36", label: "苦情処理（第182条による準用）", readAcross: true },
    abuse: { article: "3-38-2", label: "虐待の防止（第182条による準用）", readAcross: true },
  },

  // --- 省令第35号（介護予防サービス 10サービス） ---
  {
    serviceId: "preventive-homebath",
    ordinanceName: ORD35,
    prefix: "standards35",
    basicPolicy: [{ article: "46", label: "基本方針（介護予防訪問入浴介護）" }],
    restraint: [{ article: "57", label: "具体的取扱方針（身体的拘束等の原則禁止・記録）" }],
    complaint: { article: "53-8", label: "苦情処理（窓口設置・記録・市町村／国保連調査協力）" },
    abuse: { article: "53-10-2", label: "虐待の防止（委員会・指針・研修・担当者）" },
  },
  {
    serviceId: "preventive-homenursing",
    ordinanceName: ORD35,
    prefix: "standards35",
    basicPolicy: [{ article: "62", label: "基本方針（介護予防訪問看護）" }],
    restraint: [{ article: "76", label: "具体的取扱方針（身体的拘束等の原則禁止・記録）" }],
    complaint: { article: "53-8", label: "苦情処理（第74条による準用）", readAcross: true },
    abuse: { article: "53-10-2", label: "虐待の防止（第74条による準用）", readAcross: true },
  },
  {
    serviceId: "preventive-homerehab",
    ordinanceName: ORD35,
    prefix: "standards35",
    basicPolicy: [{ article: "78", label: "基本方針（介護予防訪問リハビリテーション）" }],
    restraint: [{ article: "86", label: "具体的取扱方針（身体的拘束等の原則禁止・記録）" }],
    complaint: { article: "53-8", label: "苦情処理（第84条による準用）", readAcross: true },
    abuse: { article: "53-10-2", label: "虐待の防止（第84条による準用）", readAcross: true },
  },
  {
    serviceId: "preventive-homecaremanagement",
    ordinanceName: ORD35,
    prefix: "standards35",
    basicPolicy: [{ article: "87", label: "基本方針（介護予防居宅療養管理指導）" }],
    restraint: [{ article: "95", label: "具体的取扱方針（身体的拘束等の原則禁止・記録）" }],
    complaint: { article: "53-8", label: "苦情処理（第93条による準用）", readAcross: true },
    abuse: { article: "53-10-2", label: "虐待の防止（第93条による準用）", readAcross: true },
  },
  {
    serviceId: "preventive-dayrehab",
    ordinanceName: ORD35,
    prefix: "standards35",
    basicPolicy: [{ article: "116", label: "基本方針（介護予防通所リハビリテーション）" }],
    restraint: [{ article: "125", label: "具体的取扱方針（身体的拘束等の原則禁止・記録）" }],
    complaint: { article: "53-8", label: "苦情処理（第123条による準用）", readAcross: true },
    abuse: { article: "53-10-2", label: "虐待の防止（第123条による準用）", readAcross: true },
  },
  {
    serviceId: "preventive-shortstay-life",
    ordinanceName: ORD35,
    prefix: "standards35",
    basicPolicy: [
      { article: "128", label: "基本方針（介護予防短期入所生活介護）" },
      { article: "152", label: "基本方針（ユニット型介護予防短期入所生活介護）" },
    ],
    restraint: [{ article: "136", label: "身体的拘束等の禁止（記録・委員会・指針・研修）" }],
    complaint: { article: "53-8", label: "苦情処理（第142条による準用）", readAcross: true },
    abuse: { article: "53-10-2", label: "虐待の防止（第142条による準用）", readAcross: true },
  },
  {
    serviceId: "preventive-shortstay-medical",
    ordinanceName: ORD35,
    prefix: "standards35",
    basicPolicy: [
      { article: "186", label: "基本方針（介護予防短期入所療養介護）" },
      { article: "204", label: "基本方針（ユニット型介護予防短期入所療養介護）" },
    ],
    restraint: [{ article: "191", label: "身体的拘束等の禁止（記録・委員会・指針・研修）" }],
    complaint: { article: "53-8", label: "苦情処理（第195条による準用）", readAcross: true },
    abuse: { article: "53-10-2", label: "虐待の防止（第195条による準用）", readAcross: true },
  },
  {
    serviceId: "preventive-specific-facility",
    ordinanceName: ORD35,
    prefix: "standards35",
    basicPolicy: [
      { article: "230", label: "基本方針（介護予防特定施設入居者生活介護）" },
      { article: "254", label: "基本方針（外部サービス利用型）" },
    ],
    restraint: [{ article: "239", label: "身体的拘束等の禁止（記録・委員会・指針・研修）" }],
    complaint: { article: "53-8", label: "苦情処理（第245条による準用）", readAcross: true },
    abuse: { article: "53-10-2", label: "虐待の防止（第245条による準用）", readAcross: true },
  },
  {
    serviceId: "preventive-welfare-equipment-rental",
    ordinanceName: ORD35,
    prefix: "standards35",
    basicPolicy: [{ article: "265", label: "基本方針（介護予防福祉用具貸与）" }],
    restraint: [{ article: "278", label: "具体的取扱方針（身体的拘束等の原則禁止・記録）" }],
    complaint: { article: "53-8", label: "苦情処理（第276条による準用）", readAcross: true },
    abuse: { article: "53-10-2", label: "虐待の防止（第276条による準用）", readAcross: true },
  },
  {
    serviceId: "specific-preventive-welfare-equipment-sale",
    ordinanceName: ORD35,
    prefix: "standards35",
    basicPolicy: [{ article: "281", label: "基本方針（特定介護予防福祉用具販売）" }],
    restraint: [{ article: "291", label: "具体的取扱方針（身体的拘束等の原則禁止・記録）" }],
    complaint: { article: "53-8", label: "苦情処理（第289条による準用）", readAcross: true },
    abuse: { article: "53-10-2", label: "虐待の防止（第289条による準用）", readAcross: true },
  },

  // --- 省令第36号（地域密着型介護予防サービス 3サービス） ---
  {
    serviceId: "preventive-dementia-dayservice",
    ordinanceName: ORD36,
    prefix: "standards36",
    basicPolicy: [{ article: "4", label: "基本方針（介護予防認知症対応型通所介護）" }],
    restraint: [{ article: "42", label: "具体的取扱方針（身体的拘束等の原則禁止・記録）" }],
    complaint: { article: "36", label: "苦情処理（窓口設置・記録・市町村／国保連調査協力）" },
    abuse: { article: "37-2", label: "虐待の防止（委員会・指針・研修・担当者）" },
  },
  {
    serviceId: "preventive-small-scale-multifunctional",
    ordinanceName: ORD36,
    prefix: "standards36",
    basicPolicy: [{ article: "43", label: "基本方針（介護予防小規模多機能型居宅介護）" }],
    restraint: [{ article: "53", label: "身体的拘束等の禁止（記録・委員会・指針・研修）" }],
    complaint: { article: "36", label: "苦情処理（第64条による準用）", readAcross: true },
    abuse: { article: "37-2", label: "虐待の防止（第64条による準用）", readAcross: true },
  },
  {
    serviceId: "preventive-dementia-group-home",
    ordinanceName: ORD36,
    prefix: "standards36",
    basicPolicy: [{ article: "69", label: "基本方針（介護予防認知症対応型共同生活介護）" }],
    restraint: [{ article: "77", label: "身体的拘束等の禁止（記録・委員会・指針・研修）" }],
    complaint: { article: "36", label: "苦情処理（第85条による準用）", readAcross: true },
    abuse: { article: "37-2", label: "虐待の防止（第85条による準用）", readAcross: true },
  },

  // --- 居宅介護支援・介護予防支援・施設サービス（5サービス） ---
  {
    serviceId: "care-management",
    ordinanceName: ORD38,
    prefix: "standards38",
    basicPolicy: [{ article: "1-2", label: "基本方針（居宅介護支援）" }],
    restraint: [{ article: "13", label: "具体的取扱方針（身体的拘束等の原則禁止・記録等）" }],
    complaint: { article: "26", label: "苦情処理（窓口設置・記録・市町村／国保連調査協力）" },
    abuse: { article: "27-2", label: "虐待の防止（委員会・指針・研修・担当者）" },
  },
  {
    serviceId: "preventive-support",
    ordinanceName: PREV_SUP,
    prefix: "standards-preventive-support",
    basicPolicy: [{ article: "1-2", label: "基本方針（介護予防支援）" }],
    restraint: [{ article: "30", label: "具体的取扱方針（身体的拘束等の原則禁止・記録等）" }],
    complaint: { article: "25", label: "苦情処理（窓口設置・記録・市町村／国保連調査協力）" },
    abuse: { article: "26-2", label: "虐待の防止（委員会・指針・研修・担当者）" },
  },
  {
    serviceId: "elderly-welfare-facility",
    ordinanceName: ORD39,
    prefix: "standards39",
    basicPolicy: [
      { article: "1-2", label: "基本方針（介護老人福祉施設）" },
      { article: "39", label: "基本方針（ユニット型介護老人福祉施設）" },
    ],
    restraint: [
      { article: "11", label: "取扱方針（身体的拘束等の禁止・記録・委員会・指針・研修）" },
      { article: "42", label: "取扱方針（ユニット型・身体的拘束等の禁止等）" },
    ],
    complaint: { article: "33", label: "苦情処理（窓口設置・記録・市町村／国保連調査協力）" },
    abuse: { article: "35-2", label: "虐待の防止（委員会・指針・研修・担当者）" },
  },
  {
    serviceId: "elderly-health-facility",
    ordinanceName: ORD40,
    prefix: "standards40",
    basicPolicy: [
      { article: "1-2", label: "基本方針（介護老人保健施設）" },
      { article: "40", label: "基本方針（ユニット型介護老人保健施設）" },
    ],
    restraint: [
      { article: "13", label: "取扱方針（身体的拘束等の禁止・記録・委員会・指針・研修）" },
      { article: "43", label: "取扱方針（ユニット型・身体的拘束等の禁止等）" },
    ],
    complaint: { article: "34", label: "苦情処理（窓口設置・記録・市町村／国保連調査協力）" },
    abuse: { article: "36-2", label: "虐待の防止（委員会・指針・研修・担当者）" },
  },
  {
    serviceId: "care-medical-institution",
    ordinanceName: MED_FAC,
    prefix: "standards-medical-facility",
    basicPolicy: [
      { article: "2", label: "基本方針（介護医療院）" },
      { article: "44", label: "基本方針（ユニット型介護医療院）" },
    ],
    restraint: [
      { article: "16", label: "取扱方針（身体的拘束等の禁止・記録・委員会・指針・研修）" },
      { article: "47", label: "取扱方針（ユニット型・身体的拘束等の禁止等）" },
    ],
    complaint: { article: "38", label: "苦情処理（窓口設置・記録・市町村／国保連調査協力）" },
    abuse: { article: "40-2", label: "虐待の防止（委員会・指針・研修・担当者）" },
  },
];

function buildApplicabilityConfig(spec: ServiceApplicabilitySafeguardingSpec): Tier1StaffingConfig {
  return {
    serviceId: spec.serviceId,
    heading: `国の基準省令（${spec.ordinanceName}）を基本方針で確認する`,
    intro: `${spec.ordinanceName}における基本方針（事業の趣旨・対象・自立支援の原則）の該当条文です。解釈通知・指定権者の条例と併せて確認してください。`,
    topics: [
      {
        id: `national-applicability-${spec.serviceId}-basic-policy`,
        title: "基本方針（事業の趣旨・対象）",
        readerSummary: "利用者の尊厳と自立支援を基本とする事業の趣旨・提供目的（ユニット型や外部サービス利用型の区分がある場合は併記）。",
        basis: spec.basicPolicy.map(item => ref(spec.prefix, item)),
      },
    ],
  };
}

function buildSafeguardingConfig(spec: ServiceApplicabilitySafeguardingSpec): Tier1StaffingConfig {
  const topics: ReaderTopic[] = [
    {
      id: `national-safeguarding-${spec.serviceId}-restraint`,
      title: "身体的拘束等の原則禁止・取扱方針",
      readerSummary: "利用者等の生命又は身体を保護するため緊急やむを得ない場合を除き身体的拘束等は原則禁止。実施時の記録義務（施設・居住系等は委員会・指針・研修を含む）。",
      basis: spec.restraint.map(item => ref(spec.prefix, item)),
    },
    {
      id: `national-safeguarding-${spec.serviceId}-complaint`,
      title: "苦情処理（窓口・記録・調査協力）",
      readerSummary: "利用者・家族からの苦情への迅速・適切な対応、窓口設置、苦情内容の記録、市町村・国保連の調査協力と改善報告。",
      basis: [ref(spec.prefix, spec.complaint)],
    },
    {
      id: `national-safeguarding-${spec.serviceId}-abuse`,
      title: "虐待の防止（委員会・指針・研修・担当者）",
      readerSummary: "虐待防止検討委員会の定期開催、指針の整備、従業者への定期研修、専任の担当者設置の4措置。",
      basis: [ref(spec.prefix, spec.abuse)],
    },
  ];
  return {
    serviceId: spec.serviceId,
    heading: `国の基準省令（${spec.ordinanceName}）を身体拘束・苦情処理・虐待防止で読む`,
    intro: `${spec.ordinanceName}における身体的拘束等の原則禁止、苦情処理、虐待の防止の該当条文です。準用条文は読替え前の原文を表示します。解釈通知・指定権者の条例と併せて確認してください。`,
    topics,
  };
}

export const nonDayserviceApplicabilityConfigs: Record<string, Tier1StaffingConfig> = Object.fromEntries(
  SERVICE_SPECS.map(spec => [spec.serviceId, buildApplicabilityConfig(spec)]),
);

export const nonDayserviceSafeguardingConfigs: Record<string, Tier1StaffingConfig> = Object.fromEntries(
  SERVICE_SPECS.map(spec => [spec.serviceId, buildSafeguardingConfig(spec)]),
);
