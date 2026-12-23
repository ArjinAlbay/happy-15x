import { notFound } from "next/navigation";
import { Role } from "@prisma/client";
import { AdminMeetingsClient } from "@/components/admin-meetings";
import { getAppProfile } from "@/config/profile";
import { formatDateTimeTR } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { getUserHandle } from "@/lib/user-handle";

export default async function AdminMeetingsPage() {
  if (!getAppProfile().features.meetings) {
    notFound();
  }

  const [participants, meetings] = await Promise.all([
    prisma.user.findMany({
      where: { role: Role.PARTICIPANT },
      select: { id: true, name: true, username: true, githubUsername: true },
      orderBy: [{ name: "asc" }, { githubUsername: "asc" }],
    }),
    prisma.meeting.findMany({
      include: {
        attendances: { select: { userId: true, status: true } },
      },
      orderBy: { occurredAt: "desc" },
      take: 40,
    }),
  ]);

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-line">
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
          Toplantılar & Yoklama
        </h1>
        <p className="text-sm text-ink-muted mt-1">
          Haftalık buluşma notlarını, alınan kararları ve katılım durumunu tek yerden takip et.
        </p>
      </header>

      <AdminMeetingsClient
        participants={participants.map((p) => ({
          id: p.id,
          name: p.name,
          githubUsername: getUserHandle(p),
        }))}
        meetings={meetings.map((m) => {
          const attendanceByUser: Record<
            string,
            "PRESENT" | "LATE" | "EXCUSED" | "ABSENT"
          > = {};
          for (const a of m.attendances) {
            attendanceByUser[a.userId] = a.status;
          }
          return {
            id: m.id,
            title: m.title,
            occurredAtLabel: formatDateTimeTR(m.occurredAt),
            notes: m.notes,
            decisions: m.decisions,
            privateNotes: m.privateNotes,
            attendanceByUser,
          };
        })}
      />
    </div>
  );
}
