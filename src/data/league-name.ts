export function leagueDisplayName(league: string) {
  if (/^(?:NCC )?Avocado(?: League)?$/i.test(league.trim())) return "NCC Avocado League";
  return /^(?:NCC )?Coastal(?: League)?$/i.test(league.trim()) ? "NCC Coastal League" : league;
}
