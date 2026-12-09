import Link from "next/link";
import { PublicationNavigation } from "@/components/PublicationNavigation";
import { getSchoolBadge } from "@/data/school-colors";
import { cities, schoolLogoPath, schoolPath, schools } from "@/data/site-data";

const retiredDirectoryLogos = new Set(["/images/carlsbad-athletics.webp", "/images/sage-creek-bobcats.png"]);

export function PublicationHeader() {
  const directory = Object.values(schools)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((school) => ({
      slug: school.slug,
      name: school.name,
      logo: retiredDirectoryLogos.has(school.logo) ? "" : schoolLogoPath(school.logo),
      city: cities[school.citySlug].name,
      ...getSchoolBadge(school),
      href: schoolPath(school.slug),
    }));

  return (
    <header className="publication-header">
      <div className="header-inner publication-header-inner">
        <Link className="masthead" href="/" aria-label="North County Varsity home">North County Varsity</Link>
        <PublicationNavigation directory={directory} />
      </div>
    </header>
  );
}
