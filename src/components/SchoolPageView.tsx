import Link from "next/link";
import { StoryImage } from "@/components/StoryImage";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SchoolNewsWell } from "@/components/SchoolNewsWell";
import { Scoreboard } from "@/components/Scoreboard";
import { getScoreboardData } from "@/data/scoreboard-data";
import { SchoolSchedule } from "@/components/SchoolSchedule";
import { getSchoolStories } from "@/data/editorial-data";
import { cmsScheduleGames, curatedScheduleSources } from "@/data/schedule-display-data";
import { games, schoolLogoPath, schoolPath, teamRoutes, teams } from "@/data/site-data";
import type { School } from "@/domain/models";

export function SchoolPageView({ school }: { school: School }) {
  const useScoreboardOnly = school.slug === "carlsbad" || school.slug === "sage-creek";
  const activeSources = curatedScheduleSources.filter((source) => source.destinations.includes("team-page") && source.team.schoolSlug === school.slug);
  const activeSeasons = new Map<string, typeof games>();
  for (const source of activeSources) activeSeasons.set(source.team.season, [...(activeSeasons.get(source.team.season) || []), ...source.games]);
  for (const game of cmsScheduleGames) {
    if (game.schoolSlug !== school.slug || !game.season) continue;
    const entries = activeSeasons.get(game.season) ?? [];
    activeSeasons.set(game.season, [...entries.filter((entry) => entry.id !== game.id), game]);
  }
  const activeSeasonNames = new Set(activeSeasons.keys());
  const schoolTeams = teams.filter((team) => team.schoolSlug === school.slug);
  const legacySeasons = new Map<string, typeof games>();
  for (const team of schoolTeams) {
    if (activeSeasonNames.has(team.season)) continue;
    const teamGames = games.filter((game) => game.teamId === team.id);
    if (teamGames.length) legacySeasons.set(team.season, [...(legacySeasons.get(team.season) || []), ...teamGames]);
  }
  const sortGames = (items: typeof games) => [...items].sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? ""));
  const seasons = [
    ...[...activeSeasons].map(([season, seasonGames]) => ({ season, games: sortGames(seasonGames), archived: false })),
    ...[...legacySeasons].map(([season, seasonGames]) => ({ season, games: sortGames(seasonGames), archived: true })),
  ].sort((a, b) => Number(a.archived) - Number(b.archived) || b.season.localeCompare(a.season));
  const stories = getSchoolStories(school.slug);
  const theme = { "--team-primary": school.colors.primary, "--team-gold": school.colors.gold } as React.CSSProperties;

  return (
    <main style={theme}>
      <section className="team-hero">
        <div className="page-shell team-identity">
          <Breadcrumbs items={[{ label: "North County Varsity", href: "/" }, { label: school.shortName }]} />
          <h1>{school.shortName}{school.mascot && ` ${school.mascot}`}</h1>
          {!useScoreboardOnly && school.logo && <span className="school-identity-logo"><StoryImage src={schoolLogoPath(school.logo)} alt={`${school.shortName} logo`} width={52} height={52} sizes="52px" /></span>}
          {school.sports.length > 0 && <nav className="school-team-links" aria-label="School teams">
            {teamRoutes.filter((team) => team.schoolSlug === school.slug).map((team) => (
              <Link href={schoolPath(school.slug, team.sportSlug)} key={team.sportSlug}>{team.sportName}</Link>
            ))}
          </nav>}
        </div>
      </section>
      <div className="page-shell school-page-grid">
        <SchoolNewsWell stories={stories} schoolSlug={school.slug} showImages={!useScoreboardOnly} />
        <div className="school-scoreboard-stack">
          <Scoreboard {...getScoreboardData(school.slug)} fixedSchool={school.slug} />
          {!useScoreboardOnly && seasons.length > 0 && <SchoolSchedule school={school} seasons={seasons} />}
        </div>
      </div>
    </main>
  );
}
