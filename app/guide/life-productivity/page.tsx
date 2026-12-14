import Link from "next/link";
import { pageMetadata } from "../../../lib/site-metadata";
import nationalCorpus from "../../../data/shared/remuneration-delegated/national-corpus.json";
import qaCorpus from "../../../data/qa-corpus.json";
import manifest from "../../../data/services/manifest.json";

export const metadata = pageMetadata(
  "LIFE（科学的介護推進体制加算）・生産性向上推進体制加算の横断解説",
  "科学的介護情報システム（LIFE）を活用した科学的介護推進体制加算と、介護機器導入・業務改善を評価する生産性向上推進体制加算（Ⅰ/Ⅱ）の要件・提出頻度・対象サービス・公式Q&Aを横断的に整理しています。",
  "/guide/life-productivity",
);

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
  "qa.mhlw.a770a6a39d603ea33800",
  "qa.mhlw.01491160ec4757ec23f4",
  "qa.mhlw.48ffbb7ab860cefa32b7",
  "qa.mhlw.c7a1b6f977d952072c00",
  "qa.mhlw.501ea83302c92883ae33",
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

type QaEntry = {
  id: string;
  question?: string;
  answer?: string;
  issued_source?: string;
};

export default function LifeProductivityGuidePage() {
  const nodes = (nationalCorpus as { nodes: CorpusNode[] }).nodes;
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
  const productivityNode = nodes.find((n) =>
    (n.heading ?? "").startsWith(
      "三十七の三 短期入所生活介護費における生産性向上推進体制加算の基準",
    ),
  );

  const qaMap = new Map(
    (qaCorpus as QaEntry[]).map((item) => [item.id, item]),
  );
  const selectedQas = SELECTED_QA_IDS.map((id) => qaMap.get(id)).filter(
    (item): item is QaEntry => Boolean(item),
  );

  const services = (
    manifest as { services: Array<{ service_id: string; label: string }> }
  ).services;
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
      <p className="eyebrow">DIGITAL &amp; QUALITY GUIDE / LIFE・生産性向上</p>
      <h1>LIFE（科学的介護推進体制加算）・生産性向上推進体制加算の横断解説</h1>
      <p className="lead">
        科学的介護情報システム（LIFE）へのデータ提出とPDCAサイクル活用を評価する科学的介護推進体制加算と、
        介護テクノロジー導入・業務改善を評価する生産性向上推進体制加算（Ⅰ/Ⅱ）について、
        厚生労働省告示第95号および公式Q&amp;Aに基づき横断的に整理しています。
      </p>

      <div className="notice">
        <strong>現行性・原典確認について</strong>
        <br />
        LIFEの様式仕様・CSV連携要件、生産性向上推進体制加算の実績報告様式・提出期限、
        および各サービスの加算単位数は、最新の厚生労働省老健局長通知・事務連絡および指定権者の案内を必ず原典で確認してください。
      </div>

      <nav className="additions-toc" aria-label="このページの目次">
        <p className="additions-toc-title">
          <strong>このページの目次</strong>
        </p>
        <ul>
          <li><a href="#life-overview">1. 制度の枠組みと対象サービス</a></li>
          <li><a href="#life-comparison">2. 加算区分・提出頻度・要件の比較</a></li>
          <li><a href="#life-operations">3. データ提出・同意・機器導入の実務ポイント</a></li>
          <li><a href="#life-checklist">4. 導入・データ提出・実績報告の実務チェックリスト</a></li>
          <li><a href="#life-statutes">5. 公式基準条文（厚生労働省告示第95号）</a></li>
          <li><a href="#life-qa">6. 関連する厚生労働省Q&amp;A</a></li>
        </ul>
      </nav>

      <section className="section" id="life-overview">
        <h2>1. 制度の枠組みと対象サービス</h2>
        <p>
          <strong>LIFE（科学的介護情報システム）関連加算</strong>は、利用者ごとのADL値・栄養状態・口腔機能・認知症の状況等の基本情報を厚生労働省へ提出し、
          フィードバック情報等を活用してケア計画を見直すPDCAサイクルを評価する仕組みです。
          科学的介護推進体制加算のほか、ADL維持等加算、個別機能訓練加算、リハビリテーションマネジメント加算、栄養マネジメント強化加算、口腔衛生管理加算、褥瘡マネジメント加算、排せつ支援加算、自立支援促進加算等とも連動します。
        </p>
        <p>
          <strong>生産性向上推進体制加算（Ⅰ/Ⅱ）</strong>は、利用者の安全とケアの質の確保、職員の負担軽減を目的に、
          見守り機器・インカム・介護記録ソフト等の介護機器の活用、委員会での定期的な検討・点検、および事業年度ごとの厚生労働省への実績報告を評価します。
          なお、介護職員等処遇改善加算（Ⅰ）ロ・（Ⅱ）ロの連携要件とも結びついています（
          <Link href="/guide/shogu-kaizen">処遇改善加算の詳細解説を見る →</Link>）。
        </p>

        <h3>生産性向上推進体制加算（Ⅰ/Ⅱ）の対象サービス（施設・居住・多機能・短期入所系：16サービス）</h3>
        <p className="meta">各サービスの「加算」手引ページへ移動できます。</p>
        <ul className="handbook-checkpoints">
          {productivityServices.map((s) => (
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
      </section>

      <section className="section" id="life-comparison">
        <h2>2. 加算区分・提出頻度・要件の比較</h2>
        <table>
          <thead>
            <tr>
              <th>加算・区分</th>
              <th>主な提出・活用要件</th>
              <th>頻度・報告サイクル</th>
              <th>上位区分の追加要件</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>科学的介護推進体制加算（Ⅰ）</strong></td>
              <td>ADL値・栄養状態・口腔機能・認知症の状況等の基本情報をLIFEへ提出＋サービス計画の見直し等への活用</td>
              <td>少なくとも3か月に1回（令和6年改定で6か月に1回から見直し）</td>
              <td>原則として事業所の利用者全員分の提出が必要</td>
            </tr>
            <tr>
              <td><strong>科学的介護推進体制加算（Ⅱ）</strong></td>
              <td>加算（Ⅰ）の基本情報に加え、疾病の状況等（老健・介護医療院は疾病・服薬の状況等）を提出・活用</td>
              <td>少なくとも3か月に1回</td>
              <td>施設系サービス（特養・地密特養・老健・介護医療院）に区分設定</td>
            </tr>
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
        <h2>3. データ提出・同意・機器導入の実務ポイント</h2>
        <ul>
          <li>
            <strong>提出頻度の移行ルール（6か月→3か月）：</strong>
            令和6年4月（訪問・通所リハは6月）以降、科学的介護推進体制加算の提出頻度は「少なくとも3か月に1回」に見直されました。直前の提出から6か月以内に1回目の提出を行い、以降は3か月ごとの提出が必要です。
          </li>
          <li>
            <strong>月末利用開始時の提出猶予（翌々月10日まで）：</strong>
            月の最終週から利用開始し、翌月10日までのデータ提出が困難な利用者に限っては、利用開始月の翌々月10日までの提出が認められています。やむを得ず当月提出できない場合は、その理由を介護記録等に明記する必要があります。
          </li>
          <li>
            <strong>「やむを得ない場合」の具体例：</strong>
            月初に緊急入院した、全身状態が急速に悪化して体重測定等ができなかった、システムトラブルが生じた等の場合は「やむを得ない場合」として扱われます（介護保険最新情報Vol.1313）。
          </li>
          <li>
            <strong>利用者同意の切り分け：</strong>
            LIFEには氏名・被保険者番号等の一部を匿名化した情報が送信されるため、情報提出自体への利用者同意は不要ですが、加算算定に係る同意は必要です。一部利用者から加算算定の同意が得られない場合でも、原則全員の情報を提出すれば同意取得済みの利用者について算定できます。
          </li>
          <li>
            <strong>生産性向上委員会の評価指標と参考資料：</strong>
            委員会では、直接処遇時間の変化、利用者のADL・QOL等のケアの質、職員の負担感など事業所の実情に応じた評価指標を用います。厚生労働省「介護分野における生産性向上ポータルサイト」のガイドライン等も参照できます。
          </li>
        </ul>
      </section>

      <section className="section" id="life-checklist">
        <h2>4. 導入・データ提出・実績報告の実務チェックリスト</h2>
        <p className="meta">
          チェック状態はこの端末のブラウザに保存されます。実際の提出期日・様式は厚生労働省通知・指定権者の案内を優先してください。
        </p>
        <ul className="handbook-checkpoints">
          <li>
            <label>
              <input type="checkbox" /> LIFEの利用申請・事業所登録および介護記録ソフトの令和6年度改定対応（CSV連携仕様）を確認した
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 科学的介護推進体制加算について、原則全利用者の基本情報を3か月に1回以上提出し、フィードバックを計画見直しへ活用する運用を整えた
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 月末利用開始者や入院・状態悪化等で提出困難な場合の記録ルール（介護記録への理由明記・翌々月10日提出）を職員へ周知した
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 利用者の安全・ケアの質の確保および職員の負担軽減を検討する委員会を設置し、機器点検・研修・業務分担の定期確認を開始した
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 生産性向上推進体制加算（Ⅰ）を算定する場合、複数種類の介護機器導入と成果確認（導入前後比較または利用者ヒアリング等）を記録した
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 事業年度ごとの厚生労働省への生産性向上取組実績報告の提出スケジュールを確認した
            </label>
          </li>
        </ul>
      </section>

      <section className="section" id="life-statutes">
        <h2>5. 公式基準条文（厚生労働省告示第95号）</h2>
        <p className="meta">
          出典：厚生労働大臣が定める基準（平成27年厚生労働省告示第95号・現行統合表示）
        </p>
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
        {productivityNode ? (
          <details className="handbook-source">
            <summary>{productivityNode.heading}（生産性向上推進体制加算の代表条文）</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{productivityNode.official_text}</p>
          </details>
        ) : null}
      </section>

      <section className="section" id="life-qa">
        <h2>6. 関連する厚生労働省Q&amp;A</h2>
        <p className="meta">
          LIFE（科学的介護推進体制加算）および生産性向上推進体制加算の運用に関する主な厚生労働省公式Q&amp;Aです。各カードからQ&amp;A詳細ページへ移動できます。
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
