"use client";

import Link from "next/link";
import posthog from "posthog-js";
import type { ComponentProps } from "react";

type SchoolArticleLinkProps = ComponentProps<typeof Link> & {
  schoolSlug: string;
  articleSlug: string;
  placement: "school_news_lead" | "school_news_stack";
  linkType: "headline" | "image";
};

export function SchoolArticleLink({
  schoolSlug,
  articleSlug,
  placement,
  linkType,
  ...props
}: SchoolArticleLinkProps) {
  function captureClick() {
    if (!process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN) return;
    posthog.capture("article_clicked", {
      school_slug: schoolSlug,
      article_slug: articleSlug,
      placement,
      link_type: linkType,
    });
  }

  return <Link {...props} onClick={captureClick} onAuxClick={(event) => {
    if (event.button === 1) captureClick();
  }} />;
}
