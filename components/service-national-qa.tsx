import Link from "next/link";
import {
  buildServiceNationalQaView,
  type ServiceQaPreviewItem,
} from "../lib/handbook/service-qa-reader";

function QaPreviewCard({ item }: { item: ServiceQaPreviewItem }) {
  const detailHref = `/qa/${encodeURIComponent(item.id)}?reader=1`;
  return (
    <article className="qa-row" data-qa-id={item.id}>
      <div className="qa-row-head">
        <p className="meta">
          {item.service_label} ・ {item.standard_code} {item.standard_label}
          {item.current_service_scope ? ` / 2019年以降の分類：${item.current_service_scope}` : ""}
        </p>
        <span className="corpus-status">収載済み・現行性未確認</span>
      </div>
      <p className="qa-topic">{item.title}</p>
      <h4>
        <Link href={detailHref}>{item.questionPreview}</Link>
      </h4>
      <p className="qa-answer">{item.answerPreview}</p>
      <p className="meta">
        {item.issued_source} ／ <Link href={detailHref}>全文と出典を確認 →</Link>
      </p>
    </article>
  );
}

export function ServiceNationalQa({ serviceId }: { serviceId: string }) {
  const view = buildServiceNationalQaView(serviceId);
  if (!view) return null;

  const headingId = `national-qa-reader-${view.serviceId}`;

  return (
    <section className="dayservice-national-reader" aria-labelledby={headingId}>
      <h3 id={headingId}>{view.serviceLabel}に関連する国のQ&A</h3>

      <div className="handbook-summary" aria-label="関連Q&Aの件数内訳">
        <span>
          <strong>{view.directTotalCount.toLocaleString("ja-JP")}</strong>
          個別分類のQ&A
        </span>
        <span>
          <strong>{view.sharedTotalCount.toLocaleString("ja-JP")}</strong>
          共通分類のQ&A候補
        </span>
        <span>
          <strong>{view.totalCandidateCount.toLocaleString("ja-JP")}</strong>
          合計候補
        </span>
      </div>

      <div className="review-status-line" aria-label="基準種別ごとの件数">
        {view.standardCounts.map((entry) => (
          <span key={entry.code} className="review-chip">
            {entry.code} {entry.label}：{entry.totalCount.toLocaleString("ja-JP")}件
            {view.hasDirectCode ? `（個別${entry.directCount.toLocaleString("ja-JP")}）` : ""}
          </span>
        ))}
      </div>

      <div className="notice">
        <strong>利用上の注意（{view.corpusMeta.reviewStatus}）</strong>
        <br />
        {view.cautionNote}
      </div>

      {!view.hasDirectCode && view.noDirectCodeNote ? (
        <div className="handbook-working-note">
          <p>{view.noDirectCodeNote}</p>
          {view.parentService ? (
            <div className="handbook-inline-links">
              <Link href={`/services/${view.parentService.serviceId}#national_qa`}>
                {view.parentService.label}の手引（国Q&A章）を見る →
              </Link>
              {view.parentService.directCodes.map((parentCode) => (
                <Link key={parentCode.code} href={`/qa?service=${encodeURIComponent(parentCode.code)}`}>
                  {parentCode.label}のQ&A一覧（{parentCode.count.toLocaleString("ja-JP")}件） →
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {view.hasDirectCode ? (
        <section className="dayservice-source-block" aria-label="個別サービス分類のQ&A">
          <h4>
            個別分類のQ&A（{view.directCodes.map((c) => c.label).join("・")}：全
            {view.directTotalCount.toLocaleString("ja-JP")}件）
          </h4>
          {view.directTotalCount > view.directItems.length ? (
            <p className="meta">
              発出日の新しいものを中心に上位{view.directItems.length.toLocaleString("ja-JP")}
              件を抜粋表示しています。全件の検索・絞り込みは下のQ&A一覧から確認できます。
            </p>
          ) : (
            <p className="meta">
              個別分類に収載されている全{view.directItems.length.toLocaleString("ja-JP")}
              件を表示しています。
            </p>
          )}
          <div className="qa-list">
            {view.directItems.map((item) => (
              <QaPreviewCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      ) : null}

      {view.sharedItems.length > 0 ? (
        <details className="dayservice-checks" open={!view.hasDirectCode}>
          <summary>
            共通分類のQ&A候補を開く（
            {view.sharedGroups.map((g) => g.label).join("・")}：全
            {view.sharedTotalCount.toLocaleString("ja-JP")}件中 上位
            {view.sharedItems.length.toLocaleString("ja-JP")}件を抜粋）
          </summary>
          <p className="meta">
            共通分類のQ&Aは複数サービスを対象としており、個別の問ごとに適用条件・対象サービスが異なります。必ず本文と原典で確認してください。
          </p>
          <div className="qa-list">
            {view.sharedItems.map((item) => (
              <QaPreviewCard key={item.id} item={item} />
            ))}
          </div>
        </details>
      ) : null}

      <div className="handbook-inline-links">
        {view.directCodes.map((entry) => (
          <Link key={entry.code} href={`/qa?service=${encodeURIComponent(entry.code)}`}>
            {entry.label}のQ&Aをすべて見る（{entry.count.toLocaleString("ja-JP")}件） →
          </Link>
        ))}
        {view.sharedGroups.map((group) => (
          <Link key={group.code} href={`/qa?service=${encodeURIComponent(group.code)}`}>
            {group.label}を見る（{group.count.toLocaleString("ja-JP")}件） →
          </Link>
        ))}
        <Link href="/qa">国Q&Aデータベース全体で検索する →</Link>
      </div>
    </section>
  );
}

export default ServiceNationalQa;
