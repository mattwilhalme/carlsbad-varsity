"use client";

import Link from "next/link";
import { SchoolBadge } from "@/components/SchoolBadge";
import type { SchoolBadgeData } from "@/data/school-colors";
import { leagueDisplayName } from "@/data/league-name";
import { defaultScoreboardView, hasScheduledGamesToday } from "@/data/scoreboard-default";
import { summarizeRecord } from "@/data/team-record";
import { useEffect, useState } from "react";
import type { Game, Team } from "@/domain/models";

type SchoolOption = { slug: string; name: string; href: string; textColor: string; badge: SchoolBadgeData };
type Entry = Game & { team: Team; opponentSchoolSlug?: string };
const views = ["Scores", "Schedule", "Standings"] as const;
type View = typeof views[number];
type Filters = { view: View | null; school: string; sport: string; level: "Varsity" | "All"; date: string; full: boolean; league: string };
const defaults: Filters = { view: null, school: "", sport: "", level: "Varsity", date: "", full: false, league: "" };
const pacificDate = new Intl.DateTimeFormat("en-CA", { dateStyle: "short", timeZone: "America/Los_Angeles" });
const displayDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const displayUpdated = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Los_Angeles" });

function readFilters(): Filters {
  const params = new URLSearchParams(window.location.search);
  const view = views.find((item) => item.toLowerCase() === params.get("view")) ?? defaults.view;
  const date = params.get("date") ?? "";
  return {
    view, date: /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date ? date : "",
    school: params.get("school") ?? "", sport: params.get("sport") ?? "",
    level: params.get("level") === "all" ? "All" : "Varsity",
    full: params.get("full") === "1", league: params.get("league") ?? "",
  };
}

function filterSearch(filters: Filters, params = new URLSearchParams(), fixedSchool?: string) {
  for (const key of ["view", "school", "sport", "level", "date", "full", "league"] as const) {
    const value = filters[key];
    if ((key === "school" && fixedSchool) || value === defaults[key] || value === null) params.delete(key);
    else if (typeof value === "boolean") params.set(key, "1");
    else params.set(key, key === "view" || key === "level" ? value.toLowerCase() : value);
  }
  return params.toString();
}

function timeOrder(time?: string) {
  const match = time?.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return 24 * 60;
  return (Number(match[1]) % 12 + (match[3].toUpperCase() === "PM" ? 12 : 0)) * 60 + Number(match[2]);
}

function scoreUpdateTime(game: Game) {
  const updated = Date.parse(game.scoreUpdatedAt ?? "");
  return Number.isFinite(updated) ? updated : Date.parse(game.date);
}

function finalScore(game: Game) {
  return game.status === "final" && Number.isInteger(game.teamScore) && Number.isInteger(game.opponentScore);
}

function uniqueMatchups(entries: Entry[]) {
  return entries.filter((entry, index) => !entry.opponentSchoolSlug || !entries.slice(0, index).some((other) =>
    other.team.schoolSlug === entry.opponentSchoolSlug && other.opponentSchoolSlug === entry.team.schoolSlug &&
    other.date === entry.date && other.team.sportSlug === entry.team.sportSlug &&
    other.team.level === entry.team.level && other.team.season === entry.team.season &&
    ((entry.time && entry.time === other.time) || (finalScore(entry) && finalScore(other) &&
      entry.teamScore === other.opponentScore && entry.opponentScore === other.teamScore)),
  ));
}

function RecordCells({ summary, expanded = false }: { summary: ReturnType<typeof summarizeRecord>; expanded?: boolean }) {
  const missing = summary.percentage === null;
  return <>
    <td>{missing ? "—" : summary.record}</td>
    {expanded && <td>{missing ? "—" : summary.percentage?.toFixed(3)}</td>}
    <td>{missing ? "—" : summary.pointsFor}</td>
    <td>{missing ? "—" : summary.pointsAgainst}</td>
  </>;
}

function currentStreak(games: Entry[]) {
  const ordered = [...games].sort((a, b) => b.date.localeCompare(a.date) || timeOrder(b.time) - timeOrder(a.time));
  const outcome = (game: Entry) => Math.sign((game.teamScore ?? 0) - (game.opponentScore ?? 0));
  const first = ordered[0];
  if (!first) return "—";
  const result = outcome(first);
  const breakAt = ordered.findIndex((game) => outcome(game) !== result);
  if (breakAt > 0 && ordered[breakAt - 1].date === ordered[breakAt].date &&
      (!ordered[breakAt - 1].time || !ordered[breakAt].time ||
        timeOrder(ordered[breakAt - 1].time) === timeOrder(ordered[breakAt].time))) return "—";
  return `${breakAt < 0 ? ordered.length : breakAt}${result > 0 ? "W" : result < 0 ? "L" : "T"}`;
}

export function Scoreboard({ entries, schools, teams, curatedScores, curatedSchedule, initialNow, fixedSchool, expanded = false }: {
  entries: Entry[]; schools: SchoolOption[]; teams: Team[]; curatedScores: string[]; curatedSchedule: string[]; initialNow: number; fixedSchool?: string; expanded?: boolean;
}) {
  const SportHeading = expanded ? "h2" : "h3";
  const [filters, setFilters] = useState<Filters>(() => expanded ? { ...defaults, view: "Standings" } : defaults);
  const [now, setNow] = useState(initialNow);
  const today = pacificDate.format(now);
  useEffect(() => {
    const update = () => {
      const restored = readFilters();
      setFilters(expanded ? { ...restored, view: "Standings" } : restored);
    };
    const tick = () => setNow(Date.now());
    update();
    tick();
    window.addEventListener("popstate", update);
    const timer = window.setInterval(tick, 30_000);
    return () => { window.removeEventListener("popstate", update); window.clearInterval(timer); };
  }, [expanded]);

  function change(patch: Partial<Filters>) {
    const next = { ...filters, ...patch };
    const url = new URL(window.location.href);
    url.search = filterSearch(next, url.searchParams, fixedSchool);
    window.history.pushState(null, "", url);
    setFilters(next);
  }

  const month = Number(today.slice(5, 7));
  const seasonStart = Number(today.slice(0, 4)) - (month >= 7 ? 0 : 1);
  const selectedSchool = schools.find((school) => school.slug === (fixedSchool || filters.school));
  const eligibleTeams = teams.filter((team) => filters.level === "All" || team.level === "Varsity");
  const schoolSports = new Map(eligibleTeams
    .filter((team) => !selectedSchool || team.schoolSlug === selectedSchool.slug)
    .map((team) => [team.sportSlug, team.sportName]));
  if (filters.sport && !schoolSports.has(filters.sport)) {
    const sport = eligibleTeams.find((team) => team.sportSlug === filters.sport);
    if (sport) schoolSports.set(sport.sportSlug, sport.sportName);
  }
  const availableGames = entries.filter((entry) => entry.dataStatus === "verified" &&
    (filters.level === "All" || entry.team.level === "Varsity"));
  const schoolGames = availableGames.filter((entry) => !selectedSchool ||
    entry.team.schoolSlug === selectedSchool.slug || entry.opponentSchoolSlug === selectedSchool.slug);
  const defaultGames = filters.sport && schoolSports.has(filters.sport)
    ? schoolGames.filter((game) => game.team.sportSlug === filters.sport) : schoolGames;
  const view = filters.view ?? defaultScoreboardView(defaultGames, today, now);
  const leagueTeams = teams.filter((team) => team.level === "Varsity" && team.league);
  const leagues = [...new Set(leagueTeams.flatMap((team) => team.league ? [team.league] : []))].sort();
  const latestLeague = availableGames.filter((entry) => finalScore(entry) && entry.team.level === "Varsity" && entry.team.league &&
    (!filters.sport || entry.team.sportSlug === filters.sport) &&
    (!selectedSchool || entry.team.schoolSlug === selectedSchool.slug))
    .sort((a, b) => scoreUpdateTime(b) - scoreUpdateTime(a) || b.date.localeCompare(a.date))[0]?.team.league;
  const schoolLeague = selectedSchool && leagueTeams.filter((team) => team.schoolSlug === selectedSchool.slug &&
    (!filters.sport || team.sportSlug === filters.sport)).sort((a, b) => b.season.localeCompare(a.season))[0]?.league;
  const league = leagues.includes(filters.league) ? filters.league : schoolLeague || latestLeague || leagues[0];
  const leagueSportTeams = leagueTeams.filter((team) => team.league === league);
  const sports = view === "Standings" ? new Map(leagueSportTeams.map((team) => [team.sportSlug, team.sportName])) : schoolSports;
  const latestSport = view === "Standings" && !sports.has(filters.sport)
    ? availableGames.filter((entry) => finalScore(entry) && entry.team.level === "Varsity" && entry.team.league === league && sports.has(entry.team.sportSlug))
      .sort((a, b) => scoreUpdateTime(b) - scoreUpdateTime(a) || b.date.localeCompare(a.date))[0]?.team.sportSlug ??
      [...leagueSportTeams].sort((a, b) => b.season.localeCompare(a.season))[0]?.sportSlug
    : undefined;
  const selectedSport = sports.has(filters.sport) ? filters.sport : latestSport ?? "";
  const eligibleGames = availableGames.filter((entry) => !selectedSport || entry.team.sportSlug === selectedSport);
  const matchingGames = schoolGames.filter((entry) => !selectedSport || entry.team.sportSlug === selectedSport);
  const scoreView = view === "Scores";
  const showToday = view === "Schedule" && !filters.full && !filters.date && hasScheduledGamesToday(matchingGames, today);
  const sorted = matchingGames
    .filter((entry) => scoreView
      ? finalScore(entry) && (!filters.full || Number(entry.team.season.slice(0, 4)) === seasonStart)
      : entry.status !== "final")
    .sort((a, b) => (scoreView ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)) || timeOrder(a.time) - timeOrder(b.time));
  const curatedIds = scoreView ? curatedScores : curatedSchedule;
  const curated = !showToday && !selectedSchool && !filters.sport && !filters.date && filters.level === "Varsity" && !filters.full
    ? sorted.filter((entry) => curatedIds.includes(entry.id)) : [];
  const dates = [...new Set(sorted.map((entry) => entry.date))].sort();
  const defaultDate = scoreView ? dates.at(-1) : dates.find((date) => date >= today) ?? dates.at(-1);
  const selectedDate = showToday ? today : scoreView && filters.full && !dates.includes(filters.date) ? "" : filters.date;
  const dated = selectedDate ? sorted.filter((entry) => entry.date === selectedDate) :
    scoreView ? sorted : sorted.filter((entry) => entry.date >= today);
  const rows = uniqueMatchups(curated.length ? curated : dated);
  const visible = filters.full ? rows : rows.slice(0, 4);
  const dateAnchor = selectedDate || defaultDate;
  const previous = dateAnchor && dates.findLast((date) => date < dateAnchor);
  const next = dateAnchor && dates.find((date) => date > dateAnchor);
  const standingsTeams = leagueSportTeams.filter((team) => team.sportSlug === selectedSport);
  const season = standingsTeams.map((team) => team.season).sort().at(-1);
  const standingsGames = eligibleGames.filter((entry) => entry.team.league === league && entry.team.level === "Varsity" && entry.team.season === season && finalScore(entry));
  const standingsRows = view === "Standings" ? standingsTeams
    .filter((team) => team.season === season)
    .map((team) => {
      const school = schools.find((item) => item.slug === team.schoolSlug);
      const related = standingsGames.filter((game) => game.team.id === team.id);
      return {
        team, school,
        leagueRecord: summarizeRecord(league ? related.filter((game) => game.leagueGame === true) : []),
        overallRecord: summarizeRecord(related),
        streak: currentStreak(related),
      };
    })
    .sort((a, b) => {
      return (b.leagueRecord.percentage ?? -1) - (a.leagueRecord.percentage ?? -1) ||
        (b.overallRecord.percentage ?? -1) - (a.overallRecord.percentage ?? -1) ||
        (a.school?.name ?? a.team.schoolSlug).localeCompare(b.school?.name ?? b.team.schoolSlug);
    }) : [];
  const latest = (view === "Standings" ? standingsGames : rows)
    .flatMap((entry) => [entry.updatedAt, entry.scoreUpdatedAt]).filter((value): value is string => Boolean(value && Number.isFinite(Date.parse(value))))
    .sort().at(-1);

  return (
    <section className="home-scoreboard" aria-labelledby="home-scoreboard-title">
      {expanded ? <h1 id="home-scoreboard-title">Standings</h1> : <h2 id="home-scoreboard-title" className="visually-hidden">Scoreboard</h2>}
      <div className="scoreboard-controls">
      {!expanded && <div className="scoreboard-tabs" role="group" aria-label="Scoreboard view">
        {views.map((tab) => <button type="button" key={tab} aria-pressed={view === tab}
          onClick={() => change({ view: tab, date: "", full: false })}>{tab}</button>)}
      </div>}
      <div className="scoreboard-filters">
        {view === "Standings" ? <label>League<select value={league ?? ""} onChange={(event) => change({ view: "Standings", league: event.target.value, school: "", date: "" })}>
          {!leagues.length && <option value="">No leagues available</option>}{leagues.map((item) => <option key={item} value={item}>{leagueDisplayName(item)}</option>)}
        </select></label> : !fixedSchool && <label>School<select value={selectedSchool?.slug ?? ""} onChange={(event) => change({ school: event.target.value, league: "", date: "" })}>
          <option value="">All schools</option>{schools.map((school) => <option key={school.slug} value={school.slug}>{school.name}</option>)}
        </select></label>}
        <label>Sport<select className="scoreboard-sport-select" value={selectedSport} onChange={(event) => change({ sport: event.target.value, league: view === "Standings" ? league ?? "" : "", date: "" })}>
          {view !== "Standings" ? <option value="">All sports</option> : !sports.size && <option value="">No sports available</option>}{[...sports].sort((a, b) => {
            const active = (slug: string) => eligibleTeams.some((team) => team.sportSlug === slug && Number(team.season.slice(0, 4)) === seasonStart && (view === "Standings" ? team.league === league : !selectedSchool || team.schoolSlug === selectedSchool.slug));
            return Number(active(b[0])) - Number(active(a[0])) || a[1].localeCompare(b[1]);
          }).map(([slug, name]) => <option key={slug} value={slug}>{name}</option>)}
        </select></label>
      </div>
      </div>
      {view !== "Standings" && selectedSchool && !fixedSchool && <Link className="scoreboard-school-link" href={selectedSchool.href}>{selectedSchool.name} page ›</Link>}
      {view !== "Standings" && (eligibleTeams.length !== teams.length || filters.level === "All") ? <label className="scoreboard-level">Level
        <select value={filters.level} onChange={(event) => change({ level: event.target.value === "All" ? "All" : "Varsity", league: "", date: "" })}>
          <option>Varsity</option><option>All</option>
        </select></label> : null}
      {view === "Standings" ? <>
        {!selectedSport || !standingsRows.length
          ? <p className="scoreboard-empty" role="status">{!selectedSport ? "Choose a sport to see standings." : "No standings are available for this selection."}</p>
          : <>
          <div className="scoreboard-standings-heading" id="scoreboard-standings-heading">
            <div className="scoreboard-standings-title-line">
              <SportHeading>{sports.get(selectedSport)}</SportHeading>
              {league && <p className="scoreboard-league-name">{leagueDisplayName(league)}</p>}
            </div>
            <p className="scoreboard-season">{season} season</p>
          </div>
          <div className="scoreboard-table-wrap" tabIndex={0} role="region" aria-labelledby="scoreboard-standings-heading">
            <table className="scoreboard-standings" aria-labelledby="scoreboard-standings-heading">
              <colgroup span={1} />
              <colgroup span={expanded ? 4 : 3} />
              {expanded && <><colgroup span={4} /><colgroup span={1} /></>}
              <thead>
                <tr><th scope="col" rowSpan={2}>Team</th><th scope="colgroup" colSpan={expanded ? 4 : 3}>Overall</th>{expanded && <><th scope="colgroup" colSpan={4}>League</th><th scope="col" rowSpan={2}>Streak</th></>}</tr>
                <tr>{(expanded ? ["overall", "league"] : ["overall"]).flatMap((group) =>
                  (expanded ? ["W–L", "PCT", "PF", "PA"] : ["W–L", "PF", "PA"]).map((label) =>
                    <th key={`${group}-${label}`} scope="col">{label}</th>))}</tr>
              </thead>
              <tbody>{standingsRows.map(({ team, school, leagueRecord, overallRecord, streak }) => (
                <tr key={team.id} data-selected={team.schoolSlug === selectedSchool?.slug}>
                  <th scope="row">{school ? <Link href={school.href} className="standings-school" style={{ color: school.textColor }}><SchoolBadge {...school.badge} /><span>{school.name}</span></Link> : team.schoolSlug}</th>
                  <RecordCells summary={overallRecord} expanded={expanded} />
                  {expanded && <><RecordCells summary={leagueRecord} expanded /><td>{streak}</td></>}
                </tr>
              ))}</tbody>
            </table>
          </div>
          <div className="scoreboard-standings-notes">
          <p className="scoreboard-notice">{expanded ? "Records and streaks" : "Records"} reflect available verified finals.</p>
          {expanded && league && !standingsRows.some((row) => row.leagueRecord.percentage !== null) &&
            <p className="scoreboard-notice" role="status">No verified league finals yet.</p>}
          </div></>}
        {!expanded && <Link className="scoreboard-full" href={`/standings/?${filterSearch({
          ...defaults, view: "Standings", sport: selectedSport, league: league ?? "",
        })}`}>Expand standings ›</Link>}
      </> : <>
        <div className="scoreboard-dates">
          <button type="button" aria-label="Previous game date" disabled={!previous} onClick={() => previous && change({ view, date: previous })}>‹</button>
          <span aria-live="polite">{selectedDate ? displayDate.format(new Date(`${selectedDate}T00:00:00Z`)) : scoreView ? "Recent results" : "Upcoming games"}</span>
          <button type="button" aria-label="Next game date" disabled={!next} onClick={() => next && change({ view, date: next })}>›</button>
          {filters.date && selectedDate && <button type="button" className="scoreboard-reset" onClick={() => change({ date: "" })}>Reset date</button>}
        </div>
        {visible.length ? <ul className="scoreboard-games">{visible.map((entry, index) => {
          const school = schools.find((item) => item.slug === entry.team.schoolSlug);
          const opponent = schools.find((item) => item.slug === entry.opponentSchoolSlug);
          return <li key={entry.id} className={!filters.full && index === 3 ? "scoreboard-extra" : undefined}>
            <Link href={`/games/${entry.id}/`} className="scoreboard-game" data-view={scoreView ? "scores" : "schedule"}>
              <span className="scoreboard-game-meta">
                {!selectedDate && <time dateTime={entry.date}>{displayDate.format(new Date(`${entry.date}T00:00:00Z`))}</time>}
                {!filters.sport && <small>{entry.team.sportName}</small>}
                {scoreView && Boolean(entry.overtimeScores?.length) && <small>OT</small>}
              </span>
              <span className="scoreboard-team scoreboard-team--first" data-winner={scoreView && (entry.teamScore ?? 0) > (entry.opponentScore ?? 0)}>{school && <SchoolBadge {...school.badge} />}<span>{school?.name ?? entry.team.schoolSlug}</span></span>
              {scoreView && <strong className="scoreboard-points scoreboard-points--first">{entry.teamScore}{(entry.teamScore ?? 0) > (entry.opponentScore ?? 0) && <span className="visually-hidden">, winner</span>}</strong>}
              <span className="scoreboard-team scoreboard-team--second" data-winner={scoreView && (entry.opponentScore ?? 0) > (entry.teamScore ?? 0)}>{opponent && <SchoolBadge {...opponent.badge} />}<span>{entry.opponent}</span></span>
              {scoreView
                ? <strong className="scoreboard-points scoreboard-points--second">{entry.opponentScore}{(entry.opponentScore ?? 0) > (entry.teamScore ?? 0) && <span className="visually-hidden">, winner</span>}</strong>
                : <span className="scoreboard-tipoff">{entry.status === "scheduled" ? entry.time || "TBD" : entry.status}</span>}
            </Link>
          </li>;
        })}</ul> : <p className="scoreboard-empty" role="status">{scoreView ? filters.full ? "No results available for the active season." : "No recent results available." : "No upcoming games available."}</p>}
        {(visible.length > 0 || filters.full) && <a className="scoreboard-full"
          href={`?${filterSearch({ ...filters, view, full: !filters.full }, undefined, fixedSchool)}`}
          onClick={(event) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            change({ view, full: !filters.full });
          }}>
          {filters.full ? "Show fewer" : scoreView ? "All results ›" : "All games ›"}
        </a>}
      </>}
      {latest && <p className="scoreboard-updated">Last updated <time dateTime={latest}>{displayUpdated.format(new Date(latest))} PT</time></p>}
    </section>
  );
}
