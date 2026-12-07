import type { PublicScheduleDisplaySnapshotV2 } from "@/data/article-contract";
import snapshot from "@/data/generated/public-content.v1.json";
import type { School, Team } from "@/domain/models";

type PublicGame = NonNullable<PublicScheduleDisplaySnapshotV2["display"]>["sources"][number]["games"][number];
type CatalogSchool = Omit<School, "sports"> & { city: string; region: string };
type CatalogTeam = Omit<Team, "id"> & { games: PublicGame[] };

export const schoolCatalog = (snapshot as unknown as {
  schoolCatalog?: { schools: CatalogSchool[]; teams: CatalogTeam[] };
}).schoolCatalog;
