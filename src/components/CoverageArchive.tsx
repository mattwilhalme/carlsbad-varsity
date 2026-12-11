import Link from "next/link";
import { coveragePath, MoreCoverage } from "@/components/MoreCoverage";
import { getOutsideCoverage } from "@/data/editorial-data";
import { schools } from "@/data/site-data";
import type { SchoolSlug } from "@/domain/models";

export function CoverageArchive({ schoolSlug }: { schoolSlug?: SchoolSlug }) {
  const options = Object.values(schools).sort((a, b) => a.shortName.localeCompare(b.shortName));
  return <main className="page-shell coverage-page">
    <MoreCoverage entries={getOutsideCoverage(schoolSlug)} variant="full" schoolSlug={schoolSlug} navigation={
      <nav className="coverage-school-tabs" aria-label="Filter coverage by school">
        <Link href={coveragePath()} aria-current={!schoolSlug ? "page" : undefined}>All Schools</Link>
        {options.map((school) => <Link key={school.slug} href={coveragePath(school.slug)}
          aria-current={school.slug === schoolSlug ? "page" : undefined}>{school.shortName}</Link>)}
      </nav>
    } />
  </main>;
}
