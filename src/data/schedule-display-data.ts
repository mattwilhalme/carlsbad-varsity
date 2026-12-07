import type { PublicScheduleDisplaySnapshotV2 } from "@/data/article-contract";
import publicContent from "@/data/generated/public-content.v1.json";
import { cmsTeams, schools, teamIdFor } from "@/data/site-data";
import type { Game, Team } from "@/domain/models";

const snapshot = (publicContent as unknown as { scheduleDisplay: PublicScheduleDisplaySnapshotV2 }).scheduleDisplay;
const display = snapshot.display;
type PublicGame = NonNullable<PublicScheduleDisplaySnapshotV2["display"]>["sources"][number]["games"][number];

function displaySeason(value: string) {
  return value.replace(/(\d{4})-(\d{2})/, "$1–$2");
}

function gameTime(startsAt: string | null, timeTBD: boolean) {
  if (timeTBD || !startsAt) return undefined;
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric", minute: "2-digit", timeZone: "America/Los_Angeles",
  }).format(new Date(startsAt));
}

export const hasPublishedScheduleDisplay = Boolean(display);

function mapPublicGame(game: PublicGame, team: Team): Game {
  const { schoolSlug, sportSlug, season } = team;
  const teamScore = typeof game.teamScore === "number" ? game.teamScore : undefined;
  const opponentScore = typeof game.opponentScore === "number" ? game.opponentScore : undefined;
  const result = teamScore !== undefined && opponentScore !== undefined
    ? teamScore > opponentScore ? "W" : teamScore < opponentScore ? "L" : "T"
    : undefined;
  return {
    id: game.id,
    teamId: team.id,
    schoolSlug,
    sportSlug,
    sportName: team.sportName,
    season,
    date: game.date,
    time: gameTime(game.startsAt, game.timeTBD),
    opponent: game.opponent,
    eventTitle: game.eventTitle || undefined,
    leagueGame: game.leagueGame,
    homeAway: game.site === "home" ? "Home" : game.site === "away" ? "Away" : "Neutral",
    location: game.venue || undefined,
    status: game.status,
    teamScore,
    opponentScore,
    result,
    scoreSource: game.scoreSource ?? undefined,
    scoreSourceUrl: game.scoreSourceUrl ?? undefined,
    scoreUpdatedAt: game.scoreUpdatedAt ?? undefined,
    updatedAt: game.updatedAt,
    dataStatus: "verified",
    cmsManaged: true,
  };
}

export const cmsScheduleGames = cmsTeams.flatMap(({ team, games }) => games.map((game) => mapPublicGame(game, team)));

export const curatedScheduleSources = (display?.sources || []).flatMap((source) => {
  const schoolSlug = source.team.school?.slug;
  const sportSlug = source.team.sport?.slug;
  if (!schoolSlug || !sportSlug || !Object.hasOwn(schools, schoolSlug)) return [];
  const season = displaySeason(source.team.season);
  const team: Team = {
    id: teamIdFor({ schoolSlug, sportSlug, season, level: "Varsity" }),
    schoolSlug,
    sportSlug,
    sportName: source.team.sport?.name || sportSlug,
    level: "Varsity",
    season,
    league: source.team.league || undefined,
  };
  const games = source.games.map((game) => mapPublicGame(game, team));
  return [{ ...source, team, games }];
});

export const curatedScheduleTeams = curatedScheduleSources.map((source) => source.team);
export const curatedScheduleGames = curatedScheduleSources.flatMap((source) => source.games);

export function getCuratedTeamSchedules(team: Team): Record<string, Game[]> {
  return Object.fromEntries(curatedScheduleSources
    .filter((source) => source.destinations.includes("team-page") && source.team.schoolSlug === team.schoolSlug && source.team.sportSlug === team.sportSlug)
    .map((source) => [source.team.season, source.games]));
}

function localDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    year: "numeric", month: "2-digit", day: "2-digit", timeZone: "America/Los_Angeles",
  }).formatToParts(now);
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value;
  return `${value("year")}-${value("month")}-${value("day")}`;
}

export function getCuratedHomepageGames(now = new Date()) {
  const today = localDate(now);
  const upcoming = curatedScheduleSources
    .filter((source) => source.destinations.includes("homepage-upcoming"))
    .flatMap((source) => source.games)
    .filter((game) => game.date >= today && (game.status === "scheduled" || game.status === "postponed"))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);
  const results = curatedScheduleSources
    .filter((source) => source.destinations.includes("homepage-results"))
    .flatMap((source) => source.games)
    .filter((game) => game.status === "final")
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 4);
  return { upcoming, results };
}
