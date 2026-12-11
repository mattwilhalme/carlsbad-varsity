import type { Metadata } from "next";
import { MoreCoverage } from "@/components/MoreCoverage";
import { getOutsideCoverage } from "@/data/editorial-data";

export const metadata: Metadata = { title: "More Coverage" };

export default function MoreCoveragePage() {
  return <main className="page-shell coverage-page">
    <MoreCoverage entries={getOutsideCoverage()} variant="full" />
  </main>;
}
