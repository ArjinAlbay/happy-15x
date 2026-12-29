import { Prisma, ProgressStatus, TrackType } from "@prisma/client";
import { formatDateTR } from "./dates";
import { prisma } from "./prisma";

export const DAY_MS = 24 * 60 * 60 * 1000;
export const REPORT_NUDGE_THRESHOLD_DAYS = 2;

export const GIT_BASE_DURATION_DAYS = 7;
export const GIT_GRACE_EXTENSION_DAYS = 2;

export type PythonModuleDifficulty =
  | "Temel"
  | "Orta"
  | "Orta-Zor"
  | "Zor"
  | "Tekrar"
  | "Sınav";

export interface PythonModulePlan {
  groupTitle: string;
  difficulty: PythonModuleDifficulty;
  days: number;
}

export const PYTHON_MODULE_PLANS: PythonModulePlan[] = [
  { groupTitle: "1. Python Basics", difficulty: "Temel", days: 12 },
  { groupTitle: "2. Loops and Sequences", difficulty: "Orta", days: 10 },
  { groupTitle: "3. Dictionaries and Sets", difficulty: "Orta", days: 5 },
  {
    groupTitle: "4. Modules and Standard Library",
    difficulty: "Orta-Zor",
    days: 8,
  },
  { groupTitle: "5. Error Handling", difficulty: "Orta", days: 5 },
  { groupTitle: "6. Classes and Objects", difficulty: "Zor", days: 10 },
  {
    groupTitle: "7. Object-Oriented Programming (OOP)",
    difficulty: "Zor",
    days: 14,
  },
  { groupTitle: "8. Python Review", difficulty: "Tekrar", days: 3 },
  { groupTitle: "9. Python Certification Exam", difficulty: "Sınav", days: 3 },
];

export const PYTHON_TOTAL_DEFAULT_DAYS = PYTHON_MODULE_PLANS.reduce(
  (sum, m) => sum + m.days,
  0,
); // 70 gün (~10 hafta)

export const DEFAULT_TRACK_DURATION_DAYS: Record<TrackType, number> = {
  [TrackType.GIT_GITHUB]: GIT_BASE_DURATION_DAYS + GIT_GRACE_EXTENSION_DAYS, // 7 + 2 gün ek süre = 9 gün
  [TrackType.PYTHON]: PYTHON_TOTAL_DEFAULT_DAYS, // 70 gün (modül zorluklarına göre)
  [TrackType.COMMUNITY_SCIENCE]: 180, // 6 ay (Kitap — Python ile birlikte uzun süreli)
};

export function getDefaultTrackDurationDays(type: TrackType): number {
  return DEFAULT_TRACK_DURATION_DAYS[type] ?? 30;
}

export function formatDurationLabelTR(
  days: number,
  trackType?: TrackType,
  isCustomDuration = false,
): string {
  if (
    trackType === TrackType.GIT_GITHUB &&
    !isCustomDuration &&
    days === GIT_BASE_DURATION_DAYS + GIT_GRACE_EXTENSION_DAYS
  ) {
    return "7 + 2 gün ek süre";
  }
  if (days === 7) return "1 hafta";
  if (days === 14) return "2 hafta";
  if (days === 30) return "1 ay";
  if (days === 60) return "2 ay";
  if (days === 70) return "70 gün (10 hafta)";
  if (days === 90) return "3 ay";
  if (days === 120) return "4 ay";
  if (days === 180) return "6 ay";
  if (days > 0 && days % 30 === 0) return `${days / 30} ay`;
  if (days > 0 && days % 7 === 0) return `${days / 7} hafta`;
  return `${days} gün`;
}

export interface SerializedModuleDeadline {
  groupTitle: string;
  difficulty: PythonModuleDifficulty;
  days: number;
  deadlineAtIso: string | null;
  deadlineAtLabel: string | null;
  remainingDays: number | null;
  isOverdue: boolean;
  isDueSoon: boolean;
}

export function computePythonModuleDeadlines({
  startedAt,
  totalDurationDays,
  now = new Date(),
}: {
  startedAt: Date | null;
  totalDurationDays: number;
  now?: Date;
}): SerializedModuleDeadline[] {
  const scale =
    totalDurationDays > 0
      ? totalDurationDays / PYTHON_TOTAL_DEFAULT_DAYS
      : 1;
  let cumulativeDays = 0;

  return PYTHON_MODULE_PLANS.map((mod, idx) => {
    const scaledDays =
      idx === PYTHON_MODULE_PLANS.length - 1
        ? Math.max(1, totalDurationDays - cumulativeDays)
        : Math.max(1, Math.round(mod.days * scale));
    cumulativeDays += scaledDays;

    if (!startedAt) {
      return {
        groupTitle: mod.groupTitle,
        difficulty: mod.difficulty,
        days: scaledDays,
        deadlineAtIso: null,
        deadlineAtLabel: null,
        remainingDays: null,
        isOverdue: false,
        isDueSoon: false,
      };
    }

    const deadlineAt = new Date(startedAt.getTime() + cumulativeDays * DAY_MS);
    const msRemaining = deadlineAt.getTime() - now.getTime();
    const remainingDays = Math.ceil(msRemaining / DAY_MS);

    return {
      groupTitle: mod.groupTitle,
      difficulty: mod.difficulty,
      days: scaledDays,
      deadlineAtIso: deadlineAt.toISOString(),
      deadlineAtLabel: formatDateTR(deadlineAt),
      remainingDays,
      isOverdue: msRemaining <= 0,
      isDueSoon: msRemaining > 0 && remainingDays <= 2,
    };
  });
}

export interface TrackScheduleInput {
  id: string;
  type: TrackType;
  title: string;
  order: number;
  items: Array<{ id: string }>;
}

export interface ProgressRowInput {
  itemId: string;
  status: ProgressStatus;
  completedAt: Date | null;
  updatedAt?: Date;
}

export interface ScheduleOverrideInput {
  trackId: string;
  durationDays: number | null;
  startedAt: Date | null;
}

export type TrackScheduleState =
  | "LOCKED"
  | "ACTIVE"
  | "DUE_SOON"
  | "OVERDUE"
  | "COMPLETED";

export type TrackReportLockState =
  | "OPEN"
  | "GRACE_PERIOD"
  | "LAST_DAY_LOCKED"
  | "EXPIRED_LOCKED";

export interface ComputedTrackSchedule {
  trackId: string;
  trackType: TrackType;
  title: string;
  order: number;
  phaseNumber: number;
  isParallelPhase: boolean;
  durationDays: number;
  defaultDurationDays: number;
  durationLabel: string;
  isCustomDuration: boolean;
  isCustomStart: boolean;
  totalItems: number;
  doneItems: number;
  progressPct: number;
  isCompleted: boolean;
  state: TrackScheduleState;
  waitingForTrackTitle: string | null;
  startedAt: Date | null;
  deadlineAt: Date | null;
  completedAt: Date | null;
  remainingDays: number | null;
  overdueDays: number;
  timeProgressPct: number;
  completedOnTime: boolean | null;
  reportLockState: TrackReportLockState;
  reportLockMessage: string | null;
  isInGracePeriod: boolean;
  needsSelfCritique: boolean;
  moduleDeadlines: SerializedModuleDeadline[];
}

export interface SerializedTrackSchedule {
  trackId: string;
  trackType: TrackType;
  title: string;
  order: number;
  phaseNumber: number;
  isParallelPhase: boolean;
  durationDays: number;
  defaultDurationDays: number;
  durationLabel: string;
  isCustomDuration: boolean;
  isCustomStart: boolean;
  totalItems: number;
  doneItems: number;
  progressPct: number;
  isCompleted: boolean;
  state: TrackScheduleState;
  waitingForTrackTitle: string | null;
  startedAtIso: string | null;
  startedAtLabel: string | null;
  deadlineAtIso: string | null;
  deadlineAtLabel: string | null;
  completedAtLabel: string | null;
  remainingDays: number | null;
  overdueDays: number;
  timeProgressPct: number;
  completedOnTime: boolean | null;
  reportLockState: TrackReportLockState;
  reportLockMessage: string | null;
  isInGracePeriod: boolean;
  needsSelfCritique: boolean;
  moduleDeadlines: SerializedModuleDeadline[];
}

export function serializeTrackSchedule(
  item: ComputedTrackSchedule,
): SerializedTrackSchedule {
  return {
    trackId: item.trackId,
    trackType: item.trackType,
    title: item.title,
    order: item.order,
    phaseNumber: item.phaseNumber,
    isParallelPhase: item.isParallelPhase,
    durationDays: item.durationDays,
    defaultDurationDays: item.defaultDurationDays,
    durationLabel: item.durationLabel,
    isCustomDuration: item.isCustomDuration,
    isCustomStart: item.isCustomStart,
    totalItems: item.totalItems,
    doneItems: item.doneItems,
    progressPct: item.progressPct,
    isCompleted: item.isCompleted,
    state: item.state,
    waitingForTrackTitle: item.waitingForTrackTitle,
    startedAtIso: item.startedAt ? item.startedAt.toISOString() : null,
    startedAtLabel: item.startedAt ? formatDateTR(item.startedAt) : null,
    deadlineAtIso: item.deadlineAt ? item.deadlineAt.toISOString() : null,
    deadlineAtLabel: item.deadlineAt ? formatDateTR(item.deadlineAt) : null,
    completedAtLabel: item.completedAt ? formatDateTR(item.completedAt) : null,
    remainingDays: item.remainingDays,
    overdueDays: item.overdueDays,
    timeProgressPct: item.timeProgressPct,
    completedOnTime: item.completedOnTime,
    reportLockState: item.reportLockState,
    reportLockMessage: item.reportLockMessage,
    isInGracePeriod: item.isInGracePeriod,
    needsSelfCritique: item.needsSelfCritique,
    moduleDeadlines: item.moduleDeadlines,
  };
}

export function computeUserTrackTimeline({
  userCreatedAt,
  tracks,
  progress,
  overrides,
  now = new Date(),
}: {
  userCreatedAt: Date;
  tracks: TrackScheduleInput[];
  progress: ProgressRowInput[];
  overrides: ScheduleOverrideInput[];
  now?: Date;
}): ComputedTrackSchedule[] {
  const sortedTracks = [...tracks].sort((a, b) => a.order - b.order);
  const completedByItem = new Map<string, Date>();
  for (const row of progress) {
    if (row.status === ProgressStatus.COMPLETED) {
      completedByItem.set(row.itemId, row.completedAt ?? row.updatedAt ?? now);
    }
  }
  const overrideByTrack = new Map(overrides.map((o) => [o.trackId, o]));

  const results: ComputedTrackSchedule[] = [];

  for (let i = 0; i < sortedTracks.length; i++) {
    const track = sortedTracks[i];
    const defaultDurationDays = getDefaultTrackDurationDays(track.type);
    const override = overrideByTrack.get(track.id);
    const isCustomDuration =
      override?.durationDays != null && override.durationDays > 0;
    const durationDays = isCustomDuration
      ? override!.durationDays!
      : defaultDurationDays;

    const totalItems = track.items.length;
    let doneItems = 0;
    let latestCompletedAt: Date | null = null;

    for (const item of track.items) {
      const doneDate = completedByItem.get(item.id);
      if (doneDate) {
        doneItems++;
        if (!latestCompletedAt || doneDate > latestCompletedAt) {
          latestCompletedAt = doneDate;
        }
      }
    }

    const progressPct =
      totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;
    const isCompleted = totalItems > 0 && doneItems >= totalItems;
    const completedAt = isCompleted ? (latestCompletedAt ?? now) : null;

    // Aşama 1: Git & GitHub -> Tamamlanınca Python ve Computer Science (Kitap) BİRLİKTE başlar
    const gitTrackResult = results.find(
      (r) => r.trackType === TrackType.GIT_GITHUB,
    );
    const isParallelPhase =
      track.type === TrackType.PYTHON ||
      track.type === TrackType.COMMUNITY_SCIENCE;
    const phaseNumber = track.type === TrackType.GIT_GITHUB ? 1 : 2;

    let startedAt: Date | null = null;
    let waitingForTrackTitle: string | null = null;

    if (override?.startedAt) {
      startedAt = override.startedAt;
    } else if (i === 0 || track.type === TrackType.GIT_GITHUB) {
      startedAt = userCreatedAt;
    } else if (isParallelPhase && gitTrackResult) {
      if (gitTrackResult.isCompleted && gitTrackResult.completedAt) {
        startedAt = gitTrackResult.completedAt;
      } else {
        startedAt = null;
        waitingForTrackTitle = gitTrackResult.title;
      }
    } else {
      const prev = results[i - 1];
      if (prev.isCompleted && prev.completedAt) {
        startedAt = prev.completedAt;
      } else {
        startedAt = null;
        waitingForTrackTitle = prev.title;
      }
    }

    const moduleDeadlines =
      track.type === TrackType.PYTHON
        ? computePythonModuleDeadlines({
            startedAt,
            totalDurationDays: durationDays,
            now,
          })
        : [];

    if (!startedAt) {
      results.push({
        trackId: track.id,
        trackType: track.type,
        title: track.title,
        order: track.order,
        phaseNumber,
        isParallelPhase,
        durationDays,
        defaultDurationDays,
        durationLabel: formatDurationLabelTR(
          durationDays,
          track.type,
          isCustomDuration,
        ),
        isCustomDuration,
        isCustomStart: false,
        totalItems,
        doneItems,
        progressPct,
        isCompleted,
        state: isCompleted ? "COMPLETED" : "LOCKED",
        waitingForTrackTitle,
        startedAt: null,
        deadlineAt: null,
        completedAt,
        remainingDays: null,
        overdueDays: 0,
        timeProgressPct: 0,
        completedOnTime: isCompleted ? true : null,
        reportLockState: "OPEN",
        reportLockMessage: null,
        isInGracePeriod: false,
        needsSelfCritique: false,
        moduleDeadlines,
      });
      continue;
    }

    const deadlineAt = new Date(startedAt.getTime() + durationDays * DAY_MS);
    const msRemaining = deadlineAt.getTime() - now.getTime();
    const remainingDays = Math.ceil(msRemaining / DAY_MS);
    const overdueDays =
      msRemaining <= 0
        ? Math.max(1, Math.ceil(Math.abs(msRemaining) / DAY_MS))
        : 0;
    const timeProgressPct = Math.max(
      0,
      Math.min(
        100,
        Math.round(
          ((now.getTime() - startedAt.getTime()) / (durationDays * DAY_MS)) *
            100,
        ),
      ),
    );
    const dueSoonThreshold = Math.max(2, Math.ceil(durationDays * 0.15));

    // Git & GitHub ek süre (son 2 gün)
    const elapsedMs = now.getTime() - startedAt.getTime();
    const isGitGraceWindow =
      !isCompleted &&
      track.type === TrackType.GIT_GITHUB &&
      !isCustomDuration &&
      elapsedMs >= GIT_BASE_DURATION_DAYS * DAY_MS &&
      msRemaining > 0;

    // Rapor gönderme kilidi:
    // 1. Süre tamamen dolduysa (EXPIRED_LOCKED) -> rapor gönderilemez + "Özeleştirini Yaz" mektubu açılır
    // 2. Dersin son günü (son 24 saat, GitHub'ın 2 günlük ek süresi hariç tüm parkurlarda) -> LAST_DAY_LOCKED
    //    Not: GitHub için 7+2=9 günün tamamı 2 günlük ek süre olarak tanınır, 2 gün bitince tamamen kapanır.
    let reportLockState: TrackReportLockState = "OPEN";
    let reportLockMessage: string | null = null;

    if (!isCompleted) {
      if (msRemaining <= 0) {
        reportLockState = "EXPIRED_LOCKED";
        reportLockMessage =
          track.type === TrackType.GIT_GITHUB
            ? "Git & GitHub 2 günlük ek süresi dolduğu için rapor gönderimi kapatıldı. Devam etmek için 'Özeleştirini Yaz' mektubunu doldurmalısın."
            : `${track.title} eğitiminin süresi dolduğu için rapor gönderimi kapatıldı. Lütfen 'Özeleştirini Yaz' mektubunu doldur.`;
      } else if (isGitGraceWindow) {
        reportLockState = "GRACE_PERIOD";
        reportLockMessage = `Git & GitHub için 2 günlük ek süre işliyor (${formatDateTR(deadlineAt)} tarihinde rapor gönderimi tamamen kapanacak).`;
      } else if (durationDays >= 2 && msRemaining <= DAY_MS) {
        reportLockState = "LAST_DAY_LOCKED";
        reportLockMessage = `${track.title} dersinin son günü (son 24 saat) olduğu için rapor gönderimi kapalıdır.`;
      }
    }

    let state: TrackScheduleState;
    if (isCompleted) {
      state = "COMPLETED";
    } else if (overdueDays > 0) {
      state = "OVERDUE";
    } else if (isGitGraceWindow || remainingDays <= dueSoonThreshold) {
      state = "DUE_SOON";
    } else {
      state = "ACTIVE";
    }

    const completedOnTime =
      isCompleted && completedAt
        ? completedAt.getTime() <= deadlineAt.getTime()
        : null;

    results.push({
      trackId: track.id,
      trackType: track.type,
      title: track.title,
      order: track.order,
      phaseNumber,
      isParallelPhase,
      durationDays,
      defaultDurationDays,
      durationLabel: formatDurationLabelTR(
        durationDays,
        track.type,
        isCustomDuration,
      ),
      isCustomDuration,
      isCustomStart: override?.startedAt != null,
      totalItems,
      doneItems,
      progressPct,
      isCompleted,
      state,
      waitingForTrackTitle: null,
      startedAt,
      deadlineAt,
      completedAt,
      remainingDays,
      overdueDays,
      timeProgressPct,
      completedOnTime,
      reportLockState,
      reportLockMessage,
      isInGracePeriod: isGitGraceWindow,
      needsSelfCritique: !isCompleted && overdueDays > 0,
      moduleDeadlines,
    });
  }

  return results;
}

export function isTrackReportBlocked(
  lockState: TrackReportLockState,
): boolean {
  return lockState === "EXPIRED_LOCKED" || lockState === "LAST_DAY_LOCKED";
}

export type NudgeSeverity = "WARNING" | "URGENT" | "CRITICAL";

export interface ReportNudgePayload {
  shouldNudge: boolean;
  daysSinceReport: number;
  hasNeverReported: boolean;
  severity: NudgeSeverity;
  hpPercent: number;
  activeTrackTitle: string | null;
  activeTrackDeadlineLabel: string | null;
  activeTrackRemainingDays: number | null;
  activeTrackOverdueDays: number;
}

export function computeReportNudgeStatus({
  lastReportAt,
  userCreatedAt,
  timeline,
  now = new Date(),
}: {
  lastReportAt: Date | null;
  userCreatedAt: Date;
  timeline: ComputedTrackSchedule[];
  now?: Date;
}): ReportNudgePayload {
  const referenceDate = lastReportAt ?? userCreatedAt;
  const diffMs = Math.max(0, now.getTime() - referenceDate.getTime());
  const daysSinceReport = Math.floor(diffMs / DAY_MS);
  const hasNeverReported = lastReportAt === null;

  const activeTrack =
    timeline.find(
      (t) =>
        t.state === "OVERDUE" ||
        t.state === "DUE_SOON" ||
        t.state === "ACTIVE",
    ) ?? null;

  const isTrackOverdue = activeTrack?.state === "OVERDUE";
  const allCompleted =
    timeline.length > 0 && timeline.every((t) => t.isCompleted);

  const shouldNudge =
    !allCompleted &&
    (daysSinceReport >= REPORT_NUDGE_THRESHOLD_DAYS || isTrackOverdue);

  let severity: NudgeSeverity = "WARNING";
  let hpPercent = 55;

  if (daysSinceReport >= 7 || (activeTrack?.overdueDays ?? 0) >= 3) {
    severity = "CRITICAL";
    hpPercent = 10;
  } else if (daysSinceReport >= 4 || isTrackOverdue) {
    severity = "URGENT";
    hpPercent = 28;
  } else if (daysSinceReport >= 3) {
    severity = "WARNING";
    hpPercent = 42;
  }

  return {
    shouldNudge,
    daysSinceReport,
    hasNeverReported,
    severity,
    hpPercent,
    activeTrackTitle: activeTrack?.title ?? null,
    activeTrackDeadlineLabel: activeTrack?.deadlineAt
      ? formatDateTR(activeTrack.deadlineAt)
      : null,
    activeTrackRemainingDays: activeTrack?.remainingDays ?? null,
    activeTrackOverdueDays: activeTrack?.overdueDays ?? 0,
  };
}

function isMissingScheduleTableError(err: unknown): boolean {
  if (
    err instanceof Prisma.PrismaClientKnownRequestError &&
    (err.code === "P2021" || err.code === "P2022")
  ) {
    return true;
  }
  const msg = err instanceof Error ? err.message : "";
  return msg.includes("UserTrackSchedule");
}

export async function safeLoadUserTrackSchedules(
  userId: string,
): Promise<ScheduleOverrideInput[]> {
  try {
    return await prisma.userTrackSchedule.findMany({
      where: { userId },
      select: { trackId: true, durationDays: true, startedAt: true },
    });
  } catch (err) {
    if (isMissingScheduleTableError(err)) {
      return [];
    }
    throw err;
  }
}

export async function safeLoadAllTrackSchedules(): Promise<
  Array<ScheduleOverrideInput & { userId: string }>
> {
  try {
    return await prisma.userTrackSchedule.findMany({
      select: {
        userId: true,
        trackId: true,
        durationDays: true,
        startedAt: true,
      },
    });
  } catch (err) {
    if (isMissingScheduleTableError(err)) {
      return [];
    }
    throw err;
  }
}
