import type { ReaderReference } from "./national-reader.ts";
import type { Tier1StaffingConfig } from "./tier1-national-reader.ts";

const std = (prefix: string) => (article: string, label?: string): ReaderReference => ({
  family: "standard",
  id: `${prefix}.article.${article}`,
  label,
});

const s34 = std("standards34");
const s35 = std("standards35");
const s36 = std("standards36");
const s38 = std("standards38");
const sps = std("standards-preventive-support");
const s39 = std("standards39");
const s40 = std("standards40");
const smf = std("standards-medical-facility");

const s34EqHeading = "国の設備基準（厚生労働省令第34号）を読む";
const s34EqIntro =
  "指定地域密着型サービス基準（厚生労働省令第34号）の設備・定員・備品に関する条文を掲載しています。市町村の条例・独自基準と併せて確認してください。";
const s34OpHeading = "国の運営基準（厚生労働省令第34号）を項目別に読む";
const s34OpIntro =
  "指定地域密着型サービス基準（厚生労働省令第34号）の計画作成・運営規程・勤務体制・記録整備・準用規定を項目別に掲載しています。市町村の条例と併せて確認してください。";

const s35EqHeading = "国の設備基準（厚生労働省令第35号）を読む";
const s35EqIntro =
  "指定介護予防サービス等基準（厚生労働省令第35号）の設備・区画・備品に関する条文を掲載しています。介護サービスとの一体運営や自治体の条例と併せて確認してください。";
const s35OpHeading = "国の運営基準（厚生労働省令第35号）を項目別に読む";
const s35OpIntro =
  "指定介護予防サービス等基準（厚生労働省令第35号）の運営規程・勤務体制・記録整備・効果的な支援の方法を項目別に掲載しています。自治体の条例と併せて確認してください。";

const s36EqHeading = "国の設備基準（厚生労働省令第36号）を読む";
const s36EqIntro =
  "指定地域密着型介護予防サービス基準（厚生労働省令第36号）の設備・定員・備品に関する条文を掲載しています。市町村の条例と併せて確認してください。";
const s36OpHeading = "国の運営基準（厚生労働省令第36号）を項目別に読む";
const s36OpIntro =
  "指定地域密着型介護予防サービス基準（厚生労働省令第36号）の運営規程・勤務体制・記録整備・効果的な支援の方法を項目別に掲載しています。市町村の条例と併せて確認してください。";

const facilityEqIntro =
  "国の施設基準省令の施設・構造設備に関する条文を掲載しています。都道府県・指定都市等の条例および解釈通知と併せて確認してください。";
const facilityOpIntro =
  "国の施設基準省令のサービス計画・運営規程・勤務体制・衛生管理・記録整備に関する条文を項目別に掲載しています。都道府県・指定都市等の条例と併せて確認してください。";

export const nonOrdinance37EquipmentConfigs: Record<string, Tier1StaffingConfig> = {
  "community-dayservice": {
    serviceId: "community-dayservice",
    heading: s34EqHeading,
    intro: s34EqIntro,
    topics: [
      {
        id: "national-community-dayservice-eq",
        title: "食堂・機能訓練室・静養室等の設備（地域密着型／療養通所）",
        readerSummary: "地域密着型通所介護は定員18人以下・食堂及び機能訓練室（3㎡以上）等。療養通所介護は定員18人以下（第40条の3・第40条の4）。",
        basis: [
          s34("22.p.1", "地域密着型通所介護の設備"),
          s34("22.p.2", "食堂・機能訓練室の面積基準"),
          s34("40-3.p.1", "療養通所介護の利用定員"),
          s34("40-4.p.1", "療養通所介護の設備"),
        ],
      },
    ],
  },
  "regular-round": {
    serviceId: "regular-round",
    heading: s34EqHeading,
    intro: s34EqIntro,
    topics: [
      {
        id: "national-regular-round-eq",
        title: "専用区画・通報機器等の設備及び備品等",
        readerSummary: "必要な広さの専用区画と、利用者からの通報を受ける機器等の必要な設備・備品。",
        basis: [
          s34("3-6.p.1", "専用区画と設備・備品"),
          s34("3-6.p.2", "通報を受ける機器等の整備"),
        ],
      },
    ],
  },
  "night-homevisit": {
    serviceId: "night-homevisit",
    heading: s34EqHeading,
    intro: s34EqIntro,
    topics: [
      {
        id: "national-night-homevisit-eq",
        title: "専用区画・通報機器等の設備及び備品等",
        readerSummary: "必要な広さの専用区画と、利用者からの通報を受ける機器等の必要な設備・備品。",
        basis: [
          s34("8.p.1", "専用区画と設備・備品"),
          s34("8.p.2", "通報を受ける機器等の整備"),
        ],
      },
    ],
  },
  "dementia-dayservice": {
    serviceId: "dementia-dayservice",
    heading: s34EqHeading,
    intro: s34EqIntro,
    topics: [
      {
        id: "national-dementia-dayservice-eq",
        title: "設備及び備品等・利用定員（単独型・併設型／共用型）",
        readerSummary: "単独型・併設型は食堂・機能訓練室（3㎡以上）等、共用型は利用定員等（第46条）を規定。",
        basis: [
          s34("44.p.1", "単独型・併設型の設備"),
          s34("44.p.2", "食堂・機能訓練室の面積基準"),
          s34("46.p.1", "共用型の利用定員等"),
        ],
      },
    ],
  },
  "small-scale-multifunctional": {
    serviceId: "small-scale-multifunctional",
    heading: s34EqHeading,
    intro: s34EqIntro,
    topics: [
      {
        id: "national-small-scale-eq",
        title: "登録定員・利用定員及び設備・備品等",
        readerSummary: "登録定員29人以下、通い15人以下（特例18人）、宿泊9人以下と、居間・食堂・宿泊室等の設備基準。",
        basis: [
          s34("66.p.1", "登録定員及び利用定員"),
          s34("67.p.1", "居間・食堂・宿泊室等の設備"),
          s34("67.p.2", "宿泊室等の基準"),
        ],
      },
    ],
  },
  "dementia-group-home": {
    serviceId: "dementia-group-home",
    heading: s34EqHeading,
    intro: s34EqIntro,
    topics: [
      {
        id: "national-group-home-eq",
        title: "共同生活住居の数・居室・共用設備",
        readerSummary: "共同生活住居（ユニット数1〜3、各ユニット定員5〜9人）と居室・居間・食堂・台所・浴室等の基準。",
        basis: [
          s34("93.p.1", "共同生活住居の立地・単位"),
          s34("93.p.2", "ユニット数と定員"),
          s34("93.p.3", "居室・共用設備の基準"),
        ],
      },
    ],
  },
  "community-specific-facility": {
    serviceId: "community-specific-facility",
    heading: s34EqHeading,
    intro: s34EqIntro,
    topics: [
      {
        id: "national-community-specific-eq",
        title: "建物構造・一時介護室・共用設備",
        readerSummary: "耐火・準耐火建築物要件に加え、一時介護室・浴室・便所・食堂・機能訓練室等の設備基準。",
        basis: [
          s34("112.p.1", "耐火・準耐火建築物"),
          s34("112.p.3", "一時介護室等の設備"),
        ],
      },
    ],
  },
  "community-elderly-facility": {
    serviceId: "community-elderly-facility",
    heading: s34EqHeading,
    intro: s34EqIntro,
    topics: [
      {
        id: "national-community-elderly-eq",
        title: "居室・医務室・食堂・機能訓練室等の設備",
        readerSummary: "居室・静養室・浴室・洗面設備・便所・医務室・食堂・機能訓練室等の基準。",
        basis: [
          s34("132.p.1", "設けるべき設備（居室・医務室等）"),
          s34("132.p.2", "設備の基準"),
        ],
      },
    ],
  },
  "nursing-small-scale-multifunctional": {
    serviceId: "nursing-small-scale-multifunctional",
    heading: s34EqHeading,
    intro: s34EqIntro,
    topics: [
      {
        id: "national-kantaki-eq",
        title: "登録定員・利用定員及び設備・備品等",
        readerSummary: "登録定員29人以下、通い15人以下（特例18人）、宿泊9人以下と、居間・食堂・宿泊室等の設備基準。",
        basis: [
          s34("174.p.1", "登録定員及び利用定員"),
          s34("175.p.1", "居間・食堂・宿泊室等の設備"),
          s34("175.p.2", "設備の基準"),
        ],
      },
    ],
  },
  "preventive-homebath": {
    serviceId: "preventive-homebath",
    heading: s35EqHeading,
    intro: s35EqIntro,
    topics: [
      {
        id: "national-prev-homebath-eq",
        title: "専用区画・浴槽等の設備及び備品等",
        readerSummary: "事業の運営に必要な広さの専用区画と、入浴介護に必要な浴槽等の設備・備品。",
        basis: [
          s35("49.p.1", "専用区画と設備・備品"),
          s35("49.p.2", "訪問入浴介護との共用"),
        ],
      },
    ],
  },
  "preventive-homenursing": {
    serviceId: "preventive-homenursing",
    heading: s35EqHeading,
    intro: s35EqIntro,
    topics: [
      {
        id: "national-prev-homenursing-eq",
        title: "専用事務室・必要な設備及び備品等",
        readerSummary: "ステーションの専用事務室と、医療機関の専用区画・必要な設備・備品。",
        basis: [
          s35("65.p.1", "ステーションの設備"),
          s35("65.p.2", "医療機関の設備"),
          s35("65.p.3", "訪問看護との共用"),
        ],
      },
    ],
  },
  "preventive-homerehab": {
    serviceId: "preventive-homerehab",
    heading: s35EqHeading,
    intro: s35EqIntro,
    topics: [
      {
        id: "national-prev-homerehab-eq",
        title: "専用区画・必要な設備及び備品等",
        readerSummary: "病院・診療所・老健・介護医療院における専用区画と必要な設備・備品。",
        basis: [
          s35("80.p.1", "専用区画と設備・備品"),
          s35("80.p.2", "訪問リハビリテーションとの共用"),
        ],
      },
    ],
  },
  "preventive-homecaremanagement": {
    serviceId: "preventive-homecaremanagement",
    heading: s35EqHeading,
    intro: s35EqIntro,
    topics: [
      {
        id: "national-prev-hcm-eq",
        title: "病院・診療所・薬局の設備及び備品等",
        readerSummary: "事業の運営に必要な広さを有し、必要な設備・備品を備えること。",
        basis: [
          s35("89.p.1", "必要な広さと設備・備品"),
          s35("89.p.2", "居宅療養管理指導との共用"),
        ],
      },
    ],
  },
  "preventive-dayrehab": {
    serviceId: "preventive-dayrehab",
    heading: s35EqHeading,
    intro: s35EqIntro,
    topics: [
      {
        id: "national-prev-dayrehab-eq",
        title: "専用部屋等・消火設備・必要な機械器具",
        readerSummary: "利用者1人当たり3㎡以上の専用部屋等に加え、消火設備・必要な機械器具を規定。",
        basis: [
          s35("118.p.1", "専用部屋等（3㎡以上）"),
          s35("118.p.2", "消火設備・必要な機械器具"),
          s35("118.p.3", "通所リハビリテーションとの共用"),
        ],
      },
    ],
  },
  "preventive-shortstay-life": {
    serviceId: "preventive-shortstay-life",
    heading: s35EqHeading,
    intro: s35EqIntro,
    topics: [
      {
        id: "national-prev-shortstay-life-eq",
        title: "利用定員・建物構造・居室等の設備基準",
        readerSummary: "利用定員20人以上（特例あり）、耐火・準耐火建築物要件および居室・食堂・浴室等の設備基準。",
        basis: [
          s35("131.p.1", "利用定員20人以上"),
          s35("132.p.1", "耐火・準耐火建築物"),
          s35("132.p.3", "設けるべき設備"),
        ],
      },
    ],
  },
  "preventive-shortstay-medical": {
    serviceId: "preventive-shortstay-medical",
    heading: s35EqHeading,
    intro: s35EqIntro,
    topics: [
      {
        id: "national-prev-shortstay-med-eq",
        title: "施設類型ごとの設備基準・消火設備",
        readerSummary: "老健・療養病床病院等・診療所・介護医療院の区分ごとの設備基準と消火設備。",
        basis: [
          s35("188.p.1", "施設類型ごとの設備基準"),
          s35("188.p.2", "消火設備等"),
          s35("188.p.3", "短期入所療養介護との共用"),
        ],
      },
    ],
  },
  "preventive-specific-facility": {
    serviceId: "preventive-specific-facility",
    heading: s35EqHeading,
    intro: s35EqIntro,
    topics: [
      {
        id: "national-prev-specific-eq",
        title: "建物構造・一時介護室・共用設備",
        readerSummary: "耐火・準耐火建築物要件に加え、一時介護室・浴室・便所・食堂・機能訓練室等の設備基準。",
        basis: [
          s35("233.p.1", "耐火・準耐火建築物"),
          s35("233.p.3", "一時介護室等の設備"),
        ],
      },
    ],
  },
  "preventive-welfare-equipment-rental": {
    serviceId: "preventive-welfare-equipment-rental",
    heading: s35EqHeading,
    intro: s35EqIntro,
    topics: [
      {
        id: "national-prev-rental-eq",
        title: "保管・消毒設備及び運営に必要な区画等",
        readerSummary: "福祉用具の保管・消毒に必要な設備・器材および運営に必要な広さの区画。",
        basis: [
          s35("268.p.1", "保管・消毒設備と区画"),
          s35("268.p.2", "保管・消毒設備の基準"),
          s35("268.p.3", "福祉用具貸与との共用"),
        ],
      },
    ],
  },
  "specific-preventive-welfare-equipment-sale": {
    serviceId: "specific-preventive-welfare-equipment-sale",
    heading: s35EqHeading,
    intro: s35EqIntro,
    topics: [
      {
        id: "national-prev-sale-eq",
        title: "区画・設備及び備品等",
        readerSummary: "事業の運営に必要な広さの区画と必要な設備・備品。",
        basis: [
          s35("284.p.1", "必要な広さの区画と設備・備品"),
          s35("284.p.2", "特定福祉用具販売との共用"),
        ],
      },
    ],
  },
  "preventive-dementia-dayservice": {
    serviceId: "preventive-dementia-dayservice",
    heading: s36EqHeading,
    intro: s36EqIntro,
    topics: [
      {
        id: "national-prev-dementia-day-eq",
        title: "設備及び備品等・利用定員（単独型・併設型／共用型）",
        readerSummary: "単独型・併設型は食堂・機能訓練室（3㎡以上）等、共用型は利用定員等（第9条）を規定。",
        basis: [
          s36("7.p.1", "単独型・併設型の設備"),
          s36("7.p.2", "食堂・機能訓練室の面積基準"),
          s36("9.p.1", "共用型の利用定員等"),
        ],
      },
    ],
  },
  "preventive-small-scale-multifunctional": {
    serviceId: "preventive-small-scale-multifunctional",
    heading: s36EqHeading,
    intro: s36EqIntro,
    topics: [
      {
        id: "national-prev-small-scale-eq",
        title: "登録定員・利用定員及び設備・備品等",
        readerSummary: "登録定員29人以下、通い15人以下（特例18人）、宿泊9人以下と、居間・食堂・宿泊室等の設備基準。",
        basis: [
          s36("47.p.1", "登録定員及び利用定員"),
          s36("48.p.1", "居間・食堂・宿泊室等の設備"),
          s36("48.p.2", "設備の基準"),
        ],
      },
    ],
  },
  "preventive-dementia-group-home": {
    serviceId: "preventive-dementia-group-home",
    heading: s36EqHeading,
    intro: s36EqIntro,
    topics: [
      {
        id: "national-prev-group-home-eq",
        title: "共同生活住居の数・居室・共用設備",
        readerSummary: "共同生活住居（ユニット数1〜3、各ユニット定員5〜9人）と居室・居間・食堂・台所・浴室等の基準。",
        basis: [
          s36("73.p.1", "共同生活住居の立地・単位"),
          s36("73.p.2", "ユニット数と定員"),
          s36("73.p.3", "居室・共用設備の基準"),
        ],
      },
    ],
  },
  "care-management": {
    serviceId: "care-management",
    heading: "国の設備・備品基準（厚生省令第38号）を読む",
    intro: "指定居宅介護支援等基準（厚生省令第38号）における事業所区画・設備・備品の規定を掲載しています。",
    topics: [
      {
        id: "national-care-management-eq",
        title: "専用の区画及び設備・備品等",
        readerSummary: "相談・会議等に必要な広さの専用区画と、業務に必要な設備・備品の確保。",
        basis: [s38("20.p.1", "設備及び備品等")],
      },
    ],
  },
  "preventive-support": {
    serviceId: "preventive-support",
    heading: "国の設備・備品基準（厚生労働省令第37号）を読む",
    intro: "指定介護予防支援等基準（厚生労働省令第37号）における事業所区画・設備・備品の規定を掲載しています。",
    topics: [
      {
        id: "national-preventive-support-eq",
        title: "専用の区画及び設備・備品等",
        readerSummary: "相談・会議等に必要な広さの専用区画と、業務に必要な設備・備品の確保。",
        basis: [sps("19.p.1", "設備及び備品等")],
      },
    ],
  },
  "elderly-welfare-facility": {
    serviceId: "elderly-welfare-facility",
    heading: "国の設備基準（厚生省令第39号）を読む",
    intro: facilityEqIntro,
    topics: [
      {
        id: "national-tokuyo-eq",
        title: "居室・医務室・食堂・機能訓練室等の設備",
        readerSummary: "特別養護老人ホームに設けるべき居室・静養室・浴室・医務室・食堂・機能訓練室等の基準。",
        basis: [
          s39("3.p.1", "設けるべき設備"),
          s39("3.p.2", "設備の基準"),
        ],
      },
    ],
  },
  "elderly-health-facility": {
    serviceId: "elderly-health-facility",
    heading: "国の施設・構造設備基準（厚生省令第40号）を読む",
    intro: facilityEqIntro,
    topics: [
      {
        id: "national-roken-eq",
        title: "療養室・診察室・機能訓練室等と構造設備基準",
        readerSummary: "介護老人保健施設が有すべき施設（療養室・診察室・機能訓練室・談話室・食堂・浴室等）と構造設備の基準。",
        basis: [
          s40("3.p.1", "有すべき施設"),
          s40("3.p.2", "施設の基準"),
          s40("4.p.1", "構造設備の基準"),
          s40("4.p.2", "構造設備の詳細要件"),
        ],
      },
    ],
  },
  "care-medical-institution": {
    serviceId: "care-medical-institution",
    heading: "国の施設・構造設備基準（平成30年第5号）を読む",
    intro: facilityEqIntro,
    topics: [
      {
        id: "national-kaigoiryoin-eq",
        title: "療養室・診察室・機能訓練室等と構造設備基準",
        readerSummary: "介護医療院が有すべき施設（療養室・診察室・処置室・機能訓練室・談話室・食堂・浴室等）と構造設備の基準。",
        basis: [
          smf("5.p.1", "有すべき施設"),
          smf("5.p.2", "施設の基準"),
          smf("6.p.1", "構造設備の基準"),
          smf("6.p.2", "構造設備の詳細要件"),
        ],
      },
    ],
  },
};

export const nonOrdinance37OperationsConfigs: Record<string, Tier1StaffingConfig> = {
  "community-dayservice": {
    serviceId: "community-dayservice",
    heading: s34OpHeading,
    intro: s34OpIntro,
    topics: [
      {
        id: "national-community-dayservice-op-plan",
        title: "具体的取扱方針と通所介護計画の作成",
        readerSummary: "地域密着型通所介護計画・療養通所介護計画の作成・説明・交付と緊急時対応医療機関（第40条の13等）。",
        basis: [
          s34("26.p.1", "具体的取扱方針"),
          s34("27.p.1", "地域密着型通所介護計画の作成"),
          s34("40-9.p.1", "療養通所介護計画の作成"),
          s34("40-13.p.1", "療養通所介護の緊急時対応医療機関"),
        ],
      },
      {
        id: "national-community-dayservice-op-rules",
        title: "運営規程・勤務体制・衛生管理・記録の整備",
        readerSummary: "運営規程、勤務体制・研修、定員遵守、衛生管理、記録の2年間保存、準用規定。",
        basis: [
          s34("29.p.1", "運営規程"),
          s34("30.p.1", "勤務体制の確保等"),
          s34("31.p.1", "定員の遵守"),
          s34("33.p.1", "衛生管理等"),
          s34("36.p.2", "記録の整備・保存"),
          s34("37.p.1", "準用規定"),
        ],
      },
    ],
  },
  "regular-round": {
    serviceId: "regular-round",
    heading: s34OpHeading,
    intro: s34OpIntro,
    topics: [
      {
        id: "national-regular-round-op-plan",
        title: "主治医との関係と計画書等の作成",
        readerSummary: "具体的取扱方針、主治医への計画書・報告書提出と文書指示、計画作成責任者による計画作成。",
        basis: [
          s34("3-22.p.1", "具体的取扱方針"),
          s34("3-23.p.1", "主治の医師との関係"),
          s34("3-24.p.1", "計画等の作成"),
        ],
      },
      {
        id: "national-regular-round-op-rules",
        title: "運営規程・勤務体制・BCP・衛生管理・記録の整備",
        readerSummary: "運営規程、勤務体制・研修、業務継続計画（BCP）、衛生管理・感染症対策、記録の2年間保存。",
        basis: [
          s34("3-29.p.1", "運営規程"),
          s34("3-30.p.1", "勤務体制の確保等"),
          s34("3-30-2.p.1", "業務継続計画（BCP）"),
          s34("3-31.p.3", "感染症予防・まん延防止"),
          s34("3-40.p.2", "記録の整備・保存"),
        ],
      },
    ],
  },
  "night-homevisit": {
    serviceId: "night-homevisit",
    heading: s34OpHeading,
    intro: s34OpIntro,
    topics: [
      {
        id: "national-night-homevisit-op-plan",
        title: "具体的取扱方針と夜間対応型訪問介護計画",
        readerSummary: "具体的取扱方針と、オペレーションセンター従業者による夜間対応型訪問介護計画の作成。",
        basis: [
          s34("10.p.1", "具体的取扱方針"),
          s34("11.p.1", "夜間対応型訪問介護計画の作成"),
        ],
      },
      {
        id: "national-night-homevisit-op-rules",
        title: "運営規程・勤務体制・記録の整備・準用",
        readerSummary: "運営規程、勤務体制・研修、記録の2年間保存、BCP・衛生管理等の準用規定。",
        basis: [
          s34("14.p.1", "運営規程"),
          s34("15.p.1", "勤務体制の確保等"),
          s34("17.p.2", "記録の整備・保存"),
          s34("18.p.1", "準用規定"),
        ],
      },
    ],
  },
  "dementia-dayservice": {
    serviceId: "dementia-dayservice",
    heading: s34OpHeading,
    intro: s34OpIntro,
    topics: [
      {
        id: "national-dementia-dayservice-op-plan",
        title: "具体的取扱方針と認知症対応型通所介護計画",
        readerSummary: "具体的取扱方針と、管理者による認知症対応型通所介護計画の作成。",
        basis: [
          s34("51.p.1", "具体的取扱方針"),
          s34("52.p.1", "認知症対応型通所介護計画の作成"),
        ],
      },
      {
        id: "national-dementia-dayservice-op-rules",
        title: "運営規程・記録の整備・準用",
        readerSummary: "運営規程、記録の2年間保存、勤務体制・定員遵守・衛生管理等の準用規定。",
        basis: [
          s34("54.p.1", "運営規程"),
          s34("60.p.2", "記録の整備・保存"),
          s34("61.p.1", "準用規定"),
        ],
      },
    ],
  },
  "small-scale-multifunctional": {
    serviceId: "small-scale-multifunctional",
    heading: s34OpHeading,
    intro: s34OpIntro,
    topics: [
      {
        id: "national-small-scale-op-plan",
        title: "具体的取扱方針・居宅サービス計画及び小規模多機能計画",
        readerSummary: "具体的取扱方針、介護支援専門員による居宅サービス計画・小規模多機能型居宅介護計画の作成。",
        basis: [
          s34("73.p.1", "具体的取扱方針"),
          s34("74.p.1", "居宅サービス計画の作成"),
          s34("77.p.1", "小規模多機能型居宅介護計画の作成"),
        ],
      },
      {
        id: "national-small-scale-op-rules",
        title: "運営規程・定員遵守・協力医療機関・安全委員会・記録整備",
        readerSummary: "運営規程、定員遵守、協力医療機関、安全・質確保・負担軽減委員会、記録の2年間保存、準用規定。",
        basis: [
          s34("81.p.1", "運営規程"),
          s34("82.p.1", "定員の遵守"),
          s34("83.p.1", "協力医療機関等"),
          s34("86-2.p.1", "安全・質確保・負担軽減委員会"),
          s34("87.p.2", "記録の整備・保存"),
          s34("88.p.1", "準用規定"),
        ],
      },
    ],
  },
  "dementia-group-home": {
    serviceId: "dementia-group-home",
    heading: s34OpHeading,
    intro: s34OpIntro,
    topics: [
      {
        id: "national-group-home-op-plan",
        title: "取扱方針と認知症対応型共同生活介護計画",
        readerSummary: "身体的拘束等の禁止・外部評価等を含む取扱方針と、計画作成担当者による計画作成。",
        basis: [
          s34("97.p.1", "取扱方針"),
          s34("98.p.1", "認知症対応型共同生活介護計画の作成"),
        ],
      },
      {
        id: "national-group-home-op-rules",
        title: "運営規程・勤務体制・定員遵守・協力医療機関・記録整備",
        readerSummary: "運営規程、勤務体制・研修、定員遵守、協力医療機関等、記録の2年間保存、準用規定。",
        basis: [
          s34("102.p.1", "運営規程"),
          s34("103.p.1", "勤務体制の確保等"),
          s34("104.p.1", "定員の遵守"),
          s34("105.p.1", "協力医療機関等"),
          s34("107.p.2", "記録の整備・保存"),
          s34("108.p.1", "準用規定"),
        ],
      },
    ],
  },
  "community-specific-facility": {
    serviceId: "community-specific-facility",
    heading: s34OpHeading,
    intro: s34OpIntro,
    topics: [
      {
        id: "national-community-specific-op-plan",
        title: "取扱方針と地域密着型特定施設サービス計画",
        readerSummary: "取扱方針および計画作成担当者による地域密着型特定施設サービス計画の作成。",
        basis: [
          s34("118.p.1", "取扱方針"),
          s34("119.p.1", "地域密着型特定施設サービス計画の作成"),
        ],
      },
      {
        id: "national-community-specific-op-rules",
        title: "運営規程・勤務体制・協力医療機関・記録整備",
        readerSummary: "運営規程、勤務体制の確保、協力医療機関等との連携、記録の2年間保存、準用規定。",
        basis: [
          s34("125.p.1", "運営規程"),
          s34("126.p.1", "勤務体制の確保等"),
          s34("127.p.1", "協力医療機関等"),
          s34("128.p.2", "記録の整備・保存"),
          s34("129.p.1", "準用規定"),
        ],
      },
    ],
  },
  "community-elderly-facility": {
    serviceId: "community-elderly-facility",
    heading: s34OpHeading,
    intro: s34OpIntro,
    topics: [
      {
        id: "national-community-elderly-op-plan",
        title: "取扱方針と地域密着型施設サービス計画",
        readerSummary: "取扱方針および計画担当介護支援専門員による地域密着型施設サービス計画の作成。",
        basis: [
          s34("137.p.1", "取扱方針"),
          s34("138.p.1", "地域密着型施設サービス計画の作成"),
        ],
      },
      {
        id: "national-community-elderly-op-rules",
        title: "運営規程・勤務体制・衛生管理・協力医療機関・記録整備",
        readerSummary: "運営規程、勤務体制、定員遵守、衛生管理、協力医療機関等、記録の2年間保存、準用規定。",
        basis: [
          s34("148.p.1", "運営規程"),
          s34("149.p.1", "勤務体制の確保等"),
          s34("150.p.1", "定員の遵守"),
          s34("151.p.1", "衛生管理等"),
          s34("152.p.1", "協力医療機関等"),
          s34("156.p.2", "記録の整備・保存"),
          s34("157.p.1", "準用規定"),
        ],
      },
    ],
  },
  "nursing-small-scale-multifunctional": {
    serviceId: "nursing-small-scale-multifunctional",
    heading: s34OpHeading,
    intro: s34OpIntro,
    topics: [
      {
        id: "national-kantaki-op-plan",
        title: "具体的取扱方針・主治医との関係・計画及び報告書",
        readerSummary: "具体的取扱方針、主治医の指示・報告書提出、看護小規模多機能型居宅介護計画・報告書の作成。",
        basis: [
          s34("177.p.1", "具体的取扱方針"),
          s34("178.p.1", "主治の医師との関係"),
          s34("179.p.1", "計画及び報告書の作成"),
        ],
      },
      {
        id: "national-kantaki-op-rules",
        title: "記録の整備・準用（運営規程・勤務体制・BCP等）",
        readerSummary: "記録の2年間保存と、小規模多機能・定期巡回等の規定を準用する運営規程・BCP等。",
        basis: [
          s34("181.p.2", "記録の整備・保存"),
          s34("182.p.1", "準用規定"),
        ],
      },
    ],
  },
  "preventive-homebath": {
    serviceId: "preventive-homebath",
    heading: s35OpHeading,
    intro: s35OpIntro,
    topics: [
      {
        id: "national-prev-homebath-op-rules",
        title: "運営規程・勤務体制・BCP・衛生管理・記録整備",
        readerSummary: "運営規程、勤務体制・研修、業務継続計画（BCP）、衛生管理、記録の2年間保存。",
        basis: [
          s35("53.p.1", "運営規程"),
          s35("53-2.p.1", "勤務体制の確保等"),
          s35("53-2-2.p.1", "業務継続計画（BCP）"),
          s35("53-3.p.1", "衛生管理等"),
          s35("54.p.2", "記録の整備・保存"),
        ],
      },
      {
        id: "national-prev-homebath-op-method",
        title: "介護予防訪問入浴介護の具体的取扱方針",
        readerSummary: "介護予防の効果的な支援のための具体的取扱方針。",
        basis: [s35("57.p.1", "具体的取扱方針")],
      },
    ],
  },
  "preventive-homenursing": {
    serviceId: "preventive-homenursing",
    heading: s35OpHeading,
    intro: s35OpIntro,
    topics: [
      {
        id: "national-prev-homenursing-op-method",
        title: "具体的取扱方針・主治医との関係",
        readerSummary: "介護予防訪問看護の具体的取扱方針、主治医の文書指示・計画書及び報告書の提出。",
        basis: [
          s35("76.p.1", "具体的取扱方針"),
          s35("77.p.1", "主治の医師との関係"),
          s35("77.p.2", "文書による指示"),
        ],
      },
      {
        id: "national-prev-homenursing-op-rules",
        title: "運営規程・勤務体制・記録の整備・準用",
        readerSummary: "運営規程、勤務体制、記録の2年間保存、BCP・衛生管理等の準用規定。",
        basis: [
          s35("72.p.1", "運営規程"),
          s35("72-2.p.1", "勤務体制の確保等"),
          s35("73.p.2", "記録の整備・保存"),
          s35("74.p.1", "準用規定"),
        ],
      },
    ],
  },
  "preventive-homerehab": {
    serviceId: "preventive-homerehab",
    heading: s35OpHeading,
    intro: s35OpIntro,
    topics: [
      {
        id: "national-prev-homerehab-op-rules",
        title: "運営規程・記録の整備・準用・具体的取扱方針",
        readerSummary: "運営規程、記録の2年間保存、準用規定、効果的な支援のための具体的取扱方針。",
        basis: [
          s35("82.p.1", "運営規程"),
          s35("83.p.2", "記録の整備・保存"),
          s35("84.p.1", "準用規定"),
          s35("86.p.1", "具体的取扱方針"),
        ],
      },
    ],
  },
  "preventive-homecaremanagement": {
    serviceId: "preventive-homecaremanagement",
    heading: s35OpHeading,
    intro: s35OpIntro,
    topics: [
      {
        id: "national-prev-hcm-op-rules",
        title: "運営規程・記録の整備・準用・具体的取扱方針",
        readerSummary: "運営規程、記録の2年間保存、準用規定、職種別の具体的取扱方針。",
        basis: [
          s35("91.p.1", "運営規程"),
          s35("92.p.2", "記録の整備・保存"),
          s35("93.p.1", "準用規定"),
          s35("95.p.1", "具体的取扱方針（医師・歯科医師）"),
        ],
      },
    ],
  },
  "preventive-dayrehab": {
    serviceId: "preventive-dayrehab",
    heading: s35OpHeading,
    intro: s35OpIntro,
    topics: [
      {
        id: "national-prev-dayrehab-op-rules",
        title: "運営規程・勤務体制・定員遵守・衛生管理・記録整備",
        readerSummary: "運営規程、勤務体制、定員遵守、衛生管理、記録の2年間保存、準用規定、具体的取扱方針。",
        basis: [
          s35("120.p.1", "運営規程"),
          s35("120-2.p.1", "勤務体制の確保等"),
          s35("120-3.p.1", "定員の遵守"),
          s35("121.p.1", "衛生管理等"),
          s35("122.p.2", "記録の整備・保存"),
          s35("125.p.1", "具体的取扱方針"),
        ],
      },
    ],
  },
  "preventive-shortstay-life": {
    serviceId: "preventive-shortstay-life",
    heading: s35OpHeading,
    intro: s35OpIntro,
    topics: [
      {
        id: "national-prev-shortstay-life-op-rules",
        title: "運営規程・定員遵守・安全委員会・記録整備・取扱方針",
        readerSummary: "運営規程、定員遵守、安全・質確保・負担軽減委員会、記録の2年間保存、準用規定、具体的取扱方針。",
        basis: [
          s35("138.p.1", "運営規程"),
          s35("139.p.1", "定員の遵守"),
          s35("140-2.p.1", "安全・質確保・負担軽減委員会"),
          s35("141.p.2", "記録の整備・保存"),
          s35("142.p.1", "準用規定"),
          s35("144.p.1", "具体的取扱方針"),
        ],
      },
    ],
  },
  "preventive-shortstay-medical": {
    serviceId: "preventive-shortstay-medical",
    heading: s35OpHeading,
    intro: s35OpIntro,
    topics: [
      {
        id: "national-prev-shortstay-med-op-rules",
        title: "運営規程・定員遵守・記録整備・準用・取扱方針",
        readerSummary: "運営規程、定員遵守、記録の2年間保存、準用規定、具体的取扱方針。",
        basis: [
          s35("192.p.1", "運営規程"),
          s35("193.p.1", "定員の遵守"),
          s35("194.p.2", "記録の整備・保存"),
          s35("195.p.1", "準用規定"),
          s35("197.p.1", "具体的取扱方針"),
        ],
      },
    ],
  },
  "preventive-specific-facility": {
    serviceId: "preventive-specific-facility",
    heading: s35OpHeading,
    intro: s35OpIntro,
    topics: [
      {
        id: "national-prev-specific-op-rules",
        title: "運営規程・勤務体制・協力医療機関・記録整備・取扱方針",
        readerSummary: "運営規程、勤務体制、協力医療機関等、記録の2年間保存、準用規定、具体的取扱方針。",
        basis: [
          s35("240.p.1", "運営規程"),
          s35("241.p.1", "勤務体制の確保等"),
          s35("242.p.1", "協力医療機関等"),
          s35("244.p.2", "記録の整備・保存"),
          s35("245.p.1", "準用規定"),
          s35("247.p.1", "具体的取扱方針"),
        ],
      },
    ],
  },
  "preventive-welfare-equipment-rental": {
    serviceId: "preventive-welfare-equipment-rental",
    heading: s35OpHeading,
    intro: s35OpIntro,
    topics: [
      {
        id: "national-prev-rental-op-rules",
        title: "運営規程・研修・衛生管理・記録整備・貸与計画",
        readerSummary: "運営規程、研修機会の確保、回収用具の消毒・衛生管理、記録の2年間保存、介護予防福祉用具貸与計画の作成。",
        basis: [
          s35("270.p.1", "運営規程"),
          s35("271.p.1", "研修機会の確保"),
          s35("273.p.2", "回収用具の消毒"),
          s35("275.p.2", "記録の整備・保存"),
          s35("278-2.p.1", "介護予防福祉用具貸与計画の作成"),
        ],
      },
    ],
  },
  "specific-preventive-welfare-equipment-sale": {
    serviceId: "specific-preventive-welfare-equipment-sale",
    heading: s35OpHeading,
    intro: s35OpIntro,
    topics: [
      {
        id: "national-prev-sale-op-rules",
        title: "記録の整備・準用・具体的取扱方針・販売計画",
        readerSummary: "記録の2年間保存、運営規程・BCP等の準用規定、具体的取扱方針、特定介護予防福祉用具販売計画の作成。",
        basis: [
          s35("288.p.2", "記録の整備・保存"),
          s35("289.p.1", "準用規定"),
          s35("291.p.1", "具体的取扱方針"),
          s35("292.p.1", "特定介護予防福祉用具販売計画の作成"),
        ],
      },
    ],
  },
  "preventive-dementia-dayservice": {
    serviceId: "preventive-dementia-dayservice",
    heading: s36OpHeading,
    intro: s36OpIntro,
    topics: [
      {
        id: "national-prev-dementia-day-op-rules",
        title: "運営規程・勤務体制・BCP・衛生管理・記録整備・取扱方針",
        readerSummary: "運営規程、勤務体制、BCP、定員遵守、衛生管理、記録の2年間保存、具体的取扱方針。",
        basis: [
          s36("27.p.1", "運営規程"),
          s36("28.p.1", "勤務体制の確保等"),
          s36("28-2.p.1", "業務継続計画（BCP）"),
          s36("29.p.1", "定員の遵守"),
          s36("31.p.1", "衛生管理等"),
          s36("40.p.2", "記録の整備・保存"),
          s36("42.p.1", "具体的取扱方針"),
        ],
      },
    ],
  },
  "preventive-small-scale-multifunctional": {
    serviceId: "preventive-small-scale-multifunctional",
    heading: s36OpHeading,
    intro: s36OpIntro,
    topics: [
      {
        id: "national-prev-small-scale-op-rules",
        title: "運営規程・定員遵守・協力医療機関・安全委員会・記録整備",
        readerSummary: "運営規程、定員遵守、協力医療機関、安全・質確保・負担軽減委員会、記録の2年間保存、具体的取扱方針。",
        basis: [
          s36("57.p.1", "運営規程"),
          s36("58.p.1", "定員の遵守"),
          s36("59.p.1", "協力医療機関等"),
          s36("62-2.p.1", "安全・質確保・負担軽減委員会"),
          s36("63.p.2", "記録の整備・保存"),
          s36("66.p.1", "具体的取扱方針"),
        ],
      },
    ],
  },
  "preventive-dementia-group-home": {
    serviceId: "preventive-dementia-group-home",
    heading: s36OpHeading,
    intro: s36OpIntro,
    topics: [
      {
        id: "national-prev-group-home-op-rules",
        title: "運営規程・勤務体制・定員遵守・協力医療機関・記録整備",
        readerSummary: "運営規程、勤務体制、定員遵守、協力医療機関、記録の2年間保存、準用規定、具体的取扱方針。",
        basis: [
          s36("79.p.1", "運営規程"),
          s36("80.p.1", "勤務体制の確保等"),
          s36("81.p.1", "定員の遵守"),
          s36("82.p.1", "協力医療機関等"),
          s36("84.p.2", "記録の整備・保存"),
          s36("87.p.1", "具体的取扱方針"),
        ],
      },
    ],
  },
  "care-management": {
    serviceId: "care-management",
    heading: "国の運営基準（厚生省令第38号）を項目別に読む",
    intro: "指定居宅介護支援等基準（厚生省令第38号）の具体的取扱方針・管理者責務・運営規程・BCP・記録整備を掲載しています。",
    topics: [
      {
        id: "national-care-management-op-plan",
        title: "具体的取扱方針と管理者の責務",
        readerSummary: "アセスメント・サービス担当者会議・モニタリング等を含む具体的取扱方針と管理者の責務。",
        basis: [
          s38("13.p.1", "指定居宅介護支援の具体的取扱方針"),
          s38("17.p.1", "管理者の責務"),
        ],
      },
      {
        id: "national-care-management-op-rules",
        title: "運営規程・勤務体制・BCP・感染症対策・記録整備",
        readerSummary: "運営規程、勤務体制、業務継続計画（BCP）、感染症予防・まん延防止措置、記録の2年間保存。",
        basis: [
          s38("18.p.1", "運営規程"),
          s38("19.p.1", "勤務体制の確保"),
          s38("19-2.p.1", "業務継続計画（BCP）"),
          s38("21-2.p.1", "感染症予防・まん延防止措置"),
          s38("29.p.2", "記録の整備・保存"),
        ],
      },
    ],
  },
  "preventive-support": {
    serviceId: "preventive-support",
    heading: "国の運営基準（厚生労働省令第37号）を項目別に読む",
    intro: "指定介護予防支援等基準（厚生労働省令第37号）の業務委託・運営規程・BCP・具体的取扱方針・記録整備を掲載しています。",
    topics: [
      {
        id: "national-preventive-support-op-plan",
        title: "業務委託・管理者責務・具体的取扱方針",
        readerSummary: "指定介護予防支援の業務委託、管理者の責務、アセスメント・計画作成等の具体的取扱方針。",
        basis: [
          sps("12.p.1", "業務の委託"),
          sps("16.p.1", "管理者の責務"),
          sps("30.p.1", "具体的取扱方針"),
        ],
      },
      {
        id: "national-preventive-support-op-rules",
        title: "運営規程・勤務体制・BCP・感染症対策・記録整備",
        readerSummary: "運営規程、勤務体制、業務継続計画（BCP）、感染症予防・まん延防止措置、記録の2年間保存。",
        basis: [
          sps("17.p.1", "運営規程"),
          sps("18.p.1", "勤務体制の確保"),
          sps("18-2.p.1", "業務継続計画（BCP）"),
          sps("20-2.p.1", "感染症予防・まん延防止措置"),
          sps("28.p.2", "記録の整備・保存"),
        ],
      },
    ],
  },
  "elderly-welfare-facility": {
    serviceId: "elderly-welfare-facility",
    heading: "国の運営基準（厚生省令第39号）を項目別に読む",
    intro: facilityOpIntro,
    topics: [
      {
        id: "national-tokuyo-op-plan",
        title: "取扱方針と施設サービス計画の作成",
        readerSummary: "指定介護福祉施設サービスの取扱方針および計画担当介護支援専門員による施設サービス計画の作成。",
        basis: [
          s39("11.p.1", "取扱方針"),
          s39("12.p.1", "施設サービス計画の作成"),
        ],
      },
      {
        id: "national-tokuyo-op-rules",
        title: "運営規程・勤務体制・BCP・衛生管理・協力医療機関・記録整備",
        readerSummary: "運営規程、勤務体制、BCP、定員遵守、衛生管理、協力医療機関等、安全委員会、記録の2年間保存。",
        basis: [
          s39("23.p.1", "運営規程"),
          s39("24.p.1", "勤務体制の確保等"),
          s39("24-2.p.1", "業務継続計画（BCP）"),
          s39("25.p.1", "定員の遵守"),
          s39("27.p.1", "衛生管理等"),
          s39("28.p.1", "協力医療機関等"),
          s39("35-3.p.1", "安全・質確保・負担軽減委員会"),
          s39("37.p.2", "記録の整備・保存"),
        ],
      },
    ],
  },
  "elderly-health-facility": {
    serviceId: "elderly-health-facility",
    heading: "国の運営基準（厚生省令第40号）を項目別に読む",
    intro: facilityOpIntro,
    topics: [
      {
        id: "national-roken-op-plan",
        title: "取扱方針と施設サービス計画の作成",
        readerSummary: "介護保健施設サービスの取扱方針および計画担当介護支援専門員による施設サービス計画の作成。",
        basis: [
          s40("13.p.1", "取扱方針"),
          s40("14.p.1", "施設サービス計画の作成"),
        ],
      },
      {
        id: "national-roken-op-rules",
        title: "運営規程・勤務体制・BCP・衛生管理・協力医療機関・記録整備",
        readerSummary: "運営規程、勤務体制、BCP、定員遵守、衛生管理、協力医療機関等、安全委員会、記録の2年間保存。",
        basis: [
          s40("25.p.1", "運営規程"),
          s40("26.p.1", "勤務体制の確保等"),
          s40("26-2.p.1", "業務継続計画（BCP）"),
          s40("27.p.1", "定員の遵守"),
          s40("29.p.1", "衛生管理等"),
          s40("30.p.1", "協力医療機関等"),
          s40("36-3.p.1", "安全・質確保・負担軽減委員会"),
          s40("38.p.2", "記録の整備・保存"),
        ],
      },
    ],
  },
  "care-medical-institution": {
    serviceId: "care-medical-institution",
    heading: "国の運営基準（平成30年第5号）を項目別に読む",
    intro: facilityOpIntro,
    topics: [
      {
        id: "national-kaigoiryoin-op-plan",
        title: "取扱方針と施設サービス計画の作成",
        readerSummary: "介護医療院サービスの取扱方針および計画担当介護支援専門員による施設サービス計画の作成。",
        basis: [
          smf("16.p.1", "取扱方針"),
          smf("17.p.1", "施設サービス計画の作成"),
        ],
      },
      {
        id: "national-kaigoiryoin-op-rules",
        title: "運営規程・勤務体制・BCP・衛生管理・協力医療機関・記録整備",
        readerSummary: "運営規程、勤務体制、BCP、定員遵守、衛生管理、協力医療機関等、安全委員会、記録の2年間保存。",
        basis: [
          smf("29.p.1", "運営規程"),
          smf("30.p.1", "勤務体制の確保等"),
          smf("30-2.p.1", "業務継続計画（BCP）"),
          smf("31.p.1", "定員の遵守"),
          smf("33.p.1", "衛生管理等"),
          smf("34.p.1", "協力医療機関等"),
          smf("40-3.p.1", "安全・質確保・負担軽減委員会"),
          smf("42.p.2", "記録の整備・保存"),
        ],
      },
    ],
  },
};
