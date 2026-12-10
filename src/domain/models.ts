export type CitySlug = string;
export type SchoolSlug = string;
export type SportSlug = string;

export interface City {
  slug: CitySlug;
  name: string;
  region: string;
  schoolSlugs: SchoolSlug[];
}

export interface School {
  slug: SchoolSlug;
  citySlug: CitySlug;
  name: string;
  shortName: string;
  mascot: string;
  officialUrl: string;
  logo: string;
  colors: { primary: string; gold: string; bright?: string; ink: string };
  sports: SportSlug[];
}

export interface Team {
  id: string;
  schoolSlug: SchoolSlug;
  sportSlug: SportSlug;
  sportName: string;
  level: "Varsity" | "JV" | "Freshman";
  season: string;
  league?: string;
}

export type GameSite = "Home" | "Away" | "Neutral";
export type GameStatus = "scheduled" | "final" | "postponed" | "canceled";

export interface PeriodScore {
  period: string;
  teamScore: number;
  opponentScore: number;
}

export interface RelatedCoverage {
  id: string;
  publisher: string;
  headline: string;
  summary?: string;
  publishedAt?: string;
  updatedAt?: string;
  url: string;
  imageUrl?: string;
  approvalStatus: "draft" | "approved";
}

export interface Game {
  /** Immutable editorial ID. Never derive this from fields an editor can change. */
  id: string;
  teamId: string;
  schoolSlug?: SchoolSlug;
  sportSlug?: SportSlug;
  sportName?: string;
  season?: string;
  date: string;
  time?: string;
  opponent: string;
  eventTitle?: string;
  leagueGame?: boolean;
  league?: string;
  opponentShortName?: string;
  opponentLogo?: string;
  homeAway: GameSite;
  location?: string;
  venueAddress?: string;
  status: GameStatus;
  teamScore?: number;
  opponentScore?: number;
  result?: "W" | "L" | "T";
  periodScores?: PeriodScore[];
  overtimeScores?: PeriodScore[];
  relatedCoverage?: RelatedCoverage[];
  storyUrl?: string;
  sourceUrl?: string;
  scoreSource?: "cif" | "school" | "coach" | "maxpreps" | "staff";
  scoreSourceUrl?: string;
  scoreUpdatedAt?: string;
  dataStatus: "placeholder" | "verified";
  deletedAt?: string;
  updatedAt?: string;
  cmsManaged?: boolean;
}

import type { PublicArticleBlock } from "@/data/article-contract";

export interface EditorialStory {
  id?: string;
  slug: string;
  publicationName?: string;
  sport: string;
  headline: string;
  subheadline?: string;
  dek: string;
  byline: string;
  publishedAt: string;
  updatedAt?: string;
  schoolSlugs?: SchoolSlug[];
  image?: { src: string; alt: string; credit: string; caption?: string; width?: number; height?: number };
  relatedLinks: { label: string; href: string }[];
  body: string[] | PublicArticleBlock[];
  homepageRole?: "lead" | "featured" | "standard";
  kicker?: string;
  readDowns?: { label: string; href: string }[];
  boxScore?: {
    periods: string[];
    teams: { name: string; scores: number[]; total: number }[];
  };
  standings?: { team: string; league: string; overall: string }[];
}
