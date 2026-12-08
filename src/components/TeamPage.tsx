import { Breadcrumbs } from "@/components/Breadcrumbs";
import { cities, games, schoolPath, schools, teams } from "@/data/site-data";
import { SeasonSchedule } from "@/components/SeasonSchedule";
import type { Game, Team } from "@/domain/models";
import { curatedScheduleSources, hasPublishedScheduleDisplay } from "@/data/schedule-display-data";

export function TeamPage({ cmsSchedules, team }: { cmsSchedules: Record<string, Game[]>; team: Team }) {
  const school = schools[team.schoolSlug];
  const city = cities[school.citySlug];
  const teamGames = games.filter((game) => game.teamId === team.id && (!hasPublishedScheduleDisplay || game.dataStatus === "verified"));
  const schedules = {
    ...cmsSchedules,
    [team.season]: [...teamGames, ...(cmsSchedules[team.season] || [])],
  };
  const currentSeason = Object.keys(schedules).sort((a, b) => b.localeCompare(a))[0] || team.season;
  const leagues = Object.fromEntries(curatedScheduleSources
    .filter((source) => source.destinations.includes("team-page") && source.team.schoolSlug === team.schoolSlug && source.team.sportSlug === team.sportSlug && source.team.league)
    .map(({ team }) => [team.season, team.league]));
  for (const [season, seasonGames] of Object.entries(schedules)) {
    leagues[season] ??= teams.find((entry) => entry.schoolSlug === team.schoolSlug &&
      entry.sportSlug === team.sportSlug && entry.level === team.level && entry.season === season)?.league
      ?? seasonGames.find((game) => game.league)?.league;
  }
  const theme = { "--team-primary": school.colors.primary, "--team-gold": school.colors.gold } as React.CSSProperties;

  return (
    <main style={theme}>
      <section className="team-hero">
        <div className="page-shell team-identity">
          <div>
            <Breadcrumbs items={[{ label: "North County Varsity", href: "/" }, { label: city.name, href: `/${city.slug}/` }, { label: school.shortName, href: schoolPath(school.slug) }, { label: team.sportName }]} />
            <p className="eyebrow">{school.name} · {school.mascot}</p>
            <h1>{team.sportName}</h1>
            <p className="team-meta">{team.level} · {currentSeason} season</p>
          </div>
        </div>
      </section>

      <div className="page-shell editorial-grid">
        <section className="schedule section-rule" aria-labelledby="schedule-heading">
          <SeasonSchedule schedules={schedules} school={school} leagues={leagues} />
        </section>

      </div>
    </main>
  );
}
