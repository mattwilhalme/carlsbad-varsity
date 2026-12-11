import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CoverageArchive } from "@/components/CoverageArchive";
import { schools } from "@/data/site-data";

type Props = { params: Promise<{ schoolSlug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(schools).map((schoolSlug) => ({ schoolSlug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const school = schools[(await params).schoolSlug];
  return { title: school ? `${school.shortName} More Coverage` : "More Coverage" };
}

export default async function SchoolCoveragePage({ params }: Props) {
  const school = schools[(await params).schoolSlug];
  if (!school) notFound();
  return <CoverageArchive schoolSlug={school.slug} />;
}
