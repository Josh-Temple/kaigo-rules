import type { ReaderReference } from "./national-reader.ts";
import type { Tier1StaffingConfig } from "./tier1-national-reader.ts";

const d = (id: string, label?: string): ReaderReference => ({
  family: "delegated",
  id,
  label,
});

export const remunerationDelegatedCaution =
  "現在は厚生労働大臣が定める基準・施設基準・算定方法（別告示：告示第27号・第95号・第96号）の抜粋を掲載しています。報酬告示（単位数表）および留意事項通知の全文照合・後続改正の確認は進行中のため、算定時は最新の厚生労働省告示・通知・自治体資料と併せて確認してください。";

const defaultHeading = "国の大臣基準・施設基準・算定方法（別告示）を読む";

const introFor = (scope: string) => `${scope}${remunerationDelegatedCaution}`;

export const nonDayserviceRemunerationConfigs: Partial<Record<string, Tier1StaffingConfig>> = {
  homevisit: {
    serviceId: "homevisit",
    heading: defaultHeading,
    intro: introFor("訪問介護に適用される告示第95号（減算・加算基準）および告示第96号（施設基準）の主な規定です。"),
    topics: [
      {
        id: "national-remuneration-homevisit-notice95-deductions",
        title: "減算・同一敷地内建物等の基準（告示第95号）",
        readerSummary: "高齢者虐待防止措置未実施・業務継続計画未策定の減算基準、同一敷地内建物等の減算要件および注2の基準。",
        basis: [
          d("notice95.item.1", "訪問介護費の注2の基準（一）"),
          d("notice95.item.2", "高齢者虐待防止措置未実施減算の基準（二）"),
          d("notice95.item.2-2", "業務継続計画未策定減算の基準（二の二）"),
          d("notice95.item.3-2", "同一敷地内建物等に居住する利用者への提供基準（三の二）"),
        ],
      },
      {
        id: "national-remuneration-homevisit-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "特定事業所加算、口腔連携強化加算、認知症専門ケア加算、介護職員等処遇改善加算の要件。",
        basis: [
          d("notice95.item.3", "特定事業所加算の基準（三）"),
          d("notice95.item.3-3", "口腔連携強化加算の基準（三の三）"),
          d("notice95.item.3-4", "認知症専門ケア加算の基準（三の四）"),
          d("notice95.item.4", "介護職員等処遇改善加算の基準（四）"),
        ],
      },
      {
        id: "national-remuneration-homevisit-notice96",
        title: "施設基準（告示第96号）",
        readerSummary: "訪問介護費の注14に係る施設基準。",
        basis: [d("notice96.item.1", "訪問介護費の注14に係る施設基準（一）")],
      },
    ],
  },

  homebath: {
    serviceId: "homebath",
    heading: defaultHeading,
    intro: introFor("訪問入浴介護に適用される告示第95号（減算・加算基準）および告示第96号（施設基準）の主な規定です。"),
    topics: [
      {
        id: "national-remuneration-homebath-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "高齢者虐待防止措置未実施減算および業務継続計画未策定減算の基準。",
        basis: [
          d("notice95.item.4-4", "高齢者虐待防止措置未実施減算の基準（四の四）"),
          d("notice95.item.4-5", "業務継続計画未策定減算の基準（四の五）"),
        ],
      },
      {
        id: "national-remuneration-homebath-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "認知症専門ケア加算、サービス提供体制強化加算、介護職員等処遇改善加算（準用元を含む）の要件。",
        basis: [
          d("notice95.item.3-4", "認知症専門ケア加算の基準（三の四）"),
          d("notice95.item.5", "サービス提供体制強化加算の基準（五）"),
          d("notice95.item.6", "介護職員等処遇改善加算の基準（六）"),
          d("notice95.item.4", "介護職員等処遇改善加算の準用元基準（四）"),
        ],
      },
      {
        id: "national-remuneration-homebath-notice96",
        title: "施設基準（告示第96号）",
        readerSummary: "訪問入浴介護費の注8に係る施設基準。",
        basis: [
          d("notice96.item.2", "訪問入浴介護費の注8に係る施設基準（二）"),
          d("notice96.item.2-2", "看取り連携体制加算に係る施設基準（二の二）"),
        ],
      },
    ],
  },

  homenursing: {
    serviceId: "homenursing",
    heading: defaultHeading,
    intro: introFor("訪問看護に適用される告示第95号（減算・加算基準）および告示第96号（施設基準）の主な規定です。"),
    topics: [
      {
        id: "national-remuneration-homenursing-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "高齢者虐待防止措置未実施減算および業務継続計画未策定減算の基準。",
        basis: [
          d("notice95.item.6-2", "高齢者虐待防止措置未実施減算の基準（六の二）"),
          d("notice95.item.6-3", "業務継続計画未策定減算の基準（六の三）"),
        ],
      },
      {
        id: "national-remuneration-homenursing-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "緊急時訪問看護・専門管理・ターミナルケア・遠隔死亡診断補助・看護体制強化・口腔連携強化・サービス提供体制強化・処遇改善の各加算基準。",
        basis: [
          d("notice95.item.7", "緊急時訪問看護加算の基準（七）"),
          d("notice95.item.7-2", "専門管理加算の基準（七の二）"),
          d("notice95.item.8", "ターミナルケア加算の基準（八）"),
          d("notice95.item.8-2", "遠隔死亡診断補助加算の基準（八の二）"),
          d("notice95.item.9", "看護体制強化加算の基準（九）"),
          d("notice95.item.9-2", "口腔連携強化加算の基準（九の二）"),
          d("notice95.item.10", "サービス提供体制強化加算の基準（十）"),
          d("notice95.item.10-2", "介護職員等処遇改善加算の基準（十の二）"),
        ],
      },
      {
        id: "national-remuneration-homenursing-notice96",
        title: "施設基準（告示第96号）",
        readerSummary: "訪問看護費の注2および注10に係る施設基準。",
        basis: [
          d("notice96.item.3", "訪問看護費の注2に係る施設基準（三）"),
          d("notice96.item.4", "訪問看護費の注10に係る施設基準（四）"),
        ],
      },
    ],
  },

  homerehab: {
    serviceId: "homerehab",
    heading: defaultHeading,
    intro: introFor("訪問リハビリテーションに適用される告示第95号（減算・加算基準）および告示第96号（施設基準）の主な規定です。"),
    topics: [
      {
        id: "national-remuneration-homerehab-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "高齢者虐待防止措置未実施減算および業務継続計画未策定減算の基準。",
        basis: [
          d("notice95.item.11", "高齢者虐待防止措置未実施減算の基準（十一）"),
          d("notice95.item.11-2", "業務継続計画未策定減算の基準（十一の二）"),
        ],
      },
      {
        id: "national-remuneration-homerehab-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "リハビリテーションマネジメント・口腔連携強化・移行支援・サービス提供体制強化・処遇改善の各加算基準。",
        basis: [
          d("notice95.item.12", "リハビリテーションマネジメント加算の基準（十二）"),
          d("notice95.item.12-2", "口腔連携強化加算の基準（十二の二）"),
          d("notice95.item.13", "移行支援加算の基準（十三）"),
          d("notice95.item.14", "サービス提供体制強化加算の基準（十四）"),
          d("notice95.item.14-2", "介護職員等処遇改善加算の基準（十四の二）"),
          d("notice95.item.10-2", "介護職員等処遇改善加算の準用元基準（十の二）"),
        ],
      },
      {
        id: "national-remuneration-homerehab-notice96",
        title: "施設基準（告示第96号）",
        readerSummary: "訪問リハビリテーション費の注6に係る施設基準。",
        basis: [d("notice96.item.4-3", "訪問リハビリテーション費の注6に係る施設基準（四の三）")],
      },
    ],
  },

  homecaremanagement: {
    serviceId: "homecaremanagement",
    heading: defaultHeading,
    intro: introFor("居宅療養管理指導に適用される告示第96号（施設基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-homecaremanagement-notice96",
        title: "施設基準（告示第96号）",
        readerSummary: "居宅療養管理指導費の各注（注3〜注5・注7・注8）に係る施設基準。",
        basis: [
          d("notice96.item.4-4", "居宅療養管理指導費の注3〜注5に係る施設基準（四の四）"),
          d("notice96.item.4-5", "居宅療養管理指導費のハ(1)(2)注7に係る施設基準（四の五）"),
          d("notice96.item.4-6", "居宅療養管理指導費のハ(1)(2)注8に係る施設基準（四の六）"),
        ],
      },
    ],
  },

  dayrehab: {
    serviceId: "dayrehab",
    heading: defaultHeading,
    intro: introFor("通所リハビリテーションに適用される告示第27号（定員超過・人員欠如）および告示第95号（主な減算・加算基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-dayrehab-notice27",
        title: "定員超過・人員欠如時の算定方法（告示第27号）",
        readerSummary: "利用者の数の基準および医師・リハ専門職・看護/介護職員の員数欠如に伴う算定方法。",
        basis: [d("notice27.item.2", "利用者の数・医師等の員数基準と算定方法（二）")],
      },
      {
        id: "national-remuneration-dayrehab-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "高齢者虐待防止措置未実施減算および業務継続計画未策定減算の基準。",
        basis: [
          d("notice95.item.24-2", "高齢者虐待防止措置未実施減算の基準（二十四の二）"),
          d("notice95.item.24-3", "業務継続計画未策定減算の基準（二十四の三）"),
        ],
      },
      {
        id: "national-remuneration-dayrehab-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "リハ提供体制・リハマネジメント・認知症短期集中リハ・生活行為向上リハ・栄養/口腔・中重度ケア・移行支援・サービス提供体制強化・処遇改善の主要基準。",
        basis: [
          d("notice95.item.24-4", "リハビリテーション提供体制加算の基準（二十四の四）"),
          d("notice95.item.25", "リハビリテーションマネジメント加算の基準（二十五）"),
          d("notice95.item.27", "認知症短期集中リハビリテーション実施加算の基準（二十七）"),
          d("notice95.item.28", "生活行為向上リハビリテーション実施加算の基準（二十八）"),
          d("notice95.item.18-2", "栄養アセスメント加算の基準（十八の二）"),
          d("notice95.item.29", "栄養改善加算の基準（二十九）"),
          d("notice95.item.30", "口腔機能向上加算の基準（三十）"),
          d("notice95.item.31", "中重度者ケア体制加算の基準（三十一）"),
          d("notice95.item.33", "サービス提供体制強化加算の基準（三十三）"),
          d("notice95.item.34", "介護職員等処遇改善加算の基準（三十四）"),
          d("notice95.item.18", "若年性認知症利用者受入加算の基準（十八）"),
          d("notice95.item.24-5", "入浴介助加算の基準（二十四の五）"),
          d("notice95.item.29-2", "口腔・栄養スクリーニング加算の基準（二十九の二）"),
          d("notice95.item.32", "移行支援加算の基準（三十二）"),
        ],
      },
      {
        id: "national-remuneration-dayrehab-notice96",
        title: "主な施設基準（告示第96号）",
        readerSummary: "加算の算定に係る施設基準（告示第96号）。",
        basis: [
          d("notice96.item.7", "認知症短期集中リハビリテーション実施加算に係る施設基準（七）"),
          d("notice96.item.8", "生活行為向上リハビリテーション実施加算に係る施設基準（八）"),
        ],
      },
    ],
  },

  "shortstay-life": {
    serviceId: "shortstay-life",
    heading: defaultHeading,
    intro: introFor("短期入所生活介護に適用される告示第27号（定員超過・人員欠如）および告示第95号（主な減算・加算基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-shortstay-life-notice27",
        title: "定員超過・人員欠如時の算定方法（告示第27号）",
        readerSummary: "利用者の数の基準および介護職員等の員数欠如に伴う算定方法。",
        basis: [d("notice27.item.3", "利用者の数・介護職員等の員数基準と算定方法（三）")],
      },
      {
        id: "national-remuneration-shortstay-life-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "身体拘束廃止未実施・高齢者虐待防止措置未実施・業務継続計画未策定の各減算基準。",
        basis: [
          d("notice95.item.34-3-2", "身体拘束廃止未実施減算の基準（三十四の三の二）"),
          d("notice95.item.34-3-3", "高齢者虐待防止措置未実施減算の基準（三十四の三の三）"),
          d("notice95.item.34-3-4", "業務継続計画未策定減算の基準（三十四の三の四）"),
        ],
      },
      {
        id: "national-remuneration-shortstay-life-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "生活相談員配置等・個別機能訓練・医療連携強化・看取り連携体制・認知症専門ケア・生産性向上推進体制・サービス提供体制強化・処遇改善の主要基準。",
        basis: [
          d("notice95.item.34-4", "生活相談員配置等加算の基準（三十四の四）"),
          d("notice95.item.36", "個別機能訓練加算の基準（三十六）"),
          d("notice95.item.37", "医療連携強化加算の基準（三十七）"),
          d("notice95.item.37-2", "看取り連携体制加算の基準（三十七の二）"),
          d("notice95.item.3-5", "認知症専門ケア加算の基準（三の五）"),
          d("notice95.item.37-3", "生産性向上推進体制加算の基準（三十七の三）"),
          d("notice95.item.38", "サービス提供体制強化加算の基準（三十八）"),
          d("notice95.item.39", "介護職員等処遇改善加算の基準（三十九）"),
          d("notice95.item.18", "若年性認知症利用者受入加算の基準（十八）"),
          d("notice95.item.34-5", "生活機能向上連携加算の基準（三十四の五）"),
          d("notice95.item.34-6", "口腔連携強化加算の基準（三十四の六）"),
          d("notice95.item.35", "療養食加算の基準（三十五）"),
        ],
      },
      {
        id: "national-remuneration-shortstay-life-notice96",
        title: "主な施設基準（告示第96号）",
        readerSummary: "加算の算定に係る施設基準（告示第96号）。",
        basis: [
          d("notice96.item.12", "看護体制加算に係る施設基準（十二）"),
        ],
      },
    ],
  },

  "community-dayservice": {
    serviceId: "community-dayservice",
    heading: defaultHeading,
    intro: introFor("地域密着型通所介護に適用される告示第27号（定員超過・人員欠如）および告示第95号（主な減算・加算基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-community-dayservice-notice27",
        title: "定員超過・人員欠如時の算定方法（告示第27号）",
        readerSummary: "利用者の数の基準および看護職員等の員数欠如に伴う算定方法。",
        basis: [d("notice27.item.5-2", "利用者の数・看護職員等の員数基準と算定方法（五の二）")],
      },
      {
        id: "national-remuneration-community-dayservice-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "高齢者虐待防止措置未実施減算および業務継続計画未策定減算の基準。",
        basis: [
          d("notice95.item.51-3-3", "高齢者虐待防止措置未実施減算の基準（五十一の三の三）"),
          d("notice95.item.51-3-4", "業務継続計画未策定減算の基準（五十一の三の四）"),
        ],
      },
      {
        id: "national-remuneration-community-dayservice-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "生活相談員配置等・入浴介助・中重度者ケア体制・個別機能訓練・認知症・ADL維持等・栄養/口腔・サービス提供体制強化・処遇改善の主要基準。",
        basis: [
          d("notice95.item.14-5", "生活相談員配置等加算の基準（十四の五）"),
          d("notice95.item.14-6", "入浴介助加算の基準（十四の六）"),
          d("notice95.item.51-4", "中重度者ケア体制加算の基準（五十一の四）"),
          d("notice95.item.51-5", "個別機能訓練加算の基準（五十一の五）"),
          d("notice95.item.51-6", "認知症加算の基準（五十一の六）"),
          d("notice95.item.16-2", "ADL維持等加算の基準（十六の二）"),
          d("notice95.item.18-2", "栄養アセスメント加算の基準（十八の二）"),
          d("notice95.item.51-8", "口腔機能向上加算の基準（五十一の八）"),
          d("notice95.item.51-9", "サービス提供体制強化加算の基準（五十一の九）"),
          d("notice95.item.51-10", "介護職員等処遇改善加算の基準（五十一の十）"),
          d("notice95.item.15-2", "生活機能向上連携加算の基準（十五の二）"),
          d("notice95.item.18", "若年性認知症利用者受入加算の基準（十八）"),
          d("notice95.item.19", "栄養改善加算の基準（十九）"),
          d("notice95.item.51-7", "口腔・栄養スクリーニング加算の基準（五十一の七）"),
        ],
      },
    ],
  },

  "regular-round": {
    serviceId: "regular-round",
    heading: defaultHeading,
    intro: introFor("定期巡回・随時対応型訪問介護看護に適用される告示第95号（減算・加算基準）および告示第96号（施設基準）の主な規定です。"),
    topics: [
      {
        id: "national-remuneration-regular-round-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "高齢者虐待防止措置未実施減算および業務継続計画未策定減算の基準。",
        basis: [
          d("notice95.item.44-6", "高齢者虐待防止措置未実施減算の基準（四十四の六）"),
          d("notice95.item.44-7", "業務継続計画未策定減算の基準（四十四の七）"),
        ],
      },
      {
        id: "national-remuneration-regular-round-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "緊急時訪問看護・ターミナルケア・総合マネジメント体制強化・口腔連携強化・認知症専門ケア・サービス提供体制強化・処遇改善の各加算基準。",
        basis: [
          d("notice95.item.44-8", "緊急時訪問看護加算の基準（四十四の八）"),
          d("notice95.item.45", "ターミナルケア加算の基準（四十五）"),
          d("notice95.item.8", "ターミナルケア加算の準用元基準（八）"),
          d("notice95.item.46", "総合マネジメント体制強化加算の基準（四十六）"),
          d("notice95.item.46-2", "口腔連携強化加算の基準（四十六の二）"),
          d("notice95.item.3-4", "認知症専門ケア加算の基準（三の四）"),
          d("notice95.item.47", "サービス提供体制強化加算の基準（四十七）"),
          d("notice95.item.48", "介護職員等処遇改善加算の基準（四十八）"),
        ],
      },
      {
        id: "national-remuneration-regular-round-notice96",
        title: "施設基準（告示第96号）",
        readerSummary: "定期巡回・随時対応型訪問介護看護費の注10に係る施設基準。",
        basis: [d("notice96.item.26", "定期巡回・随時対応型訪問介護看護費の注10に係る施設基準（二十六）")],
      },
    ],
  },

  "night-homevisit": {
    serviceId: "night-homevisit",
    heading: defaultHeading,
    intro: introFor("夜間対応型訪問介護に適用される告示第95号（減算・加算基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-night-homevisit-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "高齢者虐待防止措置未実施減算および業務継続計画未策定減算の基準。",
        basis: [
          d("notice95.item.48-4", "高齢者虐待防止措置未実施減算の基準（四十八の四）"),
          d("notice95.item.48-5", "業務継続計画未策定減算の基準（四十八の五）"),
        ],
      },
      {
        id: "national-remuneration-night-homevisit-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "24時間通報対応加算、認知症専門ケア加算、サービス提供体制強化加算、介護職員等処遇改善加算（準用元を含む）の基準。",
        basis: [
          d("notice95.item.49", "二十四時間通報対応加算の基準（四十九）"),
          d("notice95.item.3-4", "認知症専門ケア加算の基準（三の四）"),
          d("notice95.item.50", "サービス提供体制強化加算の基準（五十）"),
          d("notice95.item.51", "介護職員等処遇改善加算の基準（五十一）"),
          d("notice95.item.48", "介護職員等処遇改善加算の準用元基準（四十八）"),
        ],
      },
    ],
  },

  "care-management": {
    serviceId: "care-management",
    heading: defaultHeading,
    intro: introFor("居宅介護支援に適用される告示第95号（減算・加算基準）および告示第96号（施設基準）の主な規定です。"),
    topics: [
      {
        id: "national-remuneration-care-management-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "運営基準減算、特定事業所集中減算、高齢者虐待防止措置未実施減算、業務継続計画未策定減算の基準。",
        basis: [
          d("notice95.item.82", "運営基準減算の基準（八十二）"),
          d("notice95.item.83", "特定事業所集中減算の基準（八十三）"),
          d("notice95.item.82-2", "高齢者虐待防止措置未実施減算の基準（八十二の二）"),
          d("notice95.item.82-3", "業務継続計画未策定減算の基準（八十二の三）"),
        ],
      },
      {
        id: "national-remuneration-care-management-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "特定事業所加算・特定事業所医療介護連携・入院時情報連携・退院退所・ターミナルケアマネジメント・処遇改善の各加算基準。",
        basis: [
          d("notice95.item.84", "特定事業所加算の基準（八十四）"),
          d("notice95.item.84-2", "特定事業所医療介護連携加算の基準（八十四の二）"),
          d("notice95.item.85", "入院時情報連携加算の基準（八十五）"),
          d("notice95.item.85-2", "退院・退所加算の基準（八十五の二）"),
          d("notice95.item.85-3", "ターミナルケアマネジメント加算の基準（八十五の三）"),
          d("notice95.item.85-4", "介護職員等処遇改善加算の基準（八十五の四）"),
          d("notice95.item.10-2", "介護職員等処遇改善加算の準用元基準（十の二）"),
        ],
      },
      {
        id: "national-remuneration-care-management-notice96",
        title: "施設基準（告示第96号）",
        readerSummary: "居宅介護支援費の注8に係る施設基準。",
        basis: [d("notice96.item.46", "居宅介護支援費の注8に係る施設基準（四十六）")],
      },
    ],
  },

  "preventive-support": {
    serviceId: "preventive-support",
    heading: defaultHeading,
    intro: introFor("介護予防支援に適用される告示第95号（減算・加算基準）および告示第96号（施設基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-preventive-support-notice95",
        title: "減算・処遇改善加算の基準（告示第95号）",
        readerSummary: "高齢者虐待防止措置未実施減算、業務継続計画未策定減算および介護職員等処遇改善加算の基準。",
        basis: [
          d("notice95.item.129-4", "高齢者虐待防止措置未実施減算の基準（百二十九の四）"),
          d("notice95.item.129-5", "業務継続計画未策定減算の基準（百二十九の五）"),
          d("notice95.item.129-5-2", "介護職員等処遇改善加算の基準（百二十九の五の二）"),
          d("notice95.item.10-2", "介護職員等処遇改善加算の準用元基準（十の二）"),
        ],
      },
      {
        id: "national-remuneration-preventive-support-notice96",
        title: "施設基準（告示第96号）",
        readerSummary: "介護予防支援費の注6に係る施設基準。",
        basis: [d("notice96.item.87", "介護予防支援費の注6に係る施設基準（八十七）")],
      },
    ],
  },

  "shortstay-medical": {
    serviceId: "shortstay-medical",
    heading: defaultHeading,
    intro: introFor("短期入所療養介護に適用される告示第27号（定員超過・人員欠如）、告示第95号（減算・加算基準）および告示第96号（施設基準）の主な規定です。"),
    topics: [
      {
        id: "national-remuneration-shortstay-medical-notice27",
        title: "定員超過・人員欠如時の算定方法（告示第27号）",
        readerSummary: "利用者の数の基準および医師等の員数欠如に伴う算定方法。",
        basis: [d("notice27.item.4", "利用者の数・医師等の員数基準と算定方法（四）")],
      },
      {
        id: "national-remuneration-shortstay-medical-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "身体拘束廃止未実施・高齢者虐待防止措置未実施・業務継続計画未策定の各減算基準。",
        basis: [
          d("notice95.item.39-3-2", "身体拘束廃止未実施減算の基準（三十九の三の二）"),
          d("notice95.item.39-3-3", "高齢者虐待防止措置未実施減算の基準（三十九の三の三）"),
          d("notice95.item.39-3-4", "業務継続計画未策定減算の基準（三十九の三の四）"),
        ],
      },
      {
        id: "national-remuneration-shortstay-medical-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "認知症専門ケア・療養食・口腔連携強化・生産性向上推進体制・サービス提供体制強化・処遇改善の各加算基準。",
        basis: [
          d("notice95.item.3-5", "認知症専門ケア加算の基準（三の五）"),
          d("notice95.item.35", "療養食加算の基準（三十五）"),
          d("notice95.item.39-6", "口腔連携強化加算の基準（三十九の六）"),
          d("notice95.item.39-7", "生産性向上推進体制加算の基準（三十九の七）"),
          d("notice95.item.40", "サービス提供体制強化加算の基準（四十）"),
          d("notice95.item.41", "介護職員等処遇改善加算の基準（四十一）"),
          d("notice95.item.18", "若年性認知症利用者受入加算の基準（十八）"),
          d("notice95.item.39-4", "在宅復帰・在宅療養支援機能加算の基準（三十九の四）"),
          d("notice95.item.39-5", "総合医学管理加算の基準（三十九の五）"),
        ],
      },
      {
        id: "national-remuneration-shortstay-medical-notice96",
        title: "施設基準（告示第96号）",
        readerSummary: "短期入所療養介護費に係る施設基準および転換介護医療院の従来型個室基準。",
        basis: [
          d("notice96.item.19-2", "短期入所療養介護費のハ(1)〜(3)注8の施設基準（十九の二）"),
          d("notice96.item.21-2", "転換介護医療院の従来型個室に係る基準（二十一の二）"),
          d("notice96.item.18", "療養体制維持特別加算に係る施設基準（十八）"),
          d("notice96.item.21-3", "重度認知症疾患療養体制加算に係る施設基準（二十一の三）"),
        ],
      },
    ],
  },

  "specific-facility": {
    serviceId: "specific-facility",
    heading: defaultHeading,
    intro: introFor("特定施設入居者生活介護に適用される告示第27号（人員欠如）、告示第95号（主な減算・加算基準）および告示第96号（施設基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-specific-facility-notice27",
        title: "人員欠如時の算定方法（告示第27号）",
        readerSummary: "看護職員等の員数の基準および欠如時の算定方法。",
        basis: [d("notice27.item.5", "看護職員等の員数基準と算定方法（五）")],
      },
      {
        id: "national-remuneration-specific-facility-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "身体拘束廃止未実施・高齢者虐待防止措置未実施・業務継続計画未策定の各減算基準。",
        basis: [
          d("notice95.item.42-2", "身体拘束廃止未実施減算の基準（四十二の二）"),
          d("notice95.item.42-2-2", "高齢者虐待防止措置未実施減算の基準（四十二の二の二）"),
          d("notice95.item.42-2-3", "業務継続計画未策定減算の基準（四十二の二の三）"),
        ],
      },
      {
        id: "national-remuneration-specific-facility-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "入居継続支援・ADL維持等・生活機能向上連携・高齢者施設等感染対策向上・生産性向上推進体制・サービス提供体制強化・処遇改善の主要基準。",
        basis: [
          d("notice95.item.42-3", "入居継続支援加算の基準（四十二の三）"),
          d("notice95.item.16-2", "ADL維持等加算の基準（十六の二）"),
          d("notice95.item.42-4", "生活機能向上連携加算の基準（四十二の四）"),
          d("notice95.item.42-7", "高齢者施設等感染対策向上加算の基準（四十二の七）"),
          d("notice95.item.42-8", "生産性向上推進体制加算の基準（四十二の八）"),
          d("notice95.item.43", "サービス提供体制強化加算の基準（四十三）"),
          d("notice95.item.44", "介護職員等処遇改善加算の基準（四十四）"),
          d("notice95.item.3-5", "認知症専門ケア加算の基準（三の五）"),
          d("notice95.item.42-5", "若年性認知症入居者受入加算の基準（四十二の五）"),
          d("notice95.item.42-6", "口腔・栄養スクリーニング加算の基準（四十二の六）"),
        ],
      },
      {
        id: "national-remuneration-specific-facility-notice96",
        title: "施設基準（告示第96号）",
        readerSummary: "短期利用特定施設入居者生活介護費を算定すべき施設基準。",
        basis: [
          d("notice96.item.22", "短期利用特定施設入居者生活介護費の施設基準（二十二）"),
          d("notice96.item.23", "夜間看護体制加算に係る施設基準（二十三）"),
          d("notice96.item.24", "看取り介護加算に係る施設基準（二十四）"),
        ],
      },
    ],
  },

  "welfare-equipment-rental": {
    serviceId: "welfare-equipment-rental",
    heading: defaultHeading,
    intro: introFor("福祉用具貸与に適用される告示第95号（減算基準）および告示第96号（施設基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-welfare-equipment-rental-notice95",
        title: "減算の基準（告示第95号）",
        readerSummary: "高齢者虐待防止措置未実施減算および業務継続計画未策定減算の基準。",
        basis: [
          d("notice95.item.44-4", "高齢者虐待防止措置未実施減算の基準（四十四の四）"),
          d("notice95.item.44-5", "業務継続計画未策定減算の基準（四十四の五）"),
        ],
      },
      {
        id: "national-remuneration-welfare-equipment-rental-notice96",
        title: "施設基準（告示第96号）",
        readerSummary: "福祉用具貸与費の注4に係る施設基準。",
        basis: [d("notice96.item.25", "福祉用具貸与費の注4に係る施設基準（二十五）")],
      },
    ],
  },

  "dementia-dayservice": {
    serviceId: "dementia-dayservice",
    heading: defaultHeading,
    intro: introFor("認知症対応型通所介護に適用される告示第27号（定員超過・人員欠如）および告示第95号（主な減算・加算基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-dementia-dayservice-notice27",
        title: "定員超過・人員欠如時の算定方法（告示第27号）",
        readerSummary: "利用者の数の基準および看護職員等の員数欠如に伴う算定方法。",
        basis: [d("notice27.item.6", "利用者の数・看護職員等の員数基準と算定方法（六）")],
      },
      {
        id: "national-remuneration-dementia-dayservice-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "高齢者虐待防止措置未実施減算および業務継続計画未策定減算の基準。",
        basis: [
          d("notice95.item.51-12-2", "高齢者虐待防止措置未実施減算の基準（五十一の十二の二）"),
          d("notice95.item.51-12-3", "業務継続計画未策定減算の基準（五十一の十二の三）"),
        ],
      },
      {
        id: "national-remuneration-dementia-dayservice-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "入浴介助・生活機能向上連携・ADL維持等・栄養アセスメント/改善・口腔機能向上・サービス提供体制強化・処遇改善の主要基準。",
        basis: [
          d("notice95.item.14-6", "入浴介助加算の基準（十四の六）"),
          d("notice95.item.15-2", "生活機能向上連携加算の基準（十五の二）"),
          d("notice95.item.16-2", "ADL維持等加算の基準（十六の二）"),
          d("notice95.item.18-2", "栄養アセスメント加算の基準（十八の二）"),
          d("notice95.item.19", "栄養改善加算の基準（十九）"),
          d("notice95.item.19-2", "口腔・栄養スクリーニング加算の基準（十九の二）"),
          d("notice95.item.51-13", "口腔機能向上加算の基準（五十一の十三）"),
          d("notice95.item.52", "サービス提供体制強化加算の基準（五十二）"),
          d("notice95.item.53", "介護職員等処遇改善加算の基準（五十三）"),
          d("notice95.item.18", "若年性認知症利用者受入加算の基準（十八）"),
        ],
      },
    ],
  },

  "small-scale-multifunctional": {
    serviceId: "small-scale-multifunctional",
    heading: defaultHeading,
    intro: introFor("小規模多機能型居宅介護に適用される告示第27号（登録者超過・人員欠如）および告示第95号（主な減算・加算基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-small-scale-multifunctional-notice27",
        title: "登録者超過・人員欠如時の算定方法（告示第27号）",
        readerSummary: "登録者の数の基準および従業者の員数欠如に伴う算定方法。",
        basis: [d("notice27.item.7", "登録者の数・従業者の員数基準と算定方法（七）")],
      },
      {
        id: "national-remuneration-small-scale-multifunctional-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "身体拘束廃止未実施・高齢者虐待防止措置未実施・業務継続計画未策定の各減算基準。",
        basis: [
          d("notice95.item.54-2", "身体拘束廃止未実施減算の基準（五十四の二）"),
          d("notice95.item.54-3", "高齢者虐待防止措置未実施減算の基準（五十四の三）"),
          d("notice95.item.54-4", "業務継続計画未策定減算の基準（五十四の四）"),
        ],
      },
      {
        id: "national-remuneration-small-scale-multifunctional-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "認知症加算・訪問体制強化・総合マネジメント体制強化・口腔栄養スクリーニング・生産性向上推進体制・サービス提供体制強化・処遇改善の主要基準。",
        basis: [
          d("notice95.item.54-5", "認知症加算の基準（五十四の五）"),
          d("notice95.item.55", "訪問体制強化加算の基準（五十五）"),
          d("notice95.item.56", "総合マネジメント体制強化加算の基準（五十六）"),
          d("notice95.item.42-6", "口腔・栄養スクリーニング加算の基準（四十二の六）"),
          d("notice95.item.56-2", "生産性向上推進体制加算の基準（五十六の二）"),
          d("notice95.item.57", "サービス提供体制強化加算の基準（五十七）"),
          d("notice95.item.58", "介護職員等処遇改善加算の基準（五十八）"),
          d("notice95.item.18", "若年性認知症利用者受入加算の基準（十八）"),
        ],
      },
      {
        id: "national-remuneration-small-scale-multifunctional-notice96",
        title: "主な施設基準（告示第96号）",
        readerSummary: "加算の算定に係る施設基準（告示第96号）。",
        basis: [
          d("notice96.item.29", "看護職員配置加算に係る施設基準（二十九）"),
          d("notice96.item.30", "看取り連携体制加算に係る施設基準（三十）"),
        ],
      },
    ],
  },

  "dementia-group-home": {
    serviceId: "dementia-group-home",
    heading: defaultHeading,
    intro: introFor("認知症対応型共同生活介護（グループホーム）に適用される告示第27号（定員超過・人員欠如）および告示第95号（主な減算・加算基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-dementia-group-home-notice27",
        title: "定員超過・人員欠如時の算定方法（告示第27号）",
        readerSummary: "利用者の数の基準および従業者の員数欠如に伴う算定方法。",
        basis: [d("notice27.item.8", "利用者の数・従業者の員数基準と算定方法（八）")],
      },
      {
        id: "national-remuneration-dementia-group-home-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "身体拘束廃止未実施・高齢者虐待防止措置未実施・業務継続計画未策定の各減算基準。",
        basis: [
          d("notice95.item.58-4", "身体拘束廃止未実施減算の基準（五十八の四）"),
          d("notice95.item.58-4-2", "高齢者虐待防止措置未実施減算の基準（五十八の四の二）"),
          d("notice95.item.58-4-3", "業務継続計画未策定減算の基準（五十八の四の三）"),
        ],
      },
      {
        id: "national-remuneration-dementia-group-home-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "認知症専門ケア・認知症チームケア推進・栄養管理体制・口腔衛生管理体制・感染対策向上・生産性向上推進体制・サービス提供体制強化・処遇改善の主要基準。",
        basis: [
          d("notice95.item.3-5", "認知症専門ケア加算の基準（三の五）"),
          d("notice95.item.58-5-2", "認知症チームケア推進加算の基準（五十八の五の二）"),
          d("notice95.item.58-6", "栄養管理体制加算の基準（五十八の六）"),
          d("notice95.item.68", "口腔衛生管理体制加算の基準（六十八）"),
          d("notice95.item.58-7", "高齢者施設等感染対策向上加算の基準（五十八の七）"),
          d("notice95.item.58-8", "生産性向上推進体制加算の基準（五十八の八）"),
          d("notice95.item.59", "サービス提供体制強化加算の基準（五十九）"),
          d("notice95.item.60", "介護職員等処遇改善加算の基準（六十）"),
          d("notice95.item.18", "若年性認知症利用者受入加算の基準（十八）"),
          d("notice95.item.42-6", "口腔・栄養スクリーニング加算の基準（四十二の六）"),
        ],
      },
      {
        id: "national-remuneration-dementia-group-home-notice96",
        title: "主な施設基準（告示第96号）",
        readerSummary: "加算の算定に係る施設基準（告示第96号）。",
        basis: [
          d("notice96.item.32", "夜間支援体制加算に係る施設基準（三十二）"),
          d("notice96.item.33", "看取り介護加算に係る施設基準（三十三）"),
          d("notice96.item.34", "医療連携体制加算に係る施設基準（三十四）"),
        ],
      },
    ],
  },

  "community-specific-facility": {
    serviceId: "community-specific-facility",
    heading: defaultHeading,
    intro: introFor("地域密着型特定施設入居者生活介護に適用される告示第27号（人員欠如）、告示第95号（主な減算・加算基準）および告示第96号（施設基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-community-specific-facility-notice27",
        title: "人員欠如時の算定方法（告示第27号）",
        readerSummary: "看護職員等の員数の基準および欠如時の算定方法。",
        basis: [d("notice27.item.9", "看護職員等の員数基準と算定方法（九）")],
      },
      {
        id: "national-remuneration-community-specific-facility-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "身体拘束廃止未実施・高齢者虐待防止措置未実施・業務継続計画未策定の各減算基準。",
        basis: [
          d("notice95.item.60-4", "身体拘束廃止未実施減算の基準（六十の四）"),
          d("notice95.item.60-5", "高齢者虐待防止措置未実施減算の基準（六十の五）"),
          d("notice95.item.60-6", "業務継続計画未策定減算の基準（六十の六）"),
        ],
      },
      {
        id: "national-remuneration-community-specific-facility-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "入居継続支援・ADL維持等・口腔衛生管理体制・感染対策向上・生産性向上推進体制・サービス提供体制強化・処遇改善の主要基準。",
        basis: [
          d("notice95.item.42-3", "入居継続支援加算の基準（四十二の三）"),
          d("notice95.item.16-2", "ADL維持等加算の基準（十六の二）"),
          d("notice95.item.68", "口腔衛生管理体制加算の基準（六十八）"),
          d("notice95.item.60-7", "高齢者施設等感染対策向上加算の基準（六十の七）"),
          d("notice95.item.60-8", "生産性向上推進体制加算の基準（六十の八）"),
          d("notice95.item.61", "サービス提供体制強化加算の基準（六十一）"),
          d("notice95.item.62", "介護職員等処遇改善加算の基準（六十二）"),
          d("notice95.item.3-5", "認知症専門ケア加算の基準（三の五）"),
          d("notice95.item.42-4", "生活機能向上連携加算の基準（四十二の四）"),
          d("notice95.item.42-5", "若年性認知症入居者受入加算の基準（四十二の五）"),
          d("notice95.item.42-6", "口腔・栄養スクリーニング加算の基準（四十二の六）"),
        ],
      },
      {
        id: "national-remuneration-community-specific-facility-notice96",
        title: "施設基準（告示第96号）",
        readerSummary: "短期利用地域密着型特定施設入居者生活介護費に係る施設基準。",
        basis: [
          d("notice96.item.35", "短期利用地域密着型特定施設入居者生活介護費の施設基準（三十五）"),
          d("notice96.item.36", "夜間看護体制加算に係る施設基準（三十六）"),
          d("notice96.item.37", "看取り介護加算に係る施設基準（三十七）"),
        ],
      },
    ],
  },

  "community-elderly-facility": {
    serviceId: "community-elderly-facility",
    heading: defaultHeading,
    intro: introFor("地域密着型介護老人福祉施設入所者生活介護（地域密着型特養）に適用される告示第27号（定員超過・人員欠如）および告示第95号（主な減算・加算基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-community-elderly-facility-notice27",
        title: "定員超過・人員欠如時の算定方法（告示第27号）",
        readerSummary: "入所者の数の基準および介護職員等の員数欠如に伴う算定方法。",
        basis: [d("notice27.item.10", "入所者の数・介護職員等の員数基準と算定方法（十）")],
      },
      {
        id: "national-remuneration-community-elderly-facility-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "身体拘束廃止未実施・安全管理体制未実施・高齢者虐待防止措置未実施・業務継続計画未策定の各減算基準。",
        basis: [
          d("notice95.item.63", "身体拘束廃止未実施減算の基準（六十三）"),
          d("notice95.item.63-2", "安全管理体制未実施減算の基準（六十三の二）"),
          d("notice95.item.63-2-2", "高齢者虐待防止措置未実施減算の基準（六十三の二の二）"),
          d("notice95.item.63-2-3", "業務継続計画未策定減算の基準（六十三の二の三）"),
        ],
      },
      {
        id: "national-remuneration-community-elderly-facility-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "個別機能訓練・栄養マネジメント強化・口腔衛生管理・褥瘡マネジメント・科学的介護推進体制・感染対策向上・生産性向上推進体制・サービス提供体制強化・処遇改善の主要基準。",
        basis: [
          d("notice95.item.63-3-2", "個別機能訓練加算の基準（六十三の三の二）"),
          d("notice95.item.65-3", "栄養マネジメント強化加算の基準（六十五の三）"),
          d("notice95.item.69", "口腔衛生管理加算の基準（六十九）"),
          d("notice95.item.71-2", "褥瘡マネジメント加算の基準（七十一の二）"),
          d("notice95.item.71-5", "科学的介護推進体制加算の基準（七十一の五）"),
          d("notice95.item.71-6", "高齢者施設等感染対策向上加算の基準（七十一の六）"),
          d("notice95.item.71-7", "生産性向上推進体制加算の基準（七十一の七）"),
          d("notice95.item.72", "サービス提供体制強化加算の基準（七十二）"),
          d("notice95.item.73", "介護職員等処遇改善加算の基準（七十三）"),
          d("notice95.item.3-5", "認知症専門ケア加算の基準（三の五）"),
          d("notice95.item.16-2", "ADL維持等加算の基準（十六の二）"),
          d("notice95.item.35", "療養食加算の基準（三十五）"),
          d("notice95.item.42-4", "生活機能向上連携加算の基準（四十二の四）"),
          d("notice95.item.58-5-2", "認知症チームケア推進加算の基準（五十八の五の二）"),
          d("notice95.item.64", "若年性認知症入所者受入加算の基準（六十四）"),
          d("notice95.item.65-2", "再入所時栄養連携加算の基準（六十五の二）"),
          d("notice95.item.66", "経口移行加算の基準（六十六）"),
          d("notice95.item.67", "経口維持加算の基準（六十七）"),
          d("notice95.item.70", "在宅復帰支援機能加算の基準（七十）"),
          d("notice95.item.71", "在宅・入所相互利用加算の基準（七十一）"),
          d("notice95.item.71-3", "排せつ支援加算の基準（七十一の三）"),
          d("notice95.item.71-4", "自立支援促進加算の基準（七十一の四）"),
        ],
      },
      {
        id: "national-remuneration-community-elderly-facility-notice96",
        title: "主な施設基準（告示第96号）",
        readerSummary: "加算の算定に係る施設基準（告示第96号）。",
        basis: [
          d("notice96.item.41", "日常生活継続支援加算に係る施設基準（四十一）"),
          d("notice96.item.42", "看護体制加算に係る施設基準（四十二）"),
          d("notice96.item.43", "準ユニットケア加算に係る施設基準（四十三）"),
          d("notice96.item.44-2", "配置医師緊急時対応加算に係る施設基準（四十四の二）"),
          d("notice96.item.45", "看取り介護加算に係る施設基準（四十五）"),
          d("notice96.item.45-2", "安全対策体制加算に係る施設基準（四十五の二）"),
        ],
      },
    ],
  },

  "nursing-small-scale-multifunctional": {
    serviceId: "nursing-small-scale-multifunctional",
    heading: defaultHeading,
    intro: introFor("看護小規模多機能型居宅介護（看多機）に適用される告示第27号（登録者超過・人員欠如）および告示第95号（主な減算・加算基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-nursing-small-scale-multifunctional-notice27",
        title: "登録者超過・人員欠如時の算定方法（告示第27号）",
        readerSummary: "登録者の数の基準および従業者の員数欠如に伴う算定方法。",
        basis: [d("notice27.item.11", "登録者の数・従業者の員数基準と算定方法（十一）")],
      },
      {
        id: "national-remuneration-nursing-small-scale-multifunctional-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "身体拘束廃止未実施・高齢者虐待防止措置未実施・業務継続計画未策定および訪問看護体制減算の基準。",
        basis: [
          d("notice95.item.74-2", "身体拘束廃止未実施減算の基準（七十四の二）"),
          d("notice95.item.74-3", "高齢者虐待防止措置未実施減算の基準（七十四の三）"),
          d("notice95.item.74-4", "業務継続計画未策定減算の基準（七十四の四）"),
          d("notice95.item.75", "訪問看護体制減算の基準（七十五）"),
        ],
      },
      {
        id: "national-remuneration-nursing-small-scale-multifunctional-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "緊急時対応・専門管理・ターミナルケア・看護体制強化・訪問体制強化・総合マネジメント体制強化・生産性向上推進体制・サービス提供体制強化・処遇改善の主要基準。",
        basis: [
          d("notice95.item.76", "緊急時対応加算の基準（七十六）"),
          d("notice95.item.76-2", "専門管理加算の基準（七十六の二）"),
          d("notice95.item.77", "ターミナルケア加算の基準（七十七）"),
          d("notice95.item.78", "看護体制強化加算の基準（七十八）"),
          d("notice95.item.78-2", "訪問体制強化加算の基準（七十八の二）"),
          d("notice95.item.79", "総合マネジメント体制強化加算の基準（七十九）"),
          d("notice95.item.79-2", "生産性向上推進体制加算の基準（七十九の二）"),
          d("notice95.item.80", "サービス提供体制強化加算の基準（八十）"),
          d("notice95.item.81", "介護職員等処遇改善加算の基準（八十一）"),
          d("notice95.item.18", "若年性認知症利用者受入加算の基準（十八）"),
          d("notice95.item.18-2", "栄養アセスメント加算の基準（十八の二）"),
          d("notice95.item.19", "栄養改善加算の基準（十九）"),
          d("notice95.item.19-2", "口腔・栄養スクリーニング加算の基準（十九の二）"),
          d("notice95.item.54-5", "認知症加算の基準（五十四の五）"),
          d("notice95.item.71-2", "褥瘡マネジメント加算の基準（七十一の二）"),
          d("notice95.item.71-3", "排せつ支援加算の基準（七十一の三）"),
          d("notice95.item.75-2", "口腔機能向上加算の基準（七十五の二）"),
          d("notice95.item.77-2", "遠隔死亡診断補助加算の基準（七十七の二）"),
        ],
      },
    ],
  },

  "elderly-welfare-facility": {
    serviceId: "elderly-welfare-facility",
    heading: defaultHeading,
    intro: introFor("介護老人福祉施設（特別養護老人ホーム）に適用される告示第27号（定員超過・人員欠如）、告示第95号（主な減算・加算基準）および告示第96号（施設基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-elderly-welfare-facility-notice27",
        title: "定員超過・人員欠如時の算定方法（告示第27号）",
        readerSummary: "入所者の数の基準および介護職員等の員数欠如に伴う算定方法。",
        basis: [d("notice27.item.12", "入所者の数・介護職員等の員数基準と算定方法（十二）")],
      },
      {
        id: "national-remuneration-elderly-welfare-facility-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "身体拘束廃止未実施・安全管理体制未実施・高齢者虐待防止措置未実施・業務継続計画未策定の各減算基準。",
        basis: [
          d("notice95.item.86", "身体拘束廃止未実施減算の基準（八十六）"),
          d("notice95.item.86-2", "安全管理体制未実施減算の基準（八十六の二）"),
          d("notice95.item.86-2-2", "高齢者虐待防止措置未実施減算の基準（八十六の二の二）"),
          d("notice95.item.86-2-3", "業務継続計画未策定減算の基準（八十六の二の三）"),
        ],
      },
      {
        id: "national-remuneration-elderly-welfare-facility-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "個別機能訓練・栄養マネジメント強化・科学的介護推進体制・感染対策向上・生産性向上推進体制・サービス提供体制強化・処遇改善の主要基準。",
        basis: [
          d("notice95.item.86-3-2", "個別機能訓練加算の基準（八十六の三の二）"),
          d("notice95.item.86-4", "栄養マネジメント強化加算の基準（八十六の四）"),
          d("notice95.item.71-5", "科学的介護推進体制加算の基準（七十一の五）"),
          d("notice95.item.86-5", "高齢者施設等感染対策向上加算の基準（八十六の五）"),
          d("notice95.item.86-6", "生産性向上推進体制加算の基準（八十六の六）"),
          d("notice95.item.87", "サービス提供体制強化加算の基準（八十七）"),
          d("notice95.item.88", "介護職員等処遇改善加算の基準（八十八）"),
          d("notice95.item.3-5", "認知症専門ケア加算の基準（三の五）"),
          d("notice95.item.16-2", "ADL維持等加算の基準（十六の二）"),
          d("notice95.item.35", "療養食加算の基準（三十五）"),
          d("notice95.item.42-4", "生活機能向上連携加算の基準（四十二の四）"),
          d("notice95.item.58-5-2", "認知症チームケア推進加算の基準（五十八の五の二）"),
          d("notice95.item.64", "若年性認知症入所者受入加算の基準（六十四）"),
          d("notice95.item.65-2", "再入所時栄養連携加算の基準（六十五の二）"),
          d("notice95.item.66", "経口移行加算の基準（六十六）"),
          d("notice95.item.67", "経口維持加算の基準（六十七）"),
          d("notice95.item.69", "口腔衛生管理加算の基準（六十九）"),
          d("notice95.item.70", "在宅復帰支援機能加算の基準（七十）"),
          d("notice95.item.71", "在宅・入所相互利用加算の基準（七十一）"),
          d("notice95.item.71-2", "褥瘡マネジメント加算の基準（七十一の二）"),
          d("notice95.item.71-3", "排せつ支援加算の基準（七十一の三）"),
          d("notice95.item.71-4", "自立支援促進加算の基準（七十一の四）"),
        ],
      },
      {
        id: "national-remuneration-elderly-welfare-facility-notice96",
        title: "主な施設基準（告示第96号）",
        readerSummary: "指定介護福祉施設サービスの施設基準、日常生活継続支援・看護体制・看取り介護・配置医師緊急時対応・安全対策体制の各加算施設基準。",
        basis: [
          d("notice96.item.47", "指定介護福祉施設サービスの施設基準（四十七）"),
          d("notice96.item.50", "日常生活継続支援加算の施設基準（五十）"),
          d("notice96.item.51", "看護体制加算の施設基準（五十一）"),
          d("notice96.item.54", "看取り介護加算の施設基準（五十四）"),
          d("notice96.item.54-2", "配置医師緊急時対応加算の施設基準（五十四の二）"),
          d("notice96.item.54-3", "安全対策体制加算の施設基準（五十四の三）"),
          d("notice96.item.52", "準ユニットケア加算に係る施設基準（五十二）"),
        ],
      },
    ],
  },

  "elderly-health-facility": {
    serviceId: "elderly-health-facility",
    heading: defaultHeading,
    intro: introFor("介護老人保健施設（老健）に適用される告示第27号（定員超過・人員欠如）、告示第95号（主な減算・加算基準）および告示第96号（施設基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-elderly-health-facility-notice27",
        title: "定員超過・人員欠如時の算定方法（告示第27号）",
        readerSummary: "入所者の数の基準および医師等の員数欠如に伴う算定方法。",
        basis: [d("notice27.item.13", "入所者の数・医師等の員数基準と算定方法（十三）")],
      },
      {
        id: "national-remuneration-elderly-health-facility-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "身体拘束廃止未実施・安全管理体制未実施・高齢者虐待防止措置未実施・業務継続計画未策定の各減算基準。",
        basis: [
          d("notice95.item.89", "身体拘束廃止未実施減算の基準（八十九）"),
          d("notice95.item.89-2", "安全管理体制未実施減算の基準（八十九の二）"),
          d("notice95.item.89-2-2", "高齢者虐待防止措置未実施減算の基準（八十九の二の二）"),
          d("notice95.item.89-2-3", "業務継続計画未策定減算の基準（八十九の二の三）"),
        ],
      },
      {
        id: "national-remuneration-elderly-health-facility-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "在宅復帰・在宅療養支援機能・栄養マネジメント強化・所定疾患施設療養費・科学的介護推進体制・感染対策向上・生産性向上推進体制・サービス提供体制強化・処遇改善の主要基準。",
        basis: [
          d("notice95.item.90", "在宅復帰・在宅療養支援機能加算の基準（九十）"),
          d("notice95.item.90-2", "栄養マネジメント強化加算の基準（九十の二）"),
          d("notice95.item.92", "所定疾患施設療養費の基準（九十二）"),
          d("notice95.item.92-3", "科学的介護推進体制加算の基準（九十二の三）"),
          d("notice95.item.92-4", "高齢者施設等感染対策向上加算の基準（九十二の四）"),
          d("notice95.item.92-5", "生産性向上推進体制加算の基準（九十二の五）"),
          d("notice95.item.93", "サービス提供体制強化加算の基準（九十三）"),
          d("notice95.item.94", "介護職員等処遇改善加算の基準（九十四）"),
          d("notice95.item.3-5", "認知症専門ケア加算の基準（三の五）"),
          d("notice95.item.35", "療養食加算の基準（三十五）"),
          d("notice95.item.58-5-2", "認知症チームケア推進加算の基準（五十八の五の二）"),
          d("notice95.item.64", "若年性認知症入所者受入加算の基準（六十四）"),
          d("notice95.item.65-2", "再入所時栄養連携加算の基準（六十五の二）"),
          d("notice95.item.66", "経口移行加算の基準（六十六）"),
          d("notice95.item.67", "経口維持加算の基準（六十七）"),
          d("notice95.item.69", "口腔衛生管理加算の基準（六十九）"),
          d("notice95.item.71-2", "褥瘡マネジメント加算の基準（七十一の二）"),
          d("notice95.item.71-3", "排せつ支援加算の基準（七十一の三）"),
          d("notice95.item.71-4", "自立支援促進加算の基準（七十一の四）"),
          d("notice95.item.91", "在宅復帰支援機能加算の基準（九十一）"),
          d("notice95.item.91-2", "かかりつけ医連携薬剤調整加算の基準（九十一の二）"),
          d("notice95.item.92-2", "リハビリテーションマネジメント計画書情報加算の基準（九十二の二）"),
        ],
      },
      {
        id: "national-remuneration-elderly-health-facility-notice96",
        title: "主な施設基準（告示第96号）",
        readerSummary: "介護保健施設サービスの施設基準、別に厚生労働大臣が定める基準および安全対策体制加算の施設基準。",
        basis: [
          d("notice96.item.55", "介護保健施設サービスの施設基準（五十五）"),
          d("notice96.item.56", "介護保健施設サービスに係る別基準（五十六）"),
          d("notice96.item.59", "認知症入所者に対する加算の施設基準（五十九）"),
          d("notice96.item.61-2", "安全対策体制加算の施設基準（六十一の二）"),
          d("notice96.item.58", "認知症短期集中リハビリテーション実施加算に係る施設基準（五十八）"),
          d("notice96.item.61", "療養体制維持特別加算に係る施設基準（六十一）"),
        ],
      },
    ],
  },

  "care-medical-institution": {
    serviceId: "care-medical-institution",
    heading: defaultHeading,
    intro: introFor("介護医療院に適用される告示第27号（定員超過・人員欠如）、告示第95号（主な減算・加算基準）および告示第96号（施設基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-care-medical-institution-notice27",
        title: "定員超過・人員欠如時の算定方法（告示第27号）",
        readerSummary: "入所者の数の基準および医師等の員数欠如に伴う算定方法。",
        basis: [d("notice27.item.15", "入所者の数・医師等の員数基準と算定方法（十五）")],
      },
      {
        id: "national-remuneration-care-medical-institution-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "身体拘束廃止未実施・安全管理体制未実施・高齢者虐待防止措置未実施・業務継続計画未策定の各減算基準。",
        basis: [
          d("notice95.item.100", "身体拘束廃止未実施減算の基準（百）"),
          d("notice95.item.100-2", "安全管理体制未実施減算の基準（百の二）"),
          d("notice95.item.100-2-2", "高齢者虐待防止措置未実施減算の基準（百の二の二）"),
          d("notice95.item.100-2-3", "業務継続計画未策定減算の基準（百の二の三）"),
        ],
      },
      {
        id: "national-remuneration-care-medical-institution-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "栄養マネジメント強化・科学的介護推進体制・感染対策向上・生産性向上推進体制・サービス提供体制強化・処遇改善の主要基準。",
        basis: [
          d("notice95.item.100-4", "栄養マネジメント強化加算の基準（百の四）"),
          d("notice95.item.92-3", "科学的介護推進体制加算の基準（九十二の三）"),
          d("notice95.item.100-5", "高齢者施設等感染対策向上加算の基準（百の五）"),
          d("notice95.item.100-5-2", "生産性向上推進体制加算の基準（百の五の二）"),
          d("notice95.item.100-6", "サービス提供体制強化加算の基準（百の六）"),
          d("notice95.item.100-7", "介護職員等処遇改善加算の基準（百の七）"),
          d("notice95.item.3-5", "認知症専門ケア加算の基準（三の五）"),
          d("notice95.item.35", "療養食加算の基準（三十五）"),
          d("notice95.item.58-5-2", "認知症チームケア推進加算の基準（五十八の五の二）"),
          d("notice95.item.64", "若年性認知症入所者受入加算の基準（六十四）"),
          d("notice95.item.65-2", "再入所時栄養連携加算の基準（六十五の二）"),
          d("notice95.item.66", "経口移行加算の基準（六十六）"),
          d("notice95.item.67", "経口維持加算の基準（六十七）"),
          d("notice95.item.69", "口腔衛生管理加算の基準（六十九）"),
          d("notice95.item.71-3", "排せつ支援加算の基準（七十一の三）"),
          d("notice95.item.71-4", "自立支援促進加算の基準（七十一の四）"),
          d("notice95.item.91", "在宅復帰支援機能加算の基準（九十一）"),
        ],
      },
      {
        id: "national-remuneration-care-medical-institution-notice96",
        title: "施設基準（告示第96号）",
        readerSummary: "介護医療院サービスの施設基準、別に厚生労働大臣が定める基準および安全対策体制加算の施設基準。",
        basis: [
          d("notice96.item.68", "介護医療院サービスの施設基準（六十八）"),
          d("notice96.item.68-2", "介護医療院サービスに係る別基準（六十八の二）"),
          d("notice96.item.68-7", "安全対策体制加算の施設基準（六十八の七）"),
          d("notice96.item.68-6", "重度認知症疾患療養体制加算に係る施設基準（六十八の六）"),
        ],
      },
    ],
  },

  "preventive-homebath": {
    serviceId: "preventive-homebath",
    heading: defaultHeading,
    intro: introFor("介護予防訪問入浴介護に適用される告示第95号（減算・加算基準）および告示第96号（施設基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-preventive-homebath-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "高齢者虐待防止措置未実施減算および業務継続計画未策定減算の基準。",
        basis: [
          d("notice95.item.100-10", "高齢者虐待防止措置未実施減算の基準（百の十）"),
          d("notice95.item.100-11", "業務継続計画未策定減算の基準（百の十一）"),
        ],
      },
      {
        id: "national-remuneration-preventive-homebath-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "認知症専門ケア加算、サービス提供体制強化加算、介護職員等処遇改善加算（準用元を含む）の基準。",
        basis: [
          d("notice95.item.3-4", "認知症専門ケア加算の基準（三の四）"),
          d("notice95.item.101", "サービス提供体制強化加算の基準（百一）"),
          d("notice95.item.5", "サービス提供体制強化加算の準用元基準（五）"),
          d("notice95.item.102", "介護職員等処遇改善加算の基準（百二）"),
          d("notice95.item.4", "介護職員等処遇改善加算の準用元基準（四）"),
        ],
      },
      {
        id: "national-remuneration-preventive-homebath-notice96",
        title: "施設基準（告示第96号）",
        readerSummary: "介護予防訪問入浴介護費の注8に係る施設基準。",
        basis: [d("notice96.item.69", "介護予防訪問入浴介護費の注8に係る施設基準（六十九）")],
      },
    ],
  },

  "preventive-homenursing": {
    serviceId: "preventive-homenursing",
    heading: defaultHeading,
    intro: introFor("介護予防訪問看護に適用される告示第95号（減算・加算基準）および告示第96号（施設基準）の主な規定です。"),
    topics: [
      {
        id: "national-remuneration-preventive-homenursing-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "高齢者虐待防止措置未実施減算および業務継続計画未策定減算の基準。",
        basis: [
          d("notice95.item.102-2", "高齢者虐待防止措置未実施減算の基準（百二の二）"),
          d("notice95.item.102-3", "業務継続計画未策定減算の基準（百二の三）"),
        ],
      },
      {
        id: "national-remuneration-preventive-homenursing-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "緊急時介護予防訪問看護・専門管理・看護体制強化・口腔連携強化・サービス提供体制強化・処遇改善の各加算基準。",
        basis: [
          d("notice95.item.103", "緊急時介護予防訪問看護加算の基準（百三）"),
          d("notice95.item.103-2", "専門管理加算の基準（百三の二）"),
          d("notice95.item.104", "看護体制強化加算の基準（百四）"),
          d("notice95.item.104-2", "口腔連携強化加算の基準（百四の二）"),
          d("notice95.item.105", "サービス提供体制強化加算の基準（百五）"),
          d("notice95.item.105-2", "介護職員等処遇改善加算の基準（百五の二）"),
          d("notice95.item.10-2", "介護職員等処遇改善加算の準用元基準（十の二）"),
        ],
      },
      {
        id: "national-remuneration-preventive-homenursing-notice96",
        title: "施設基準（告示第96号）",
        readerSummary: "介護予防訪問看護費の注9に係る施設基準。",
        basis: [d("notice96.item.70", "介護予防訪問看護費の注9に係る施設基準（七十）")],
      },
    ],
  },

  "preventive-homerehab": {
    serviceId: "preventive-homerehab",
    heading: defaultHeading,
    intro: introFor("介護予防訪問リハビリテーションに適用される告示第95号（減算・加算基準）および告示第96号（施設基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-preventive-homerehab-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "高齢者虐待防止措置未実施減算および業務継続計画未策定減算の基準。",
        basis: [
          d("notice95.item.105-3", "高齢者虐待防止措置未実施減算の基準（百五の三）"),
          d("notice95.item.105-4", "業務継続計画未策定減算の基準（百五の四）"),
        ],
      },
      {
        id: "national-remuneration-preventive-homerehab-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "口腔連携強化加算、サービス提供体制強化加算、介護職員等処遇改善加算（準用元を含む）の基準。",
        basis: [
          d("notice95.item.105-5", "口腔連携強化加算の基準（百五の五）"),
          d("notice95.item.12-2", "口腔連携強化加算の準用元基準（十二の二）"),
          d("notice95.item.106", "サービス提供体制強化加算の基準（百六）"),
          d("notice95.item.14", "サービス提供体制強化加算の準用元基準（十四）"),
          d("notice95.item.106-3-2", "介護職員等処遇改善加算の基準（百六の三の二）"),
          d("notice95.item.10-2", "介護職員等処遇改善加算の準用元基準（十の二）"),
        ],
      },
      {
        id: "national-remuneration-preventive-homerehab-notice96",
        title: "施設基準（告示第96号）",
        readerSummary: "介護予防訪問リハビリテーション費の注6に係る施設基準。",
        basis: [d("notice96.item.71", "介護予防訪問リハビリテーション費の注6に係る施設基準（七十一）")],
      },
    ],
  },

  "preventive-homecaremanagement": {
    serviceId: "preventive-homecaremanagement",
    heading: defaultHeading,
    intro: introFor("介護予防居宅療養管理指導に適用される告示第96号（施設基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-preventive-homecaremanagement-notice96",
        title: "施設基準（告示第96号）",
        readerSummary: "介護予防居宅療養管理指導費の各注（注3〜注5・注7・注8）に係る施設基準および準用元基準。",
        basis: [
          d("notice96.item.71-2", "介護予防居宅療養管理指導費の注3〜注5の施設基準（七十一の二）"),
          d("notice96.item.71-2-2", "介護予防居宅療養管理指導費のハ(1)(2)注7の施設基準（七十一の二の二）"),
          d("notice96.item.71-2-3", "介護予防居宅療養管理指導費のハ(1)(2)注8の施設基準（七十一の二の三）"),
          d("notice96.item.4-5", "居宅療養管理指導費ハ(1)(2)注7の準用元施設基準（四の五）"),
          d("notice96.item.4-6", "居宅療養管理指導費ハ(1)(2)注8の準用元施設基準（四の六）"),
        ],
      },
    ],
  },

  "preventive-dayrehab": {
    serviceId: "preventive-dayrehab",
    heading: defaultHeading,
    intro: introFor("介護予防通所リハビリテーションに適用される告示第27号（定員超過・人員欠如）および告示第95号（主な減算・加算基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-preventive-dayrehab-notice27",
        title: "定員超過・人員欠如時の算定方法（告示第27号）",
        readerSummary: "利用者の数の基準および医師等の員数欠如に伴う算定方法。",
        basis: [d("notice27.item.16", "利用者の数・医師等の員数基準と算定方法（十六）")],
      },
      {
        id: "national-remuneration-preventive-dayrehab-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "高齢者虐待防止措置未実施減算および業務継続計画未策定減算の基準。",
        basis: [
          d("notice95.item.106-4", "高齢者虐待防止措置未実施減算の基準（百六の四）"),
          d("notice95.item.106-5", "業務継続計画未策定減算の基準（百六の五）"),
        ],
      },
      {
        id: "national-remuneration-preventive-dayrehab-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "生活行為向上リハ・一体的サービス提供・栄養アセスメント/改善・口腔機能向上・サービス提供体制強化・処遇改善の主要基準。",
        basis: [
          d("notice95.item.106-6", "生活行為向上リハビリテーション実施加算の基準（百六の六）"),
          d("notice95.item.109", "一体的サービス提供加算の基準（百九）"),
          d("notice95.item.18-2", "栄養アセスメント加算の基準（十八の二）"),
          d("notice95.item.19", "栄養改善加算の基準（十九）"),
          d("notice95.item.107-2", "口腔・栄養スクリーニング加算の基準（百七の二）"),
          d("notice95.item.108", "口腔機能向上加算の基準（百八）"),
          d("notice95.item.113", "サービス提供体制強化加算の基準（百十三）"),
          d("notice95.item.114", "介護職員等処遇改善加算の基準（百十四）"),
          d("notice95.item.18", "若年性認知症利用者受入加算の基準（十八）"),
        ],
      },
      {
        id: "national-remuneration-preventive-dayrehab-notice96",
        title: "主な施設基準（告示第96号）",
        readerSummary: "加算の算定に係る施設基準（告示第96号）。",
        basis: [
          d("notice96.item.71-3", "生活行為向上リハビリテーション実施加算に係る施設基準（七十一の三）"),
        ],
      },
    ],
  },

  "preventive-shortstay-life": {
    serviceId: "preventive-shortstay-life",
    heading: defaultHeading,
    intro: introFor("介護予防短期入所生活介護に適用される告示第27号（定員超過・人員欠如）および告示第95号（主な減算・加算基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-preventive-shortstay-life-notice27",
        title: "定員超過・人員欠如時の算定方法（告示第27号）",
        readerSummary: "利用者の数の基準および介護職員等の員数欠如に伴う算定方法。",
        basis: [d("notice27.item.17", "利用者の数・介護職員等の員数基準と算定方法（十七）")],
      },
      {
        id: "national-remuneration-preventive-shortstay-life-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "身体拘束廃止未実施・高齢者虐待防止措置未実施・業務継続計画未策定の各減算基準。",
        basis: [
          d("notice95.item.114-3-2", "身体拘束廃止未実施減算の基準（百十四の三の二）"),
          d("notice95.item.114-3-3", "高齢者虐待防止措置未実施減算の基準（百十四の三の三）"),
          d("notice95.item.114-3-4", "業務継続計画未策定減算の基準（百十四の三の四）"),
        ],
      },
      {
        id: "national-remuneration-preventive-shortstay-life-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "生活相談員配置等・生活機能向上連携・個別機能訓練・口腔連携強化・生産性向上推進体制・サービス提供体制強化・処遇改善の主要基準。",
        basis: [
          d("notice95.item.34-4", "生活相談員配置等加算の基準（三十四の四）"),
          d("notice95.item.114-4", "生活機能向上連携加算の基準（百十四の四）"),
          d("notice95.item.115", "個別機能訓練加算の基準（百十五）"),
          d("notice95.item.115-2", "口腔連携強化加算の基準（百十五の二）"),
          d("notice95.item.115-3", "生産性向上推進体制加算の基準（百十五の三）"),
          d("notice95.item.116", "サービス提供体制強化加算の基準（百十六）"),
          d("notice95.item.117", "介護職員等処遇改善加算の基準（百十七）"),
          d("notice95.item.3-5", "認知症専門ケア加算の基準（三の五）"),
          d("notice95.item.18", "若年性認知症利用者受入加算の基準（十八）"),
          d("notice95.item.35", "療養食加算の基準（三十五）"),
        ],
      },
    ],
  },

  "preventive-shortstay-medical": {
    serviceId: "preventive-shortstay-medical",
    heading: defaultHeading,
    intro: introFor("介護予防短期入所療養介護に適用される告示第27号（定員超過・人員欠如）および告示第95号（主な減算・加算基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-preventive-shortstay-medical-notice27",
        title: "定員超過・人員欠如時の算定方法（告示第27号）",
        readerSummary: "利用者の数の基準および医師等の員数欠如に伴う算定方法。",
        basis: [d("notice27.item.18", "利用者の数・医師等の員数基準と算定方法（十八）")],
      },
      {
        id: "national-remuneration-preventive-shortstay-medical-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "身体拘束廃止未実施・高齢者虐待防止措置未実施・業務継続計画未策定の各減算基準。",
        basis: [
          d("notice95.item.117-3-2", "身体拘束廃止未実施減算の基準（百十七の三の二）"),
          d("notice95.item.117-3-3", "高齢者虐待防止措置未実施減算の基準（百十七の三の三）"),
          d("notice95.item.117-3-4", "業務継続計画未策定減算の基準（百十七の三の四）"),
        ],
      },
      {
        id: "national-remuneration-preventive-shortstay-medical-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "認知症専門ケア・療養食・口腔連携強化・生産性向上推進体制・サービス提供体制強化・処遇改善の主要基準。",
        basis: [
          d("notice95.item.3-5", "認知症専門ケア加算の基準（三の五）"),
          d("notice95.item.35", "療養食加算の基準（三十五）"),
          d("notice95.item.117-6", "口腔連携強化加算の基準（百十七の六）"),
          d("notice95.item.117-7", "生産性向上推進体制加算の基準（百十七の七）"),
          d("notice95.item.118", "サービス提供体制強化加算の基準（百十八）"),
          d("notice95.item.119", "介護職員等処遇改善加算の基準（百十九）"),
          d("notice95.item.18", "若年性認知症利用者受入加算の基準（十八）"),
          d("notice95.item.117-4", "在宅復帰・在宅療養支援機能加算の基準（百十七の四）"),
          d("notice95.item.117-5", "総合医学管理加算の基準（百十七の五）"),
        ],
      },
      {
        id: "national-remuneration-preventive-shortstay-medical-notice96",
        title: "主な施設基準（告示第96号）",
        readerSummary: "加算の算定に係る施設基準（告示第96号）。",
        basis: [
          d("notice96.item.79", "療養体制維持特別加算に係る施設基準（七十九）"),
        ],
      },
    ],
  },

  "preventive-specific-facility": {
    serviceId: "preventive-specific-facility",
    heading: defaultHeading,
    intro: introFor("介護予防特定施設入居者生活介護に適用される告示第27号（人員欠如）および告示第95号（主な減算・加算基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-preventive-specific-facility-notice27",
        title: "人員欠如時の算定方法（告示第27号）",
        readerSummary: "看護職員等の員数の基準および欠如時の算定方法。",
        basis: [d("notice27.item.19", "看護職員等の員数基準と算定方法（十九）")],
      },
      {
        id: "national-remuneration-preventive-specific-facility-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "身体拘束廃止未実施・高齢者虐待防止措置未実施・業務継続計画未策定の各減算基準。",
        basis: [
          d("notice95.item.119-4", "身体拘束廃止未実施減算の基準（百十九の四）"),
          d("notice95.item.119-4-2", "高齢者虐待防止措置未実施減算の基準（百十九の四の二）"),
          d("notice95.item.119-4-3", "業務継続計画未策定減算の基準（百十九の四の三）"),
        ],
      },
      {
        id: "national-remuneration-preventive-specific-facility-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "生活機能向上連携・口腔栄養スクリーニング・感染対策向上・生産性向上推進体制・サービス提供体制強化・処遇改善の主要基準。",
        basis: [
          d("notice95.item.119-5", "生活機能向上連携加算の基準（百十九の五）"),
          d("notice95.item.42-6", "口腔・栄養スクリーニング加算の基準（四十二の六）"),
          d("notice95.item.119-6", "高齢者施設等感染対策向上加算の基準（百十九の六）"),
          d("notice95.item.119-7", "生産性向上推進体制加算の基準（百十九の七）"),
          d("notice95.item.120", "サービス提供体制強化加算の基準（百二十）"),
          d("notice95.item.121", "介護職員等処遇改善加算の基準（百二十一）"),
          d("notice95.item.3-5", "認知症専門ケア加算の基準（三の五）"),
          d("notice95.item.42-5", "若年性認知症入居者受入加算の基準（四十二の五）"),
        ],
      },
    ],
  },

  "preventive-welfare-equipment-rental": {
    serviceId: "preventive-welfare-equipment-rental",
    heading: defaultHeading,
    intro: introFor("介護予防福祉用具貸与に適用される告示第95号（減算基準）および告示第96号（施設基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-preventive-welfare-equipment-rental-notice95",
        title: "減算の基準（告示第95号）",
        readerSummary: "高齢者虐待防止措置未実施減算および業務継続計画未策定減算の基準。",
        basis: [
          d("notice95.item.121-3-2", "高齢者虐待防止措置未実施減算の基準（百二十一の三の二）"),
          d("notice95.item.121-3-3", "業務継続計画未策定減算の基準（百二十一の三の三）"),
        ],
      },
      {
        id: "national-remuneration-preventive-welfare-equipment-rental-notice96",
        title: "施設基準（告示第96号）",
        readerSummary: "介護予防福祉用具貸与費の注4に係る施設基準。",
        basis: [d("notice96.item.83", "介護予防福祉用具貸与費の注4に係る施設基準（八十三）")],
      },
    ],
  },

  "preventive-dementia-dayservice": {
    serviceId: "preventive-dementia-dayservice",
    heading: defaultHeading,
    intro: introFor("介護予防認知症対応型通所介護に適用される告示第27号（定員超過・人員欠如）および告示第95号（主な減算・加算基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-preventive-dementia-dayservice-notice27",
        title: "定員超過・人員欠如時の算定方法（告示第27号）",
        readerSummary: "利用者の数の基準および看護職員等の員数欠如に伴う算定方法。",
        basis: [d("notice27.item.20", "利用者の数・看護職員等の員数基準と算定方法（二十）")],
      },
      {
        id: "national-remuneration-preventive-dementia-dayservice-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "高齢者虐待防止措置未実施減算および業務継続計画未策定減算の基準。",
        basis: [
          d("notice95.item.121-3-4", "高齢者虐待防止措置未実施減算の基準（百二十一の三の四）"),
          d("notice95.item.121-3-5", "業務継続計画未策定減算の基準（百二十一の三の五）"),
        ],
      },
      {
        id: "national-remuneration-preventive-dementia-dayservice-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "入浴介助・生活機能向上連携・栄養アセスメント/改善・口腔機能向上・サービス提供体制強化・処遇改善の主要基準。",
        basis: [
          d("notice95.item.14-6", "入浴介助加算の基準（十四の六）"),
          d("notice95.item.121-4", "生活機能向上連携加算の基準（百二十一の四）"),
          d("notice95.item.18-2", "栄養アセスメント加算の基準（十八の二）"),
          d("notice95.item.19", "栄養改善加算の基準（十九）"),
          d("notice95.item.19-2", "口腔・栄養スクリーニング加算の基準（十九の二）"),
          d("notice95.item.121-5", "口腔機能向上加算の基準（百二十一の五）"),
          d("notice95.item.122", "サービス提供体制強化加算の基準（百二十二）"),
          d("notice95.item.123", "介護職員等処遇改善加算の基準（百二十三）"),
          d("notice95.item.18", "若年性認知症利用者受入加算の基準（十八）"),
        ],
      },
    ],
  },

  "preventive-small-scale-multifunctional": {
    serviceId: "preventive-small-scale-multifunctional",
    heading: defaultHeading,
    intro: introFor("介護予防小規模多機能型居宅介護に適用される告示第27号（登録者超過・人員欠如）および告示第95号（主な減算・加算基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-preventive-small-scale-multifunctional-notice27",
        title: "登録者超過・人員欠如時の算定方法（告示第27号）",
        readerSummary: "登録者の数の基準および従業者の員数欠如に伴う算定方法。",
        basis: [d("notice27.item.21", "登録者の数・従業者の員数基準と算定方法（二十一）")],
      },
      {
        id: "national-remuneration-preventive-small-scale-multifunctional-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "身体拘束廃止未実施・高齢者虐待防止措置未実施・業務継続計画未策定の各減算基準。",
        basis: [
          d("notice95.item.123-4", "身体拘束廃止未実施減算の基準（百二十三の四）"),
          d("notice95.item.123-5", "高齢者虐待防止措置未実施減算の基準（百二十三の五）"),
          d("notice95.item.123-6", "業務継続計画未策定減算の基準（百二十三の六）"),
        ],
      },
      {
        id: "national-remuneration-preventive-small-scale-multifunctional-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "若年性認知症利用者受入・口腔栄養スクリーニング・生産性向上推進体制・サービス提供体制強化・処遇改善の各加算基準。",
        basis: [
          d("notice95.item.18", "若年性認知症利用者受入加算の基準（十八）"),
          d("notice95.item.42-6", "口腔・栄養スクリーニング加算の基準（四十二の六）"),
          d("notice95.item.125-2", "生産性向上推進体制加算の基準（百二十五の二）"),
          d("notice95.item.126", "サービス提供体制強化加算の基準（百二十六）"),
          d("notice95.item.127", "介護職員等処遇改善加算の基準（百二十七）"),
          d("notice95.item.125", "総合マネジメント体制強化加算の基準（百二十五）"),
        ],
      },
    ],
  },

  "preventive-dementia-group-home": {
    serviceId: "preventive-dementia-group-home",
    heading: defaultHeading,
    intro: introFor("介護予防認知症対応型共同生活介護に適用される告示第27号（定員超過・人員欠如）および告示第95号（主な減算・加算基準）の規定です。"),
    topics: [
      {
        id: "national-remuneration-preventive-dementia-group-home-notice27",
        title: "定員超過・人員欠如時の算定方法（告示第27号）",
        readerSummary: "利用者の数の基準および従業者の員数欠如に伴う算定方法。",
        basis: [d("notice27.item.22", "利用者の数・従業者の員数基準と算定方法（二十二）")],
      },
      {
        id: "national-remuneration-preventive-dementia-group-home-notice95-deductions",
        title: "減算の基準（告示第95号）",
        readerSummary: "身体拘束廃止未実施・高齢者虐待防止措置未実施・業務継続計画未策定の各減算基準。",
        basis: [
          d("notice95.item.127-4", "身体拘束廃止未実施減算の基準（百二十七の四）"),
          d("notice95.item.127-4-2", "高齢者虐待防止措置未実施減算の基準（百二十七の四の二）"),
          d("notice95.item.127-4-3", "業務継続計画未策定減算の基準（百二十七の四の三）"),
        ],
      },
      {
        id: "national-remuneration-preventive-dementia-group-home-notice95-additions",
        title: "主な加算の基準（告示第95号）",
        readerSummary: "認知症専門ケア・認知症チームケア推進・栄養管理体制・口腔衛生管理体制・感染対策向上・生産性向上推進体制・サービス提供体制強化・処遇改善の主要基準。",
        basis: [
          d("notice95.item.3-5", "認知症専門ケア加算の基準（三の五）"),
          d("notice95.item.58-5-2", "認知症チームケア推進加算の基準（五十八の五の二）"),
          d("notice95.item.127-6", "栄養管理体制加算の基準（百二十七の六）"),
          d("notice95.item.68", "口腔衛生管理体制加算の基準（六十八）"),
          d("notice95.item.127-7", "高齢者施設等感染対策向上加算の基準（百二十七の七）"),
          d("notice95.item.127-8", "生産性向上推進体制加算の基準（百二十七の八）"),
          d("notice95.item.128", "サービス提供体制強化加算の基準（百二十八）"),
          d("notice95.item.129", "介護職員等処遇改善加算の基準（百二十九）"),
          d("notice95.item.18", "若年性認知症利用者受入加算の基準（十八）"),
          d("notice95.item.42-6", "口腔・栄養スクリーニング加算の基準（四十二の六）"),
        ],
      },
      {
        id: "national-remuneration-preventive-dementia-group-home-notice96",
        title: "主な施設基準（告示第96号）",
        readerSummary: "加算の算定に係る施設基準（告示第96号）。",
        basis: [
          d("notice96.item.86", "夜間支援体制加算に係る施設基準（八十六）"),
        ],
      },
    ],
  },
};

const deductionsHeading = "減算に関する国の大臣基準・算定方法（別告示）を読む";
const additionsHeading = "加算・施設基準に関する国の大臣基準（別告示）を読む";

function deriveFilteredRemunerationConfigs(
  mode: "deductions" | "additions",
): Partial<Record<string, Tier1StaffingConfig>> {
  const result: Partial<Record<string, Tier1StaffingConfig>> = {};
  for (const [serviceId, config] of Object.entries(nonDayserviceRemunerationConfigs)) {
    if (!config) continue;
    const topics = config.topics
      .filter(topic => {
        if (mode === "deductions") {
          return (
            topic.id.endsWith("-notice27") ||
            topic.id.endsWith("-notice95-deductions") ||
            topic.id.endsWith("-notice95")
          );
        }
        return (
          topic.id.endsWith("-notice95-additions") ||
          topic.id.endsWith("-notice96") ||
          (serviceId === "preventive-support" && topic.id.endsWith("-notice95"))
        );
      })
      .map(topic => ({
        ...topic,
        id: topic.id.replace("national-remuneration-", `national-${mode}-`),
      }));
    if (topics.length === 0) continue;
    result[serviceId] = {
      serviceId,
      heading: mode === "deductions" ? deductionsHeading : additionsHeading,
      intro: config.intro,
      topics,
    };
  }
  return result;
}

export const nonDayserviceDeductionsConfigs: Partial<Record<string, Tier1StaffingConfig>> =
  deriveFilteredRemunerationConfigs("deductions");

export const nonDayserviceAdditionsConfigs: Partial<Record<string, Tier1StaffingConfig>> =
  deriveFilteredRemunerationConfigs("additions");
