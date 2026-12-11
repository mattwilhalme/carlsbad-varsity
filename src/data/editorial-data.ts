import type { EditorialStory, SchoolSlug } from "@/domain/models";
import type { PublicContentBundleV1 } from "@/data/article-contract";
import publicContent from "@/data/generated/public-content.v1.json";
import { publicArticleToStory } from "@/data/public-article-mapper";

const publicContentSnapshot = publicContent as unknown as PublicContentBundleV1;
const cmsStories: EditorialStory[] = publicContentSnapshot.articles.articles.map(publicArticleToStory);

export const publishedStories = [...cmsStories].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

const cmsById = new Map(cmsStories.map((story) => [story.id?.replace(/^cms:/, ""), story]));
const configuredStories = publicContentSnapshot.homepage.homepage?.stories.flatMap((entry): EditorialStory[] => {
  const story = cmsById.get(entry.articleId);
  if (!story) return [];
  return [{
    ...story,
    headline: entry.headline,
    dek: entry.summary,
    homepageRole: entry.role,
    kicker: entry.kicker || undefined,
    image: entry.thumbnail
      ? {
          src: entry.thumbnail.url,
          alt: entry.thumbnail.alt,
          credit: entry.thumbnail.credit || entry.thumbnail.caption || "",
          caption: entry.thumbnail.caption,
          width: entry.thumbnail.width,
          height: entry.thumbnail.height,
        }
      : story.image,
    readDowns: entry.readDowns.map((item) => ({ label: item.headline, href: `/articles/${item.slug}/` })),
  }];
}) ?? [];

// Publication and Homepage placement are independent. A published article remains
// available at its permanent URL but appears here only through Homepage placement.
export const homepageStories = configuredStories;
export const leadStory = homepageStories.find((story) => story.homepageRole === "lead") ?? homepageStories[0];
export const secondaryStories = leadStory
  ? homepageStories.filter((story) => story.slug !== leadStory.slug)
  : [];

function coverageTimestamp(entry: { publishedAt?: string; updatedAt?: string }) {
  const published = Date.parse(entry.publishedAt ?? "");
  const updated = Date.parse(entry.updatedAt ?? "");
  return Math.max(Number.isFinite(published) ? published : -Infinity, Number.isFinite(updated) ? updated : -Infinity);
}

const outsideCoverage = [...(publicContentSnapshot.articles.outsideCoverage ?? [])]
  .sort((a, b) => coverageTimestamp(b) - coverageTimestamp(a));

export function getOutsideCoverage(schoolSlug?: SchoolSlug) {
  return outsideCoverage
    .filter((entry) => !schoolSlug || entry.schoolSlugs.includes(schoolSlug))
    .map((entry) => ({ ...entry, approvalStatus: "approved" as const }));
}

export function getEditorialStory(slug: string) { return publishedStories.find((story) => story.slug === slug); }
export function getSchoolStories(schoolSlug: SchoolSlug) {
  return publishedStories.filter((story) => !story.schoolSlugs?.length || story.schoolSlugs.includes(schoolSlug));
}
export function articlePath(story: EditorialStory) { return `/articles/${story.slug}/`; }
