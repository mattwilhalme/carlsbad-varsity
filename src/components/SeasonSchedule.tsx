"use client";

import { useState } from "react";
import { ScheduleList } from "@/components/ScheduleList";
import type { Game, School } from "@/domain/models";

function formatRecord(games: Game[]) {
  let wins = 0;
  let losses = 0;
  let ties = 0;
  const counted = new Set<string>();
  for (const game of games) {
    if (counted.has(game.id) || game.dataStatus !== "verified" || game.status !== "final" || game.teamScore == null || game.opponentScore == null) continue;
    counted.add(game.id);
    if (game.teamScore > game.opponentScore) wins++;
    else if (game.teamScore < game.opponentScore) losses++;
    else ties++;
  }
  return ties ? `${wins}–${losses}–${ties}` : `${wins}–${losses}`;
}

export function SeasonSchedule({ schedules, school, leagues }: { schedules: Record<string, Game[]>; school: School; leagues: Record<string, string | undefined> }) {
  const seasons = Object.keys(schedules).sort((a, b) => b.localeCompare(a));
  const [season, setSeason] = useState(seasons[0] || "");
  const games = schedules[season] || [];
  const league = leagues[season];

  return (
    <>
      <div className="section-heading season-heading">
        <div>
          <label className="kicker" htmlFor="season-select">Season</label>
          <select id="season-select" value={season} onChange={(event) => setSeason(event.target.value)}>
            {seasons.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
          <h2 id="schedule-heading">Schedule &amp; results</h2>
          <p className="schedule-record">{formatRecord(games)} overall{league && <> · {formatRecord(games.filter((game) => game.leagueGame))} {league}</>}</p>
        </div>
        <span className="status-label">Verified data only</span>
      </div>
      <ScheduleList schedule={games} school={school} />
    </>
  );
}
