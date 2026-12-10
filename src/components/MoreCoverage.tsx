import type { RelatedCoverage } from "@/domain/models";

const sourceDate = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric", timeZone: "America/Los_Angeles",
});

function CoverageDate({ publishedAt, updatedAt }: Pick<RelatedCoverage, "publishedAt" | "updatedAt">) {
  const published = publishedAt ? Date.parse(publishedAt) : NaN;
  const updated = updatedAt ? Date.parse(updatedAt) : NaN;
  const hasUpdate = Number.isFinite(updated) && (!Number.isFinite(published) || updated > published);
  const value = hasUpdate ? updatedAt : publishedAt;
  const timestamp = hasUpdate ? updated : published;
  if (!Number.isFinite(timestamp)) return null;

  const day = /^\d{4}-\d{2}-\d{2}$/.test(value ?? "") ? timestamp + 43_200_000 : timestamp;
  return <> · {hasUpdate && "Updated "}<time dateTime={value}>{sourceDate.format(day)}</time></>;
}

export function MoreCoverage({ entries }: { entries?: RelatedCoverage[] }) {
  const approved = entries?.filter((entry) => entry.approvalStatus === "approved") ?? [];
  if (!approved.length) return null;

  return (
    <section className="more-coverage section-rule" aria-labelledby="coverage-heading">
      <h2 id="coverage-heading">More Coverage</h2>
      <div className="coverage-list">
        {approved.map((entry) => (
          <article className="coverage-card" key={entry.id}>
            <p className="story-label">From {entry.publisher}<CoverageDate publishedAt={entry.publishedAt} updatedAt={entry.updatedAt} /></p>
            <h3><a href={entry.url}>{entry.headline}</a></h3>
            {entry.summary && <p className="story-dek">{entry.summary}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}
