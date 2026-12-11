import type { Metadata } from "next";
import { CoverageArchive } from "@/components/CoverageArchive";

export const metadata: Metadata = { title: "More Coverage" };

export default function MoreCoveragePage() {
  return <CoverageArchive />;
}
