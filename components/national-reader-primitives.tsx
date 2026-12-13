import Link from "next/link";
import type React from "react";
import {
  nationalSourceUrl,
  readerExcerpt,
  type ReaderExcerptOptions,
  type ReaderReference,
  type ReaderTopic,
  type ResolvedNationalQa,
} from "../lib/handbook/national-reader";
import { sourceTextParagraphs } from "../lib/handbook/dayservice-reader-editorial";
import type { FeeTableRow } from "../lib/handbook/dayservice-source-layout";

export function OriginalText({ text }: { text: string }) {
  return (
    <div className="dayservice-original">
      {sourceTextParagraphs(text).map((paragraph, index) =>
        paragraph.trim() ? (
          <p
            key={index}
            className={
              /^[\s]*[・※①-⑳一二三四五六七八九十イロハニホヘトア-オ（(]/u.test(paragraph)
                ? "dayservice-source-item"
                : undefined
            }
          >
            {paragraph}
          </p>
        ) : null,
      )}
    </div>
  );
}

export function FeeTable({ title, rows }: { title: string; rows: FeeTableRow[] }) {
  return (
    <>
      <p className="dayservice-table-help">表は横にスクロールできます。</p>
      <div className="dayservice-table-scroll" role="region" aria-label={`${title}の単位数表`} tabIndex={0}>
        <table className="dayservice-fee-table">
          <caption>
            <span>{title}（単位）</span>
          </caption>
          <thead>
            <tr>
              <th scope="col">所要時間</th>
              {[1, 2, 3, 4, 5].map(care => (
                <th scope="col" key={care}>
                  要介護{care}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.duration}>
                <th scope="row">{row.duration}</th>
                {row.units.map((unit, index) => (
                  <td key={index}>{unit}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function OfficialLink({ url, children }: { url: string; children: React.ReactNode }) {
  const href = nationalSourceUrl(url);
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children} ↗
    </a>
  ) : (
    <span>出典リンクを確認中</span>
  );
}

export function ReaderExcerptCard({
  reference,
  showCaution = true,
  showSourceTitle = true,
  showLabel = true,
  anchorId,
  excerptOptions,
  parseFeeTable,
  resolveAppliedText,
  readAcrossNotice,
}: {
  reference: ReaderReference;
  showCaution?: boolean;
  showSourceTitle?: boolean;
  showLabel?: boolean;
  anchorId?: string;
  excerptOptions?: ReaderExcerptOptions;
  parseFeeTable?: (text: string) => FeeTableRow[] | null;
  resolveAppliedText?: (id: string, text: string) => string | null;
  readAcrossNotice?: { message: string; href: string };
}) {
  const excerpt = readerExcerpt(reference, excerptOptions);
  const table = reference.family === "fee" && parseFeeTable ? parseFeeTable(excerpt.text) : null;
  const applied = excerpt.readAcross && resolveAppliedText ? resolveAppliedText(excerpt.id, excerpt.text) : null;
  return (
    <div id={anchorId} className="dayservice-excerpt" data-source-id={excerpt.id}>
      <p className="dayservice-excerpt-label">
        {showLabel && !table ? <strong>{excerpt.label}</strong> : null}
        {!showLabel || table || excerpt.label !== excerpt.locator ? <span>{excerpt.locator}</span> : null}
      </p>
      {showCaution && excerpt.caution ? <p className="handbook-role-warning dayservice-source-caution">{excerpt.caution}</p> : null}
      {applied ? (
        <>
          {readAcrossNotice ? (
            <p className="dayservice-read-across">
              {readAcrossNotice.message}
              <Link href={readAcrossNotice.href}>準用の規定を確認</Link>
            </p>
          ) : null}
          <div className="dayservice-applied-text">
            <OriginalText text={applied} />
          </div>
          <details className="dayservice-original-details">
            <summary>読替え前の原文を確認する</summary>
            <blockquote>
              <OriginalText text={excerpt.text} />
            </blockquote>
          </details>
        </>
      ) : table ? (
        <>
          <FeeTable title={excerpt.label} rows={table} />
          <details className="dayservice-original-details">
            <summary>表の元となる告示の原文を確認する</summary>
            <blockquote>
              <OriginalText text={excerpt.text} />
            </blockquote>
          </details>
        </>
      ) : (
        <blockquote>
          <OriginalText text={excerpt.text} />
        </blockquote>
      )}
      <div className="dayservice-source-citation">
        {showSourceTitle ? <span>{excerpt.sourceTitle}</span> : null}
        <ul>
          {excerpt.links.map(link => (
            <li key={link.url}>
              <OfficialLink url={link.url}>{link.label}</OfficialLink>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function NationalQaCard({ qa, anchorId }: { qa: ResolvedNationalQa; anchorId: string }) {
  return (
    <article id={anchorId} className="dayservice-qa" data-qa-id={qa.id}>
      <p className="dayservice-qa-citation">
        <strong>問{qa.number}</strong>
        <span className="dayservice-qa-topic">{qa.topic}</span>
        <span>{qa.issuedLabel}</span>
      </p>
      {qa.scopeNote ? <p className="dayservice-source-caution">{qa.scopeNote}</p> : null}
      <div className="dayservice-qa-question">
        <strong>質問</strong>
        <OriginalText text={qa.question} />
      </div>
      <div className="dayservice-qa-answer">
        <strong>回答</strong>
        <OriginalText text={qa.answer} />
      </div>
      <p className="dayservice-source-citation">
        <OfficialLink url={qa.originalUrl}>{qa.citationLabel}</OfficialLink>
        <span>公式Q&A集の収載本文を表示。発出後の改正との適用関係は未確認です。</span>
      </p>
    </article>
  );
}

export function StaffingRoleOverview({
  topics,
  full,
  id,
}: {
  topics: readonly ReaderTopic[];
  full: boolean;
  id: string;
}) {
  const Heading = full ? "h2" : "h3";
  return (
    <section id={id} className="dayservice-staffing-overview staffing-reading-guide" aria-label="職種別の配置基準の概要">
      <Heading>職種別の配置基準を早見する</Heading>
      <p>職種を選ぶと、国の基準、条件・例外、勤務時間の計算例、関連Q&Aをまとめて確認できます。以下は概要です。原文・地域の条例も確認してください。</p>
      <ul>
        {topics.map(topic => (
          <li key={topic.id}>
            <strong>
              <a href={`#${topic.id}`}>{topic.title}</a>
            </strong>
            <p>{topic.readerSummary || "国の人員基準と、勤務体制・兼務の条件を確認してください。"}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
