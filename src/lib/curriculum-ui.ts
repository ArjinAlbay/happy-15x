export type CurriculumBadgeTone =
  | "theory"
  | "workshop"
  | "lab"
  | "review"
  | "quiz"
  | "exam"
  | "optional";

export interface ParsedItemTitle {
  label: string;
  badge: string | null;
  tone: CurriculumBadgeTone | null;
}

const PREFIX_MAP: Record<
  string,
  { badge: string; tone: CurriculumBadgeTone }
> = {
  lecture: { badge: "Theory", tone: "theory" },
  workshop: { badge: "Workshop", tone: "workshop" },
  lab: { badge: "Lab", tone: "lab" },
  review: { badge: "Review", tone: "review" },
  quiz: { badge: "Quiz", tone: "quiz" },
  exam: { badge: "Exam", tone: "exam" },
};

export function parseCurriculumTitle(rawTitle: string): ParsedItemTitle {
  const match = rawTitle.match(/^\[(Lecture|Workshop|Lab|Review|Quiz|Exam)\]\s+(.+)$/i);
  if (match) {
    const key = match[1].toLowerCase();
    const mapped = PREFIX_MAP[key];
    return {
      label: match[2].trim(),
      badge: mapped?.badge ?? match[1],
      tone: mapped?.tone ?? "theory",
    };
  }

  if (rawTitle.startsWith("*")) {
    return {
      label: rawTitle.slice(1).trim(),
      badge: "Opsiyonel",
      tone: "optional",
    };
  }

  return { label: rawTitle, badge: null, tone: null };
}

export function badgeClassName(tone: CurriculumBadgeTone | null): string {
  switch (tone) {
    case "theory":
      return "border-amber-500/70 text-amber-700 dark:border-brand-yellow/75 dark:text-brand-yellow";
    case "workshop":
      return "border-sky-500/60 text-sky-700 dark:border-sky-400/70 dark:text-sky-300";
    case "lab":
      return "border-emerald-500/60 text-emerald-700 dark:border-emerald-400/70 dark:text-emerald-300";
    case "review":
      return "border-violet-500/60 text-violet-700 dark:border-violet-400/70 dark:text-violet-300";
    case "quiz":
    case "exam":
      return "border-rose-500/60 text-rose-700 dark:border-rose-400/70 dark:text-rose-300";
    case "optional":
      return "border-line text-ink-muted";
    default:
      return "border-line text-ink-muted";
  }
}

export function groupItemsByTitle<T extends { groupTitle: string | null }>(
  items: T[],
): Array<{ name: string; items: T[] }> {
  const groups: Array<{ name: string; items: T[] }> = [];
  const indexByName = new Map<string, number>();

  for (const item of items) {
    const name = item.groupTitle?.trim() || "Genel";
    const existingIdx = indexByName.get(name);
    if (existingIdx !== undefined) {
      groups[existingIdx].items.push(item);
    } else {
      indexByName.set(name, groups.length);
      groups.push({ name, items: [item] });
    }
  }
  return groups;
}
