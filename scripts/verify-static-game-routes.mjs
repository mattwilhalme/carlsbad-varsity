import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { constants } from "node:fs";

const source = await readFile(new URL("../src/data/site-data.ts", import.meta.url), "utf8");
const ids = [...source.matchAll(/^\s*\["(sc-(?:bbb|gbb)-2025-\d{3})"/gm)].map(([, id]) => id);
assert.equal(ids.length, 58, "expected all 58 verified games in the archive");
const snapshot = JSON.parse(await readFile(new URL("../src/data/generated/public-content.v1.json", import.meta.url), "utf8"));
const catalog = snapshot.schoolCatalog?.schools;
const active = new Set(catalog?.map((school) => school.slug) ?? ["carlsbad", "sage-creek"]);
const cmsIds = (snapshot.scheduleDisplay?.display?.sources || [])
  .filter((source) => active.has(source.team.school?.slug))
  .flatMap((source) => source.games.map((game) => game.id));
const catalogGameIds = snapshot.schoolCatalog?.teams?.flatMap((team) => team.games.map((game) => game.id)) ?? [];
const staticGameIds = new Set([...(active.has("sage-creek") ? ids : []), ...cmsIds, ...catalogGameIds]);
const homepage = await readFile(new URL("../out/index.html", import.meta.url), "utf8");
for (const school of catalog ?? []) {
  const citySlug = school.city.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const route = `/${citySlug}/${school.slug}/`;
  const html = await readFile(new URL(`../out${route}index.html`, import.meta.url), "utf8");
  assert.ok(html.includes(school.shortName.replaceAll("&", "&amp;")), `${route} is missing its school name`);
  assert.ok(homepage.includes(route), `Homepage navigation is missing ${route}`);
}

for (const id of staticGameIds) {
  const page = new URL(`../out/games/${id}/index.html`, import.meta.url);
  await access(page, constants.R_OK);
  const html = await readFile(page, "utf8");
  assert.match(html, /Report a Correction/);
}

console.log(`Verified ${staticGameIds.size} game routes and ${catalog?.length ?? 0} CMS school routes.`);
