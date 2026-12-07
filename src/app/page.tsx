import Link from "next/link";
import { Scoreboard } from "@/components/Scoreboard";
import { StoryImage } from "@/components/StoryImage";
import { articlePath, leadStory, secondaryStories } from "@/data/editorial-data";
import { schoolLogoPath, schoolPath, schools } from "@/data/site-data";
import { allScheduleGames, allScheduleTeams } from "@/data/public-schedule-data";
import { getCuratedHomepageGames } from "@/data/schedule-display-data";

export default function Home() {
  const curatedGames = getCuratedHomepageGames();
  const options = Object.values(schools).sort((a, b) => a.name.localeCompare(b.name))
    .map((school) => ({ slug: school.slug, name: school.shortName, href: schoolPath(school.slug), logo: schoolLogoPath(school.logo) }));
  const teamById = new Map(allScheduleTeams.map((team) => [team.id, team]));
  const entries = allScheduleGames.flatMap((game) => {
    const team = teamById.get(game.teamId);
    if (!team || game.dataStatus !== "verified") return [];
    const name = game.opponent.trim().toLowerCase();
    const opponents = Object.values(schools).filter((school) => school.slug !== team.schoolSlug &&
      [school.name, school.shortName].some((label) => label.toLowerCase() === name));
    return [{ ...game, team, opponentSchoolSlug: opponents.length === 1 ? opponents[0].slug : undefined }];
  });
  return <main className="editorial-home">
    <div className="page-shell homepage-layout">
      <Scoreboard initialToday={new Intl.DateTimeFormat("en-CA", { dateStyle: "short", timeZone: "America/Los_Angeles" }).format(new Date())}
        entries={entries} teams={allScheduleTeams} schools={options}
        curatedScores={curatedGames.results.map((game) => game.id)} curatedSchedule={curatedGames.upcoming.map((game) => game.id)} />
      <section className="homepage-news" aria-labelledby="top-stories-heading">
        <h1 id="top-stories-heading" className="latest-coverage-title">Latest Coverage</h1>
        {leadStory ? <><article className={`lead-story${leadStory.image ? "" : " lead-story--text-only"}`}>
          <div className="lead-story-copy">{leadStory.kicker ? <p className="story-label">{leadStory.kicker}</p> : null}<h2><Link href={articlePath(leadStory)}>{leadStory.headline}</Link></h2><p className="story-dek">{leadStory.dek}</p>{leadStory.readDowns?.length ? <div className="read-down">{leadStory.readDowns.map((item) => <Link href={item.href} key={item.href}>{item.label}</Link>)}</div> : null}</div>
          {leadStory.image ? <Link className="lead-story-image" href={articlePath(leadStory)} aria-label={`Read ${leadStory.headline}`}><StoryImage src={leadStory.image.src} alt={leadStory.image.alt} width={leadStory.image.width} height={leadStory.image.height} priority sizes="(max-width: 800px) 100vw, 54vw" /></Link> : null}
        </article>
        <div className="secondary-story-grid">{secondaryStories.map((story) => <article className="secondary-story" data-role={story.homepageRole} key={story.slug}>
          {story.image ? <Link className="secondary-story-image" href={articlePath(story)}><StoryImage src={story.image.src} alt={story.image.alt} width={story.image.width} height={story.image.height} sizes="(max-width: 800px) 100vw, 32vw" /></Link> : null}<p className="story-label">{story.kicker || story.sport}</p><h2><Link href={articlePath(story)}>{story.headline}</Link></h2><p className="story-dek">{story.dek}</p>{story.readDowns?.length ? <div className="read-down">{story.readDowns.map((item) => <Link href={item.href} key={item.href}>{item.label}</Link>)}</div> : null}
        </article>)}</div></> : <div className="homepage-empty"><h2>No stories published yet</h2><p>North County Varsity coverage will appear here when it is published.</p></div>}
      </section>
    </div>
  </main>;
}
