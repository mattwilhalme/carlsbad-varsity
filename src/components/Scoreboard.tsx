"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Game, Team } from "@/domain/models";
import { StoryImage } from "@/components/StoryImage";

type SchoolOption = { slug: string; name: string; href: string; logo: string };
type Entry = Game & { team: Team; opponentSchoolSlug?: string };
const views = ["Scores", "Schedule", "Standings"] as const;
type View = typeof views[number];
type Filters = { view: View; school: string; sport: string; level: "Varsity" | "All"; date: string; full: boolean; league: string };
const defaults: Filters = { view: "Scores", school: "", sport: "", level: "Varsity", date: "", full: false, league: "" };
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
    if ((key === "school" && fixedSchool) || value === defaults[key]) params.delete(key);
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

export function Scoreboard({ entries, schools, teams, curatedScores, curatedSchedule, initialToday, fixedSchool }: {
  entries: Entry[]; schools: SchoolOption[]; teams: Team[]; curatedScores: string[]; curatedSchedule: string[]; initialToday: string; fixedSchool?: string;
}) {
  const [filters, setFilters] = useState(defaults);
  const [today, setToday] = useState(initialToday);
  useEffect(() => {
    const update = () => setFilters(readFilters());
    const tick = () => setToday(pacificDate.format(new Date()));
    update();
    tick();
    window.addEventListener("popstate", update);
    const timer = window.setInterval(tick, 30_000);
    return () => { window.removeEventListener("popstate", update); window.clearInterval(timer); };
  }, []);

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
  const sports = new Map(eligibleTeams
    .filter((team) => !selectedSchool || team.schoolSlug === selectedSchool.slug)
    .map((team) => [team.sportSlug, team.sportName]));
  if (filters.sport && !sports.has(filters.sport)) {
    const sport = eligibleTeams.find((team) => team.sportSlug === filters.sport);
    if (sport) sports.set(sport.sportSlug, sport.sportName);
  }
  const eligibleGames = entries.filter((entry) => entry.dataStatus === "verified" &&
    (filters.level === "All" || entry.team.level === "Varsity") &&
    (!filters.sport || entry.team.sportSlug === filters.sport));
  const matchingGames = eligibleGames.filter((entry) => !selectedSchool ||
    entry.team.schoolSlug === selectedSchool.slug || entry.opponentSchoolSlug === selectedSchool.slug);
  const scoreView = filters.view === "Scores";
  const sorted = matchingGames
    .filter((entry) => scoreView ? finalScore(entry) : entry.status !== "final")
    .sort((a, b) => (scoreView ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)) || timeOrder(a.time) - timeOrder(b.time));
  const curatedIds = scoreView ? curatedScores : curatedSchedule;
  const curated = !selectedSchool && !filters.sport && !filters.date && filters.level === "Varsity" && !filters.full
    ? sorted.filter((entry) => curatedIds.includes(entry.id)) : [];
  const dates = [...new Set(sorted.map((entry) => entry.date))].sort();
  const defaultDate = scoreView ? dates.at(-1) : dates.find((date) => date >= today) ?? dates.at(-1);
  const selectedDate = filters.date || "";
  const dated = selectedDate ? sorted.filter((entry) => entry.date === selectedDate) :
    scoreView ? sorted : sorted.filter((entry) => entry.date >= today);
  const rows = uniqueMatchups(curated.length ? curated : dated);
  const visible = filters.full ? rows : rows.slice(0, 4);
  const dateAnchor = selectedDate || defaultDate;
  const previous = dateAnchor && dates.findLast((date) => date < dateAnchor);
  const next = dateAnchor && dates.find((date) => date > dateAnchor);
  const standingsTeams = eligibleTeams.filter((team) => team.league && team.sportSlug === filters.sport);
  const relevantTeams = selectedSchool ? standingsTeams.filter((team) => team.schoolSlug === selectedSchool.slug) : standingsTeams;
  const season = relevantTeams.map((team) => team.season).sort().at(-1);
  const leagues = [...new Set(relevantTeams.filter((team) => team.season === season).flatMap((team) => team.league ? [team.league] : []))].sort();
  const league = leagues.includes(filters.league) ? filters.league : leagues[0];
  const leagueTeams = standingsTeams.filter((team) => team.league === league && team.season === season);
  const standingsGames = eligibleGames.filter((entry) => entry.team.season === season && finalScore(entry));
  const latest = (filters.view === "Standings" ? standingsGames : rows)
    .flatMap((entry) => [entry.updatedAt, entry.scoreUpdatedAt]).filter((value): value is string => Boolean(value && Number.isFinite(Date.parse(value))))
    .sort().at(-1);

  return (
    <section className="home-scoreboard" aria-labelledby="home-scoreboard-title">
      <h2 id="home-scoreboard-title">Scoreboard</h2>
      <div className="scoreboard-tabs" role="group" aria-label="Scoreboard view">
        {views.map((view) => <button type="button" key={view} aria-pressed={filters.view === view}
          onClick={() => change({ view, date: "", full: false })}>{view}</button>)}
      </div>
      <div className="scoreboard-filters">
        {!fixedSchool && <label>School<select value={selectedSchool?.slug ?? ""} onChange={(event) => change({ school: event.target.value, league: "", date: "" })}>
          <option value="">All schools</option>{schools.map((school) => <option key={school.slug} value={school.slug}>{school.name}</option>)}
        </select></label>}
        <label>Sport<select value={filters.sport} onChange={(event) => change({ sport: event.target.value, league: "", date: "" })}>
          <option value="">All sports</option>{[...sports].sort((a, b) => {
            const active = (slug: string) => eligibleTeams.some((team) => team.sportSlug === slug && Number(team.season.slice(0, 4)) === seasonStart && (!selectedSchool || team.schoolSlug === selectedSchool.slug));
            return Number(active(b[0])) - Number(active(a[0])) || a[1].localeCompare(b[1]);
          }).map(([slug, name]) => <option key={slug} value={slug}>{name}</option>)}
        </select></label>
      </div>
      {selectedSchool && !fixedSchool && <Link className="scoreboard-school-link" href={selectedSchool.href}>{selectedSchool.name} page ›</Link>}
      {eligibleTeams.length !== teams.length || filters.level === "All" ? <label className="scoreboard-level">Level
        <select value={filters.level} onChange={(event) => change({ level: event.target.value === "All" ? "All" : "Varsity", league: "", date: "" })}>
          <option>Varsity</option><option>All</option>
        </select></label> : null}
      {filters.view === "Standings" ? <>
        {leagues.length > 1 && <label className="scoreboard-level">League<select value={league} onChange={(event) => change({ league: event.target.value })}>
          {leagues.map((item) => <option key={item}>{item}</option>)}
        </select></label>}
        {!filters.sport || filters.level === "All" || !league || !standingsGames.some((entry) => entry.leagueGame && leagueTeams.some((team) => team.id === entry.team.id))
          ? <p className="scoreboard-empty" role="status">{!filters.sport ? "Choose a sport to see standings." : filters.level === "All" ? "Select Varsity to see varsity standings." : "No league results are available yet."}</p>
          : <>
          <p className="scoreboard-notice">Records reflect verified results available for covered teams. The league’s full membership and rankings may differ.</p>
          <table className="scoreboard-standings">
            <caption>{league} · {season}</caption>
            <thead><tr><th scope="col">Team</th><th scope="col">League</th><th scope="col">Overall</th></tr></thead>
            <tbody>{leagueTeams.map((team) => {
              const school = schools.find((item) => item.slug === team.schoolSlug);
              const related = standingsGames.filter((game) => game.team.id === team.id);
              function record(items: Entry[]) {
                const outcomes = items.map((game) => ((game.teamScore ?? 0) - (game.opponentScore ?? 0)));
                const ties = outcomes.filter((result) => result === 0).length;
                return `${outcomes.filter((result) => result > 0).length}–${outcomes.filter((result) => result < 0).length}${ties ? `–${ties}` : ""}`;
              }
              const leagueGames = related.filter((game) => game.leagueGame === true && game.team.league === league);
              return <tr key={team.id} data-selected={team.schoolSlug === selectedSchool?.slug}>
                <th scope="row">{school ? <Link href={school.href}>{school.name}</Link> : team.schoolSlug}</th>
                <td>{leagueGames.length ? record(leagueGames) : "—"}</td>
                <td>{related.length ? record(related) : "—"}</td>
              </tr>;
            })}</tbody>
          </table></>}
      </> : <>
        <div className="scoreboard-dates">
          <button type="button" aria-label="Previous game date" disabled={!previous} onClick={() => previous && change({ date: previous })}>‹</button>
          <span aria-live="polite">{selectedDate ? displayDate.format(new Date(`${selectedDate}T00:00:00Z`)) : scoreView ? "Recent results" : "Upcoming games"}</span>
          <button type="button" aria-label="Next game date" disabled={!next} onClick={() => next && change({ date: next })}>›</button>
          {selectedDate && <button type="button" className="scoreboard-reset" onClick={() => change({ date: "" })}>Reset date</button>}
        </div>
        {visible.length ? <ul className="scoreboard-games">{visible.map((entry, index) => {
          const school = schools.find((item) => item.slug === entry.team.schoolSlug);
          const opponent = schools.find((item) => item.slug === entry.opponentSchoolSlug);
          return <li key={entry.id} className={!filters.full && index === 3 ? "scoreboard-extra" : undefined}>
            <Link href={`/games/${entry.id}/`} className="scoreboard-game">
              <span>{!selectedDate && <time dateTime={entry.date}>{displayDate.format(new Date(`${entry.date}T00:00:00Z`))}</time>}
                {!filters.sport && <small>{entry.team.sportName}</small>}</span>
              <span className="scoreboard-matchup">
                <span data-winner={scoreView && (entry.teamScore ?? 0) > (entry.opponentScore ?? 0)}>{scoreView && school?.logo && <StoryImage src={school.logo} alt="" width={20} height={20} sizes="20px" />}<b>{school?.name ?? entry.team.schoolSlug}</b>{scoreView && <strong>{entry.teamScore}{(entry.teamScore ?? 0) > (entry.opponentScore ?? 0) && <span className="visually-hidden">, winner</span>}</strong>}</span>
                <span data-winner={scoreView && (entry.opponentScore ?? 0) > (entry.teamScore ?? 0)}>{scoreView && opponent?.logo && <StoryImage src={opponent.logo} alt="" width={20} height={20} sizes="20px" />}<b>{entry.opponent}</b>{scoreView && <strong>{entry.opponentScore}{(entry.opponentScore ?? 0) > (entry.teamScore ?? 0) && <span className="visually-hidden">, winner</span>}</strong>}</span>
              </span>
              <span className="scoreboard-status">{scoreView ? entry.overtimeScores?.length ? "Final · OT" : "Final" : entry.status === "scheduled" ? entry.time || "TBD" : entry.status}
                {!scoreView && <small>{entry.homeAway}</small>}</span>
            </Link>
          </li>;
        })}</ul> : <p className="scoreboard-empty" role="status">{scoreView ? "No recent results available." : "No upcoming games available."}</p>}
        {(visible.length > 0 || filters.full) && <a className="scoreboard-full"
          href={`?${filterSearch({ ...filters, full: !filters.full }, undefined, fixedSchool)}`}
          onClick={(event) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            change({ full: !filters.full });
          }}>
          {filters.full ? "Show fewer" : scoreView ? "All results ›" : "All games ›"}
        </a>}
      </>}
      {latest && <p className="scoreboard-updated">Last updated <time dateTime={latest}>{displayUpdated.format(new Date(latest))} PT</time></p>}
    </section>
  );
}
