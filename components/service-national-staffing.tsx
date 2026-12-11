import { tier1StaffingConfigs } from "../lib/handbook/tier1-national-reader";
import { ReaderExcerptCard } from "./national-reader-primitives";

export default function ServiceNationalStaffing({ serviceId }: { serviceId: string }) {
  const config = tier1StaffingConfigs[serviceId];
  if (!config) return null;
  return (
    <section className="dayservice-national-reader" aria-labelledby={`national-staffing-${serviceId}`}>
      <h3 id={`national-staffing-${serviceId}`}>{config.heading}</h3>
      <p className="meta">{config.intro}</p>
      {config.topics.map(topic => (
        <section key={topic.id} id={topic.id} className="dayservice-source-block">
          <h4>{topic.title}</h4>
          {topic.readerSummary ? <p>{topic.readerSummary}</p> : null}
          {topic.basis.map((reference, index) => (
            <ReaderExcerptCard
              key={reference.id}
              reference={reference}
              showSourceTitle={index === 0}
              showCaution={false}
            />
          ))}
        </section>
      ))}
    </section>
  );
}
