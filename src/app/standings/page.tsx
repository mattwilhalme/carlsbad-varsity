import type { Metadata } from "next";
import { Scoreboard } from "@/components/Scoreboard";
import { getScoreboardData } from "@/data/scoreboard-data";

export const metadata: Metadata = { title: "Standings" };

export default function StandingsPage() {
  return <main className="page-shell standings-page"><Scoreboard {...getScoreboardData()} expanded /></main>;
}
