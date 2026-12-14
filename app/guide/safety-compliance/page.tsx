import Link from "next/link";
import { pageMetadata } from "../../../lib/site-metadata";
import nationalCorpus from "../../../data/shared/remuneration-delegated/national-corpus.json";
import { mergedQaCorpus as qaCorpus } from "../../../lib/qa-corpus";
import manifest from "../../../data/services/manifest.json";

export const metadata = pageMetadata(
  "BCP・高齢者虐待防止・身体拘束廃止・感染症対策の横断解説",
  "令和6年度介護報酬改定で減算・義務化が直結した業務継続計画（BCP）、高齢者虐待防止措置、身体的拘束等の適正化、感染症対策の要件・対象サービス・実務チェックリストを公式告示・Q&Aに基づき横断整理しています。",
  "/guide/safety-compliance",
);

const NON_DEDUCTION_IDS = new Set([
  "homecaremanagement",
  "preventive-homecaremanagement",
  "specific-welfare-equipment-sale",
  "specific-preventive-welfare-equipment-sale",
]);

const RESTRAINT_DEDUCTION_IDS = new Set([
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

const INFECTION_ADDITION_IDS = new Set([
  "specific-facility",
  "dementia-group-home",
  "community-specific-facility",
  "community-elderly-facility",
  "elderly-welfare-facility",
  "elderly-health-facility",
  "care-medical-institution",
  "preventive-specific-facility",
  "preventive-dementia-group-home",
]);

const SELECTED_QA_IDS = [
  "qa.mhlw.ef2fea12a3ebc9cf3096",
  "qa.mhlw.46ccf97b6f22f5f3486c",
  "qa.mhlw.67b96d79d89bd2ab2cbc",
  "qa.mhlw.319c61d0908ddf93b02f",
  "qa.mhlw.bb54d9ed1c57f00103d8",
  "qa.mhlw.28513344c82bbaa19ef5",
  "qa.mhlw.0df5b72cd0a76e247159",
  "qa.mhlw.7b3841b90f32e8e7fb52",
  "qa.mhlw.159d3112dd9d2acdceae",
  "qa.mhlw.10286745c97a3f645ab7",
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

export default function SafetyComplianceGuidePage() {
  const nodes = (nationalCorpus as { nodes: CorpusNode[] }).nodes;
  const bcpHomevisitNode = nodes.find((n) =>
    (n.heading ?? "").startsWith("二の二 訪問介護費における業務継続計画未策定減算の基準"),
  );
  const bcpShortstayNode = nodes.find((n) =>
    (n.heading ?? "").startsWith("三十四の三の四 短期入所生活介護費における業務継続計画未策定減算の基準"),
  );
  const abuseShortstayNode = nodes.find((n) =>
    (n.heading ?? "").startsWith("三十四の三の三 短期入所生活介護費における高齢者虐待防止措置未実施減算の基準"),
  );
  const restraintShortstayNode = nodes.find((n) =>
    (n.heading ?? "").startsWith("三十四の三の二 短期入所生活介護費における身体拘束廃止未実施減算の基準"),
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
  const bcpAbuseServices = services.filter(
    (s) => !NON_DEDUCTION_IDS.has(s.service_id),
  );
  const restraintServices = services.filter((s) =>
    RESTRAINT_DEDUCTION_IDS.has(s.service_id),
  );
  const infectionAdditionServices = services.filter((s) =>
    INFECTION_ADDITION_IDS.has(s.service_id),
  );
  const nonDeductionServices = services.filter((s) =>
    NON_DEDUCTION_IDS.has(s.service_id),
  );

  return (
    <article className="answer-page wide-page">
      <p className="eyebrow">COMPLIANCE GUIDE / 安全・運営基準</p>
      <h1>BCP・高齢者虐待防止・身体拘束廃止・感染症対策の横断解説</h1>
      <p className="lead">
        令和6年度介護報酬改定で完全義務化および未実施減算の対象となった業務継続計画（BCP）、
        高齢者虐待防止措置、身体的拘束等の適正化、感染症対策について、
        厚生労働省告示第95号（大臣基準告示）および公式Q&amp;Aに基づき横断的に整理しています。
      </p>

      <div className="notice">
        <strong>現行性・原典確認について</strong>
        <br />
        サービスごとの減算割合（1%・3%・10%等）、経過措置の適用条件、改善計画の提出様式や
        運営指導での確認書類は、最新の厚生労働省解釈通知および指定権者（都道府県・市区町村）の案内を必ず原典で確認してください。
      </div>

      <nav className="additions-toc" aria-label="このページの目次">
        <p className="additions-toc-title">
          <strong>このページの目次</strong>
        </p>
        <ul>
          <li><a href="#safety-overview">1. 制度の枠組みと対象サービス（BCP・虐待・身体拘束・感染症）</a></li>
          <li><a href="#safety-matrix">2. 4テーマの義務措置・減算トリガー・遡及適用の比較</a></li>
          <li><a href="#safety-points">3. 運営指導で確認される実務ポイント</a></li>
          <li><a href="#safety-official-pdfs">4. 厚生労働省 公式ガイドライン・マニュアルPDF</a></li>
          <li><a href="#safety-checklist">5. 整備・実施状況の実務チェックリスト</a></li>
          <li><a href="#safety-statutes">6. 公式基準条文（厚生労働省告示第95号）</a></li>
          <li><a href="#safety-qa">7. 関連する厚生労働省Q&amp;A</a></li>
        </ul>
      </nav>

      <section className="section" id="safety-overview">
        <h2>1. 制度の枠組みと対象サービス</h2>
        <p>
          業務継続計画（BCP）の策定、高齢者虐待防止措置、感染症の予防・まん延防止措置は、
          令和3年度改定での3年間の経過措置を経て令和6年4月から完全義務化されました。
          あわせて、業務継続計画未策定減算および高齢者虐待防止措置未実施減算が横断的に新設され、
          身体拘束廃止未実施減算も短期入所系・多機能系サービスへ対象が拡大されています。
        </p>

        <h3>BCP未策定減算・高齢者虐待防止措置未実施減算の対象サービス（35サービス）</h3>
        <p className="meta">
          各サービスの「減算」手引ページへ移動できます。運営基準の詳細条文は各サービスの「業務継続計画」「事故・感染症・虐待防止」の章もあわせて確認してください。
        </p>
        <ul className="handbook-checkpoints">
          {bcpAbuseServices.map((s) => (
            <li key={s.service_id}>
              <Link href={`/handbook/${s.service_id}/deductions`}>{s.label}</Link>
            </li>
          ))}
        </ul>

        <h3>身体拘束廃止未実施減算の対象サービス（施設・居住・多機能・短期入所系：16サービス）</h3>
        <p className="meta">
          各サービスの「利用者保護」手引ページへ移動できます。訪問系・通所系サービスは減算の対象外ですが、緊急やむを得ない場合の記録義務自体は全サービス共通です。
        </p>
        <ul className="handbook-checkpoints">
          {restraintServices.map((s) => (
            <li key={s.service_id}>
              <Link href={`/handbook/${s.service_id}/safeguarding`}>{s.label}</Link>
            </li>
          ))}
        </ul>

        <h3>高齢者施設等感染対策向上加算の対象サービス（施設・居住系：9サービス）</h3>
        <p className="meta">
          各サービスの「事故・感染症・虐待防止」手引ページへ移動できます。第二種協定指定医療機関との連携体制確保や実地指導の受入れ等が評価されます。
        </p>
        <ul className="handbook-checkpoints">
          {infectionAdditionServices.map((s) => (
            <li key={s.service_id}>
              <Link href={`/handbook/${s.service_id}/incident-and-infection`}>{s.label}</Link>
            </li>
          ))}
        </ul>

        <h3>未策定・未実施減算の非対象サービス（4サービス）</h3>
        <p className="meta">
          居宅療養管理指導・特定福祉用具販売（および各介護予防サービス）には、告示第95号上の業務継続計画未策定減算・高齢者虐待防止措置未実施減算は設けられていません（運営基準上の義務・指針整備等は各サービスの基準を確認してください）。
        </p>
        <ul className="handbook-checkpoints">
          {nonDeductionServices.map((s) => (
            <li key={s.service_id}>{s.label}</li>
          ))}
        </ul>
      </section>

      <section className="section" id="safety-matrix">
        <h2>2. 4テーマの義務措置・減算トリガー・遡及適用の比較</h2>
        <p>
          同じ「未実施・未策定減算」であっても、減算の引き金となる要件の範囲や、
          運営指導で過去にさかのぼって減算適用（遡及）されるかどうかの取扱いが異なります。
        </p>
        <table>
          <thead>
            <tr>
              <th>テーマ</th>
              <th>運営基準上の必須措置</th>
              <th>減算の主な適用トリガー</th>
              <th>過去への遡及適用（公式Q&amp;A）</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>業務継続計画（BCP）</strong></td>
              <td>感染症・非常災害双方のBCP策定、必要な措置、職員への周知、研修・訓練、定期見直し</td>
              <td>感染症・災害のいずれか又は双方のBCP未策定、または計画に従った必要な措置が未実施（周知・研修・訓練・見直しは減算要件外）</td>
              <td><strong>遡及あり：</strong>発見時点ではなく「基準を満たさない事実が生じた時点」まで遡及して適用</td>
            </tr>
            <tr>
              <td><strong>高齢者虐待防止</strong></td>
              <td>①対策検討委員会の定期開催、②指針の整備、③定期的な研修実施、④担当者の配置</td>
              <td>虐待が発生していなくても、4措置のうち1つでも未実施であれば適用</td>
              <td><strong>遡及なし：</strong>発見した日の属する月が「事実が生じた月」となり、翌月から改善確認月（最短3か月）まで適用</td>
            </tr>
            <tr>
              <td><strong>身体的拘束等の適正化</strong></td>
              <td>緊急やむを得ない3要件（切迫性・非代替性・一時性）の記録、委員会開催、指針整備、研修実施</td>
              <td>対象16サービスで、身体的拘束を行っていなくても措置未実施・記録不備があれば適用（訪問・通所系は指導対象）</td>
              <td><strong>遡及なし：</strong>発見した日の属する月が「事実が生じた月」となる</td>
            </tr>
            <tr>
              <td><strong>感染症対策</strong></td>
              <td>感染対策委員会の定期開催、指針の整備、研修および訓練（シミュレーション）の定期実施</td>
              <td>運営基準違反として指導対象（施設・居住系は医療措置協定連携等による感染対策向上加算の算定枠組みあり）</td>
              <td>減算規定ではなく運営基準遵守・加算要件の確認対象</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="section" id="safety-points">
        <h2>3. 運営指導で確認される実務ポイント</h2>
        <ul>
          <li>
            <strong>BCPは「感染症」と「非常災害」の2本立てが必須：</strong>
            どちらか一方のみ策定していても未策定減算の対象となります。さらに、計画の作成だけでなく計画に従い必要な措置を講じていることが求められ、未策定が運営指導で判明した場合は事実が生じた時点まで遡及適用される点に最大限の注意が必要です。
          </li>
          <li>
            <strong>高齢者虐待防止研修の回数はサービス種別で異なる：</strong>
            厚生労働省Q&amp;A（介護保険最新情報Vol.1345）で整理されているとおり、施設系・居住系サービス（特定施設、グループホーム、特養、老健、介護医療院等）は年2回以上、訪問系・通所系・短期入所系・居宅介護支援等は年1回以上（および新規採用時）の実施が解釈通知で求められます。
          </li>
          <li>
            <strong>身体拘束の「3要件」は書面記録が必須：</strong>
            やむを得ず身体的拘束等を行う場合は、①切迫性（生命・身体が危険にさらされる可能性が著しく高い）、②非代替性（他に代替する介護方法がない）、③一時性（一時的なものである）の3要件すべてを満たす検討と、態様・時間・心身の状況等の記録がなければ減算または指導の対象となります。
          </li>
          <li>
            <strong>高齢者施設等感染対策向上加算（Ⅰ）の医療機関連携：</strong>
            新興感染症発生時等の対応を行う「第二種協定指定医療機関」は都道府県が公表しており、診療報酬の感染対策向上加算・外来感染対策向上加算の届出医療機関は地方厚生局のホームページで確認できます。
          </li>
        </ul>
      </section>

      <section className="section" id="safety-official-pdfs">
        <h2>4. 厚生労働省 公式ガイドライン・マニュアルPDF</h2>
        <p className="meta">
          BCP（感染症・自然災害）のひな形や研修動画、高齢者虐待防止マニュアル、身体拘束廃止・防止の手引き、感染対策の手引き（第3版）は厚生労働省の公式資料で確認できます。
        </p>
        <ul className="source-list">
          <li>
            <a href="https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/hukushi_kaigo/kaigo_koureisha/douga_00002.html" target="_blank" rel="noreferrer">
              厚生労働省「介護施設・事業所における業務継続計画（BCP）作成支援に関する研修資料・動画」（ガイドライン・ひな形一覧）
            </a>
          </li>
          <li>
            <a href="https://www.mhlw.go.jp/content/001073001.pdf" target="_blank" rel="noreferrer">
              介護施設・事業所における新型コロナウイルス感染症発生時の業務継続ガイドライン（厚労省PDF）
            </a>
          </li>
          <li>
            <a href="https://www.mhlw.go.jp/content/000749543.pdf" target="_blank" rel="noreferrer">
              介護施設・事業所における自然災害発生時の業務継続ガイドライン（厚労省PDF）
            </a>
          </li>
          <li>
            <a href="https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/hukushi_kaigo/kaigo_koureisha/boushi/index.html" target="_blank" rel="noreferrer">
              厚生労働省「高齢者虐待防止」公式ポータル
            </a>
          </li>
          <li>
            <a href="https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/0000200478_00004.html" target="_blank" rel="noreferrer">
              市町村・都道府県における高齢者虐待への対応と養護者支援について（令和8年3月改訂・国マニュアル）
            </a>
          </li>
          <li>
            <a href="https://www.mhlw.go.jp/content/12300000/001690626.pdf" target="_blank" rel="noreferrer">
              介護施設・事業所等で働く方々への 高齢者虐待防止のためのポイント集（令和8年3月・厚労省PDF）
            </a>
          </li>
          <li>
            <a href="https://www.mhlw.go.jp/content/12304250/001643323.pdf" target="_blank" rel="noreferrer">
              介護施設・事業所等で働く方々への 身体拘束廃止・防止の手引き（令和7年3月改訂・厚労省PDF）
            </a>
          </li>
          <li>
            <a href="https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/hukushi_kaigo/kaigo_koureisha/taisakumatome_13635.html" target="_blank" rel="noreferrer">
              厚生労働省「介護事業所等向けの新型コロナウイルス感染症対策等まとめページ」
            </a>
          </li>
          <li>
            <a href="https://www.mhlw.go.jp/content/12300000/001155694.pdf" target="_blank" rel="noreferrer">
              介護現場における感染対策の手引き（第3版）（厚労省PDF）
            </a>
          </li>
        </ul>
      </section>

      <section className="section" id="safety-checklist">
        <h2>5. 整備・実施状況の実務チェックリスト</h2>
        <p className="meta">
          チェック状態はこの端末のブラウザに保存されます。実際の確認書類・提出様式は指定権者の案内を優先してください。
        </p>
        <ul className="handbook-checkpoints">
          <li>
            <label>
              <input type="checkbox" /> 「感染症」および「非常災害」双方の業務継続計画（BCP）を策定し、計画に基づく必要な措置・周知・研修・訓練の記録を保管した
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 高齢者虐待防止の4措置（委員会の定期開催・指針整備・年1回または2回以上の研修・専任担当者の配置）すべてを実施・記録した
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 身体的拘束等の適正化に関する指針・委員会・研修を整備し、やむを得ない場合の3要件（切迫性・非代替性・一時性）の記録様式を用意した
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 感染症の予防・まん延防止のための委員会開催、指針整備、研修・訓練（シミュレーション）の年度実施記録を揃えた
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> 介護給付費算定に係る体制等状況一覧表で、BCP・高齢者虐待防止・身体拘束廃止の「基準型」届出状況を確認した
            </label>
          </li>
          <li>
            <label>
              <input type="checkbox" /> （施設・居住系）第二種協定指定医療機関等との連携体制および高齢者施設等感染対策向上加算の要件を確認した
            </label>
          </li>
        </ul>
      </section>

      <section className="section" id="safety-statutes">
        <h2>6. 公式基準条文（厚生労働省告示第95号）</h2>
        <p className="meta">
          出典：厚生労働大臣が定める基準（平成27年厚生労働省告示第95号・現行統合表示）
        </p>
        {bcpHomevisitNode ? (
          <details className="handbook-source">
            <summary>{bcpHomevisitNode.heading}（訪問系の代表条文）</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{bcpHomevisitNode.official_text}</p>
          </details>
        ) : null}
        {bcpShortstayNode ? (
          <details className="handbook-source">
            <summary>{bcpShortstayNode.heading}（短期入所系の代表条文）</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{bcpShortstayNode.official_text}</p>
          </details>
        ) : null}
        {abuseShortstayNode ? (
          <details className="handbook-source">
            <summary>{abuseShortstayNode.heading}（高齢者虐待防止措置未実施減算の代表条文）</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{abuseShortstayNode.official_text}</p>
          </details>
        ) : null}
        {restraintShortstayNode ? (
          <details className="handbook-source">
            <summary>{restraintShortstayNode.heading}（身体拘束廃止未実施減算の代表条文）</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{restraintShortstayNode.official_text}</p>
          </details>
        ) : null}
      </section>

      <section className="section" id="safety-qa">
        <h2>7. 関連する厚生労働省Q&amp;A</h2>
        <p className="meta">
          BCP・高齢者虐待防止・身体拘束廃止・感染症対策に関する主な厚生労働省公式Q&amp;Aです。各カードからQ&amp;A詳細ページへ移動できます。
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
