import { nationalChapterConfig } from "../lib/handbook/tier1-national-reader";
import { ReaderExcerptCard } from "./national-reader-primitives";

export function nationalReferenceAnchorId(topicId: string, index: number): string {
  return `${topicId}-ref-${index}`;
}

export default function ServiceNationalStaffing({
  serviceId,
  chapterId = "staffing",
}: {
  serviceId: string;
  chapterId?: string;
}) {
  const config = nationalChapterConfig(serviceId, chapterId);
  if (!config) return null;
  const headingId = `national-${chapterId}-${serviceId}`;
  return (
    <section className="dayservice-national-reader" aria-labelledby={headingId}>
      <h3 id={headingId}>{config.heading}</h3>
      <p className="meta">{config.intro}</p>
      {config.topics.map(topic => (
        <section key={topic.id} id={topic.id} className="dayservice-source-block">
          <h4>{topic.title}</h4>
          {topic.readerSummary ? <p>{topic.readerSummary}</p> : null}
          {topic.basis.map((reference, index) => (
            <ReaderExcerptCard
              key={reference.id}
              reference={reference}
              anchorId={nationalReferenceAnchorId(topic.id, index)}
              showSourceTitle={index === 0}
              showCaution={false}
            />
          ))}
        </section>
      ))}
    </section>
  );
}
