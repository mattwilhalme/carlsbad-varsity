import Link from "next/link";
import { schools } from "@/data/site-data";
import { allScheduleGames, allScheduleTeams } from "@/data/public-schedule-data";
import { formatRecord } from "@/data/team-record";
import { curatedScheduleTeams } from "@/data/schedule-display-data";
import type { Game, Team } from "@/domain/models";

function formatDate(date: string) { return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`)); }

function gameStatus(game: Game, result: boolean) {
  if (!result) return game.status === "postponed" ? "Postponed" : null;
  return "Final";
}

function CalendarRecord({ team }: { team: Team }) {
  const games = allScheduleGames.filter((game) => game.teamId === team.id);
  const league = team.league || curatedScheduleTeams.find((candidate) => candidate.id === team.id && candidate.league)?.league;
  return <span className="rail-team-record">
    ({formatRecord(games)}){league && <> ({formatRecord(games.filter((game) => game.leagueGame))}) {league}</>}
  </span>;
}

export function HomeGameRail({ games, result = false, emptyMessage }: { games: Game[]; result?: boolean; emptyMessage: string }) {
  if (!games.length) return <p className="rail-empty">{emptyMessage}</p>;
  return <div className="rail-game-list">{games.map((game) => {
    const team = allScheduleTeams.find((item) => item.id === game.teamId);
    if (!team) return null;
    const school = schools[team.schoolSlug];
    const status = gameStatus(game, result);
    const homeTeam = game.homeAway === "Away" ? game.opponent : school.name;
    const awayTeam = game.homeAway === "Away" ? school.name : game.opponent;
    const homeScore = game.homeAway === "Away" ? game.opponentScore : game.teamScore;
    const awayScore = game.homeAway === "Away" ? game.teamScore : game.opponentScore;
    const homeWon = result && homeScore !== undefined && awayScore !== undefined && homeScore > awayScore;
    const awayWon = result && homeScore !== undefined && awayScore !== undefined && awayScore > homeScore;
    const opponentPrefix = game.homeAway === "Away" ? "at " : game.homeAway === "Home" ? "vs. " : "";
    const opponentTeam = allScheduleTeams.find((candidate) =>
      candidate.sportSlug === team.sportSlug && candidate.season === team.season &&
      [schools[candidate.schoolSlug].name, schools[candidate.schoolSlug].shortName]
        .some((name) => name.toLowerCase() === game.opponent.trim().toLowerCase()),
    );
    return <Link href={`/games/${game.id}/`} className="rail-game" key={game.id}>
      <span className="rail-game-meta"><time dateTime={game.date}>{formatDate(game.date)}</time>{status && <b className={game.result ? `outcome-${game.result.toLowerCase()}` : undefined}>{status}</b>}</span>
      <span className="rail-matchup">
        {result ? <>
          <strong className={awayWon ? "rail-team-winner" : undefined}><span>{awayTeam}</span>{awayScore !== undefined && <b>{awayScore}</b>}</strong>
          <strong className={homeWon ? "rail-team-winner" : undefined}><span>{homeTeam}</span>{homeScore !== undefined && <b>{homeScore}</b>}</strong>
        </> : <>
          <strong>{school.name} <CalendarRecord team={team} /></strong>
          <strong>{opponentPrefix}{game.opponent}{opponentTeam && <> <CalendarRecord team={opponentTeam} /></>}</strong>
        </>}
        <small>{team.sportName}</small>
      </span>
    </Link>;
  })}</div>;
}
