"use client";

import { useState } from "react";
import { ScheduleList } from "@/components/ScheduleList";
import type { Game, School } from "@/domain/models";
import { leagueDisplayName } from "@/data/league-name";
import { formatRecord, hasVerifiedFinalScore } from "@/data/team-record";

export function SeasonSchedule({ schedules, school, leagues }: { schedules: Record<string, Game[]>; school: School; leagues: Record<string, string | undefined> }) {
  const seasons = Object.keys(schedules).sort((a, b) => b.localeCompare(a));
  const [season, setSeason] = useState(seasons[0] || "");
  const games = schedules[season] || [];
  const league = leagues[season] ? leagueDisplayName(leagues[season]) : undefined;
  const finalGames = games.filter(hasVerifiedFinalScore);
  const leagueFinals = finalGames.filter((game) => game.leagueGame === true);

  return (
    <>
      <div className="section-heading season-heading">
        <div className="season-heading-main">
          <label className="kicker" htmlFor="season-select">Season</label>
          <select id="season-select" value={season} onChange={(event) => setSeason(event.target.value)}>
            {seasons.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
          <div className="schedule-title-row">
            <h2 id="schedule-heading">Schedule &amp; results</h2>
            <p className="schedule-record">
              <span>{finalGames.length ? `(${formatRecord(finalGames)}) Overall` : "No verified finals"}</span>
              {league && <span>{leagueFinals.length ? `(${formatRecord(leagueFinals)}) ${league}` : `${league} · No verified league finals`}</span>}
            </p>
          </div>
        </div>
        <span className="status-label">Verified data only</span>
      </div>
      <ScheduleList schedule={games} school={school} />
    </>
  );
}
