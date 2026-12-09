import { getSchoolBadge, schoolTextColor } from "@/data/school-colors";
import { schoolPath, schools } from "@/data/site-data";
import { allScheduleGames, allScheduleTeams } from "@/data/public-schedule-data";
import { getCuratedHomepageGames } from "@/data/schedule-display-data";

export function getScoreboardData(schoolSlug?: string) {
  const curatedGames = getCuratedHomepageGames();
  const options = Object.values(schools).sort((a, b) => a.name.localeCompare(b.name))
    .map((school) => ({ slug: school.slug, name: school.shortName, href: schoolPath(school.slug), textColor: schoolTextColor(school.colors.primary), badge: getSchoolBadge(school) }));
  const teamById = new Map(allScheduleTeams.map((team) => [team.id, team]));
  const entries = allScheduleGames.flatMap((game) => {
    const team = teamById.get(game.teamId);
    if (!team || game.dataStatus !== "verified") return [];
    const name = game.opponent.trim().toLowerCase();
    const opponents = Object.values(schools).filter((school) => school.slug !== team.schoolSlug &&
      [school.name, school.shortName].some((label) => label.toLowerCase() === name));
    return [{ ...game, team, opponentSchoolSlug: opponents.length === 1 ? opponents[0].slug : undefined }];
  });
  return {
    initialToday: new Intl.DateTimeFormat("en-CA", { dateStyle: "short", timeZone: "America/Los_Angeles" }).format(new Date()),
    entries: schoolSlug ? entries.filter((entry) => entry.team.schoolSlug === schoolSlug ||
      entry.opponentSchoolSlug === schoolSlug || entry.team.league) : entries,
    teams: allScheduleTeams,
    schools: options,
    curatedScores: curatedGames.results.map((game) => game.id),
    curatedSchedule: curatedGames.upcoming.map((game) => game.id),
  };
}
