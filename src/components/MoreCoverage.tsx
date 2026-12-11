import Link from "next/link";
import type { RelatedCoverage } from "@/domain/models";

const coveragePath = "/more-coverage/";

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

export function MoreCoverage({ entries, variant = "related" }: {
  entries?: RelatedCoverage[];
  variant?: "preview" | "full" | "related";
}) {
  const approved = entries?.filter((entry) => entry.approvalStatus === "approved") ?? [];
  const full = variant === "full";
  const preview = variant === "preview";
  if (!approved.length && !full) return null;

  const visible = preview ? approved.slice(0, 3) : approved;
  const CardHeading = full ? "h2" : "h3";

  return (
    <section className="more-coverage section-rule" aria-labelledby="coverage-heading">
      {full ? <h1 id="coverage-heading">More Coverage</h1> : (
        <h2 id="coverage-heading">{preview ? <Link href={coveragePath}>More Coverage</Link> : "More Coverage"}</h2>
      )}
      {visible.length ? <div className="coverage-list">
        {visible.map((entry) => (
          <article className="coverage-card" key={entry.id}>
            <p className="story-label">From {entry.publisher}<CoverageDate publishedAt={entry.publishedAt} updatedAt={entry.updatedAt} /></p>
            <CardHeading><a href={entry.url}>{entry.headline}</a></CardHeading>
            {entry.summary && <p className="story-dek">{entry.summary}</p>}
          </article>
        ))}
      </div> : <p>No outside coverage has been published yet.</p>}
      {preview && <Link className="scoreboard-full" href={coveragePath} aria-label="More outside coverage">More <span aria-hidden="true">›</span></Link>}
    </section>
  );
}
