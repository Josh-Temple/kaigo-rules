import Link from "next/link";
import { pageMetadata } from "../../../lib/site-metadata";
import nationalCorpus from "../../../data/shared/remuneration-delegated/national-corpus.json";
import { mergedQaCorpus, type MergedQaItem } from "../../../lib/qa-corpus";
import manifest from "../../../data/services/manifest.json";

export const metadata = pageMetadata(
  "居宅介護支援・ケアマネジメント（特定事業所加算・入退院連携・モニタリング）の横断解説",
  "居宅介護支援・介護予防支援における担当件数基準（45件/50件）、特定事業所加算（Ⅰ〜Ⅲ・A）、特定事業所医療介護連携加算、入院時情報連携加算（Ⅰ/Ⅱ）、退院・退所加算、テレビ電話モニタリング、ケアプランデータ連携システムの要件と公式資料・国Q&Aを横断的に整理しています。",
  "/guide/care-management",
);

const CORE_CM_SERVICE_IDS = new Set([
  "care-management",
  "preventive-support",
]);

const LINKED_FACILITY_SERVICE_IDS = new Set([
  "elderly-welfare-facility",
  "elderly-health-facility",
  "care-medical-institution",
  "community-elderly-facility",
]);

const LINKED_HOME_SERVICE_IDS = new Set([
  "homenursing",
  "homerehab",
  "homecaremanagement",
  "small-scale-multifunctional",
  "nursing-small-scale-multifunctional",
]);

const SELECTED_QA_IDS = [
  "qa.mhlw.8c04f6403909f95ac350",
  "qa.mhlw.ec16294a0053355adf39",
  "qa.mhlw.51a141239e2e45d47e66",
  "qa.mhlw.539931c10e46b00e07c9",
  "qa.mhlw.e3d394798ecbacd10593",
  "qa.mhlw.d02b5da62558bc627ab8",
  "qa.mhlw.abd06a01ffe4d5b0fdf4",
  "qa.mhlw.ecb65da528eda847f514",
  "qa.mhlw.03069f28ba978f14cd3d",
  "qa.mhlw.supp.46555bbf199861aa0d2e",
  "qa.mhlw.3637a04d3ab677f60317",
  "qa.mhlw.46def681b8b41020e004",
];

type CorpusNode = {
  heading?: string;
  official_text?: string;
};

export default function CareManagementGuidePage() {
  const nodes = (nationalCorpus as { nodes: CorpusNode[] }).nodes;
  const tokuteiNode = nodes.find((n) =>
    (n.heading ?? "").startsWith(
      "八十四 居宅介護支援費における特定事業所加算の基準",
    ),
  );
  const medicalCoopNode = nodes.find((n) =>
    (n.heading ?? "").startsWith(
      "八十四の二 居宅介護支援費における特定事業所医療介護連携加算の基準",
    ),
  );
  const admissionNode = nodes.find((n) =>
    (n.heading ?? "").startsWith(
      "八十五 居宅介護支援費に係る入院時情報連携加算の基準",
    ),
  );
  const dischargeNode = nodes.find((n) =>
    (n.heading ?? "").startsWith(
      "八十五の二 居宅介護支援費に係る退院・退所加算の基準",
    ),
  );
  const terminalCmNode = nodes.find((n) =>
    (n.heading ?? "").startsWith(
      "八十五の三 居宅介護支援費に係るターミナルケアマネジメント加算の基準",
    ),
  );

  const qaMap = new Map(mergedQaCorpus.map((item) => [item.id, item]));
  const selectedQas = SELECTED_QA_IDS.map((id) => qaMap.get(id)).filter(
    (item): item is MergedQaItem => Boolean(item),
  );

  const services = (
    manifest as { services: Array<{ service_id: string; label: string }> }
  ).services;
  const coreCmServices = services.filter((s) =>
    CORE_CM_SERVICE_IDS.has(s.service_id),
  );
  const linkedFacilityServices = services.filter((s) =>
    LINKED_FACILITY_SERVICE_IDS.has(s.service_id),
  );
  const linkedHomeServices = services.filter((s) =>
    LINKED_HOME_SERVICE_IDS.has(s.service_id),
  );

  return (
    <article className="answer-page wide-page">
      <p className="eyebrow">CARE MANAGEMENT GUIDE / 居宅介護支援・入退院連携</p>
      <h1>居宅介護支援・ケアマネジメント（特定事業所加算・入退院連携・モニタリング）の横断解説</h1>
      <p className="lead">
        居宅介護支援・介護予防支援の実務で重要となる担当件数（45件／50件の逓減制）、特定事業所加算（Ⅰ〜Ⅲ・A）および特定事業所医療介護連携加算、
        入院時情報連携加算（Ⅰ・Ⅱ）・退院・退所加算、テレビ電話モニタリング、ケアプランデータ連携システムについて、厚生労働省告示第95号・公式資料・国Q&amp;Aに基づき整理しています。
      </p>

      <div className="notice">
        <strong>現行性・原典確認について</strong>
        <br />
        各加算の単位数、特定事業所加算の体制届出・実績集計様式、およびケアプランデータ連携システムの移行・特例要件は、最新の厚生労働省通知・国民健康保険中央会の案内および保険者の通知を必ず原典で確認してください。
      </div>

      <nav className="additions-toc" aria-label="このページの目次">
        <p className="additions-toc-title">
          <strong>このページの目次</strong>
        </p>
        <ul>
          <li><a href="#cm-overview">1. 制度の枠組みと対象・連携サービス</a></li>
          <li><a href="#cm-comparison">2. 基本報酬・主要加算・ICT活用の要件比較</a></li>
          <li><a href="#cm-operations">3. 実務でつまずきやすい運用ポイント</a></li>
          <li><a href="#cm-official-pdfs">4. 厚生労働省・国保中央会 公式資料・ポータル</a></li>
          <li><a href="#cm-checklist">5. 特定事業所加算・入退院連携・モニタリングの実務チェックリスト</a></li>
          <li><a href="#cm-statutes">6. 公式基準条文（厚生労働省告示第95号）</a></li>
          <li><a href="#cm-qa">7. 関連する厚生労働省Q&amp;A</a></li>
        </ul>
      </nav>

      <section className="section" id="cm-overview">
        <h2>1. 制度の枠組みと対象・連携サービス</h2>
        <p>
          令和6年度介護報酬改定では、介護支援専門員1人当たりの取扱件数基準が<strong>45件未満</strong>（ケアプランデータ連携システム利用＋事務職員配置による居宅介護支援費（Ⅱ）は<strong>50件未満</strong>）へ見直されるとともに、
          指定居宅介護支援事業所による介護予防支援の指定拡大、テレビ電話装置等を活用したモニタリング（2か月に1回訪問）の導入、入院時情報連携加算の当日評価強化など、ICT活用と医療介護連携の両面が大きくアップデートされました。
        </p>

        <h3>ケアマネジメント中核サービス（2サービス）</h3>
        <ul className="handbook-checkpoints">
          {coreCmServices.map((s) => (
            <li key={s.service_id}>
              <Link href={`/handbook/${s.service_id}/additions`}>{s.label}</Link>
            </li>
          ))}
        </ul>

        <h3>退所連携元の施設系サービス（4サービス）</h3>
        <p className="meta">退院・退所加算のカンファレンス・情報提供で連携する施設系サービスの手引です。</p>
        <ul className="handbook-checkpoints">
          {linkedFacilityServices.map((s) => (
            <li key={s.service_id}>
              <Link href={`/handbook/${s.service_id}/additions`}>{s.label}</Link>
            </li>
          ))}
        </ul>

        <h3>在宅医療・看取り連携先サービス（5サービス）</h3>
        <p className="meta">
          在宅看取りや医療連携の詳細は<Link href="/guide/end-of-life-medical">看取り介護・ターミナルケア・協力医療機関の横断解説 →</Link>も参照してください。
        </p>
        <ul className="handbook-checkpoints">
          {linkedHomeServices.map((s) => (
            <li key={s.service_id}>
              <Link href={`/handbook/${s.service_id}/additions`}>{s.label}</Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" id="cm-comparison">
        <h2>2. 基本報酬・主要加算・ICT活用の要件比較</h2>
        <table>
          <thead>
            <tr>
              <th>項目・加算区分</th>
              <th>算定タイミング・区分</th>
              <th>確認すべき中核要件（告示95号・令和6年改定準拠）</th>
              <th>主な連携先・ツール</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>基本報酬・担当件数（逓減制）</strong></td>
              <td>居宅介護支援費（Ⅰ）／（Ⅱ）（月次）</td>
              <td>ケアマネ1人当たり取扱件数の基準：支援費（Ⅰ）は<strong>45件未満</strong>、支援費（Ⅱ）は<strong>50件未満</strong>（ケアプランデータ連携システム利用＋事務職員配置が前提）</td>
              <td>ケアプランデータ連携システム・事務職員</td>
            </tr>
            <tr>
              <td><strong>特定事業所加算（Ⅰ〜Ⅲ・A）</strong></td>
              <td>事業所体制要件（月次）</td>
              <td>常勤主任ケアマネ配置（Ⅰは2名以上、Ⅱ/Ⅲ/Aは1名以上）、常勤ケアマネ配置（Ⅰ/Ⅱは3名以上、Ⅲは2名以上、Aは常勤1名＋換算1以上）、24時間連絡体制、要介護3〜5割合40%以上（Ⅰのみ）、ヤングケアラー等の高齢者以外の対象者支援研修参加、他法人共同事例検討会・実習協力</td>
              <td>地域包括支援センター・他法人居宅事業所・多様な主体</td>
            </tr>
            <tr>
              <td><strong>特定事業所医療介護連携加算</strong></td>
              <td>事業所実績要件（前々年度3月〜前年度2月）</td>
              <td>特定事業所加算（Ⅰ〜Ⅲ）算定に加え、対象期間内の退院・退所加算に係る医療機関・施設等との連携回数合計<strong>35回以上</strong>、かつターミナルケアマネジメント加算<strong>15回以上</strong>算定</td>
              <td>病院・診療所・介護保険施設・訪問看護等</td>
            </tr>
            <tr>
              <td><strong>入院時情報連携加算（Ⅰ・Ⅱ）</strong></td>
              <td>入院時の情報提供（当日／翌日・翌々日）</td>
              <td>（Ⅰ）<strong>入院日当日</strong>（入院前提供・営業時間終了後や休業日入院の翌日を含む）の情報提供／（Ⅱ）<strong>入院日の翌日・翌々日</strong>（営業時間終了後入院で3日目が休業日の場合は翌日を含む）の情報提供</td>
              <td>病院・診療所の職員</td>
            </tr>
            <tr>
              <td><strong>退院・退所加算（Ⅰイ/ロ・Ⅱイ/ロ・Ⅲ）</strong></td>
              <td>退院・退所時の情報取得・計画反映</td>
              <td>病院・診療所・地密特養・介護保険施設の職員から必要な情報提供を受けた回数（1回／2回以上／3回以上）とカンファレンス参加の有無で5区分評価。カンファレンス参加時は利用者・家族提供文書の写し添付が必要</td>
              <td>病院・診療所・老健・特養・介護医療院等</td>
            </tr>
            <tr>
              <td><strong>テレビ電話モニタリング＆ターミナルケアマネジメント加算</strong></td>
              <td>定期モニタリング（2か月に1回訪問）／看取り期支援</td>
              <td>モニタリング：利用者同意・サービス担当者会議等での関係者合意（状態安定・意思疎通可・他事業所連携で不足情報収集）を要件に、少なくとも<strong>2月に1回訪問</strong>（介護予防支援は6月に1回）でテレビ電話活用可。ターミナル：同意利用者への24時間連絡体制・随時支援体制整備</td>
              <td>主治医・居宅サービス事業所・訪問看護等</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="section" id="cm-operations">
        <h2>3. 実務でつまずきやすい運用ポイント</h2>
        <ul>
          <li>
            <strong>入院時情報連携加算の「営業時間外・休業日」と「入院前提供」：</strong>
            営業時間終了後や休業日に入院した場合は翌営業日の情報提供でも加算（Ⅰ）の対象になり得るほか、予定入院で入院日以前に情報提供した場合も対象となります。具体的な日数カウントは下のQ&amp;A（Vol.1225）を確認してください。
          </li>
          <li>
            <strong>テレビ電話モニタリングの初回不可と利用票確認：</strong>
            居宅サービス計画作成後の「初回モニタリング」でのテレビ電話活用の可否や、テレビ電話を活用した月におけるサービス利用票（控）の利用者確認方法は実務で誤解が多いため、担当者会議の合意記録とあわせて手順化しておくことが重要です。
          </li>
          <li>
            <strong>特定事業所加算の「ヤングケアラー等の高齢者以外の対象者」研修要件：</strong>
            令和6年度改定で追加されたヤングケアラー・障害者・生活困窮者・難病患者等の事例検討会・研修参加要件について、自法人主催や他法人共同開催の取扱いを事前に確認してください（Vol.1225）。
          </li>
          <li>
            <strong>ケアプランデータ連携システムの利用要件と特例資料（Vol.1558）：</strong>
            居宅介護支援費（Ⅱ）の算定や令和8年度特例要件に係るケアプランデータ連携システム利用の根拠資料（スクリーンショットの枚数・対象時期等）および介護WEBサービスへの統合案内は、最新の国保中央会・厚労省事務連絡を確認してください。
          </li>
        </ul>
      </section>

      <section className="section" id="cm-official-pdfs">
        <h2>4. 厚生労働省・国保中央会 公式資料・ポータル</h2>
        <p className="meta">
          居宅介護支援・介護予防支援の改定事項、ケアプランデータ連携システム、適切なケアマネジメント手法の一次資料です。
        </p>
        <ul className="source-list">
          <li>
            <a
              href="https://www.mhlw.go.jp/stf/newpage_38790.html"
              target="_blank"
              rel="noreferrer"
            >
              厚生労働省「令和6年度介護報酬改定について」（省令・告示・解釈通知・様式集ポータル）
            </a>
          </li>
          <li>
            <a
              href="https://www.mhlw.go.jp/content/12300000/001213182.pdf"
              target="_blank"
              rel="noreferrer"
            >
              令和6年度介護報酬改定における改定事項について（居宅介護支援・介護予防支援・モニタリング・特定事業所加算等・厚労省PDF）
            </a>
          </li>
          <li>
            <a
              href="https://www.kokuho.or.jp/system/care/careplan/"
              target="_blank"
              rel="noreferrer"
            >
              国民健康保険中央会「ケアプランデータ連携システム」公式ページ（導入手順・最新移行案内）
            </a>
          </li>
          <li>
            <a
              href="https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/hukushi_kaigo/kaigo_koureisha/hoken/jissi_00006.html"
              target="_blank"
              rel="noreferrer"
            >
              厚生労働省「適切なケアマネジメント手法の策定、普及推進」公式ページ
            </a>
          </li>
        </ul>
      </section>

      <section className="section" id="cm-checklist">
        <h2>5. 特定事業所加算・入退院連携・モニタリングの実務チェックリスト</h2>
        <p className="meta">
          チェック状態はこの端末のブラウザに保存されます。実際の届出・算定要件は保険者の案内を優先してください。
        </p>
        <ul className="handbook-checkpoints">
          <li>
            <label>
              <input type="checkbox" /> 介護支援専門員1人当たりの取扱件数（45件未満／支援費Ⅱは50件未満）と介護予防支援の換算方法・事務職員配置を確認した
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 特定事業所加算について、常勤主任ケアマネ・常勤ケアマネ配置、24時間連絡体制、他法人共同事例検討会、ヤングケアラー等支援研修の参加記録を整備した
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 入院時情報連携加算（Ⅰ/Ⅱ）の標準様式を用いた入院日当日・3日以内の情報提供手順と、退院・退所加算のカンファレンス記録・提供文書写し保存を徹底した
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> テレビ電話モニタリングを実施する場合、利用者同意・担当者会議での関係者合意・2月に1回の訪問スケジュールと利用票確認手順を文書化した
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> ケアプランデータ連携システムの利用状況と根拠資料（スクリーンショット等）および今後の移行案内を確認した
            </label>
          </li>
        </ul>
      </section>

      <section className="section" id="cm-statutes">
        <h2>6. 公式基準条文（厚生労働省告示第95号）</h2>
        <p className="meta">
          出典：厚生労働大臣が定める基準（平成27年厚生労働省告示第95号・現行統合表示）
        </p>
        {tokuteiNode ? (
          <details className="handbook-source">
            <summary>{tokuteiNode.heading}</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{tokuteiNode.official_text}</p>
          </details>
        ) : null}
        {medicalCoopNode ? (
          <details className="handbook-source">
            <summary>{medicalCoopNode.heading}</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{medicalCoopNode.official_text}</p>
          </details>
        ) : null}
        {admissionNode ? (
          <details className="handbook-source">
            <summary>{admissionNode.heading}</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{admissionNode.official_text}</p>
          </details>
        ) : null}
        {dischargeNode ? (
          <details className="handbook-source">
            <summary>{dischargeNode.heading}</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{dischargeNode.official_text}</p>
          </details>
        ) : null}
        {terminalCmNode ? (
          <details className="handbook-source">
            <summary>{terminalCmNode.heading}</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{terminalCmNode.official_text}</p>
          </details>
        ) : null}
      </section>

      <section className="section" id="cm-qa">
        <h2>7. 関連する厚生労働省Q&amp;A</h2>
        <p className="meta">
          特定事業所加算、入院時情報連携加算、退院・退所加算、テレビ電話モニタリング、ケアプランデータ連携システム、担当件数に関する主な厚生労働省公式Q&amp;Aです。各カードからQ&amp;A詳細ページへ移動できます。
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
