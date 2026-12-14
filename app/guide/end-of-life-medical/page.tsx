import Link from "next/link";
import { pageMetadata } from "../../../lib/site-metadata";
import nationalCorpus from "../../../data/shared/remuneration-delegated/national-corpus.json";
import { mergedQaCorpus, type MergedQaItem } from "../../../lib/qa-corpus";
import manifest from "../../../data/services/manifest.json";

export const metadata = pageMetadata(
  "看取り介護・ターミナルケア・協力医療機関の横断解説",
  "令和6年度介護報酬改定で義務化・努力義務化された協力医療機関との連携・協力医療機関連携加算（令和8年会議頻度見直し含む）、施設・居住系の看取り介護加算、在宅・老健のターミナルケア加算、看取り連携体制加算・配置医師緊急時対応加算の要件と公式PDF・国Q&Aを横断的に整理しています。",
  "/guide/end-of-life-medical",
);

const COOP_MANDATORY_SERVICE_IDS = new Set([
  "elderly-welfare-facility",
  "community-elderly-facility",
  "elderly-health-facility",
  "care-medical-institution",
]);

const COOP_EFFORT_SERVICE_IDS = new Set([
  "specific-facility",
  "community-specific-facility",
  "dementia-group-home",
]);

const TERMINAL_HOME_SERVICE_IDS = new Set([
  "homenursing",
  "regular-round",
  "nursing-small-scale-multifunctional",
  "small-scale-multifunctional",
  "shortstay-life",
  "homebath",
  "care-management",
]);

const SELECTED_QA_IDS = [
  "qa.mhlw.9698c6d2eeeec35822b5",
  "qa.mhlw.d0f2ff6d7191412f3672",
  "qa.mhlw.48a8b1463708b99e6cf6",
  "qa.mhlw.aae1ad97a9c7d16dee91",
  "qa.mhlw.68bb9a888af5349490e4",
  "qa.mhlw.supp.3d4b631b8b280c621d51",
  "qa.mhlw.6d684e19e5448b7208b2",
  "qa.mhlw.009c19fde63c40737d6b",
  "qa.mhlw.989ebc07217e2d01b477",
  "qa.mhlw.0b9201ff0bc905fe7170",
  "qa.mhlw.0866c622b0f1543c34ef",
  "qa.mhlw.a19425d8c95a1906b022",
];

type CorpusNode = {
  heading?: string;
  official_text?: string;
};

export default function EndOfLifeMedicalGuidePage() {
  const nodes = (nationalCorpus as { nodes: CorpusNode[] }).nodes;
  const tokuyoMitoriNode = nodes.find((n) =>
    (n.heading ?? "").startsWith(
      "五十四 指定介護福祉施設サービスにおける看取り介護加算に係る施設基準",
    ),
  );
  const tokuteiMitoriNode = nodes.find((n) =>
    (n.heading ?? "").startsWith(
      "二十四 指定特定施設入居者生活介護における看取り介護加算に係る施設基準",
    ),
  );
  const ghMitoriNode = nodes.find((n) =>
    (n.heading ?? "").startsWith(
      "三十三 指定認知症対応型共同生活介護における看取り介護加算に係る施設基準",
    ),
  );
  const hokenTerminalNode = nodes.find((n) =>
    (n.heading ?? "").startsWith(
      "八 訪問看護費におけるターミナルケア加算の基準",
    ),
  );
  const haichiDoctorNode = nodes.find((n) =>
    (n.heading ?? "").startsWith(
      "五十四の二 指定介護福祉施設サービスにおける配置医師緊急時対応加算に係る施設基準",
    ),
  );
  const shortstayMedicalNode = nodes.find((n) =>
    (n.heading ?? "").startsWith(
      "三十七 短期入所生活介護費における医療連携強化加算の基準",
    ),
  );

  const qaMap = new Map(mergedQaCorpus.map((item) => [item.id, item]));
  const selectedQas = SELECTED_QA_IDS.map((id) => qaMap.get(id)).filter(
    (item): item is MergedQaItem => Boolean(item),
  );

  const services = (
    manifest as { services: Array<{ service_id: string; label: string }> }
  ).services;
  const coopMandatoryServices = services.filter((s) =>
    COOP_MANDATORY_SERVICE_IDS.has(s.service_id),
  );
  const coopEffortServices = services.filter((s) =>
    COOP_EFFORT_SERVICE_IDS.has(s.service_id),
  );
  const terminalHomeServices = services.filter((s) =>
    TERMINAL_HOME_SERVICE_IDS.has(s.service_id),
  );

  return (
    <article className="answer-page wide-page">
      <p className="eyebrow">MEDICAL &amp; END-OF-LIFE GUIDE / 看取り・協力医療機関</p>
      <h1>看取り介護・ターミナルケア・協力医療機関の横断解説</h1>
      <p className="lead">
        令和6年度介護報酬改定で大きく見直された「協力医療機関との連携義務化（経過措置：令和9年3月31日まで）」および協力医療機関連携加算（令和8年の会議開催頻度見直しを含む）と、
        施設・居住系の看取り介護加算、在宅・老健のターミナルケア加算、配置医師緊急時対応加算について、告示条文・公式資料・国Q&amp;Aに基づき横断的に整理しています。
      </p>

      <div className="notice">
        <strong>現行性・原典確認について</strong>
        <br />
        各サービスの加算単位数、協力医療機関の年1回以上の届出様式、および看取り介護指針の具体的な記載要領は、最新の厚生労働省通知および指定権者の案内を必ず原典で確認してください。
      </div>

      <nav className="additions-toc" aria-label="このページの目次">
        <p className="additions-toc-title">
          <strong>このページの目次</strong>
        </p>
        <ul>
          <li><a href="#eol-overview">1. 制度の枠組みと対象サービス</a></li>
          <li><a href="#eol-comparison">2. 協力医療機関・看取り・ターミナルケアの要件比較</a></li>
          <li><a href="#eol-operations">3. 実務でつまずきやすい運用ポイント（令和6年・令和8年改定）</a></li>
          <li><a href="#eol-official-pdfs">4. 厚生労働省 公式ガイドライン・通知PDF</a></li>
          <li><a href="#eol-checklist">5. 協力医療機関・看取り体制の実務チェックリスト</a></li>
          <li><a href="#eol-statutes">6. 公式基準条文（厚生労働省告示第95号・第96号）</a></li>
          <li><a href="#eol-qa">7. 関連する厚生労働省Q&amp;A</a></li>
        </ul>
      </nav>

      <section className="section" id="eol-overview">
        <h2>1. 制度の枠組みと対象サービス</h2>
        <p>
          高齢者施設等での急変時対応と人生の最終段階における意思決定支援（ACP）を強化するため、令和6年度改定では介護保険施設4サービスに対して<strong>急変時の相談・診療・原則入院受入の3要件を満たす協力医療機関</strong>の定めが義務化されました（経過措置は<strong>令和9年3月31日まで</strong>）。
          また、看取り介護加算・ターミナルケア加算では、厚生労働省「人生の最終段階における医療・ケアの決定プロセスに関するガイドライン」を踏まえた多職種連携と本人・家族への説明同意が共通の柱となっています。
        </p>

        <h3>協力医療機関の連携義務化対象（経過措置：令和9年3月31日まで／4サービス）</h3>
        <p className="meta">特養・地密特養は看取り介護加算・配置医師緊急時対応加算、老健はターミナルケア加算の対象です。</p>
        <ul className="handbook-checkpoints">
          {coopMandatoryServices.map((s) => (
            <li key={s.service_id}>
              <Link href={`/handbook/${s.service_id}/additions`}>{s.label}</Link>
            </li>
          ))}
        </ul>

        <h3>協力医療機関の努力義務・看取り介護加算対象（居住系：3サービス）</h3>
        <p className="meta">協力医療機関連携加算および看取り介護加算の対象サービスです。</p>
        <ul className="handbook-checkpoints">
          {coopEffortServices.map((s) => (
            <li key={s.service_id}>
              <Link href={`/handbook/${s.service_id}/additions`}>{s.label}</Link>
            </li>
          ))}
        </ul>

        <h3>在宅・短期のターミナルケア・看取り連携関連サービス（7サービス）</h3>
        <p className="meta">ターミナルケア加算、看取り連携体制加算、医療連携強化加算、ターミナルケアマネジメント加算等の対象です。</p>
        <ul className="handbook-checkpoints">
          {terminalHomeServices.map((s) => (
            <li key={s.service_id}>
              <Link href={`/handbook/${s.service_id}/additions`}>{s.label}</Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" id="eol-comparison">
        <h2>2. 協力医療機関・看取り・ターミナルケアの要件比較</h2>
        <table>
          <thead>
            <tr>
              <th>区分・加算名</th>
              <th>主な対象サービス</th>
              <th>位置づけ・枠組み</th>
              <th>中核要件のポイント</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>協力医療機関との連携（運営基準）</strong></td>
              <td>義務：特養・地密特養・老健・介護医療院 ／ 努力義務：特定施設・地密特定施設・認知症GH</td>
              <td>令和6年改定で義務化（経過措置：令和9年3月31日まで）・努力義務化</td>
              <td>急変時の①相談体制②診療体制③原則入院受入体制（在宅療養支援病院等）の確保、年1回以上の実効性確認と指定権者届出</td>
            </tr>
            <tr>
              <td><strong>協力医療機関連携加算</strong></td>
              <td>特養・地密特養・老健・介護医療院・特定施設・地密特定施設・認知症GH</td>
              <td>月額加算（協力医療機関の要件充足度に応じた区分設定）</td>
              <td>入所者・入居者の同意を得た病歴等の情報共有会議を定期開催（令和8年改正：電子システム随時確認体制時は年1回以上、それ以外は原則年3回以上）</td>
            </tr>
            <tr>
              <td><strong>看取り介護加算</strong></td>
              <td>特養・地密特養・特定施設・地密特定施設・認知症GH</td>
              <td>死亡日以前の日数区分に応じた評価（施設・居住系）</td>
              <td>看取り指針の策定・入所/入居時の説明同意、24時間連絡体制、多職種協議と記録活用、人生の最終段階ガイドラインの踏まえ</td>
            </tr>
            <tr>
              <td><strong>ターミナルケア加算</strong></td>
              <td>訪問看護・定期巡回・看多機・老健</td>
              <td>在宅・老健での終末期ケア・看取り評価</td>
              <td>24時間連絡体制、死亡日及び死亡日前14日以内の所定回数のケア実施・記録、人生の最終段階ガイドラインの踏まえ（訪問看護は遠隔死亡診断補助加算も関連）</td>
            </tr>
            <tr>
              <td><strong>看取り連携体制加算・医療連携強化加算</strong></td>
              <td>小多機・短期入所生活介護・訪問入浴介護</td>
              <td>訪問看護ステーション等との連携による在宅・短期での看取り/急変時体制評価</td>
              <td>看護職員との24時間連絡体制、看取り期対応方針の協議・説明、急変時の主治医・協力医療機関との連携</td>
            </tr>
            <tr>
              <td><strong>配置医師緊急時対応加算</strong></td>
              <td>特養・地密特養</td>
              <td>配置医師の急変時駆けつけ診療の評価</td>
              <td>配置医師の通常の勤務時間外（早朝・夜間・深夜等）に施設の求めに応じ急変時診療を実施（勤務時間内の不在対応や他医師対応の可否に留意）</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="section" id="eol-operations">
        <h2>3. 実務でつまずきやすい運用ポイント（令和6年・令和8年改定）</h2>
        <ul>
          <li>
            <strong>協力医療機関の「原則入院受入」と搬送先の判断：</strong>
            入院の原則受入体制を確保している協力医療機関を定めている場合でも、救急搬送時に必ず当該協力医療機関へ搬送しなければならないわけではなく、入所者の状態や救急隊の判断等に応じて適切な医療機関へ搬送して差し支えありません（Vol.1225）。
          </li>
          <li>
            <strong>令和8年改正・協力医療機関連携加算の会議頻度見直し（Vol.1523）：</strong>
            協力医療機関との定期会議は、電子的システムにより入所者・入居者の病歴等の情報を随時確認できる体制を確保している場合は<strong>年1回以上</strong>、それ以外の場合は<strong>原則年3回以上</strong>に見直されています。
          </li>
          <li>
            <strong>情報共有の同意が得られない利用者がいる場合：</strong>
            協力医療機関連携加算において一部入所者から病歴等の情報共有の同意が得られない場合でも、同意を得られた入所者について会議で情報共有を行っていれば、施設全体として要件を満たす取扱いとされています（Vol.1270）。
          </li>
          <li>
            <strong>配置医師の不在時・他医師対応の切り分け：</strong>
            配置医師の通常勤務時間内であっても、出張や休暇等で施設内に不在だった時間帯に駆けつけた場合や、配置医師の所属医療機関の他医師が緊急時に代理診療した場合の算定可否には厳密な要件があるため、下のQ&amp;Aで確認してください。
          </li>
          <li>
            <strong>居宅介護支援のターミナルケアマネジメント加算との連携：</strong>
            在宅での看取りを支える居宅介護支援（ケアマネジャー）の要件については、<Link href="/guide/care-management">居宅介護支援・ケアマネジメントの横断解説 →</Link>もあわせて確認してください。
          </li>
        </ul>
      </section>

      <section className="section" id="eol-official-pdfs">
        <h2>4. 厚生労働省 公式ガイドライン・通知PDF</h2>
        <p className="meta">
          看取りの意思決定プロセス（ACP）や協力医療機関の連携要件・令和8年見直しは、以下の厚生労働省公式PDFで確認できます。
        </p>
        <ul className="source-list">
          <li>
            <a
              href="https://www.mhlw.go.jp/file/06-Seisakujouhou-10800000-Iseikyoku/0000197721.pdf"
              target="_blank"
              rel="noreferrer"
            >
              人生の最終段階における医療・ケアの決定プロセスに関するガイドライン（平成30年3月改訂・厚労省PDF）
            </a>
          </li>
          <li>
            <a
              href="https://www.mhlw.go.jp/file/06-Seisakujouhou-10800000-Iseikyoku/0000197722.pdf"
              target="_blank"
              rel="noreferrer"
            >
              人生の最終段階における医療・ケアの決定プロセスに関するガイドライン 解説編（平成30年3月改訂・厚労省PDF）
            </a>
          </li>
          <li>
            <a
              href="https://www.mhlw.go.jp/content/12300000/001213182.pdf"
              target="_blank"
              rel="noreferrer"
            >
              令和6年度介護報酬改定における改定事項について（協力医療機関との連携義務化・経過措置・看取り関連・厚労省PDF）
            </a>
          </li>
          <li>
            <a
              href="https://www.mhlw.go.jp/content/12300000/001681967.pdf"
              target="_blank"
              rel="noreferrer"
            >
              協力医療機関連携加算に係る要件変更について（報告）（令和8年改正・会議開催頻度の見直し・厚労省PDF）
            </a>
          </li>
        </ul>
      </section>

      <section className="section" id="eol-checklist">
        <h2>5. 協力医療機関・看取り体制の実務チェックリスト</h2>
        <p className="meta">
          チェック状態はこの端末のブラウザに保存されます。実際の届出様式・期限は指定権者の案内を優先してください。
        </p>
        <ul className="handbook-checkpoints">
          <li>
            <label>
              <input type="checkbox" /> 協力医療機関について、急変時の相談・診療・原則入院受入の3要件（施設系義務化：令和9年3月31日経過措置期限）を確認し協定等を整備した
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 年1回以上、協力医療機関との急変時対応の実効性を確認し、指定権者へ協力医療機関の名称等を届け出ている
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 協力医療機関連携加算を算定する場合、病歴等の情報共有会議の開催頻度（電子システム随時確認時は年1回以上／それ以外は原則年3回以上）と記録・同意を整備した
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 「人生の最終段階における医療・ケアの決定プロセスに関するガイドライン」を踏まえた看取り指針を策定し、入所・利用開始時に説明と同意を得ている
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 看護・介護・医師・ケアマネ等の24時間連絡体制と、看取り期の多職種協議・定期的な状態変化の記録ルールを整備した
            </label>
          </li>
        </ul>
      </section>

      <section className="section" id="eol-statutes">
        <h2>6. 公式基準条文（厚生労働省告示第95号・第96号）</h2>
        <p className="meta">
          出典：厚生労働大臣が定める基準（告示第95号）・厚生労働大臣が定める施設基準（告示第96号・現行統合表示）
        </p>
        {tokuyoMitoriNode ? (
          <details className="handbook-source">
            <summary>{tokuyoMitoriNode.heading}</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{tokuyoMitoriNode.official_text}</p>
          </details>
        ) : null}
        {tokuteiMitoriNode ? (
          <details className="handbook-source">
            <summary>{tokuteiMitoriNode.heading}</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{tokuteiMitoriNode.official_text}</p>
          </details>
        ) : null}
        {ghMitoriNode ? (
          <details className="handbook-source">
            <summary>{ghMitoriNode.heading}</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{ghMitoriNode.official_text}</p>
          </details>
        ) : null}
        {hokenTerminalNode ? (
          <details className="handbook-source">
            <summary>{hokenTerminalNode.heading}</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{hokenTerminalNode.official_text}</p>
          </details>
        ) : null}
        {haichiDoctorNode ? (
          <details className="handbook-source">
            <summary>{haichiDoctorNode.heading}</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{haichiDoctorNode.official_text}</p>
          </details>
        ) : null}
        {shortstayMedicalNode ? (
          <details className="handbook-source">
            <summary>{shortstayMedicalNode.heading}</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{shortstayMedicalNode.official_text}</p>
          </details>
        ) : null}
      </section>

      <section className="section" id="eol-qa">
        <h2>7. 関連する厚生労働省Q&amp;A</h2>
        <p className="meta">
          協力医療機関・協力医療機関連携加算、看取り介護加算、ターミナルケア加算、配置医師緊急時対応加算に関する主な厚生労働省公式Q&amp;Aです。各カードからQ&amp;A詳細ページへ移動できます。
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
