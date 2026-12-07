import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { CONTRACT_VERSION, HOMEPAGE_CONTRACT_VERSION, SCHEDULE_DISPLAY_CONTRACT_VERSION, SCHOOL_CATALOG_CONTRACT_VERSION, validateSchoolCatalog, syncArticles, validateHomepageSnapshot, validateScheduleDisplaySnapshot, validateSnapshot } from "../scripts/sync-cms-articles.mjs";

const article = {
  id: "1", slug: "published-story", headline: "Published story", subheadline: "", summary: "Summary",
  authors: [], body: [], leadImage: null, publishedAt: "2026-11-14T00:00:00.000Z",
  updatedAt: "2026-11-14T00:00:00.000Z", relationships: { publication: null, schools: [], sports: [], teams: [] },
};
const articlesResponse = (articles = [article], generatedAt = "2026-11-14T00:00:00.000Z") =>
  ({ version: CONTRACT_VERSION, generatedAt, articles });
const homepageResponse = (homepage = { id: "1", title: "Homepage", publication: null, updatedAt: "2026-11-14T00:00:00.000Z", stories: [] }, generatedAt = "2026-11-14T00:00:00.000Z") =>
  ({ version: HOMEPAGE_CONTRACT_VERSION, generatedAt, homepage });
const scheduleDisplayResponse = (display = null, generatedAt = "2026-11-14T00:00:00.000Z") =>
  ({ version: SCHEDULE_DISPLAY_CONTRACT_VERSION, generatedAt, display });
const response = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: { "Content-Type": "application/json" } });

const schoolCatalogResponse = (schools = []) => ({ version: SCHOOL_CATALOG_CONTRACT_VERSION, schools });

function fetchPair(articles, homepage, schools = schoolCatalogResponse()) {
  return async (url) => String(url).endsWith("/articles") ? response(articles) : String(url).endsWith("/homepage") ? response(homepage) : String(url).endsWith("/schools") ? response(schools) : response(scheduleDisplayResponse());
}

test("accepts the versioned article snapshot", () => {
  assert.equal(validateSnapshot({ version: CONTRACT_VERSION, generatedAt: new Date().toISOString(), articles: [article] }).articles[0].slug, "published-story");
});

test("rejects duplicate stable IDs or slugs", () => {
  assert.throws(() => validateSnapshot({ version: CONTRACT_VERSION, articles: [article, { ...article }] }), /Duplicate public article/);
});

test("rejects private or unversioned article fields", () => {
  assert.throws(() => validateSnapshot(articlesResponse([{ ...article, editorialNotes: "private" }])), /Unexpected public article field/);
  assert.throws(() => validateSnapshot({ ...articlesResponse(), version: "future" }), /Unsupported CMS article contract/);
});

test("validates homepage stories against the published article snapshot", () => {
  const articles = validateSnapshot({ version: CONTRACT_VERSION, articles: [article] });
  const homepage = validateHomepageSnapshot({
    version: HOMEPAGE_CONTRACT_VERSION,
    homepage: { stories: [{ articleId: "1", slug: article.slug, readDowns: [] }] },
  }, articles);
  assert.equal(homepage.homepage.stories[0].slug, article.slug);
});

test("rejects homepage references missing from published articles", () => {
  const articles = validateSnapshot({ version: CONTRACT_VERSION, articles: [article] });
  assert.throws(() => validateHomepageSnapshot({
    version: HOMEPAGE_CONTRACT_VERSION,
    homepage: { stories: [{ articleId: "2", slug: "draft", readDowns: [] }] },
  }, articles), /Invalid public homepage story/);
});

test("accepts an intentionally empty published homepage", () => {
  assert.equal(validateHomepageSnapshot(homepageResponse(), articlesResponse()).homepage.stories.length, 0);
});

test("validates an intentionally empty Schedule Display and rejects private fields", () => {
  assert.equal(validateScheduleDisplaySnapshot(scheduleDisplayResponse()).display, null);
  assert.throws(() => validateScheduleDisplaySnapshot(scheduleDisplayResponse({
    id: "1", title: "Display", publication: { id: "1", name: "NCV", slug: "ncv" }, updatedAt: "now", sources: [], internalNotes: "private",
  })), /Unexpected public Schedule Display field/);
});

test("validates complete public scores and rejects incomplete score pairs", () => {
  const source = {
    scheduleImportId: "2", destinations: ["homepage-results"], startsOn: null, endsOn: null,
    team: { id: "6", season: "2026-27", school: { id: "1", name: "Carlsbad", slug: "carlsbad" }, sport: { id: "1", name: "Boys Basketball", slug: "boys-basketball" } },
    games: [{ id: "cms-29", date: "2026-11-15", startsAt: null, timeTBD: true, eventTitle: null, opponent: "Vista", site: "home", venue: null, status: "final", teamScore: 72, opponentScore: 68, scoreSource: "cif", scoreSourceUrl: null, scoreUpdatedAt: "2026-11-16T01:00:00Z", updatedAt: "2026-11-16T01:00:00Z" }],
  };
  const display = { id: "1", title: "Display", publication: { id: "1", name: "NCV", slug: "ncv" }, updatedAt: "now", sources: [source] };
  assert.equal(validateScheduleDisplaySnapshot(scheduleDisplayResponse(display)).display.sources[0].games[0].teamScore, 72);
  assert.throws(() => validateScheduleDisplaySnapshot(scheduleDisplayResponse({ ...display, sources: [{ ...source, games: [{ ...source.games[0], opponentScore: null }] }] })), /Invalid public schedule score/);
});

test("published articles do not appear on the Homepage without placement", async () => {
  const editorialData = await readFile(new URL("../src/data/editorial-data.ts", import.meta.url), "utf8");
  assert.match(editorialData, /export const homepageStories = configuredStories/);
  assert.doesNotMatch(editorialData, /\? publishedStories\s*:\s*configuredStories/);
});

const sampleSchool = {
  slug: "torrey-pines", name: "Torrey Pines", shortName: "Torrey Pines", city: "San Diego",
  region: "North County San Diego", mascot: "Falcons", officialUrl: "https://tp.sduhsd.net/",
  colors: { primary: "#8C1834", gold: "#F1C24A", ink: "#FFFFFF" },
};

test("the school catalog validates public fields and safe route and website values", () => {
  assert.deepEqual(validateSchoolCatalog(schoolCatalogResponse([sampleSchool])).schools, [sampleSchool]);
  assert.throws(() => validateSchoolCatalog(schoolCatalogResponse([sampleSchool, sampleSchool])), /duplicate public school/);
  assert.throws(() => validateSchoolCatalog(schoolCatalogResponse([{ ...sampleSchool, slug: "../about" }])), /Invalid/);
  assert.throws(() => validateSchoolCatalog(schoolCatalogResponse([{ ...sampleSchool, officialUrl: "javascript:alert(1)" }])), /Invalid/);
  assert.throws(() => validateSchoolCatalog(schoolCatalogResponse([{ ...sampleSchool, publication: 1 }])), /Unexpected public school field/);
});

test("an active school can be synced and removed independently of schedules", async () => {
  const directory = await mkdtemp(join(tmpdir(), "ncv-schools-"));
  const outputPath = join(directory, "snapshot.json");
  const opts = { cmsOrigin: "https://cms.example", outputPath };
  const first = await syncArticles({ ...opts, fetchImpl: fetchPair(articlesResponse(), homepageResponse(), schoolCatalogResponse([sampleSchool])) });
  assert.equal(first.snapshot.schoolCatalog.schools[0].slug, "torrey-pines");
  assert.equal(first.snapshot.scheduleDisplay.display, null);
  const removed = await syncArticles({ ...opts, fetchImpl: fetchPair(articlesResponse(), homepageResponse()) });
  assert.equal(removed.changed, true);
  assert.deepEqual(removed.snapshot.schoolCatalog.schools, []);
});

test("unchanged published content does not rewrite the snapshot", async () => {
  const directory = await mkdtemp(join(tmpdir(), "ncv-sync-"));
  const outputPath = join(directory, "snapshot.json");
  const existing = { articles: articlesResponse(), homepage: homepageResponse(), scheduleDisplay: scheduleDisplayResponse(), schoolCatalog: schoolCatalogResponse() };
  await writeFile(outputPath, `${JSON.stringify(existing, null, 2)}\n`);
  const result = await syncArticles({
    cmsOrigin: "https://cms.example",
    fetchImpl: fetchPair(articlesResponse([article], "later"), homepageResponse(existing.homepage.homepage, "later")),
    outputPath,
  });
  assert.equal(result.changed, false);
  assert.deepEqual(JSON.parse(await readFile(outputPath, "utf8")), existing);
});

test("published updates and removals atomically replace the snapshot", async () => {
  const directory = await mkdtemp(join(tmpdir(), "ncv-sync-"));
  const outputPath = join(directory, "snapshot.json");
  await writeFile(outputPath, `${JSON.stringify({ articles: articlesResponse(), homepage: homepageResponse(), scheduleDisplay: scheduleDisplayResponse(), schoolCatalog: schoolCatalogResponse() })}\n`);
  const updated = { ...article, headline: "Updated headline" };
  const changed = await syncArticles({ cmsOrigin: "https://cms.example", fetchImpl: fetchPair(articlesResponse([updated]), homepageResponse()), outputPath });
  assert.equal(changed.changed, true);
  assert.equal(JSON.parse(await readFile(outputPath, "utf8")).articles.articles[0].headline, "Updated headline");
  const removed = await syncArticles({ cmsOrigin: "https://cms.example", fetchImpl: fetchPair(articlesResponse([]), homepageResponse(null)), outputPath });
  assert.equal(removed.changed, true);
  assert.equal(JSON.parse(await readFile(outputPath, "utf8")).articles.articles.length, 0);
});

test("malformed or unavailable CMS responses preserve the last good snapshot", async () => {
  const directory = await mkdtemp(join(tmpdir(), "ncv-sync-"));
  const outputPath = join(directory, "snapshot.json");
  const original = "last-known-good\n";
  await writeFile(outputPath, original);
  await assert.rejects(syncArticles({ cmsOrigin: "https://cms.example", fetchImpl: fetchPair({ version: "bad", articles: [] }, homepageResponse()), outputPath }), /Unsupported CMS article contract/);
  assert.equal(await readFile(outputPath, "utf8"), original);
  await assert.rejects(syncArticles({ cmsOrigin: "https://cms.example", fetchImpl: async () => { throw new Error("offline"); }, outputPath }), /Could not fetch published CMS content/);
  assert.equal(await readFile(outputPath, "utf8"), original);
});

test("article rendering never injects CMS HTML", async () => {
  const renderer = await readFile(new URL("../src/components/ArticleBody.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(renderer, /dangerouslySetInnerHTML/);
});

test("article presentation uses the optional subheadline instead of the listing summary", async () => {
  const presentation = await readFile(new URL("../src/components/ArticlePresentation.tsx", import.meta.url), "utf8");
  assert.match(presentation, /story\.subheadline/);
  assert.doesNotMatch(presentation, /className="article-dek">\{story\.dek\}/);
});

test("article presentation uses the CMS publication name without a hard-coded city", async () => {
  const presentation = await readFile(new URL("../src/components/ArticlePresentation.tsx", import.meta.url), "utf8");
  const mapper = await readFile(new URL("../src/data/public-article-mapper.ts", import.meta.url), "utf8");
  assert.match(presentation, /story\.publicationName/);
  assert.doesNotMatch(presentation, /· Carlsbad/);
  assert.match(mapper, /relationships\.publication\?\.name/);
});

test("articles without CMS media do not receive a placeholder image", async () => {
  const mapper = await readFile(new URL("../src/data/public-article-mapper.ts", import.meta.url), "utf8");
  const presentation = await readFile(new URL("../src/components/ArticlePresentation.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(mapper, /north-county-field/);
  assert.match(mapper, /: undefined/);
  assert.match(presentation, /story\.image \? <figure/);
});

test("article timestamps preserve published and updated values", async () => {
  const mapper = await readFile(new URL("../src/data/public-article-mapper.ts", import.meta.url), "utf8");
  const timestamps = await readFile(new URL("../src/components/ArticleTimestamps.tsx", import.meta.url), "utf8");
  assert.match(mapper, /updatedAt: article\.updatedAt/);
  assert.match(timestamps, /SIX_HOURS/);
  assert.match(timestamps, /now\.getHours\(\) < 23/);
  assert.match(timestamps, /Published \{published\}/);
  assert.match(timestamps, /Updated \{updated\}/);
});

test("article copy uses the wider, larger reading measure", async () => {
  const styles = await readFile(new URL("../src/app/globals.css", import.meta.url), "utf8");
  assert.match(styles, /grid-template-columns: minmax\(0, 820px\)/);
  assert.match(styles, /article-copy > p[^}]+1\.3rem\/1\.75/s);
});

test("published and preview routes share one article presentation", async () => {
  const published = await readFile(new URL("../src/app/articles/[slug]/page.tsx", import.meta.url), "utf8");
  const preview = await readFile(new URL("../src/app/preview/PreviewClient.tsx", import.meta.url), "utf8");
  assert.match(published, /ArticlePresentation/);
  assert.match(preview, /ArticlePresentation/);
});

test("Schedule Display mapping preserves verified stable IDs and curated destinations", async () => {
  const mapper = await readFile(new URL("../src/data/schedule-display-data.ts", import.meta.url), "utf8");
  assert.match(mapper, /id: game\.id/);
  assert.match(mapper, /dataStatus: "verified"/);
  assert.match(mapper, /destinations\.includes\("team-page"\)/);
  assert.match(mapper, /destinations\.includes\("homepage-upcoming"\)/);
  assert.match(mapper, /destinations\.includes\("homepage-results"\)/);
  assert.doesNotMatch(mapper, /dataStatus: "placeholder"/);
});

test("curated CMS games receive permanent static routes", async () => {
  const route = await readFile(new URL("../src/app/games/[gameId]/page.tsx", import.meta.url), "utf8");
  const list = await readFile(new URL("../src/components/ScheduleList.tsx", import.meta.url), "utf8");
  assert.match(route, /allScheduleGames\.map/);
  assert.match(route, /allScheduleGames\.find/);
  assert.doesNotMatch(list, /game\.cmsManaged\s*\?/);
  assert.match(list, /href=\{`\/games\/\$\{game\.id\}\//);
});
