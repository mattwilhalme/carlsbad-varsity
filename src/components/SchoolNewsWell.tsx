import { SchoolArticleLink } from "@/components/SchoolArticleLink";
import { StoryImage } from "@/components/StoryImage";
import { MoreCoverage } from "@/components/MoreCoverage";
import { articlePath, getOutsideCoverage } from "@/data/editorial-data";
import type { EditorialStory, SchoolSlug } from "@/domain/models";

export function SchoolNewsWell({ stories, schoolSlug, showImages }: { stories: EditorialStory[]; schoolSlug: SchoolSlug; showImages: boolean }) {
  const [featured, ...moreStories] = stories;

  return (
    <section className="school-news section-rule" aria-label="School coverage">
      {featured ? (
        <>
          <article className={`school-news-lead${showImages && featured.image ? "" : " school-news-lead--text-only"}`}>
            {showImages && featured.image ? (
              <SchoolArticleLink className="school-news-lead-image" href={articlePath(featured)} aria-label={`Read ${featured.headline}`} schoolSlug={schoolSlug} articleSlug={featured.slug} placement="school_news_lead" linkType="image">
                <StoryImage src={featured.image.src} alt={featured.image.alt} width={featured.image.width} height={featured.image.height} sizes="(max-width: 760px) 100vw, 52vw" />
              </SchoolArticleLink>
            ) : null}
            <div>
              <p className="story-label">{featured.sport}</p>
              <h3><SchoolArticleLink href={articlePath(featured)} schoolSlug={schoolSlug} articleSlug={featured.slug} placement="school_news_lead" linkType="headline">{featured.headline}</SchoolArticleLink></h3>
              <p>{featured.dek}</p>
            </div>
          </article>
          {moreStories.length ? <div className="school-news-stack">{moreStories.map((story) => (
            <article className="school-news-row" key={story.slug}>
              {showImages && story.image ? <SchoolArticleLink className="school-news-thumb" href={articlePath(story)} schoolSlug={schoolSlug} articleSlug={story.slug} placement="school_news_stack" linkType="image"><StoryImage src={story.image.src} alt={story.image.alt} width={story.image.width} height={story.image.height} sizes="120px" /></SchoolArticleLink> : null}
              <div>
                <h3><SchoolArticleLink href={articlePath(story)} schoolSlug={schoolSlug} articleSlug={story.slug} placement="school_news_stack" linkType="headline">{story.headline}</SchoolArticleLink></h3>
                <p>{story.dek}</p>
              </div>
            </article>
          ))}</div> : null}
        </>
      ) : <div className="empty-state compact"><h3>Coverage coming soon</h3><p>Stories about this school will appear here.</p></div>}
      <MoreCoverage variant="preview" schoolSlug={schoolSlug} entries={getOutsideCoverage(schoolSlug)} />
    </section>
  );
}
