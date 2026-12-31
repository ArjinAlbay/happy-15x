"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Code2,
  ExternalLink,
  FilePlus2,
  GitBranch,
  Lock,
} from "lucide-react";
import {
  badgeClassName,
  groupItemsByTitle,
  parseCurriculumTitle,
} from "@/lib/curriculum-ui";
import {
  isTrackReportBlocked,
  type PythonModuleDifficulty,
  type SerializedModuleDeadline,
  type SerializedTrackSchedule,
} from "@/lib/schedule";

function difficultyBadgeClass(diff: PythonModuleDifficulty): string {
  switch (diff) {
    case "Temel":
      return "border-emerald-500/50 text-emerald-700 dark:text-emerald-300";
    case "Orta":
      return "border-sky-500/50 text-sky-700 dark:text-sky-300";
    case "Orta-Zor":
      return "border-amber-500/60 text-amber-700 dark:text-brand-yellow";
    case "Zor":
      return "border-rose-500/60 text-rose-700 dark:text-rose-300";
    case "Tekrar":
      return "border-violet-500/50 text-violet-700 dark:text-violet-300";
    case "Sınav":
      return "border-rose-500/70 text-rose-700 dark:text-rose-300";
  }
}

interface TrackItemView {
  id: string;
  groupTitle: string | null;
  title: string;
  resourceUrl: string | null;
  targetWeek: number | null;
  status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
}

interface TrackView {
  id: string;
  title: string;
  description: string | null;
  schedule: SerializedTrackSchedule | null;
  items: TrackItemView[];
}

interface RevisionReportView {
  id: string;
  title: string;
  adminNote: string | null;
  completedItemIds: string[];
}

function StatusRing({
  completed,
  total,
}: {
  completed: number;
  total: number;
}) {
  if (total > 0 && completed === total) {
    return (
      <span className="w-4 h-4 rounded-full bg-status-ok text-white inline-flex items-center justify-center shrink-0">
        <Check className="w-2.5 h-2.5 stroke-[3]" />
      </span>
    );
  }
  if (completed > 0) {
    return (
      <span className="w-4 h-4 rounded-full border-2 border-brand-primary bg-brand-primary/25 shrink-0" />
    );
  }
  return (
    <span className="w-4 h-4 rounded-full border border-ink-muted/60 shrink-0" />
  );
}

function TrackScheduleBadge({
  schedule,
}: {
  schedule: SerializedTrackSchedule;
}) {
  if (schedule.state === "COMPLETED") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-status-ok/10 border border-status-ok/30 text-status-ok">
        <Check className="w-3 h-3" />
        <span>Tamamlandı ({schedule.completedAtLabel})</span>
      </span>
    );
  }

  if (schedule.state === "LOCKED") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-canvas border border-line text-ink-muted">
        <Lock className="w-3 h-3" />
        <span>Sırası bekleniyor · {schedule.durationLabel}</span>
      </span>
    );
  }

  if (schedule.state === "OVERDUE") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-status-alert/15 border border-status-alert/35 text-status-alert">
        <AlertTriangle className="w-3 h-3" />
        <span>Süre {schedule.overdueDays} gün aşıldı · Rapor kapalı</span>
      </span>
    );
  }

  if (schedule.reportLockState === "LAST_DAY_LOCKED") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-status-wait/15 border border-status-wait/40 text-ink">
        <Lock className="w-3 h-3 text-status-wait" />
        <span>Son gün · Rapor kapalı ({schedule.deadlineAtLabel})</span>
      </span>
    );
  }

  if (schedule.reportLockState === "GRACE_PERIOD") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-brand-primary/20 border border-brand-primary/50 text-ink">
        <CalendarClock className="w-3 h-3" />
        <span>
          Ek süre · Son {Math.max(0, schedule.remainingDays ?? 0)} gün (
          {schedule.deadlineAtLabel})
        </span>
      </span>
    );
  }

  if (schedule.state === "DUE_SOON") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-brand-primary/20 border border-brand-primary/50 text-ink">
        <CalendarClock className="w-3 h-3" />
        <span>
          Son {Math.max(0, schedule.remainingDays ?? 0)} gün · Bitiş{" "}
          {schedule.deadlineAtLabel}
        </span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-canvas border border-line text-ink">
      <CalendarClock className="w-3 h-3 text-ink-muted" />
      <span>
        {Math.max(0, schedule.remainingDays ?? 0)} gün kaldı · Bitiş{" "}
        {schedule.deadlineAtLabel}
      </span>
    </span>
  );
}

export function LearningChecklist({
  tracks,
  revisionReports = [],
  hasRevisionLock = false,
}: {
  tracks: TrackView[];
  revisionReports?: RevisionReportView[];
  hasRevisionLock?: boolean;
}) {
  const router = useRouter();
  const [statuses, setStatuses] = useState<
    Record<string, "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED">
  >(() => {
    const map: Record<string, "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED"> = {};
    for (const track of tracks) {
      for (const item of track.items) {
        map[item.id] = item.status;
      }
    }
    return map;
  });
  const [busyId, setBusyId] = useState<string | null>(null);

  const revisionByItemId = new Map<string, RevisionReportView>();
  for (const report of revisionReports) {
    for (const itemId of report.completedItemIds) {
      if (!revisionByItemId.has(itemId)) {
        revisionByItemId.set(itemId, report);
      }
    }
  }

  const defaultOpenTrackIndex = Math.max(
    0,
    tracks.findIndex(
      (t) =>
        t.schedule?.state === "OVERDUE" ||
        t.schedule?.state === "DUE_SOON" ||
        t.schedule?.state === "ACTIVE",
    ),
  );

  async function toggleInProgress(
    itemId: string,
    nextStatus: "NOT_STARTED" | "IN_PROGRESS",
  ) {
    const prev = statuses[itemId];
    setStatuses((cur) => ({ ...cur, [itemId]: nextStatus }));
    setBusyId(itemId);

    try {
      const res = await fetch("/api/learning/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId, status: nextStatus }),
      });
      if (!res.ok) {
        setStatuses((cur) => ({ ...cur, [itemId]: prev }));
      } else {
        router.refresh();
      }
    } catch {
      setStatuses((cur) => ({ ...cur, [itemId]: prev }));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      {revisionReports.length > 0 && (
        <section className="rounded-xl border border-status-alert/40 bg-status-alert/5 px-4 py-4 space-y-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-status-alert shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-status-alert">
                Tekrar Yazılması İstenen Raporların Var ({revisionReports.length})
              </h2>
              <p className="text-xs sm:text-sm text-ink-muted">
                Diğer adımlara geçmek için önce bu raporları düzenleyip tekrar göndermen gerekiyor.
              </p>
            </div>
          </div>

          <ul className="space-y-2">
            {revisionReports.map((report) => (
              <li
                key={report.id}
                className="rounded-lg bg-panel border border-status-alert/30 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-sm font-medium text-ink truncate">
                    {report.title}
                  </div>
                  {report.adminNote && (
                    <p className="text-xs text-status-alert">
                      Mentor notu: {report.adminNote}
                    </p>
                  )}
                </div>
                <Link
                  href={`/reports?edit=${encodeURIComponent(report.id)}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg border border-status-alert/40 bg-status-alert/10 hover:bg-status-alert/20 text-status-alert transition-colors shrink-0"
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                  <span>Raporu Düzenle</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Sıralı Takvim Yol Haritası */}
      {tracks.some((t) => t.schedule) && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {tracks.map((track) => {
            const s = track.schedule;
            if (!s) return null;
            const isLocked = s.state === "LOCKED";
            const isOverdue = s.state === "OVERDUE";
            const isCompleted = s.state === "COMPLETED";

            return (
              <div
                key={track.id}
                className={`rounded-xl border px-4 py-3 space-y-1.5 ${
                  isOverdue
                    ? "bg-status-alert/5 border-status-alert/40"
                    : isCompleted
                      ? "bg-status-ok/5 border-status-ok/30"
                      : isLocked
                        ? "bg-panel/60 border-line opacity-80"
                        : "bg-panel border-brand-primary/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink truncate">
                    {s.phaseNumber}. Aşama
                    {s.isParallelPhase ? " (Paralel)" : ""} · {track.title}
                  </span>
                  <span className="text-[11px] font-mono text-ink-muted shrink-0">
                    {s.durationLabel}
                  </span>
                </div>
                <div className="text-xs text-ink-muted">
                  {isCompleted ? (
                    <span className="text-status-ok font-medium">
                      Tamamlandı ({s.completedAtLabel})
                    </span>
                  ) : isLocked ? (
                    <span>
                      {s.waitingForTrackTitle
                        ? `${s.waitingForTrackTitle} bitince aktif olur`
                        : "Önceki aşama bitince aktif olur"}
                    </span>
                  ) : isOverdue ? (
                    <span className="text-status-alert font-semibold">
                      Süre {s.overdueDays} gün aşıldı · Rapor kapalı (
                      {s.deadlineAtLabel})
                    </span>
                  ) : s.reportLockState === "LAST_DAY_LOCKED" ? (
                    <span className="text-status-wait font-semibold">
                      Son gün · Rapor gönderimi kapalı ({s.deadlineAtLabel})
                    </span>
                  ) : s.reportLockState === "GRACE_PERIOD" ? (
                    <span>
                      <strong className="text-ink">
                        Ek süre: {Math.max(0, s.remainingDays ?? 0)} gün kaldı
                      </strong>{" "}
                      (Bitiş: {s.deadlineAtLabel})
                    </span>
                  ) : (
                    <span>
                      <strong className="text-ink">
                        {Math.max(0, s.remainingDays ?? 0)} gün kaldı
                      </strong>{" "}
                      ({s.startedAtLabel} → {s.deadlineAtLabel})
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="rounded-xl bg-panel border border-line px-4 py-3 text-xs text-ink-muted flex flex-wrap items-center justify-between gap-2">
        <span>
          Bir konuyu <strong className="text-ink">Tamamlandı</strong> yapmak için daireye veya{" "}
          <strong className="text-ink">Rapor Yaz</strong> butonuna tıkla;{" "}
          <strong className="text-ink">Raporlarım</strong> sayfası konu seçili olarak açılır ve raporunu kaydettiğinde konu otomatik tamamlanır.
        </span>
        <Link
          href="/reports"
          className="text-ink font-medium underline underline-offset-4 shrink-0"
        >
          Tüm raporlarım
        </Link>
      </div>

      {tracks.map((track, trackIdx) => {
        const groups = groupItemsByTitle(track.items);
        const trackDone = track.items.filter(
          (i) => statuses[i.id] === "COMPLETED",
        ).length;
        const isPython = track.title.toLowerCase().includes("python");
        const isGit = track.title.toLowerCase().includes("git");
        const schedule = track.schedule;
        const reportBlocked = schedule
          ? isTrackReportBlocked(schedule.reportLockState)
          : false;
        const moduleDeadlineByGroup = new Map<string, SerializedModuleDeadline>(
          (schedule?.moduleDeadlines ?? []).map((m) => [m.groupTitle, m]),
        );
        const trackHasRevision = track.items.some((i) =>
          revisionByItemId.has(i.id),
        );

        return (
          <details
            key={track.id}
            open={trackIdx === defaultOpenTrackIndex || trackHasRevision}
            className="group/track bg-panel border border-line rounded-xl overflow-hidden"
          >
            <summary className="cursor-pointer list-none px-5 py-4 flex flex-wrap items-center justify-between gap-3 hover:bg-canvas/60 transition-colors select-none">
              <div className="flex items-center gap-3 min-w-0">
                <StatusRing completed={trackDone} total={track.items.length} />
                {isGit ? (
                  <GitBranch className="w-5 h-5 text-ink shrink-0" />
                ) : isPython ? (
                  <Code2 className="w-5 h-5 text-ink shrink-0" />
                ) : (
                  <BookOpen className="w-5 h-5 text-ink shrink-0" />
                )}
                <div className="min-w-0">
                  <h2 className="font-display text-base sm:text-lg font-semibold text-ink truncate">
                    {track.title}
                  </h2>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {schedule && <TrackScheduleBadge schedule={schedule} />}
                <span className="text-xs sm:text-sm text-ink-muted font-mono">
                  {trackDone} / {track.items.length} tamamlandı
                </span>
                <ChevronDown className="w-4 h-4 text-ink-muted transition-transform group-open/track:rotate-180" />
              </div>
            </summary>

            {schedule?.state === "LOCKED" && (
              <div className="px-5 py-3 bg-canvas/70 border-t border-line flex items-center gap-2.5 text-xs text-ink-muted">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Bu eğitimin <strong className="text-ink">{schedule.durationLabel}</strong> süresi,{" "}
                  <strong className="text-ink">
                    {schedule.waitingForTrackTitle ?? "önceki eğitim"}
                  </strong>{" "}
                  tamamlandığında otomatik olarak başlar. İstersen içerikleri önceden inceleyebilirsin.
                </span>
              </div>
            )}

            {schedule?.reportLockMessage && (
              <div
                className={`px-5 py-3 border-t flex items-center gap-2.5 text-xs ${
                  schedule.reportLockState === "GRACE_PERIOD"
                    ? "bg-brand-primary/10 border-brand-primary/35 text-ink"
                    : schedule.reportLockState === "LAST_DAY_LOCKED"
                      ? "bg-status-wait/10 border-status-wait/35 text-ink"
                      : "bg-status-alert/10 border-status-alert/35 text-status-alert"
                }`}
              >
                {reportBlocked ? (
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{schedule.reportLockMessage}</span>
              </div>
            )}

            <div className="border-t border-line divide-y divide-line/60">
              {groups.length === 0 ? (
                <div className="px-6 py-5 text-sm text-ink-muted">
                  Bu parkurda henüz tanımlı adım yok.
                </div>
              ) : (
                groups.map((grp, grpIdx) => {
                  const grpDone = grp.items.filter(
                    (i) => statuses[i.id] === "COMPLETED",
                  ).length;
                  const grpComplete =
                    grp.items.length > 0 && grpDone === grp.items.length;
                  const modMeta = moduleDeadlineByGroup.get(grp.name);
                  const grpHasRevision = grp.items.some((i) =>
                    revisionByItemId.has(i.id),
                  );

                  return (
                    <details
                      key={grp.name}
                      open={
                        (trackIdx === defaultOpenTrackIndex && grpIdx === 0) ||
                        grpHasRevision
                      }
                      className="group/mod"
                    >
                      <summary className="cursor-pointer list-none px-5 py-3.5 flex flex-wrap items-center justify-between gap-2.5 hover:bg-canvas/50 transition-colors select-none">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ChevronRight className="w-4 h-4 text-ink-muted shrink-0 transition-transform group-open/mod:rotate-90" />
                          <StatusRing
                            completed={grpDone}
                            total={grp.items.length}
                          />
                          <span className="text-sm sm:text-[15px] font-medium text-ink truncate">
                            {grp.name}
                          </span>
                          {modMeta && (
                            <span
                              className={`text-[10px] leading-none px-1.5 py-0.5 rounded border font-medium shrink-0 ${difficultyBadgeClass(modMeta.difficulty)}`}
                            >
                              {modMeta.difficulty} · {modMeta.days}g
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          {modMeta?.deadlineAtLabel && !grpComplete && (
                            <span
                              className={`text-[11px] font-mono ${
                                modMeta.isOverdue
                                  ? "text-status-alert font-semibold"
                                  : modMeta.isDueSoon
                                    ? "text-status-wait font-medium"
                                    : "text-ink-muted"
                              }`}
                            >
                              Hedef: {modMeta.deadlineAtLabel}
                            </span>
                          )}
                          <span className="text-xs font-mono text-ink-muted shrink-0">
                            {grpDone} / {grp.items.length} adım
                          </span>
                        </div>
                      </summary>

                      <div className="pl-7 pr-4 pb-3">
                        <ul className="border-l border-line pl-4 space-y-0.5">
                          {grp.items.map((item) => {
                            const status = statuses[item.id] ?? "NOT_STARTED";
                            const isBusy = busyId === item.id;
                            const parsed = parseCurriculumTitle(item.title);
                            const reportHref = `/reports?item=${encodeURIComponent(item.id)}`;
                            const revisionReport = revisionByItemId.get(item.id);
                            const isRevision = Boolean(revisionReport);
                            const isLockedByRevision =
                              hasRevisionLock &&
                              !isRevision &&
                              status !== "COMPLETED";
                            const isCircleLocked =
                              status !== "COMPLETED" &&
                              (reportBlocked || isLockedByRevision);

                            return (
                              <li
                                key={item.id}
                                className={`group/row rounded-lg px-3 py-2 flex items-center justify-between gap-3 transition-colors ${
                                  isRevision
                                    ? "border border-status-alert/40 bg-status-alert/5 hover:bg-status-alert/10"
                                    : "hover:bg-canvas"
                                }`}
                              >
                                <div className="flex items-start gap-2.5 min-w-0">
                                  {isRevision && revisionReport ? (
                                    <Link
                                      href={`/reports?edit=${encodeURIComponent(revisionReport.id)}`}
                                      title="Tekrar yazılması istenen raporu düzenle"
                                      aria-label={`${parsed.label} için raporu tekrar yaz`}
                                      className="w-4 h-4 rounded-full inline-flex items-center justify-center border border-status-alert bg-status-alert/10 text-status-alert shrink-0"
                                    >
                                      <AlertTriangle className="w-2.5 h-2.5" />
                                    </Link>
                                  ) : isCircleLocked ? (
                                    <span
                                      title={
                                        isLockedByRevision
                                          ? "Önce tekrar yazılması istenen raporu düzenleyip gönder"
                                          : "Rapor gönderimi şu an kapalı"
                                      }
                                      className="w-4 h-4 rounded-full inline-flex items-center justify-center border border-line bg-canvas text-ink-muted shrink-0"
                                    >
                                      <Lock className="w-2.5 h-2.5" />
                                    </span>
                                  ) : (
                                    <Link
                                      href={reportHref}
                                      title={
                                        status === "COMPLETED"
                                          ? "Tamamlandı (Raporlarım sayfasında yeni rapor yaz)"
                                          : "Rapor yazarak tamamla"
                                      }
                                      aria-label={`${parsed.label} için rapor yaz`}
                                      className={`w-4 h-4 rounded-full inline-flex items-center justify-center border shrink-0 transition-colors ${
                                        status === "COMPLETED"
                                          ? "bg-status-ok border-status-ok text-white"
                                          : status === "IN_PROGRESS"
                                            ? "bg-brand-primary border-brand-primary text-brand-ink"
                                            : "border-ink-muted/60 hover:border-brand-primary"
                                      }`}
                                    >
                                      {status === "COMPLETED" && (
                                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                                      )}
                                      {status === "IN_PROGRESS" && (
                                        <Clock className="w-2.5 h-2.5" />
                                      )}
                                    </Link>
                                  )}

                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span
                                        className={`text-sm truncate ${
                                          status === "COMPLETED"
                                            ? "line-through text-ink-muted"
                                            : "text-ink"
                                        }`}
                                      >
                                        {parsed.label}
                                      </span>

                                      {isRevision && (
                                        <span className="inline-flex items-center gap-1 text-[11px] leading-none px-2 py-1 rounded border border-status-alert/40 bg-status-alert/10 text-status-alert font-semibold shrink-0">
                                          <AlertTriangle className="w-3 h-3" />
                                          Tekrar Yazılmalı
                                        </span>
                                      )}

                                      {parsed.badge && (
                                        <span
                                          className={`text-[11px] leading-none px-2 py-1 rounded border font-medium shrink-0 ${badgeClassName(parsed.tone)}`}
                                        >
                                          {parsed.badge}
                                        </span>
                                      )}
                                    </div>

                                    {isRevision && revisionReport?.adminNote && (
                                      <p className="text-xs text-status-alert mt-1">
                                        <span className="font-semibold">
                                          Mentor notu:
                                        </span>{" "}
                                        {revisionReport.adminNote}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  {isRevision && revisionReport ? (
                                    <Link
                                      href={`/reports?edit=${encodeURIComponent(revisionReport.id)}`}
                                      className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded border border-status-alert/40 bg-status-alert/10 hover:bg-status-alert/20 text-status-alert font-semibold transition-colors"
                                    >
                                      <FilePlus2 className="w-3 h-3" />
                                      Tekrar Yaz
                                    </Link>
                                  ) : status !== "COMPLETED" ? (
                                    isLockedByRevision ? (
                                      <>
                                        <button
                                          type="button"
                                          disabled
                                          className="text-[11px] px-2 py-0.5 rounded border border-line bg-canvas text-ink-muted opacity-60 cursor-not-allowed"
                                        >
                                          Devam ediyor
                                        </button>
                                        <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded border border-line bg-canvas text-ink-muted">
                                          <Lock className="w-3 h-3" />
                                          Kilitli
                                        </span>
                                        <button
                                          type="button"
                                          disabled
                                          className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded border border-line bg-canvas text-ink-muted opacity-60 cursor-not-allowed"
                                        >
                                          <FilePlus2 className="w-3 h-3" />
                                          Rapor Yaz
                                        </button>
                                      </>
                                    ) : (
                                      <>
                                        <button
                                          type="button"
                                          disabled={isBusy}
                                          onClick={() =>
                                            toggleInProgress(
                                              item.id,
                                              status === "IN_PROGRESS"
                                                ? "NOT_STARTED"
                                                : "IN_PROGRESS",
                                            )
                                          }
                                          className={`text-[11px] px-2 py-0.5 rounded border transition-colors ${
                                            status === "IN_PROGRESS"
                                              ? "bg-brand-primary border-ink/15 text-brand-ink font-medium"
                                              : "opacity-0 group-hover/row:opacity-100 focus:opacity-100 border-line text-ink-muted hover:text-ink"
                                          }`}
                                        >
                                          Devam ediyor
                                        </button>

                                        {reportBlocked ? (
                                          <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded border border-line bg-canvas text-ink-muted">
                                            <Lock className="w-3 h-3" />
                                            Kapalı
                                          </span>
                                        ) : (
                                          <Link
                                            href={reportHref}
                                            className="opacity-0 group-hover/row:opacity-100 focus:opacity-100 inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded border border-line bg-panel hover:border-brand-primary text-ink font-medium transition-all"
                                          >
                                            <FilePlus2 className="w-3 h-3" />
                                            Rapor Yaz
                                          </Link>
                                        )}
                                      </>
                                    )
                                  ) : (
                                    <span className="text-[11px] text-status-ok font-medium">
                                      Tamamlandı
                                    </span>
                                  )}

                                  {item.resourceUrl && (
                                    <a
                                      href={item.resourceUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      title="Kaynağı aç"
                                      className="p-1 rounded text-ink-muted hover:text-ink transition-colors"
                                    >
                                      <ExternalLink className="w-3.5 h-3.5" />
                                    </a>
                                  )}
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    </details>
                  );
                })
              )}
            </div>
          </details>
        );
      })}
    </div>
  );
}
