import Link from "next/link";
import { PublicationNavigation } from "@/components/PublicationNavigation";
import { luminance } from "@/data/school-colors";
import { cities, schoolLogoPath, schoolPath, schools } from "@/data/site-data";

const retiredDirectoryLogos = new Set(["/images/carlsbad-athletics.webp", "/images/sage-creek-bobcats.png"]);

function readableInk(background: string, ink: string) {
  const fill = luminance(background);
  const text = luminance(ink);
  const contrast = (Math.max(fill, text) + 0.05) / (Math.min(fill, text) + 0.05);
  if (contrast >= 4.5) return ink;
  return fill > 0.179 ? "#000000" : "#ffffff";
}

export function PublicationHeader() {
  const directory = Object.values(schools)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((school) => ({
      slug: school.slug,
      name: school.name,
      logo: retiredDirectoryLogos.has(school.logo) ? "" : schoolLogoPath(school.logo),
      city: cities[school.citySlug].name,
      initials: (school.shortName.match(/[\p{L}\p{N}]+/gu) ?? [school.slug])
        .slice(0, 4).map((word) => word[0]).join("").toUpperCase(),
      primary: school.colors.primary,
      accent: school.colors.gold,
      ink: readableInk(school.colors.primary, school.colors.ink),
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
