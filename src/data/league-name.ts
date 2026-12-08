export function leagueDisplayName(league: string) {
  return /^(?:NCC )?Coastal(?: League)?$/i.test(league.trim()) ? "NCC Coastal League" : league;
}
