import Link from "next/link";
import { extractQaVolBadge } from "../lib/qa-corpus";
import {
  chapterInlineQaItems,
  type ChapterInlineQaItem,
} from "../lib/handbook/chapter-inline-qa";

function ChapterQaCard({
  item,
  anchorId,
}: {
  item: ChapterInlineQaItem;
  anchorId: string;
}) {
  const isDirect = item.scopeKind === "direct";
  const detailHref = `/qa/${encodeURIComponent(item.id)}?reader=1`;
  const numberLabel = item.number ? `問${item.number}` : "国Q&A";
  const volBadge = extractQaVolBadge(item.issuedSource, { id: item.id, sourceId: item.sourceId });

  return (
    <article
      id={anchorId}
      className={`chapter-qa-card${isDirect ? " chapter-qa-card-direct" : " chapter-qa-card-shared"}`}
      data-qa-id={item.id}
    >
      <div className="chapter-qa-head">
        <div className="chapter-qa-badges">
          <span
            className={
              isDirect
                ? "chapter-qa-badge chapter-qa-badge-direct"
                : "chapter-qa-badge chapter-qa-badge-shared"
            }
          >
            {isDirect ? "サービス個別" : "共通分類・要確認"}
          </span>
          {volBadge.isSupplementalLatest ? (
            <span className="chapter-qa-badge chapter-qa-badge-latest">
              {volBadge.volLabel ? `${volBadge.volLabel}・最新補完` : "最新補完"}
            </span>
          ) : volBadge.volLabel ? (
            <span
              className={`chapter-qa-badge ${
                volBadge.isRecentR6Plus ? "chapter-qa-badge-vol-r6" : "chapter-qa-badge-vol"
              }`}
            >
              {volBadge.volLabel}
            </span>
          ) : null}
          <span className="chapter-qa-badge chapter-qa-badge-status">
            収載済み・現行性未確認
          </span>
        </div>
        <p className="chapter-qa-meta">
          <strong>{numberLabel}</strong>
          <span>{item.serviceLabel}</span>
          <span>{item.issuedSource}</span>
        </p>
      </div>

      {!isDirect ? (
        <p className="chapter-qa-scope-note">
          共通分類（{item.serviceLabel}）の候補です。このサービスへの適用条件を本文・原典で確認してください。
        </p>
      ) : null}

      {item.title ? <p className="chapter-qa-topic">{item.title}</p> : null}

      <p className="chapter-qa-question">
        <strong className="chapter-qa-label">質問</strong>
        {item.question}
      </p>

      <details className="chapter-qa-answer-details">
        <summary>回答を読む（{numberLabel}）</summary>
        <div className="chapter-qa-answer">
          <p>{item.answer}</p>
          <p className="chapter-qa-citation">
            <span>出典：{item.issuedSource}</span>
            <Link href={detailHref}>全文と出典詳細を開く →</Link>
          </p>
        </div>
      </details>
    </article>
  );
}

export default function ServiceChapterQa({
  serviceId,
  chapterId,
  chapterTitle,
  excludeIds,
  headingTag = "h3",
}: {
  serviceId: string;
  chapterId: string;
  chapterTitle: string;
  excludeIds?: readonly string[];
  headingTag?: "h2" | "h3";
}) {
  if (chapterId === "national_qa") return null;

  const result = chapterInlineQaItems(
    serviceId,
    chapterId,
    excludeIds?.length ? { excludeIds } : undefined,
  );
  if (result.items.length === 0) return null;

  const Heading = headingTag;
  const headingId = `chapter-qa-heading-${serviceId}-${chapterId}`;
  const hasShared = result.items.some((item) => item.scopeKind === "shared");
  const totalSummary =
    result.totalMatchedCount > result.items.length
      ? `${result.items.length}件抜粋／全${result.totalMatchedCount}件候補`
      : `${result.items.length}件`;
  const searchLabel = result.primaryServiceCodeLabel
    ? `${result.primaryServiceCodeLabel}の関連Q&Aを検索する`
    : "この章に関連する国Q&Aを検索する";

  return (
    <section
      id={`handbook-qa-${serviceId}-${chapterId}`}
      className="dayservice-source-block chapter-qa-section"
      aria-labelledby={headingId}
    >
      <Heading id={headingId}>
        この章に関連する国Q&amp;A <small>（{totalSummary}）</small>
      </Heading>
      <p className="meta">
        「{chapterTitle}」に関連する厚生労働省Q&amp;A集の候補（収載済み・現行性未確認）です。
        {hasShared
          ? "「共通分類・要確認」は複数サービス向けの問のため、対象サービスと適用条件を必ず原典で確認してください。"
          : "発出後の改正・修正Q&Aとの適用関係は原典で確認してください。"}
      </p>

      <div className="chapter-qa-list">
        {result.items.map((item) => (
          <ChapterQaCard
            key={item.id}
            item={item}
            anchorId={`chapter-qa-${serviceId}-${chapterId}-${item.id}`}
          />
        ))}
      </div>

      <div className="handbook-inline-links chapter-qa-links">
        <Link href={result.qaSearchHref}>{searchLabel} →</Link>
        <Link href={`/handbook/${serviceId}/national-qa`}>
          このサービスの国Q&amp;A章を見る →
        </Link>
      </div>
    </section>
  );
}
