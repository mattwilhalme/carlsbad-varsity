import type { Game } from "@/domain/models";

export function hasVerifiedFinalScore(game: Game) {
  return game.dataStatus === "verified" && game.status === "final" &&
    Number.isInteger(game.teamScore) && Number.isInteger(game.opponentScore);
}

export function formatRecord(games: Game[]) {
  let wins = 0;
  let losses = 0;
  let ties = 0;
  const counted = new Set<string>();
  for (const game of games) {
    if (counted.has(game.id) || !hasVerifiedFinalScore(game) || game.teamScore == null || game.opponentScore == null) continue;
    counted.add(game.id);
    if (game.teamScore > game.opponentScore) wins++;
    else if (game.teamScore < game.opponentScore) losses++;
    else ties++;
  }
  return ties ? `${wins}-${losses}-${ties}` : `${wins}-${losses}`;
}
