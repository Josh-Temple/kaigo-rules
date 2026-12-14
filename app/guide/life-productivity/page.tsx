import Link from "next/link";
import { pageMetadata } from "../../../lib/site-metadata";
import nationalCorpus from "../../../data/shared/remuneration-delegated/national-corpus.json";
import { mergedQaCorpus, type MergedQaItem } from "../../../lib/qa-corpus";
import manifest from "../../../data/services/manifest.json";

export const metadata = pageMetadata(
  "LIFE関連加算（ADL維持等加算・科学的介護推進体制加算等）・生産性向上推進体制加算の横断解説",
  "ADL維持等加算（Barthel Index・評価対象期間・調整済ADL利得）や科学的介護推進体制加算・褥瘡マネジメント・排せつ支援・自立支援促進など主要LIFE関連加算の提出頻度・様式・国保中央会移管対応・公式ガイドPDF・Q&A、および生産性向上推進体制加算（Ⅰ/Ⅱ）を横断的に整理しています。",
  "/guide/life-productivity",
);

const ADL_SERVICE_IDS = new Set([
  "dayservice",
  "community-dayservice",
  "dementia-dayservice",
  "specific-facility",
  "community-specific-facility",
  "elderly-welfare-facility",
  "community-elderly-facility",
]);

const PRODUCTIVITY_SERVICE_IDS = new Set([
  "shortstay-life",
  "shortstay-medical",
  "specific-facility",
  "small-scale-multifunctional",
  "dementia-group-home",
  "community-specific-facility",
  "community-elderly-facility",
  "nursing-small-scale-multifunctional",
  "elderly-welfare-facility",
  "elderly-health-facility",
  "care-medical-institution",
  "preventive-shortstay-life",
  "preventive-shortstay-medical",
  "preventive-specific-facility",
  "preventive-small-scale-multifunctional",
  "preventive-dementia-group-home",
]);

const LIFE_FACILITY_SERVICE_IDS = new Set([
  "community-elderly-facility",
  "elderly-welfare-facility",
  "elderly-health-facility",
  "care-medical-institution",
]);

const LIFE_RELATED_SERVICE_IDS = new Set([
  "dayservice",
  "dayrehab",
  "homerehab",
  "community-dayservice",
  "dementia-dayservice",
  "specific-facility",
  "small-scale-multifunctional",
  "dementia-group-home",
  "community-specific-facility",
  "nursing-small-scale-multifunctional",
  "preventive-homerehab",
  "preventive-dayrehab",
  "preventive-dementia-dayservice",
]);

const SELECTED_QA_IDS = [
  "qa.mhlw.fce720051d5fe8d04f15",
  "qa.mhlw.fc812a31b1e8f6c835e4",
  "qa.mhlw.0e592fa36cea9eb4fcb3",
  "qa.mhlw.6c8dd7cd3e5e9ee9ec69",
  "qa.mhlw.82f36970de2c99e1aa39",
  "qa.mhlw.a770a6a39d603ea33800",
  "qa.mhlw.01491160ec4757ec23f4",
  "qa.mhlw.48ffbb7ab860cefa32b7",
  "qa.mhlw.c7a1b6f977d952072c00",
  "qa.mhlw.501ea83302c92883ae33",
  "qa.mhlw.ccac8e3fa497c4b41ecc",
  "qa.mhlw.901e3f1dc0d61f008c87",
  "qa.mhlw.19df94cb8132499203f2",
  "qa.mhlw.8707935d3a596b22750e",
  "qa.mhlw.eb74568914d714e71c15",
  "qa.mhlw.a071af6420181db256a3",
];

type CorpusNode = {
  heading?: string;
  official_text?: string;
};

export default function LifeProductivityGuidePage() {
  const nodes = (nationalCorpus as { nodes: CorpusNode[] }).nodes;
  const adlNode = nodes.find((n) =>
    (n.heading ?? "").startsWith(
      "十六の二 通所介護費、特定施設入居者生活介護費、地域密着型通所介護費、認知症対応型通所介護費、地域密着型特定施設入居者生活介護費、地域密着型介護老人福祉施設入所者生活介護費及び介護福祉施設サービスにおけるADL維持等加算の基準",
    ),
  );
  const lifeTokuyoNode = nodes.find((n) =>
    (n.heading ?? "").startsWith(
      "七十一の五 地域密着型介護老人福祉施設入所者生活介護費及び介護福祉施設サービスにおける科学的介護推進体制加算の基準",
    ),
  );
  const lifeRokenNode = nodes.find((n) =>
    (n.heading ?? "").startsWith(
      "九十二の三 介護保健施設サービス及び介護医療院サービスにおける科学的介護推進体制加算の基準",
    ),
  );
  const bedsoreNode = nodes.find((n) =>
    (n.heading ?? "").startsWith(
      "七十一の二 地域密着型介護老人福祉施設入所者生活介護費、看護小規模多機能型居宅介護費、介護福祉施設サービス及び介護保健施設サービスにおける褥瘡マネジメント加算の基準",
    ),
  );
  const excretionNode = nodes.find((n) =>
    (n.heading ?? "").startsWith(
      "七十一の三 地域密着型介護老人福祉施設入所者生活介護費、看護小規模多機能型居宅介護費、介護福祉施設サービス、介護保健施設サービス及び介護医療院サービスにおける排せつ支援加算の基準",
    ),
  );
  const independenceNode = nodes.find((n) =>
    (n.heading ?? "").startsWith(
      "七十一の四 地域密着型介護老人福祉施設入所者生活介護費、介護福祉施設サービス、介護保健施設サービス及び介護医療院サービスにおける自立支援促進加算の基準",
    ),
  );
  const productivityNode = nodes.find((n) =>
    (n.heading ?? "").startsWith(
      "三十七の三 短期入所生活介護費における生産性向上推進体制加算の基準",
    ),
  );

  const qaMap = new Map(mergedQaCorpus.map((item) => [item.id, item]));
  const selectedQas = SELECTED_QA_IDS.map((id) => qaMap.get(id)).filter(
    (item): item is MergedQaItem => Boolean(item),
  );

  const services = (
    manifest as { services: Array<{ service_id: string; label: string }> }
  ).services;
  const adlServices = services.filter((s) => ADL_SERVICE_IDS.has(s.service_id));
  const productivityServices = services.filter((s) =>
    PRODUCTIVITY_SERVICE_IDS.has(s.service_id),
  );
  const lifeFacilityServices = services.filter((s) =>
    LIFE_FACILITY_SERVICE_IDS.has(s.service_id),
  );
  const lifeRelatedServices = services.filter((s) =>
    LIFE_RELATED_SERVICE_IDS.has(s.service_id),
  );

  return (
    <article className="answer-page wide-page">
      <p className="eyebrow">DIGITAL &amp; QUALITY GUIDE / LIFE・ADL維持等加算・生産性向上</p>
      <h1>LIFE関連加算（ADL維持等加算・科学的介護推進体制加算等）・生産性向上推進体制加算の横断解説</h1>
      <p className="lead">
        科学的介護情報システム（LIFE）へのデータ提出とフィードバック活用を評価するLIFE関連加算（特に実務上つまずきやすいADL維持等加算、科学的介護推進体制加算、褥瘡マネジメント・排せつ支援・自立支援促進・機能訓練・リハマネ・口腔栄養系加算）と、
        介護テクノロジー導入・業務改善を評価する生産性向上推進体制加算（Ⅰ/Ⅱ）について、
        厚生労働省告示第95号・老老発0315第4号（事務処理手順・様式例）・令和8年4月21日移管事務連絡および公式Q&amp;Aに基づき横断的に整理しています。
      </p>

      <div className="notice">
        <strong>現行性・原典確認について</strong>
        <br />
        LIFEの様式仕様・CSV連携要件、国保中央会運用LIFEへの移行手順、生産性向上推進体制加算の実績報告様式・提出期限、
        および各サービスの加算単位数は、最新の厚生労働省老健局長通知・事務連絡および指定権者の案内を必ず原典で確認してください。
      </div>

      <nav className="additions-toc" aria-label="このページの目次">
        <p className="additions-toc-title">
          <strong>このページの目次</strong>
        </p>
        <ul>
          <li><a href="#life-overview">1. 制度の枠組みと対象サービス</a></li>
          <li><a href="#adl-maintenance">2. ADL維持等加算（Ⅰ/Ⅱ）の詳細解説（BI評価・評価対象期間・調整済ADL利得）</a></li>
          <li><a href="#life-comparison">3. 主なLIFE関連加算・生産性向上加算の提出頻度・様式・要件比較</a></li>
          <li><a href="#life-operations">4. データ提出ルール・猶予・国保中央会LIFEへの移管対応（令和8年5月〜）</a></li>
          <li><a href="#life-official-pdfs">5. 厚生労働省・国保中央会 公式LIFEガイドPDF・一次資料</a></li>
          <li><a href="#life-checklist">6. 導入・ADL維持等加算・データ提出・実績報告の実務チェックリスト</a></li>
          <li><a href="#life-statutes">7. 公式基準条文（厚生労働省告示第95号）</a></li>
          <li><a href="#life-qa">8. 関連する厚生労働省Q&amp;A</a></li>
        </ul>
      </nav>

      <section className="section" id="life-overview">
        <h2>1. 制度の枠組みと対象サービス</h2>
        <p>
          <strong>LIFE（科学的介護情報システム）関連加算</strong>は、利用者ごとのADL値・栄養状態・口腔機能・認知症の状況・褥瘡・排せつ・個別機能訓練計画等の情報をLIFEへ提出し、
          フィードバック情報等を活用してケア計画を見直すPDCAサイクルを評価する仕組みです。
          「全員提出が原則の加算（科学的介護推進体制・ADL維持等・褥瘡・排せつ・自立支援促進・栄養系）」と「対象計画の作成利用者ごとに提出する加算（個別機能訓練Ⅱ/Ⅲ・リハマネ・口腔系）」で運用ルールが異なるため、加算ごとの提出タイミングを整理しておくことが重要です。
        </p>
        <p>
          <strong>生産性向上推進体制加算（Ⅰ/Ⅱ）</strong>は、利用者の安全とケアの質の確保、職員の負担軽減を目的に、
          見守り機器・インカム・介護記録ソフト等の介護機器の活用、委員会での定期的な検討・点検、および事業年度ごとの厚生労働省への実績報告を評価します。
          なお、介護職員等処遇改善加算（Ⅰ）ロ・（Ⅱ）ロの連携要件とも結びついています（
          <Link href="/guide/shogu-kaizen">処遇改善加算の詳細解説を見る →</Link>）。
        </p>

        <h3>ADL維持等加算（Ⅰ/Ⅱ）の対象サービス（通所・特定施設・特養系：7サービス）</h3>
        <p className="meta">
          告示第95号「十六の二」の対象サービスです。各サービスの「加算」手引ページへ移動できます。
        </p>
        <ul className="handbook-checkpoints">
          {adlServices.map((s) => (
            <li key={s.service_id}>
              <Link href={`/handbook/${s.service_id}/additions`}>{s.label}</Link>
            </li>
          ))}
        </ul>

        <h3>科学的介護推進体制加算（Ⅰ/Ⅱ）の告示第95号基準対象（施設系：4サービス）</h3>
        <p className="meta">
          施設系4サービスでは、基本情報のみの加算（Ⅰ）に加え、疾病・服薬等の情報提出を含む加算（Ⅱ）が設けられています。
        </p>
        <ul className="handbook-checkpoints">
          {lifeFacilityServices.map((s) => (
            <li key={s.service_id}>
              <Link href={`/handbook/${s.service_id}/additions`}>{s.label}</Link>
            </li>
          ))}
        </ul>

        <h3>主なLIFE関連加算（科学的介護推進体制・個別機能訓練・リハマネ・口腔・栄養等）の対象（通所・訪問リハ・居住・多機能系：13サービス）</h3>
        <p className="meta">各サービスの「加算」手引ページで個別のLIFE提出要件を確認できます。</p>
        <ul className="handbook-checkpoints">
          {lifeRelatedServices.map((s) => (
            <li key={s.service_id}>
              <Link href={`/handbook/${s.service_id}/additions`}>{s.label}</Link>
            </li>
          ))}
        </ul>

        <h3>生産性向上推進体制加算（Ⅰ/Ⅱ）の対象サービス（施設・居住・多機能・短期入所系：16サービス）</h3>
        <p className="meta">各サービスの「加算」手引ページへ移動できます。</p>
        <ul className="handbook-checkpoints">
          {productivityServices.map((s) => (
            <li key={s.service_id}>
              <Link href={`/handbook/${s.service_id}/additions`}>{s.label}</Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" id="adl-maintenance">
        <h2>2. ADL維持等加算（Ⅰ/Ⅱ）の詳細解説（BI評価・評価対象期間・調整済ADL利得）</h2>
        <p>
          <strong>ADL維持等加算</strong>は、LIFE関連加算の中でも「評価対象期間と算定期間のズレ」「申出届出のタイミング」「Barthel Index（BI）の評価者・項目別提出」「調整済ADL利得の算出」が特にわかりにくい加算です。
          老老発0315第4号（令和6年3月15日）および告示第95号「十六の二」に基づき、実務の流れを4つのステップで整理します。
        </p>

        <h3>（1）算定要件の全体像（令和6年度改定後）</h3>
        <table>
          <thead>
            <tr>
              <th>要件項目</th>
              <th>ADL維持等加算（Ⅰ）</th>
              <th>ADL維持等加算（Ⅱ）</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>① 評価対象者の人数</strong></td>
              <td colSpan={2}>
                評価対象利用期間（当該事業所・施設の利用期間）が<strong>6か月を超える者</strong>の総数が<strong>10人以上</strong>であること
              </td>
            </tr>
            <tr>
              <td><strong>② LIFEへのADL値提出</strong></td>
              <td colSpan={2}>
                評価対象者全員について、<strong>評価対象利用開始月（初月）</strong>と<strong>その翌月から起算して6月目</strong>（6月目に利用がない場合は利用があった最終月）にBIでADL値を測定し、それぞれ<strong>翌月10日まで</strong>にLIFEへ提出すること
              </td>
            </tr>
            <tr>
              <td><strong>③ 調整済ADL利得の平均値</strong></td>
              <td><strong>1以上</strong></td>
              <td><strong>3以上</strong>（令和6年度改定で「2以上」から引き上げ）</td>
            </tr>
          </tbody>
        </table>

        <h3>（2）つまずきやすい4つの実務ポイント</h3>
        <ul>
          <li>
            <strong>「申出」届出は算定開始月の前年同月まで：</strong>
            新たにADL維持等加算を算定しようとする場合、算定を開始しようとする月の<strong>前年同月</strong>までに、体制等状況一覧表の「ADL維持等加算〔申出〕の有無」を「2 あり」として指定権者へ届け出る必要があります（Vol.952）。その後、12か月の評価対象期間中にデータを提出し、LIFE上でADL利得の基準を満たすことを確認して算定届出を行います（従来の国保連合会からの審査結果通知は廃止されています）。
          </li>
          <li>
            <strong>「初月」と「翌月から起算して6月目（＝7か月目相当）」の2時点提出：</strong>
            提出すべき情報は、事業所・施設の利用者全員分の①ADL値（BIの<strong>10項目ごとの値</strong>。合計値のみは不可）、②別紙様式1「基本情報」、③「初月対象又は6月後対象の該当」です。6月目にサービス利用がない場合は、利用があった最終月の情報を提出します。
          </li>
          <li>
            <strong>Barthel Index（BI）の10項目と「一定の研修」・読み替えルール：</strong>
            BIは「食事（0/5/10）」「椅子とベッド間の移乗（0/5/10/15）」「整容（0/5）」「トイレ動作（0/5/10）」「入浴（0/5）」「平地歩行（0/5/10/15）」「階段昇降（0/5/10）」「更衣（0/5/10）」「排便コントロール（0/5/10）」「排尿コントロール（0/5/10）」の10項目・100点満点で評価します。評価者はBI測定方法の研修受講や厚労省マニュアル・動画等で学習し、内部・外部のPT/OT/STからの指導研修履歴を管理します。初回評価者はPT等の同席の下で実施する等の質管理が求められます（Vol.965）。なお、読み替え精度が客観的に検証されたICFステージングからの読み替えも、BI研修受講・読み替え規則理解を前提に認められています（Vol.952）。
          </li>
          <li>
            <strong>調整済ADL利得の考え方（上位・下位各1割を除外して平均）：</strong>
            各評価対象者について「6月目のADL値 − 初月のADL値」に初月ADL値や要介護認定状況等に応じた調整値を加えた「調整済ADL利得」を算出し、<strong>調整済ADL利得の上位1割および下位1割の者を除いた</strong>平均値で判定します（LIFE上で自動算出）。令和6年度改定では加算（Ⅱ）の基準が「2以上→3以上」へ引き上げられた一方、調整係数の計算方法が簡素化されました。
          </li>
        </ul>
      </section>

      <section className="section" id="life-comparison">
        <h2>3. 主なLIFE関連加算・生産性向上加算の提出頻度・様式・要件比較</h2>
        <p className="meta">
          出典：老老発0315第4号（令和6年3月15日）「科学的介護情報システム（LIFE）関連加算に関する基本的な考え方並びに事務処理手順及び様式例の提示について」
        </p>
        <table>
          <thead>
            <tr>
              <th>加算名</th>
              <th>提出対象・様式例</th>
              <th>提出頻度（いずれも翌月10日まで）</th>
              <th>つまずきやすい要件・上位区分ポイント</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>科学的介護推進体制加算（Ⅰ/Ⅱ）</strong></td>
              <td>原則<strong>利用者全員</strong>／別紙様式1（通所・居住）または別紙様式2（施設）＋別紙様式3（生活・認知機能尺度）</td>
              <td>算定開始月・新規利用開始月・利用終了月＋<strong>少なくとも3月ごと</strong></td>
              <td>施設系の加算（Ⅱ）は「総論」の診断名・服薬情報も提出。自由記載・任意項目は提出不要</td>
            </tr>
            <tr>
              <td><strong>ADL維持等加算（Ⅰ/Ⅱ）</strong></td>
              <td>原則<strong>利用者全員</strong>／別紙様式1「基本情報」＋BI項目別値＋初月/6月後区分</td>
              <td>評価対象利用開始月（初月）と<strong>翌月から起算して6月目</strong></td>
              <td>6か月超利用者が10人以上。上位・下位1割除外の調整済ADL利得平均がⅠは1以上、Ⅱは3以上</td>
            </tr>
            <tr>
              <td><strong>個別機能訓練加算（Ⅱ）・（Ⅲ）</strong></td>
              <td>計画作成利用者／生活機能チェックシート（様式3-2）・個別機能訓練計画書（様式3-3）</td>
              <td>新規計画作成月・計画変更月＋<strong>少なくとも3月に1回</strong></td>
              <td>加算（Ⅲ）は栄養マネジメント強化加算・口腔衛生管理加算（Ⅱ）との一体的取組の提出が必要</td>
            </tr>
            <tr>
              <td><strong>リハマネ加算（ロ）・（ハ）／リハマネ計画書情報加算（Ⅰ）・（Ⅱ）</strong></td>
              <td>対象利用者／リハビリテーション計画書（様式2-2-1・2-2-2）</td>
              <td>新規作成月・変更月＋<strong>少なくとも3月に1回</strong>（短期集中リハⅠは入所月〜3月目まで月1回）</td>
              <td>訪問リハは診療未実施減算の有無・外部医師研修受講状況も提出。通所リハ（ハ）は口腔・栄養項目も提出</td>
            </tr>
            <tr>
              <td><strong>褥瘡マネジメント加算（Ⅰ/Ⅱ）</strong></td>
              <td>原則<strong>利用者全員</strong>／褥瘡スクリーニング・ケア計画書（別紙様式5）</td>
              <td>算定開始月・入所/利用開始月＋<strong>少なくとも3月に1回</strong></td>
              <td>褥瘡がある場合は「状態評価」「ケア計画」も提出。加算（Ⅱ）は褥瘡治癒またはリスク者の褥瘡発生なし</td>
            </tr>
            <tr>
              <td><strong>排せつ支援加算（Ⅰ/Ⅱ/Ⅲ）</strong></td>
              <td>原則<strong>利用者全員</strong>／排せつスクリーニング・支援計画書（別紙様式6）</td>
              <td>算定開始月・入所/利用開始月＋<strong>少なくとも3月に1回</strong></td>
              <td>医師または医師と連携した看護師が評価。加算（Ⅱ/Ⅲ）は排尿・排便改善、おむつ離脱、カテーテル抜去等の成果要件あり</td>
            </tr>
            <tr>
              <td><strong>自立支援促進加算</strong></td>
              <td>原則<strong>入所者全員</strong>／自立支援促進に関する評価・支援計画書（別紙様式7）</td>
              <td>算定開始月・入所月＋<strong>少なくとも3月に1回</strong></td>
              <td><strong>医師による医学的評価</strong>および支援計画策定等への医師参加が必須</td>
            </tr>
            <tr>
              <td><strong>栄養マネジメント強化加算／栄養アセスメント加算</strong></td>
              <td>原則<strong>利用者全員</strong>／栄養スクリーニング・アセスメント・モニタリング（様式4-1-1 / 4-3-1）</td>
              <td>実施/作成・変更月＋<strong>少なくとも3月に1回</strong></td>
              <td>経口維持加算（Ⅰ/Ⅱ）算定者は摂食・嚥下課題等も提出。通所で食事提供なし等の把握不能項目は提出不要</td>
            </tr>
            <tr>
              <td><strong>口腔衛生管理加算（Ⅱ）／口腔機能向上加算（Ⅱ）</strong></td>
              <td>対象利用者／口腔衛生管理実施計画（別紙様式3/1）または口腔機能向上計画書（様式6-4）</td>
              <td>新規作成月・変更月＋<strong>少なくとも3月に1回</strong></td>
              <td>義歯・栄養補給法・食事形態・誤嚥性肺炎既往・口腔の健康状態評価等を提出</td>
            </tr>
            <tr>
              <td><strong>かかりつけ医連携薬剤調整加算（Ⅱ）／薬剤管理指導注2</strong></td>
              <td>入所期間3月以上見込者等／診断名・処方薬剤名（1日用量含む）＋変更時は別紙様式9</td>
              <td>入所月・処方変更月・退所月＋<strong>少なくとも3月に1回</strong></td>
              <td>処方変更月は「変更・減薬・減量の別」と「理由」を追加提出</td>
            </tr>
          </tbody>
        </table>

        <h3>生産性向上推進体制加算（Ⅰ/Ⅱ）の要件比較</h3>
        <table>
          <thead>
            <tr>
              <th>区分</th>
              <th>主な要件</th>
              <th>報告サイクル</th>
              <th>上位区分の追加ポイント</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>生産性向上推進体制加算（Ⅱ）</strong></td>
              <td>委員会での定期検討・確認（安全・質確保、負担軽減・勤務配慮、機器の定期点検、職員研修）＋介護機器の活用</td>
              <td>事業年度ごとに取組実績を厚生労働省へ報告</td>
              <td>介護機器を1種類以上活用</td>
            </tr>
            <tr>
              <td><strong>生産性向上推進体制加算（Ⅰ）</strong></td>
              <td>加算（Ⅱ）の要件＋複数種類の介護機器活用＋業務分担明確化等の業務改善＋導入前後比較による成果実績の確認</td>
              <td>事業年度ごとに取組実績を厚生労働省へ報告（100単位/月）</td>
              <td>導入前の状況把握者がいない場合は利用者5名程度へのヒアリング等と委員会評価で代替可（Vol.1261）</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="section" id="life-operations">
        <h2>4. データ提出ルール・猶予・国保中央会LIFEへの移管対応（令和8年5月〜）</h2>
        <ul>
          <li>
            <strong>未提出時のペナルティ（全員算定不可＆直ちに体制届出）：</strong>
            科学的介護推進体制加算、栄養マネジメント強化加算、栄養アセスメント加算、褥瘡マネジメント加算、排せつ支援加算、自立支援促進加算等では、提出すべき月の翌月10日までに提出できない事実が生じた場合、直ちに体制届出を提出しなければならず、事実が生じた月のサービス提供分から提出が行われた月の前月まで<strong>利用者全員について算定不可</strong>となります（老老発0315第4号）。
          </li>
          <li>
            <strong>月末利用開始時の提出猶予（翌々月10日まで）：</strong>
            月の最終週から利用開始し、翌月10日までの情報収集・データ提出が困難な利用者に限っては、利用開始月の<strong>翌々月10日まで</strong>の提出が認められています。その場合、当該利用者に限り利用開始月のサービス提供分は算定できません（やむを得ない理由は介護記録等に明記）。
          </li>
          <li>
            <strong>「やむを得ない場合」と入院中断（30日基準）：</strong>
            月初に緊急入院した、全身状態が急速に悪化して体重測定等ができなかった、システムトラブルが生じた等の場合は「やむを得ない場合」として扱われます（Vol.1313）。また、再開・再入所を前提とした<strong>30日未満</strong>の短期入院等による中断は終了時・再開時の提出不要ですが、<strong>30日以上</strong>利用がない場合は終了時および再開時の情報提出が必要です（Vol.991）。
          </li>
          <li>
            <strong>利用者同意の切り分け：</strong>
            LIFEには氏名・被保険者番号等の一部を匿名化した情報が送信されるため、情報提出自体への利用者同意は不要ですが、加算算定に係る同意は必要です。一部利用者から加算算定の同意が得られない場合でも、原則全員の情報を提出すれば同意取得済みの利用者について算定できます（Vol.952）。
          </li>
          <li>
            <strong>【重要】令和8年5月11日からの国保中央会運用LIFEへの移管対応（令和8年4月21日事務連絡）：</strong>
            介護情報基盤の稼働開始に伴い、LIFEの運営主体が厚生労働省から公益社団法人国民健康保険中央会へ移管されます。既存の厚労省運用LIFE利用事業所は、<strong>移行期間（令和8年5月11日〜令和8年7月31日）</strong>内に国保中央会運用LIFE（<a href="https://top.life-kkh.jp/" target="_blank" rel="noreferrer">https://top.life-kkh.jp/</a>）への移行作業が必要です（新規利用申請は不要、提出様式項目の変更なし、「少なくとも3月ごと」の起算も厚労省LIFE最終提出月から継続可）。なお、移行作業を実施した月のサービス提供分は、移行後に国保中央会運用LIFEへ利用者全員分を提出する必要があります。
          </li>
          <li>
            <strong>移管に伴う令和8年度のADL維持等加算の経過措置（同事務連絡 問6〜問9）：</strong>
            国保中央会運用LIFEでADL利得を算出するには、介護ソフトからCSV出力して評価対象期間中の全ADL値を登録（または直接入力）します。介護ソフト未導入等でCSV連携ができない場合でも、①移行作業日前月にADL維持等加算（Ⅰ/Ⅱ）を算定していた事業所は<strong>移行作業月〜令和9年3月まで</strong>従前区分を継続算定可、②算定実績がない場合や区分変更（Ⅰ→Ⅱ）が見込まれる場合でも移行作業日前月時点で厚労省LIFEの評価対象期間が<strong>7か月以上</strong>あれば厚労省LIFEで算出したADL利得に応じて<strong>令和9年3月まで</strong>算定可能です（いずれも移行作業後のADL値は国保中央会LIFEへの登録が必要）。
          </li>
          <li>
            <strong>生産性向上委員会の評価指標と参考資料：</strong>
            委員会では、直接処遇時間の変化、利用者のADL・QOL等のケアの質、職員の負担感など事業所の実情に応じた評価指標を用います。厚生労働省「介護分野における生産性向上ポータルサイト」のガイドライン等も参照できます。
          </li>
        </ul>
      </section>

      <section className="section" id="life-official-pdfs">
        <h2>5. 厚生労働省・国保中央会 公式LIFEガイドPDF・一次資料</h2>
        <p className="meta">
          各加算の詳細な記入例・評価基準（Barthel Index評価マニュアル・動画等）・フィードバック活用事例は、以下の厚生労働省および国民健康保険中央会の公式資料で確認できます。
        </p>
        <ul className="source-list">
          <li>
            <a
              href="https://www.mhlw.go.jp/stf/shingi2/0000198094_00037.html"
              target="_blank"
              rel="noreferrer"
            >
              厚生労働省「科学的介護情報システム（LIFE）について」公式ポータル（通知・手引き・BIマニュアル一覧）
            </a>
          </li>
          <li>
            <a
              href="https://www.mhlw.go.jp/content/12301000/001257192.pdf"
              target="_blank"
              rel="noreferrer"
            >
              老老発0315第4号（令和6年3月15日）「科学的介護情報システム（LIFE）関連加算に関する基本的な考え方並びに事務処理手順及び様式例の提示について」（PDF）
            </a>
          </li>
          <li>
            <a
              href="https://top.life-kkh.jp/documents/operation/%E3%82%B1%E3%82%A2%E3%81%AE%E8%B3%AA%E3%81%AE%E5%90%91%E4%B8%8A%E3%81%AB%E5%90%91%E3%81%91%E3%81%9F%E7%A7%91%E5%AD%A6%E7%9A%84%E4%BB%8B%E8%AD%B7%E6%83%85%E5%A0%B1%E3%82%B7%E3%82%B9%E3%83%86%E3%83%A0%EF%BC%88LIFE%EF%BC%89%E5%88%A9%E6%B4%BB%E7%94%A8%E3%81%AE%E6%89%8B%E5%BC%95%E3%81%8D%EF%BC%88%E6%9C%AC%E7%B7%A8%EF%BC%89.pdf"
              target="_blank"
              rel="noreferrer"
            >
              ケアの質の向上に向けた科学的介護情報システム（LIFE）利活用の手引き（本編・国保中央会公式PDF）
            </a>
          </li>
          <li>
            <a
              href="https://www.mhlw.go.jp/content/12301000/001692922.pdf"
              target="_blank"
              rel="noreferrer"
            >
              ケアの質の向上に向けたLIFE利活用の手引き 自治体職員向け（令和8年3月改訂版・厚労省PDF）
            </a>
          </li>
          <li>
            <a
              href="https://www.mhlw.go.jp/content/12301000/001693685.pdf"
              target="_blank"
              rel="noreferrer"
            >
              LIFE利活用の手引き 付録 令和7年度 事例集（厚労省PDF）
            </a>
          </li>
          <li>
            <a
              href="https://www.mhlw.go.jp/content/12301000/001692926.pdf"
              target="_blank"
              rel="noreferrer"
            >
              LIFEフィードバックの活用事例概要（厚労省PDF）
            </a>
          </li>
          <li>
            <a
              href="https://www.mhlw.go.jp/content/12301000/001696867.pdf"
              target="_blank"
              rel="noreferrer"
            >
              令和8年4月21日事務連絡「LIFEの厚生労働省から公益社団法人国民健康保険中央会への移管に伴い事業所・施設で必要な対応について」（別添Q&amp;A・ADL維持等加算経過措置含む・厚労省PDF）
            </a>
          </li>
          <li>
            <a
              href="https://top.life-kkh.jp/"
              target="_blank"
              rel="noreferrer"
            >
              国保中央会運用LIFE 公式ポータル（移行作業・ヘルプデスク案内）
            </a>
          </li>
        </ul>
      </section>

      <section className="section" id="life-checklist">
        <h2>6. 導入・ADL維持等加算・データ提出・実績報告の実務チェックリスト</h2>
        <p className="meta">
          チェック状態はこの端末のブラウザに保存されます。実際の提出期日・様式は厚生労働省通知・指定権者の案内を優先してください。
        </p>
        <ul className="handbook-checkpoints">
          <li>
            <label>
              <input type="checkbox" /> LIFEの利用申請・事業所登録（および令和8年5月11日〜7月31日の国保中央会運用LIFEへの移行作業）と介護記録ソフトのCSV連携仕様を確認した
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> ADL維持等加算を新規算定する場合、算定開始月の前年同月までに「ADL維持等加算〔申出〕の有無：あり」を届け出た
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> Barthel Index（BI）の評価者について、研修受講・PT/OT/STからの指導研修履歴を管理し、10項目ごとの値で初月・6月目の翌月10日までに提出する体制を整えた
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 科学的介護推進体制加算・褥瘡マネジメント・排せつ支援・自立支援促進等について、原則全利用者の情報を3か月に1回以上（翌月10日まで）提出し、フィードバックを計画見直しへ活用している
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 月末利用開始者（翌々月10日猶予）や30日以上の入院中断・急変等で提出困難な場合の記録ルール（介護記録への理由明記）を職員へ周知した
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 利用者の安全・ケアの質の確保および職員の負担軽減を検討する生産性向上委員会を設置し、機器点検・研修・業務分担の定期確認を開始した
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 生産性向上推進体制加算（Ⅰ）を算定する場合、複数種類の介護機器導入と成果確認（導入前後比較または利用者ヒアリング等）を記録し、事業年度ごとの実績報告スケジュールを確認した
            </label>
          </li>
        </ul>
      </section>

      <section className="section" id="life-statutes">
        <h2>7. 公式基準条文（厚生労働省告示第95号）</h2>
        <p className="meta">
          出典：厚生労働大臣が定める基準（平成27年厚生労働省告示第95号・現行統合表示）
        </p>
        {adlNode ? (
          <details className="handbook-source">
            <summary>{adlNode.heading}（ADL維持等加算の基準）</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{adlNode.official_text}</p>
          </details>
        ) : null}
        {lifeTokuyoNode ? (
          <details className="handbook-source">
            <summary>{lifeTokuyoNode.heading}（特養・地密特養の代表条文）</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{lifeTokuyoNode.official_text}</p>
          </details>
        ) : null}
        {lifeRokenNode ? (
          <details className="handbook-source">
            <summary>{lifeRokenNode.heading}（老健・介護医療院の代表条文）</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{lifeRokenNode.official_text}</p>
          </details>
        ) : null}
        {bedsoreNode ? (
          <details className="handbook-source">
            <summary>{bedsoreNode.heading}（褥瘡マネジメント加算の基準）</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{bedsoreNode.official_text}</p>
          </details>
        ) : null}
        {excretionNode ? (
          <details className="handbook-source">
            <summary>{excretionNode.heading}（排せつ支援加算の基準）</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{excretionNode.official_text}</p>
          </details>
        ) : null}
        {independenceNode ? (
          <details className="handbook-source">
            <summary>{independenceNode.heading}（自立支援促進加算の基準）</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{independenceNode.official_text}</p>
          </details>
        ) : null}
        {productivityNode ? (
          <details className="handbook-source">
            <summary>{productivityNode.heading}（生産性向上推進体制加算の代表条文）</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{productivityNode.official_text}</p>
          </details>
        ) : null}
      </section>

      <section className="section" id="life-qa">
        <h2>8. 関連する厚生労働省Q&amp;A</h2>
        <p className="meta">
          ADL維持等加算（BI研修・読み替え・項目別提出・申出届出）、LIFEデータ提出・入院中断・同意、および生産性向上推進体制加算に関する主な厚生労働省公式Q&amp;Aです。各カードからQ&amp;A詳細ページへ移動できます。
        </p>
        {selectedQas.map((item) => (
          <details className="handbook-source" key={item.id}>
            <summary>{item.question}</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{item.answer}</p>
            <p className="meta">
              <Link href={`/qa/${encodeURIComponent(item.id)}`}>Q&amp;A詳細を見る →</Link>
            </p>
          </details>
        ))}
      </section>
    </article>
  );
}
