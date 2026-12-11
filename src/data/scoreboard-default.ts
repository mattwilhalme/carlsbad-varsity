import type { Game } from "@/domain/models";

const DAY_MS = 24 * 60 * 60 * 1000;

export function hasScheduledGamesToday(games: Game[], today: string) {
  return games.some((game) => game.date === today && game.status === "scheduled");
}

export function defaultScoreboardView(games: Game[], today: string, now: number) {
  if (hasScheduledGamesToday(games, today)) return "Schedule";
  const recentScore = games.some((game) => {
    if (game.status !== "final" || !Number.isInteger(game.teamScore) || !Number.isInteger(game.opponentScore)) return false;
    const updated = Date.parse(game.scoreUpdatedAt ?? "");
    return Number.isFinite(updated) ? now - updated < DAY_MS : game.date === today;
  });
  return recentScore ? "Scores" : "Schedule";
}
