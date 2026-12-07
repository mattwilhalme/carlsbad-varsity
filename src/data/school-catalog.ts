import type { PublicScheduleDisplaySnapshotV2 } from "@/data/article-contract";
import snapshot from "@/data/generated/public-content.v1.json";
import type { School, Team } from "@/domain/models";

type PublicGame = NonNullable<PublicScheduleDisplaySnapshotV2["display"]>["sources"][number]["games"][number];
type CatalogSchool = Omit<School, "sports"> & { city: string; region: string };
type CatalogTeam = Omit<Team, "id"> & { games: PublicGame[] };

const content = snapshot as unknown as {
  schoolCatalog?: {
    schools: (Omit<CatalogSchool, "citySlug" | "logo"> & Partial<Pick<CatalogSchool, "citySlug" | "logo">>)[];
    teams?: CatalogTeam[];
  };
  scheduleDisplay: PublicScheduleDisplaySnapshotV2;
};

const catalog = content.schoolCatalog;

export function citySlugFor(city: string) {
  return city.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export const schoolCatalog = catalog && {
  schools: catalog.schools.map((school) => ({
    ...school,
    citySlug: school.citySlug ?? citySlugFor(school.city),
    logo: school.logo ?? "",
  })),
  teams: catalog.teams ?? (content.scheduleDisplay.display?.sources ?? []).flatMap((source): CatalogTeam[] => {
    const { school, sport, league, season } = source.team;
    if (!school || !sport || !source.destinations.includes("team-page")) return [];
    return [{
      schoolSlug: school.slug,
      sportSlug: sport.slug,
      sportName: sport.name,
      league: league || undefined,
      season: season.replace(/(\d{4})-(\d{2})/, "$1–$2"),
      level: "Varsity",
      games: [],
    }];
  }),
};
