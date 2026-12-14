import Link from "next/link";
import { pageMetadata } from "../../../lib/site-metadata";
import nationalCorpus from "../../../data/shared/remuneration-delegated/national-corpus.json";
import { mergedQaCorpus as qaCorpus } from "../../../lib/qa-corpus";
import manifest from "../../../data/services/manifest.json";

export const metadata = pageMetadata(
  "認知症関連加算・研修／口腔・栄養関連加算の横断解説",
  "認知症介護基礎研修の義務化、認知症専門ケア加算・認知症チームケア推進加算、および口腔・栄養スクリーニング加算・口腔連携強化加算・口腔機能向上加算・栄養アセスメント/改善加算の要件と公式Q&Aを横断整理しています。",
  "/guide/dementia-oral-nutrition",
);

const DEMENTIA_SPECIALIZED_IDS = new Set([
  "homevisit",
  "homebath",
  "regular-round",
  "night-homevisit",
  "preventive-homebath",
  "shortstay-life",
  "shortstay-medical",
  "specific-facility",
  "dementia-group-home",
  "community-specific-facility",
  "community-elderly-facility",
  "elderly-welfare-facility",
  "elderly-health-facility",
  "care-medical-institution",
  "preventive-shortstay-life",
  "preventive-shortstay-medical",
  "preventive-specific-facility",
  "preventive-dementia-group-home",
]);

const DEMENTIA_TEAM_CARE_IDS = new Set([
  "dementia-group-home",
  "community-elderly-facility",
  "elderly-welfare-facility",
  "elderly-health-facility",
  "care-medical-institution",
  "preventive-dementia-group-home",
]);

const ORAL_NUTRITION_SCREENING_IDS = new Set([
  "dayservice",
  "dayrehab",
  "community-dayservice",
  "dementia-dayservice",
  "specific-facility",
  "small-scale-multifunctional",
  "dementia-group-home",
  "community-specific-facility",
  "nursing-small-scale-multifunctional",
  "preventive-dayrehab",
  "preventive-specific-facility",
  "preventive-dementia-dayservice",
  "preventive-small-scale-multifunctional",
  "preventive-dementia-group-home",
]);

const ORAL_COLLAB_IDS = new Set([
  "homevisit",
  "homenursing",
  "homerehab",
  "shortstay-life",
  "shortstay-medical",
  "regular-round",
  "preventive-homenursing",
  "preventive-homerehab",
  "preventive-shortstay-life",
  "preventive-shortstay-medical",
]);

const SELECTED_QA_IDS = [
  "qa.mhlw.0648856d8c8fc6280393",
  "qa.mhlw.02dd1fe4936ad30ba18c",
  "qa.mhlw.07568ea113b85b00eb6f",
  "qa.mhlw.0a3d9c04defbeef3da94",
  "qa.mhlw.c43cdd131928de07490d",
  "qa.mhlw.a83c2566104e62090fdd",
  "qa.mhlw.99295bde35bd890ee999",
  "qa.mhlw.4bbb46e084ea817c52b8",
  "qa.mhlw.3e42c7b59c1d6612fa22",
  "qa.mhlw.06af02b5dd316ad55262",
  "qa.mhlw.b753d0fe6c7ef0ddbd12",
  "qa.mhlw.a38300d221395ef6e8f3",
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

export default function DementiaOralNutritionGuidePage() {
  const nodes = (nationalCorpus as { nodes: CorpusNode[] }).nodes;
  const dementiaSpecializedNode = nodes.find((n) =>
    (n.heading ?? "").startsWith(
      "三の四 訪問介護費、訪問入浴介護費、定期巡回・随時対応型訪問介護看護費、夜間対応型訪問介護費及び介護予防訪問入浴介護費における認知症専門ケア加算の基準",
    ),
  );
  const dementiaTeamNode = nodes.find((n) =>
    (n.heading ?? "").startsWith(
      "五十八の五の二 認知症対応型共同生活介護費、地域密着型介護老人福祉施設入所者生活介護費",
    ),
  );
  const oralCollabNode = nodes.find((n) =>
    (n.heading ?? "").startsWith("三の三 訪問介護費における口腔連携強化加算の基準"),
  );
  const oralNutritionScreeningNode = nodes.find((n) =>
    (n.heading ?? "").startsWith(
      "二十九の二 通所リハビリテーション費における口腔・栄養スクリーニング加算の基準",
    ),
  );
  const oralFunctionNode = nodes.find((n) =>
    (n.heading ?? "").startsWith("三十 通所リハビリテーション費における口腔機能向上加算の基準"),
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
  const dementiaSpecializedServices = services.filter((s) =>
    DEMENTIA_SPECIALIZED_IDS.has(s.service_id),
  );
  const dementiaTeamServices = services.filter((s) =>
    DEMENTIA_TEAM_CARE_IDS.has(s.service_id),
  );
  const oralNutritionScreeningServices = services.filter((s) =>
    ORAL_NUTRITION_SCREENING_IDS.has(s.service_id),
  );
  const oralCollabServices = services.filter((s) =>
    ORAL_COLLAB_IDS.has(s.service_id),
  );

  return (
    <article className="answer-page wide-page">
      <p className="eyebrow">CARE QUALITY GUIDE / 認知症・口腔・栄養</p>
      <h1>認知症関連加算・研修／口腔・栄養関連加算の横断解説</h1>
      <p className="lead">
        厚生労働省Q&amp;Aの照会が特に多い「認知症ケア・研修」と「口腔・栄養関連加算」について、
        厚生労働省告示第95号（大臣基準告示）および公式Q&amp;Aに基づき、対象サービス・算定要件・併算定の注意点を横断整理しています。
      </p>

      <div className="notice">
        <strong>現行性・原典確認について</strong>
        <br />
        各加算の単位数、対象者の認知症日常生活自立度基準（Ⅱ以上／Ⅲ以上等）、
        研修修了証の取扱いや一体的取組様式の最新改訂版は、厚生労働省老健局長通知・事務連絡および指定権者の案内を必ず原典で確認してください。
      </div>

      <nav className="additions-toc" aria-label="このページの目次">
        <p className="additions-toc-title">
          <strong>このページの目次</strong>
        </p>
        <ul>
          <li><a href="#don-overview">1. 制度の枠組みと対象サービス</a></li>
          <li><a href="#don-matrix">2. 主な加算・研修要件の比較</a></li>
          <li><a href="#don-points">3. 研修・併算定・一体的取組の実務ポイント</a></li>
          <li><a href="#don-official-pdfs">4. 厚生労働省 公式通知PDF・研修ポータル</a></li>
          <li><a href="#don-checklist">5. 研修管理・評価・計画作成の実務チェックリスト</a></li>
          <li><a href="#don-statutes">6. 公式基準条文（厚生労働省告示第95号）</a></li>
          <li><a href="#don-qa">7. 関連する厚生労働省Q&amp;A</a></li>
        </ul>
      </nav>

      <section className="section" id="don-overview">
        <h2>1. 制度の枠組みと対象サービス</h2>
        <p>
          <strong>認知症ケア・研修</strong>では、医療・福祉関係資格を有さない無資格の直接介護職員に対する
          「認知症介護基礎研修」の受講義務付け（令和6年3月31日で経過措置終了）が全サービス横断の土台となっています。
          その上で、専門研修修了者の配置とチームケアを評価する「認知症専門ケア加算（Ⅰ/Ⅱ）」、
          BPSDの予防・早期対応を評価する「認知症チームケア推進加算（Ⅰ/Ⅱ）」、通所・多機能系の「認知症加算」が設けられています。
        </p>
        <p>
          <strong>口腔・栄養関連加算</strong>では、利用開始時および6か月ごとの「口腔・栄養スクリーニング加算（Ⅰ/Ⅱ）」、
          訪問・短期入所系で歯科医療機関と連携する「口腔連携強化加算」、
          通所・看多機系の「口腔機能向上加算（Ⅰ/Ⅱ）」「栄養アセスメント加算」「栄養改善加算」、
          施設系の「栄養マネジメント強化加算」「口腔衛生管理加算」など、リハビリテーション・個別機能訓練と一体的に取り組む体系が整備されています。
        </p>

        <h3>認知症専門ケア加算（Ⅰ/Ⅱ）の対象サービス（訪問・短期入所・居住・施設系：18サービス）</h3>
        <p className="meta">
          訪問系（告示第95号三の四）と短期入所・居住・施設系（同三の五）で対象者の認知症自立度基準が異なります。各サービスの「加算」手引ページへ移動できます。
        </p>
        <ul className="handbook-checkpoints">
          {dementiaSpecializedServices.map((s) => (
            <li key={s.service_id}>
              <Link href={`/handbook/${s.service_id}/additions`}>{s.label}</Link>
            </li>
          ))}
        </ul>

        <h3>認知症チームケア推進加算（Ⅰ/Ⅱ）の対象サービス（グループホーム・施設系：6サービス）</h3>
        <p className="meta">
          令和6年度改定で新設された加算です。同一対象者について認知症専門ケア加算との併算定はできません。
        </p>
        <ul className="handbook-checkpoints">
          {dementiaTeamServices.map((s) => (
            <li key={s.service_id}>
              <Link href={`/handbook/${s.service_id}/additions`}>{s.label}</Link>
            </li>
          ))}
        </ul>

        <h3>口腔・栄養スクリーニング加算の対象サービス（通所・居住・多機能系：14サービス）</h3>
        <p className="meta">
          通所系・看護小規模多機能型居宅介護では、口腔機能向上加算・栄養アセスメント加算・栄養改善加算もあわせて確認してください。
        </p>
        <ul className="handbook-checkpoints">
          {oralNutritionScreeningServices.map((s) => (
            <li key={s.service_id}>
              <Link href={`/handbook/${s.service_id}/additions`}>{s.label}</Link>
            </li>
          ))}
        </ul>

        <h3>口腔連携強化加算の対象サービス（訪問・短期入所系：10サービス）</h3>
        <p className="meta">
          歯科訪問診療料の算定実績がある歯科医療機関の歯科医師または歯科衛生士に相談できる体制を文書等で取り決める必要があります。
        </p>
        <ul className="handbook-checkpoints">
          {oralCollabServices.map((s) => (
            <li key={s.service_id}>
              <Link href={`/handbook/${s.service_id}/additions`}>{s.label}</Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" id="don-matrix">
        <h2>2. 主な加算・研修要件の比較</h2>
        <table>
          <thead>
            <tr>
              <th>制度・加算</th>
              <th>人員・研修・連携の主な要件</th>
              <th>実施・記録・提出の要点</th>
              <th>併算定・運用の注意点</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>認知症介護基礎研修（義務）</strong></td>
              <td>介護に直接携わる無資格職員へ受講させるための必要な措置（受講料負担・シフト配慮等）</td>
              <td>令和6年3月31日で経過措置終了。新採用者（新卒・中途）は採用後1年間の猶予期間あり</td>
              <td>未受講者の雇用自体は運営基準違反ではないが、猶予期間内の受講支援が必要</td>
            </tr>
            <tr>
              <td><strong>認知症専門ケア加算（Ⅰ/Ⅱ）</strong></td>
              <td>（Ⅰ）専門的研修修了者の配置（対象者20人未満1名以上等）＋定期会議、（Ⅱ）認知症介護指導者1名以上＋研修計画</td>
              <td>対象者割合1/2以上（訪問系（Ⅱ）は日常生活に支障を来すおそれのある者が20%以上）</td>
              <td>認知症介護指導者は要件を満たせば管理者等でも可。認知症チームケア推進加算と併算定不可</td>
            </tr>
            <tr>
              <td><strong>認知症チームケア推進加算（Ⅰ/Ⅱ）</strong></td>
              <td>（Ⅰ）認知症介護指導者養成研修＋認知症チームケア推進研修の双方修了者等、（Ⅱ）実践リーダー研修＋チームケア推進研修等</td>
              <td>BPSD予防・早期対応チームでの評価・ワークシート作成・定期カンファレンス</td>
              <td>月途中で認知症専門ケア加算から切替時は、月末時点で要件を満たせば当月はチームケア推進加算を算定可（併算定不可）</td>
            </tr>
            <tr>
              <td><strong>口腔・栄養スクリーニング加算（Ⅰ/Ⅱ）</strong></td>
              <td>利用開始時および利用中6か月ごとに口腔の健康状態・栄養状態を確認</td>
              <td>確認結果（低下のおそれ・低栄養改善に必要な情報を含む）を介護支援専門員へ情報提供</td>
              <td>（Ⅰ）は栄養アセスメント・栄養改善・口腔機能向上加算の算定月や他事業所の口腔連携強化加算と併算定不可</td>
            </tr>
            <tr>
              <td><strong>口腔連携強化加算</strong></td>
              <td>歯科訪問診療料の算定実績がある歯科医療機関の歯科医師または歯科衛生士への相談体制を文書等で取決め</td>
              <td>従業者による口腔の健康状態の評価と歯科医療機関等への情報共有</td>
              <td>他事業所での口腔・栄養スクリーニング加算（栄養のみ（Ⅱ）を除く）や歯科居宅療養管理指導（初回月除く）と併算定不可</td>
            </tr>
            <tr>
              <td><strong>口腔機能向上加算（Ⅰ/Ⅱ）</strong></td>
              <td>言語聴覚士・歯科衛生士・看護職員を1名以上配置し、多職種共同で口腔機能改善管理指導計画を作成</td>
              <td>定期的な記録・進捗評価。（Ⅱ）は計画書情報等のLIFE提出・活用が必須</td>
              <td>介護保険の口腔機能向上サービスとして摂食・嚥下訓練の指導・実施がない場合は算定不可（Vol.1313）</td>
            </tr>
            <tr>
              <td><strong>栄養アセスメント・改善／栄養マネジメント強化加算</strong></td>
              <td>管理栄養士の配置（外部連携含む）と多職種共同での栄養ケア計画作成・進捗評価</td>
              <td>栄養アセスメント加算・栄養マネジメント強化加算はLIFE提出・活用（少なくとも3か月に1回）が必要</td>
              <td>複数通所利用時の栄養アセスメント算定事業所はサービス担当者会議等でケアマネが調整して決定</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="section" id="don-points">
        <h2>3. 研修・併算定・一体的取組の実務ポイント</h2>
        <ul>
          <li>
            <strong>「認知症介護に係る専門的な研修」の該当範囲：</strong>
            認知症介護実践リーダー研修のほか、厚生労働省Q&amp;A（Vol.1225）では、①日本看護協会認定看護師教育課程「認知症看護」、②同看護系大学院の「老人看護」「精神看護」専門看護師教育課程、③日本精神科看護協会「精神科認定看護師」（認定証発行者に限る）も該当すると明示されています。
          </li>
          <li>
            <strong>認知症チームケア推進加算の研修は「双方修了」が必要：</strong>
            加算（Ⅰ）では現行の認知症介護指導者養成研修のみでは要件を満たさず、認知症介護指導者養成研修と認知症チームケア推進研修の両方の修了が必要です（介護保険最新情報Vol.1306）。
          </li>
          <li>
            <strong>口腔機能向上加算と歯科医療の重複判断（令和6年見直し）：</strong>
            平成21年Q&amp;A（Vol.2）問1は令和6年度改定で廃止されました。介護保険の口腔機能向上サービスとして「摂食・嚥下機能に関する訓練の指導若しくは実施」を行っていない場合は算定できない点に留意します（Vol.1313）。
          </li>
          <li>
            <strong>リハ・個別機能訓練・栄養・口腔の一体的取組様式：</strong>
            「リハビリテーション・個別機能訓練、栄養、口腔の実施及び一体的取組について」の別紙様式1-1〜1-4を用いる際、アセスメント結果により栄養または口腔の介入が不要と判断した場合は、「特記事項」欄にその旨を明記することで「具体的支援内容」の記載に代えることができます（Vol.13）。
          </li>
        </ul>
      </section>

      <section className="section" id="don-official-pdfs">
        <h2>4. 厚生労働省 公式通知PDF・研修ポータル</h2>
        <p className="meta">
          リハビリテーション・個別機能訓練・栄養・口腔の一体的取組の様式例、認知症チームケア推進加算の留意事項・研修、および認知症介護基礎研修の公式案内です。
        </p>
        <ul className="source-list">
          <li>
            <a href="https://www.mhlw.go.jp/content/001227728.pdf" target="_blank" rel="noreferrer">
              介護保険最新情報 Vol.1217「リハビリテーション・個別機能訓練、栄養、口腔の実施及び一体的取組について」（令和6年3月15日・厚労省PDF）
            </a>
          </li>
          <li>
            <a href="https://www.mhlw.go.jp/content/12300000/001229250.pdf" target="_blank" rel="noreferrer">
              老高発0318第1号等（令和6年3月18日）「認知症チームケア推進加算に関する実施上の留意事項等について」（厚労省PDF）
            </a>
          </li>
          <li>
            <a href="https://www.mhlw.go.jp/content/001266628.pdf" target="_blank" rel="noreferrer">
              介護保険最新情報 Vol.1279「認知症チームケア推進研修の実施について（周知）」（令和6年6月21日・厚労省PDF）
            </a>
          </li>
          <li>
            <a href="https://www.dcnet.gr.jp/teamcare/" target="_blank" rel="noreferrer">
              認知症チームケア推進研修（認知症介護情報ネットワーク公式ページ）
            </a>
          </li>
          <li>
            <a href="https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/hukushi_kaigo/kaigo_koureisha/ninchi/index.html" target="_blank" rel="noreferrer">
              厚生労働省「認知症施策」公式ポータル
            </a>
          </li>
          <li>
            <a href="https://kiso-elearning.jp/" target="_blank" rel="noreferrer">
              認知症介護基礎研修 eラーニングのご案内（認知症介護研究・研修仙台センター公式）
            </a>
          </li>
        </ul>
      </section>

      <section className="section" id="don-checklist">
        <h2>5. 研修管理・評価・計画作成の実務チェックリスト</h2>
        <p className="meta">
          チェック状態はこの端末のブラウザに保存されます。実際の要件・届出様式は指定権者の案内を優先してください。
        </p>
        <ul className="handbook-checkpoints">
          <li>
            <label>
              <input type="checkbox" /> 介護に直接携わる無資格職員のリストを確認し、認知症介護基礎研修の受講状況・新採用者1年猶予期限を管理した
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 認知症専門ケア加算または認知症チームケア推進加算を算定する場合、修了証・対象者割合・定期会議録を整備した
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 口腔・栄養スクリーニング加算について、利用開始時および6か月ごとの評価と介護支援専門員への情報提供記録を残した
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> （訪問・短期入所系）口腔連携強化加算を算定する場合、歯科訪問診療料算定実績のある歯科医療機関との相談体制を文書等で取り決めた
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 口腔機能向上加算・栄養アセスメント加算・栄養改善加算について、他事業所での算定状況や歯科居宅療養管理指導との併算定可否をケアマネと確認した
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> LIFE連動加算（口腔機能向上加算Ⅱ・栄養アセスメント加算・栄養マネジメント強化加算等）の3か月ごとのデータ提出予定を確認した
            </label>
          </li>
        </ul>
      </section>

      <section className="section" id="don-statutes">
        <h2>6. 公式基準条文（厚生労働省告示第95号）</h2>
        <p className="meta">
          出典：厚生労働大臣が定める基準（平成27年厚生労働省告示第95号・現行統合表示）
        </p>
        {dementiaSpecializedNode ? (
          <details className="handbook-source">
            <summary>{dementiaSpecializedNode.heading}（訪問系の代表条文）</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{dementiaSpecializedNode.official_text}</p>
          </details>
        ) : null}
        {dementiaTeamNode ? (
          <details className="handbook-source">
            <summary>{dementiaTeamNode.heading}（認知症チームケア推進加算の基準）</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{dementiaTeamNode.official_text}</p>
          </details>
        ) : null}
        {oralCollabNode ? (
          <details className="handbook-source">
            <summary>{oralCollabNode.heading}（口腔連携強化加算の代表条文）</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{oralCollabNode.official_text}</p>
          </details>
        ) : null}
        {oralNutritionScreeningNode ? (
          <details className="handbook-source">
            <summary>{oralNutritionScreeningNode.heading}（口腔・栄養スクリーニング加算の代表条文）</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{oralNutritionScreeningNode.official_text}</p>
          </details>
        ) : null}
        {oralFunctionNode ? (
          <details className="handbook-source">
            <summary>{oralFunctionNode.heading}（口腔機能向上加算の代表条文）</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{oralFunctionNode.official_text}</p>
          </details>
        ) : null}
      </section>

      <section className="section" id="don-qa">
        <h2>7. 関連する厚生労働省Q&amp;A</h2>
        <p className="meta">
          認知症関連加算・研修および口腔・栄養関連加算の運用に関する主な厚生労働省公式Q&amp;Aです。各カードからQ&amp;A詳細ページへ移動できます。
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
