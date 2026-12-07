import Link from "next/link";
import { PublicationNavigation } from "@/components/PublicationNavigation";
import { cities, schoolLogoPath, schoolPath, schools } from "@/data/site-data";

export function PublicationHeader() {
  const directory = Object.values(schools)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((school) => ({
      slug: school.slug,
      name: school.name,
      city: cities[school.citySlug].name,
      logo: schoolLogoPath(school.logo),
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
