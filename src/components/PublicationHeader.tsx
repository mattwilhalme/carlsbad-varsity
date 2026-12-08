import Link from "next/link";
import { PublicationNavigation } from "@/components/PublicationNavigation";
import { cities, schoolLogoPath, schoolPath, schools } from "@/data/site-data";

function luminance(hex: string) {
  const channels = hex.slice(1).match(/../g)!.map((part) => {
    const value = parseInt(part, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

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
      logo: schoolLogoPath(school.logo),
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
