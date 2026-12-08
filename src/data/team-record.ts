import type { Game } from "@/domain/models";

export function hasVerifiedFinalScore(game: Game) {
  return game.dataStatus === "verified" && game.status === "final" &&
    Number.isInteger(game.teamScore) && Number.isInteger(game.opponentScore);
}

export function summarizeRecord(games: Game[]) {
  let wins = 0;
  let losses = 0;
  let ties = 0;
  let pointsFor = 0;
  let pointsAgainst = 0;
  const counted = new Set<string>();
  for (const game of games) {
    if (counted.has(game.id) || !hasVerifiedFinalScore(game) || game.teamScore == null || game.opponentScore == null) continue;
    counted.add(game.id);
    pointsFor += game.teamScore;
    pointsAgainst += game.opponentScore;
    if (game.teamScore > game.opponentScore) wins++;
    else if (game.teamScore < game.opponentScore) losses++;
    else ties++;
  }
  const played = wins + losses + ties;
  return {
    record: formatWinLoss(wins, losses, ties),
    percentage: played ? (wins + ties / 2) / played : null,
    pointsFor,
    pointsAgainst,
  };
}

function formatWinLoss(wins: number, losses: number, ties: number) {
  return ties ? `${wins}-${losses}-${ties}` : `${wins}-${losses}`;
}

export function formatRecord(games: Game[]) {
  return summarizeRecord(games).record;
}
