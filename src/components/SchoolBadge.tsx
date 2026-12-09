import type { SchoolBadgeData } from "@/data/school-colors";

export function SchoolBadge({ initials, primary, accent, ink }: SchoolBadgeData) {
  return <span className="directory-initials" aria-hidden="true"
    style={{ backgroundColor: primary, borderColor: accent, color: ink }}>{initials}</span>;
}
