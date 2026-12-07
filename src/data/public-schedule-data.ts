import { cmsScheduleGames, curatedScheduleGames, curatedScheduleTeams } from "@/data/schedule-display-data";
import { games, teams } from "@/data/site-data";

export const allScheduleGames = [...new Map([...games, ...curatedScheduleGames, ...cmsScheduleGames]
  .map((game) => [game.id, game])).values()];
export const allScheduleTeams = [...teams, ...curatedScheduleTeams.filter((team) => !teams.some((item) => item.id === team.id))];
