import type { RelatedCoverage } from "@/domain/models";

export function MoreCoverage({ entries }: { entries?: RelatedCoverage[] }) {
  const approved = entries?.filter((entry) => entry.approvalStatus === "approved") ?? [];
  if (!approved.length) return null;

  return (
    <section className="more-coverage section-rule" aria-labelledby="coverage-heading">
      <h2 id="coverage-heading">More Coverage</h2>
      <div className="coverage-list">
        {approved.map((entry) => (
          <article className="coverage-card" key={entry.id}>
            <p className="story-label">From {entry.publisher}</p>
            <h3><a href={entry.url}>{entry.headline}</a></h3>
            {entry.summary && <p className="story-dek">{entry.summary}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}
