export function luminance(hex: string) {
  const channels = hex.slice(1).match(/../g)!.map((part) => {
    const value = parseInt(part, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

export function schoolTextColor(primary: string) {
  if (!/^#[\da-f]{6}$/i.test(primary)) return "#111111";
  // The alternating wash row is the darker of the two standings backgrounds.
  const background = luminance("#f5f2ef");
  let color = primary;
  while ((background + 0.05) / (luminance(color) + 0.05) < 4.5) {
    color = "#" + color.slice(1).match(/../g)!.map((channel) =>
      Math.floor(parseInt(channel, 16) * 0.9).toString(16).padStart(2, "0")).join("");
  }
  return color;
}

export type SchoolBadgeData = { initials: string; primary: string; accent: string; ink: string };

export function getSchoolBadge(school: import("@/domain/models").School): SchoolBadgeData {
  const { primary, gold: accent, ink } = school.colors;
  const fill = luminance(primary);
  const text = luminance(ink);
  const contrast = (Math.max(fill, text) + 0.05) / (Math.min(fill, text) + 0.05);
  const initials = (school.shortName.match(/[\p{L}\p{N}]+/gu) ?? [school.slug])
    .slice(0, 4).map((word) => word[0]).join("").toUpperCase();
  return { initials, primary, accent, ink: contrast >= 4.5 ? ink : fill > 0.179 ? "#000000" : "#ffffff" };
}
