import posthog from "posthog-js";

const projectToken = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const isDraftPreview = (url: unknown) => typeof url === "string" &&
  /\/preview\/?(?:[?#]|$)/.test(url);

// Keep local and preview builds usable before PostHog credentials are configured.
if (projectToken && !isDraftPreview(window.location.href) && !isDraftPreview(document.referrer)) {
  posthog.init(projectToken, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com",
    defaults: "2026-08-30",
    disable_session_recording: true,
    before_send: (event) => {
      if (isDraftPreview(window.location.href) ||
          isDraftPreview(event?.properties?.$current_url) ||
          isDraftPreview(event?.properties?.$referrer)) return null;
      return event;
    },
  });
}
