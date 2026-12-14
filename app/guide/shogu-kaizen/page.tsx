import Link from "next/link";
import { pageMetadata } from "../../../lib/site-metadata";
import nationalCorpus from "../../../data/shared/remuneration-delegated/national-corpus.json";
import { mergedQaCorpus as qaCorpus } from "../../../lib/qa-corpus";
import manifest from "../../../data/services/manifest.json";

export const metadata = pageMetadata(
  "介護職員等処遇改善加算の詳細解説",
  "介護職員等処遇改善加算の区分（I〜IV・令和8年改正新設区分）、キャリアパス要件・職場環境等要件、対象サービス、届出・実績報告の実務ポイントを公式告示・Q&Aに基づき整理しています。",
  "/guide/shogu-kaizen",
);

const NON_APPLICABLE_IDS = new Set([
  "homecaremanagement",
  "preventive-homecaremanagement",
  "welfare-equipment-rental",
  "preventive-welfare-equipment-rental",
  "specific-welfare-equipment-sale",
  "specific-preventive-welfare-equipment-sale",
]);

const NEW_R8_SERVICE_IDS = new Set([
  "homenursing",
  "preventive-homenursing",
  "homerehab",
  "preventive-homerehab",
  "care-management",
  "preventive-support",
]);

const SELECTED_QA_IDS = [
  "qa.mhlw.3b504af01d74b4ea3d8d",
  "qa.mhlw.supp.65423c482840057d41f9",
  "qa.mhlw.supp.76e40c05a001396d27ad",
  "qa.mhlw.supp.0697fd2883f4dd30c3a5",
  "qa.mhlw.supp.c69e9119cbdead78f7bb",
  "qa.mhlw.b5228aff08d29882b0f5",
  "qa.mhlw.2f13d13132acbce74dd7",
  "qa.mhlw.38e6df93ab7265cac0a0",
  "qa.mhlw.66d880abc9f9e2e07d20",
  "qa.mhlw.80019c51b680e1e50780",
  "qa.mhlw.0045d00bafa5ba2ddc68",
];

type CorpusNode = {
  heading?: string;
  official_text?: string;
};

type QaEntry = {
  id: string;
  question?: string;
  answer?: string;
  revision?: string;
};

export default function ShoguKaizenGuidePage() {
  const nodes = (nationalCorpus as { nodes: CorpusNode[] }).nodes;
  const standardNode = nodes.find((n) =>
    (n.heading ?? "").startsWith("三十九 短期入所生活介護費における介護職員等処遇改善加算の基準"),
  );
  const newR8Node = nodes.find((n) =>
    (n.heading ?? "").startsWith("十の二 訪問看護費における介護職員等処遇改善加算の基準"),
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
  const standardServices = services.filter(
    (s) => !NON_APPLICABLE_IDS.has(s.service_id) && !NEW_R8_SERVICE_IDS.has(s.service_id),
  );
  const newR8Services = services.filter((s) => NEW_R8_SERVICE_IDS.has(s.service_id));
  const nonApplicableServices = services.filter((s) =>
    NON_APPLICABLE_IDS.has(s.service_id),
  );

  return (
    <article className="answer-page wide-page">
      <p className="eyebrow">REMUNERATION GUIDE / 処遇改善</p>
      <h1>介護職員等処遇改善加算の詳細解説</h1>
      <p className="lead">
        令和6年6月の一本化（旧3加算の統合）から令和8年改正による対象拡充まで、
        厚生労働省告示第95号（大臣基準告示）および公式Q&amp;Aに基づき、区分・要件・実務手順を横断的に整理しています。
      </p>

      <div className="notice">
        <strong>現行性・原典確認について</strong>
        <br />
        サービスごとの加算率（％）・単位数算出方法、各年度の計画書・実績報告書の様式、提出期限・特例措置は、
        最新の厚生労働省老健局長通知および指定権者（都道府県・市区町村）の案内を必ず原典で確認してください。
      </div>

      <nav className="additions-toc" aria-label="このページの目次">
        <p className="additions-toc-title">
          <strong>このページの目次</strong>
        </p>
        <ul>
          <li><a href="#shogu-overview">1. 制度の枠組みと対象サービス（33対象 / 6対象外）</a></li>
          <li><a href="#shogu-tiers">2. 区分体系の比較（従来型 I〜IV・令和8年新設型）</a></li>
          <li><a href="#shogu-requirements">3. 算定に向けた主な要件（キャリアパス・職場環境等）</a></li>
          <li><a href="#shogu-official-pdfs">4. 厚生労働省 公式ポータル・通知PDF・様式</a></li>
          <li><a href="#shogu-checklist">5. 届出・計画書・実績報告の実務チェックリスト</a></li>
          <li><a href="#shogu-statutes">6. 公式基準条文（厚生労働省告示第95号）</a></li>
          <li><a href="#shogu-qa">7. 関連する厚生労働省Q&amp;A</a></li>
        </ul>
      </nav>

      <section className="section" id="shogu-overview">
        <h2>1. 制度の枠組みと対象サービス</h2>
        <p>
          介護職員等処遇改善加算は、従来の「介護職員処遇改善加算」「介護職員等特定処遇改善加算」「介護職員等ベースアップ等支援加算」の3加算を一本化した加算です。
          事業所の判断により、介護職員だけでなくその他の職種（看護職員・リハビリ専門職・事務職等）への柔軟な賃金改善配分が可能とされています。
        </p>
        <p>
          <strong>区分支給限度基準額の扱い：</strong>
          介護職員等処遇改善加算は区分支給限度基準額の算定対象外ですが、通常の報酬と同様に利用者自己負担（1〜3割）の対象となります。
        </p>

        <h3>従来からの対象サービス（I〜IVの4区分体系：27サービス）</h3>
        <p className="meta">各サービスの「加算」手引ページへ移動できます。</p>
        <ul className="handbook-checkpoints">
          {standardServices.map((s) => (
            <li key={s.service_id}>
              <Link href={`/handbook/${s.service_id}/additions`}>{s.label}</Link>
            </li>
          ))}
        </ul>

        <h3>令和8年改正での対象拡充サービス（訪問看護・訪問リハ・居宅介護支援等：6サービス）</h3>
        <p className="meta">
          基本要件（イ）に加えてケアプランデータ連携システム利用または連携推進法人所属（ロ）が設けられています。
        </p>
        <ul className="handbook-checkpoints">
          {newR8Services.map((s) => (
            <li key={s.service_id}>
              <Link href={`/handbook/${s.service_id}/additions`}>{s.label}</Link>
            </li>
          ))}
        </ul>

        <h3>算定対象外サービス（6サービス）</h3>
        <p className="meta">
          居宅療養管理指導・福祉用具貸与・特定福祉用具販売（および各介護予防サービス）には介護職員等処遇改善加算が設けられていません。
        </p>
        <ul className="handbook-checkpoints">
          {nonApplicableServices.map((s) => (
            <li key={s.service_id}>{s.label}</li>
          ))}
        </ul>
      </section>

      <section className="section" id="shogu-tiers">
        <h2>2. 区分体系の比較</h2>
        <p>
          従来対象サービスは加算(Ⅰ)〜(Ⅳ)の4区分（うち(Ⅰ)(Ⅱ)は生産性向上・データ連携対応の「ロ」と通常の「イ」に細分化）で構成されます。
        </p>
        <table>
          <thead>
            <tr>
              <th>区分</th>
              <th>主な上位要件</th>
              <th>基本給等配分・440万円要件</th>
              <th>公表・連携要件</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>加算(Ⅰ)イ</strong></td>
              <td>サービス提供体制強化加算(Ⅰ)/(Ⅱ)等（訪問介護は特定事業所加算(Ⅰ)/(Ⅱ)）</td>
              <td>加算(Ⅳ)見込額の1/2以上を基本給・決まって毎月支払う手当へ＋年額440万円要件</td>
              <td>キャリアパスⅠ〜Ⅲ・職場環境等要件・ホームページ等での公表</td>
            </tr>
            <tr>
              <td><strong>加算(Ⅰ)ロ</strong></td>
              <td>加算(Ⅰ)イの全要件を満たすこと</td>
              <td>同上</td>
              <td>生産性向上推進体制加算(Ⅰ)/(Ⅱ)算定、ケアプランデータ連携システム利用、または連携推進法人所属</td>
            </tr>
            <tr>
              <td><strong>加算(Ⅱ)イ</strong></td>
              <td>上位加算（サービス提供体制強化加算等）なし</td>
              <td>同上</td>
              <td>キャリアパスⅠ〜Ⅲ・職場環境等要件・ホームページ等での公表</td>
            </tr>
            <tr>
              <td><strong>加算(Ⅱ)ロ</strong></td>
              <td>加算(Ⅱ)イの全要件を満たすこと</td>
              <td>同上</td>
              <td>生産性向上推進体制加算(Ⅰ)/(Ⅱ)算定、ケアプランデータ連携システム利用、または連携推進法人所属</td>
            </tr>
            <tr>
              <td><strong>加算(Ⅲ)</strong></td>
              <td>キャリアパス要件Ⅰ〜Ⅲ</td>
              <td>加算(Ⅳ)見込額の1/2以上を基本給等へ（440万円要件なし）</td>
              <td>職場環境等要件（公表要件なし）</td>
            </tr>
            <tr>
              <td><strong>加算(Ⅳ)</strong></td>
              <td>キャリアパス要件Ⅰ・Ⅱ（昇給要件なし）</td>
              <td>加算(Ⅳ)見込額の1/2以上を基本給等へ（440万円要件なし）</td>
              <td>職場環境等要件（公表要件なし）</td>
            </tr>
            <tr>
              <td><strong>訪問看護・訪問リハ・居宅介護支援等の区分</strong></td>
              <td>イ：賃金改善計画・職責要件・資質向上研修計画・職場環境等周知</td>
              <td>算定額に相当する賃金改善の実施</td>
              <td>ロ：ケアプランデータ連携システム利用または連携推進法人所属</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="section" id="shogu-requirements">
        <h2>3. 算定に向けた主な要件</h2>
        <ul>
          <li>
            <strong>賃金改善計画・全額配分：</strong>
            賃金改善に要する費用見込額が加算の算定見込額以上となる計画を策定し、算定額に相当する賃金改善を実施します。
          </li>
          <li>
            <strong>キャリアパス要件（Ⅰ・Ⅱ・Ⅲ）：</strong>
            （Ⅰ）職責・職務内容・賃金体系の書面整備と全職員への周知、（Ⅱ）資質向上の研修計画策定・実施機会の確保と周知、（Ⅲ）経験・資格等に応じた昇給の仕組みの書面整備と周知。
          </li>
          <li>
            <strong>職場環境等要件：</strong>
            入職促進、資質向上、両立支援、腰痛を含む心身の健康管理、生産性向上、やりがい・働きがいの醸成等の区分に応じた取組を実施し、全職員に周知します。
          </li>
          <li>
            <strong>労働法令遵守・労働保険料納付：</strong>
            算定日の前12月間に労働基準法等の労働関係法令違反により罰金以上の刑に処せられていないこと、および労働保険料の納付が適正に行われていることが必要です。
          </li>
        </ul>
      </section>

      <section className="section" id="shogu-official-pdfs">
        <h2>4. 厚生労働省 公式ポータル・通知PDF・様式</h2>
        <p className="meta">
          処遇改善計画書・実績報告書の最新様式や記入例、令和8年度分の基本的考え方・事務処理手順は厚生労働省の公式ページおよび通知PDFで確認できます。
        </p>
        <ul className="source-list">
          <li>
            <a href="https://www.mhlw.go.jp/shogu-kaizen/" target="_blank" rel="noreferrer">
              厚生労働省「介護職員の処遇改善」公式ポータル（制度概要・最新案内）
            </a>
          </li>
          <li>
            <a href="https://www.mhlw.go.jp/shogu-kaizen/apply.html" target="_blank" rel="noreferrer">
              厚生労働省「介護職員の処遇改善：加算の申請方法・申請様式」（計画書・実績報告書様式・記入例）
            </a>
          </li>
          <li>
            <a href="https://www.mhlw.go.jp/shogu-kaizen/download/6_tsuuchi_kihontekikangaekata_jimushoritejun.pdf" target="_blank" rel="noreferrer">
              老発0313第6号（令和8年3月13日）「介護職員等処遇改善加算に関する基本的考え方並びに事務処理手順及び様式例の提示について（令和8年度分）」（厚労省PDF）
            </a>
          </li>
          <li>
            <a href="https://www.mhlw.go.jp/content/001674610.pdf" target="_blank" rel="noreferrer">
              介護保険最新情報 Vol.1479（令和8年3月13日・令和8年度介護職員等処遇改善加算通知一式・厚労省PDF）
            </a>
          </li>
          <li>
            <a href="https://www.mhlw.go.jp/shogu-kaizen/inquiry.html" target="_blank" rel="noreferrer">
              厚生労働省「介護職員の処遇改善：お問合せ・FAQ」
            </a>
          </li>
        </ul>
      </section>

      <section className="section" id="shogu-checklist">
        <h2>5. 届出・計画書・実績報告の実務チェックリスト</h2>
        <p className="meta">
          チェック状態はこの端末のブラウザに保存されます。実際の提出期日・様式は指定権者の案内を優先してください。
        </p>
        <ul className="handbook-checkpoints">
          <li>
            <label>
              <input type="checkbox" /> 処遇改善計画書を作成し、賃金改善実施期間・配分方法・職場環境等の取組を全職員へ周知した
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 介護給付費算定に係る体制等に関する届出書・体制等状況一覧表とあわせて指定権者へ期限内に提出した
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 加算(Ⅰ)/(Ⅱ)を算定する場合、処遇改善の内容等をインターネット等で公表した
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 年度途中で計画内容や加算区分に影響する変更が生じた場合、変更届を提出した
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 最終の加算支払いがあった月の翌々月末日（原則7月末）までに実績報告書を提出した
            </label>
          </li>
        </ul>
      </section>

      <section className="section" id="shogu-statutes">
        <h2>6. 公式基準条文（厚生労働省告示第95号）</h2>
        <p className="meta">
          出典：厚生労働大臣が定める基準（平成27年厚生労働省告示第95号・現行統合表示）
        </p>
        {standardNode ? (
          <details className="handbook-source">
            <summary>{standardNode.heading}（従来型 I〜IV の代表条文）</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{standardNode.official_text}</p>
          </details>
        ) : null}
        {newR8Node ? (
          <details className="handbook-source">
            <summary>{newR8Node.heading}（令和8年改正 新設区分型の代表条文）</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{newR8Node.official_text}</p>
          </details>
        ) : null}
      </section>

      <section className="section" id="shogu-qa">
        <h2>7. 関連する厚生労働省Q&amp;A</h2>
        <p className="meta">
          処遇改善加算の運用に関する主な厚生労働省公式Q&amp;Aです。各カードからQ&amp;A詳細ページへ移動できます。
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
