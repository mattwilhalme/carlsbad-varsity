import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const homepage = await readFile(new URL("../src/app/page.tsx", import.meta.url), "utf8");
const data = await readFile(new URL("../src/data/scoreboard-data.ts", import.meta.url), "utf8");
const scoreboard = await readFile(new URL("../src/components/Scoreboard.tsx", import.meta.url), "utf8");

test("homepage scoreboard uses curated placements and excludes placeholder games", () => {
  assert.match(homepage, /<Scoreboard \{\.\.\.scoreboard\}/);
  assert.match(data, /getCuratedHomepageGames\(\)/);
  assert.match(data, /curatedSchedule: curatedGames\.upcoming/);
  assert.match(data, /curatedScores: curatedGames\.results/);
  assert.match(data, /game\.dataStatus !== "verified"/);
  assert.match(scoreboard, /curated\.length \? curated : dated/);
});

test("scoreboard uses scored finals and renders empty states", () => {
  assert.match(scoreboard, /game\.status === "final" && Number\.isInteger\(game\.teamScore\) && Number\.isInteger\(game\.opponentScore\)/);
  assert.match(scoreboard, /No recent results available/);
  assert.match(scoreboard, /No upcoming games available/);
  assert.match(scoreboard, /data-winner/);
});

test("game pages use plain-language outcomes and show site and an available venue, and omit score-source facts", async () => {
  const detail = await readFile(new URL("../src/components/GameDetail.tsx", import.meta.url), "utf8");
  assert.match(detail, /game\.result === "W" \? "win"/);
  assert.match(detail, /<dt>Site<\/dt>/);
  assert.match(detail, /game\.location\?\.trim\(\) && <div><dt>Venue<\/dt>/);
  assert.doesNotMatch(detail, /<dt>Score source<\/dt>/);
});
