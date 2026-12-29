import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProgressStatus } from "@prisma/client";
import { ArrowLeft, Clock, ExternalLink, Mail } from "lucide-react";
import { AdminParticipantNote } from "@/components/admin-participant-note";
import { AdminParticipantSchedule } from "@/components/admin-participant-schedule";
import { MarkdownView } from "@/components/markdown-view";
import { AdminSelfCritiqueReadButton } from "@/components/self-critique-letter";
import { getAppProfile } from "@/config/profile";
import { groupItemsByTitle } from "@/lib/curriculum-ui";
import { formatDateTimeTR, formatDateTR, formatWeekRangeTR } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import {
  computeReportNudgeStatus,
  computeUserTrackTimeline,
  safeLoadUserTrackSchedules,
  serializeTrackSchedule,
} from "@/lib/schedule";
import { safeLoadUserSelfCritiques } from "@/lib/self-critique";
import {
  getUserDisplayName,
  getUserHandle,
  getUserInitials,
} from "@/lib/user-handle";

const ATTENDANCE_LABELS: Record<string, string> = {
  PRESENT: "Katıldı",
  LATE: "Geç",
  EXCUSED: "Mazeretli",
  ABSENT: "Katılmadı",
};

export default async function AdminParticipantDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  const profile = getAppProfile();
  const { githubSync, meetings } = profile.features;

  const [
    participant,
    tracks,
    trackOverrides,
    selfCritiques,
    githubEvents,
    meetingAttendances,
  ] = await Promise.all([
    prisma.user.findUnique({
      where: { id },
      include: {
        team: true,
        progress: true,
        reports: {
          orderBy: { createdAt: "desc" },
          take: 30,
        },
      },
    }),
    prisma.learningTrack.findMany({
      include: {
        items: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
      },
      orderBy: { order: "asc" },
    }),
    safeLoadUserTrackSchedules(id),
    safeLoadUserSelfCritiques(id),
      githubSync
        ? prisma.githubEvent.findMany({
            where: { userId: id },
            orderBy: { occurredAt: "desc" },
            take: 25,
          })
        : Promise.resolve([]),
      meetings
        ? prisma.meetingAttendance.findMany({
            where: { userId: id },
            include: {
              meeting: { select: { id: true, title: true, occurredAt: true } },
            },
            orderBy: { meeting: { occurredAt: "desc" } },
            take: 15,
          })
        : Promise.resolve([]),
    ]);

  if (!participant) {
    notFound();
  }

  const handle = getUserHandle(participant);
  const displayName = getUserDisplayName(participant);

  const timeline = computeUserTrackTimeline({
    userCreatedAt: participant.createdAt,
    tracks,
    progress: participant.progress,
    overrides: trackOverrides,
  });

  const nudge = computeReportNudgeStatus({
    lastReportAt: participant.reports[0]?.createdAt ?? null,
    userCreatedAt: participant.createdAt,
    timeline,
  });

  const progressMap = new Map(
    participant.progress.map((p) => [p.itemId, p.status]),
  );

  return (
    <div className="space-y-8">
      <header className="pb-6 border-b border-line space-y-4">
        <Link
          href="/admin/participants"
          className="inline-flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Katılımcılara dön
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {participant.avatarUrl ? (
              <Image
                src={participant.avatarUrl}
                alt={handle}
                width={52}
                height={52}
                className="rounded-full border border-line"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-brand-yellow text-brand-ink font-display font-bold flex items-center justify-center">
                {getUserInitials(participant, 2)}
              </div>
            )}
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
                {displayName}
              </h1>
              <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted mt-0.5">
                {githubSync && participant.githubUsername ? (
                  <a
                    href={`https://github.com/${participant.githubUsername}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono hover:underline text-ink"
                  >
                    @{handle}
                  </a>
                ) : (
                  <span className="font-mono text-ink">@{handle}</span>
                )}
                {participant.team && (
                  <Link
                    href="/admin/teams"
                    className="hover:underline underline-offset-2 text-ink"
                  >
                    {participant.team.name} ({participant.team.projectName})
                  </Link>
                )}
                <span>Son aktivite: {formatDateTR(participant.lastActiveAt)}</span>
                {nudge.daysSinceReport >= 2 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-status-alert/10 border border-status-alert/30 text-status-alert font-medium">
                    <Clock className="w-3 h-3" />
                    {nudge.daysSinceReport} gündür rapor girmedi
                  </span>
                )}
              </div>
            </div>
          </div>

          {githubSync && participant.personalRepoUrl && (
            <a
              href={participant.personalRepoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-panel px-3 py-1.5 text-xs font-mono text-ink hover:underline self-start"
            >
              Kişisel Repo
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>

        {participant.statusNote && (
          <div className="rounded-lg bg-brand-yellow/15 border border-brand-yellow/50 px-4 py-2.5 text-xs text-ink">
            <span className="font-semibold">Katılımcı durum notu:</span>{" "}
            {participant.statusNote}
          </div>
        )}
      </header>

      <AdminParticipantNote
        userId={participant.id}
        initialNote={participant.adminNote}
      />

      <AdminParticipantSchedule
        userId={participant.id}
        schedules={timeline.map(serializeTrackSchedule)}
      />

      {(selfCritiques.length > 0 ||
        timeline.some((t) => t.needsSelfCritique)) && (
        <section className="bg-panel border border-line rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-status-alert" />
            <h2 className="font-display text-base font-semibold text-ink">
              Özeleştiri Mektupları ({selfCritiques.length})
            </h2>
          </div>

          {selfCritiques.length === 0 ? (
            <p className="text-xs text-ink-muted">
              Süresi dolan tamamlanmamış eğitim için katılımcıya “Özeleştirini Yaz” mektubu iletildi; henüz yanıt yazılmadı.
            </p>
          ) : (
            <div className="space-y-3">
              {selfCritiques.map((letter) => (
                <article
                  key={letter.id}
                  className="rounded-xl bg-canvas border border-line p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-ink">
                        {letter.track.title}
                      </h3>
                      <span className="text-[11px] font-mono text-ink-muted">
                        {formatDateTimeTR(letter.updatedAt)}
                      </span>
                    </div>
                    <AdminSelfCritiqueReadButton
                      id={letter.id}
                      initialRead={letter.readByAdmin}
                    />
                  </div>
                  <p className="text-sm text-ink whitespace-pre-wrap leading-relaxed">
                    {letter.content}
                  </p>
                  {letter.plan && (
                    <div className="pt-2 border-t border-line/70 text-xs text-ink-muted">
                      <strong className="text-ink">Sonraki plan:</strong>{" "}
                      {letter.plan}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {tracks.map((track) => {
          const total = track.items.length;
          const done = track.items.filter(
            (i) => progressMap.get(i.id) === ProgressStatus.COMPLETED,
          ).length;
          const pct = total > 0 ? Math.round((done / total) * 100) : 0;
          const groups = groupItemsByTitle(track.items);

          return (
            <div
              key={track.id}
              className="bg-panel border border-line rounded-xl p-5 space-y-4"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-ink">
                  {track.title}
                </h2>
                <span className="font-mono text-xs text-ink-muted">
                  {done} / {total} (%{pct})
                </span>
              </div>

              <div className="w-full h-2 rounded-full bg-canvas overflow-hidden">
                <div
                  className="h-full bg-status-ok rounded-full transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>

              <ul className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                {groups.map((grp) => {
                  const grpDone = grp.items.filter(
                    (i) => progressMap.get(i.id) === ProgressStatus.COMPLETED,
                  ).length;
                  const grpInProg = grp.items.filter(
                    (i) => progressMap.get(i.id) === ProgressStatus.IN_PROGRESS,
                  ).length;

                  return (
                    <li
                      key={grp.name}
                      className="flex items-center justify-between gap-3 text-xs py-1 border-b border-line/50 last:border-b-0"
                    >
                      <span className="text-ink truncate">{grp.name}</span>
                      <span className="font-mono text-ink-muted shrink-0">
                        {grpDone}/{grp.items.length}
                        {grpInProg > 0 ? ` (+${grpInProg} devam)` : ""}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-ink">
          Raporlar ({participant.reports.length})
        </h2>

        {participant.reports.length === 0 ? (
          <div className="bg-panel border border-line rounded-xl p-5 text-sm text-ink-muted">
            Henüz rapor gönderilmedi.
          </div>
        ) : (
          <div className="space-y-3">
            {participant.reports.map((r) => (
              <article
                key={r.id}
                className="bg-panel border border-line rounded-xl p-5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-semibold text-ink">
                    {r.title}
                  </h3>
                  <span className="text-xs text-ink-muted">
                    {formatWeekRangeTR(r.weekStart)} — {formatDateTimeTR(r.createdAt)}
                  </span>
                </div>
                <MarkdownView content={r.content} size="base" />
                {r.blockers && (
                  <div className="rounded-lg bg-brand-yellow/15 border border-brand-yellow/50 px-3 py-2 text-xs text-ink">
                    <span className="font-semibold">Takıldığı yer:</span> {r.blockers}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {(githubSync || meetings) && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {githubSync && (
            <div className="bg-panel border border-line rounded-xl p-5 space-y-3">
              <h2 className="font-display text-base font-semibold text-ink">
                GitHub Hareketleri ({githubEvents.length})
              </h2>
              {githubEvents.length === 0 ? (
                <p className="text-xs text-ink-muted">
                  Eşleşmiş GitHub hareketi henüz yok.
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {githubEvents.map((ev) => (
                    <li
                      key={ev.id}
                      className="py-2 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono px-1.5 py-0.5 rounded bg-canvas border border-line text-ink-muted shrink-0">
                          {ev.eventType}
                        </span>
                        <a
                          href={ev.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-ink hover:underline truncate"
                        >
                          {ev.title}
                        </a>
                      </div>
                      <span className="text-ink-muted shrink-0">
                        {formatDateTR(ev.occurredAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {meetings && (
            <div className="bg-panel border border-line rounded-xl p-5 space-y-3">
              <h2 className="font-display text-base font-semibold text-ink">
                Toplantı Katılımı ({meetingAttendances.length})
              </h2>
              {meetingAttendances.length === 0 ? (
                <p className="text-xs text-ink-muted">
                  Henüz kayıtlı toplantı yoklaması yok.
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {meetingAttendances.map((att) => (
                    <li
                      key={att.id}
                      className="py-2 flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="text-ink truncate">
                        {att.meeting.title} ({formatDateTR(att.meeting.occurredAt)})
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full border shrink-0 ${
                          att.status === "PRESENT"
                            ? "border-status-ok/40 text-status-ok bg-status-ok/10"
                            : att.status === "ABSENT"
                              ? "border-status-alert/40 text-status-alert bg-status-alert/10"
                              : "border-line text-ink-muted bg-canvas"
                        }`}
                      >
                        {ATTENDANCE_LABELS[att.status] ?? att.status}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
