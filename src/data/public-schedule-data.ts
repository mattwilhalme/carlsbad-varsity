import { curatedScheduleGames, curatedScheduleTeams } from "@/data/schedule-display-data";
import { games, teams } from "@/data/site-data";

const legacyTeamIds = new Set(teams.map((team) => team.id));
export const allScheduleGames = [...games.filter((game) => legacyTeamIds.has(game.teamId)), ...curatedScheduleGames];
export const allScheduleTeams = [...teams, ...curatedScheduleTeams.filter((team) => !teams.some((item) => item.id === team.id))];
