import { Prisma, ProgressStatus, TrackType } from "@prisma/client";
import { formatDateTR } from "./dates";
import { prisma } from "./prisma";

export const DAY_MS = 24 * 60 * 60 * 1000;
export const REPORT_NUDGE_THRESHOLD_DAYS = 2;

export const DEFAULT_TRACK_DURATION_DAYS: Record<TrackType, number> = {
  [TrackType.GIT_GITHUB]: 7, // 1 hafta
  [TrackType.PYTHON]: 30, // 1 ay
  [TrackType.COMMUNITY_SCIENCE]: 120, // 4 ay (Kitap)
};

export function getDefaultTrackDurationDays(type: TrackType): number {
  return DEFAULT_TRACK_DURATION_DAYS[type] ?? 30;
}

export function formatDurationLabelTR(days: number): string {
  if (days === 7) return "1 hafta";
  if (days === 14) return "2 hafta";
  if (days === 30) return "1 ay";
  if (days === 60) return "2 ay";
  if (days === 90) return "3 ay";
  if (days === 120) return "4 ay";
  if (days > 0 && days % 30 === 0) return `${days / 30} ay`;
  if (days > 0 && days % 7 === 0) return `${days / 7} hafta`;
  return `${days} gün`;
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

export interface ComputedTrackSchedule {
  trackId: string;
  trackType: TrackType;
  title: string;
  order: number;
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
}

export interface SerializedTrackSchedule {
  trackId: string;
  trackType: TrackType;
  title: string;
  order: number;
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
}

export function serializeTrackSchedule(
  item: ComputedTrackSchedule,
): SerializedTrackSchedule {
  return {
    trackId: item.trackId,
    trackType: item.trackType,
    title: item.title,
    order: item.order,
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
    const durationDays =
      override?.durationDays && override.durationDays > 0
        ? override.durationDays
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

    let startedAt: Date | null = null;
    let waitingForTrackTitle: string | null = null;

    if (i === 0) {
      startedAt = override?.startedAt ?? userCreatedAt;
    } else {
      const prev = results[i - 1];
      if (override?.startedAt) {
        startedAt = override.startedAt;
      } else if (prev.isCompleted && prev.completedAt) {
        startedAt = prev.completedAt;
      } else {
        startedAt = null;
        waitingForTrackTitle = prev.title;
      }
    }

    if (!startedAt) {
      results.push({
        trackId: track.id,
        trackType: track.type,
        title: track.title,
        order: track.order,
        durationDays,
        defaultDurationDays,
        durationLabel: formatDurationLabelTR(durationDays),
        isCustomDuration: override?.durationDays != null,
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
      });
      continue;
    }

    const deadlineAt = new Date(startedAt.getTime() + durationDays * DAY_MS);
    const msRemaining = deadlineAt.getTime() - now.getTime();
    const remainingDays = Math.ceil(msRemaining / DAY_MS);
    const overdueDays =
      msRemaining < 0 ? Math.max(1, Math.ceil(Math.abs(msRemaining) / DAY_MS)) : 0;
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
    const dueSoonThreshold = Math.max(2, Math.ceil(durationDays * 0.2));

    let state: TrackScheduleState;
    if (isCompleted) {
      state = "COMPLETED";
    } else if (overdueDays > 0) {
      state = "OVERDUE";
    } else if (remainingDays <= dueSoonThreshold) {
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
      durationDays,
      defaultDurationDays,
      durationLabel: formatDurationLabelTR(durationDays),
      isCustomDuration: override?.durationDays != null,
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
    });
  }

  return results;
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
      select: { userId: true, trackId: true, durationDays: true, startedAt: true },
    });
  } catch (err) {
    if (isMissingScheduleTableError(err)) {
      return [];
    }
    throw err;
  }
}
