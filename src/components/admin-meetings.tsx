"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, Lock, Trash2 } from "lucide-react";
import { MarkdownView } from "./markdown-view";

interface ParticipantLite {
  id: string;
  name: string | null;
  githubUsername: string;
}

interface MeetingView {
  id: string;
  title: string;
  occurredAtLabel: string;
  notes: string | null;
  decisions: string | null;
  privateNotes: string | null;
  attendanceByUser: Record<string, "PRESENT" | "LATE" | "EXCUSED" | "ABSENT">;
}

const STATUS_BUTTONS: Array<{
  value: "PRESENT" | "LATE" | "EXCUSED" | "ABSENT";
  label: string;
  activeClass: string;
}> = [
  {
    value: "PRESENT",
    label: "Katıldı",
    activeClass: "bg-status-ok/15 border-status-ok/50 text-status-ok font-medium",
  },
  {
    value: "LATE",
    label: "Geç",
    activeClass: "bg-brand-yellow border-ink/20 text-brand-ink font-medium",
  },
  {
    value: "EXCUSED",
    label: "İzinli",
    activeClass: "bg-canvas border-ink/40 text-ink font-medium",
  },
  {
    value: "ABSENT",
    label: "Yok",
    activeClass:
      "bg-status-alert/15 border-status-alert/50 text-status-alert font-medium",
  },
];

export function AdminMeetingsClient({
  participants,
  meetings,
}: {
  participants: ParticipantLite[];
  meetings: MeetingView[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [occurredAt, setOccurredAt] = useState(() =>
    new Date().toISOString().slice(0, 16),
  );
  const [notes, setNotes] = useState("");
  const [decisions, setDecisions] = useState("");
  const [privateNotes, setPrivateNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attendanceState, setAttendanceState] = useState<
    Record<string, Record<string, "PRESENT" | "LATE" | "EXCUSED" | "ABSENT">>
  >(() => {
    const m: Record<
      string,
      Record<string, "PRESENT" | "LATE" | "EXCUSED" | "ABSENT">
    > = {};
    for (const mt of meetings) {
      m[mt.id] = { ...mt.attendanceByUser };
    }
    return m;
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/meetings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          occurredAt: new Date(occurredAt).toISOString(),
          notes,
          decisions,
          privateNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Toplantı eklenemedi.");
      } else {
        setTitle("");
        setNotes("");
        setDecisions("");
        setPrivateNotes("");
        router.refresh();
      }
    } catch {
      setError("Bağlantı hatası.");
    } finally {
      setSaving(false);
    }
  }

  async function setAttendance(
    meetingId: string,
    userId: string,
    status: "PRESENT" | "LATE" | "EXCUSED" | "ABSENT",
  ) {
    const current = attendanceState[meetingId]?.[userId];
    const next = current === status ? "CLEAR" : status;

    setAttendanceState((prev) => {
      const nextMap = { ...(prev[meetingId] ?? {}) };
      if (next === "CLEAR") {
        delete nextMap[userId];
      } else {
        nextMap[userId] = next;
      }
      return { ...prev, [meetingId]: nextMap };
    });

    await fetch(`/api/admin/meetings/${meetingId}/attendance`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, status: next }),
    });
    router.refresh();
  }

  async function deleteMeeting(id: string) {
    const res = await fetch(`/api/admin/meetings/${id}`, { method: "DELETE" });
    if (res.ok) {
      router.refresh();
    }
  }

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleCreate}
        className="bg-panel border border-line rounded-xl p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <CalendarPlus className="w-4 h-4 text-ink" />
          <h2 className="font-display text-base font-semibold text-ink">
            Yeni Toplantı Kaydı
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Başlık (Örn: 3. Hafta Genel Buluşma)"
            className="md:col-span-2 rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
          />
          <input
            type="datetime-local"
            required
            value={occurredAt}
            onChange={(e) => setOccurredAt(e.target.value)}
            className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Toplantı notları (Markdown destekler)..."
            className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
          />
          <textarea
            rows={3}
            value={decisions}
            onChange={(e) => setDecisions(e.target.value)}
            placeholder="Alınan kararlar / aksiyonlar..."
            className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
          />
        </div>

        <textarea
          rows={2}
          value={privateNotes}
          onChange={(e) => setPrivateNotes(e.target.value)}
          placeholder="Özel yönetici notu (sadece sen görürsün — opsiyonel)"
          className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-xs text-ink placeholder:text-ink-muted/70"
        />

        {error && <p className="text-xs text-status-alert">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-brand-yellow hover:bg-brand-yellowHover border border-ink/15 text-brand-ink font-semibold text-sm px-5 py-2 disabled:opacity-50"
        >
          {saving ? "Kaydediliyor..." : "Toplantıyı Oluştur"}
        </button>
      </form>

      {meetings.length === 0 ? (
        <div className="bg-panel border border-line rounded-xl p-6 text-sm text-ink-muted">
          Henüz toplantı kaydı yok.
        </div>
      ) : (
        <div className="space-y-5">
          {meetings.map((mt) => {
            const mtAtt = attendanceState[mt.id] ?? {};
            const presentCount = Object.values(mtAtt).filter(
              (v) => v === "PRESENT" || v === "LATE",
            ).length;

            return (
              <section
                key={mt.id}
                className="bg-panel border border-line rounded-xl p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-ink">
                      {mt.title}
                    </h3>
                    <div className="text-xs text-ink-muted mt-0.5">
                      {mt.occurredAtLabel} — Katılım: {presentCount}/
                      {participants.length}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteMeeting(mt.id)}
                    title="Toplantıyı sil"
                    className="p-1.5 rounded-md text-ink-muted hover:text-status-alert hover:bg-canvas"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {mt.notes && (
                  <div className="space-y-1">
                    <div className="text-xs font-medium text-ink-muted">
                      Notlar
                    </div>
                    <MarkdownView content={mt.notes} />
                  </div>
                )}

                {mt.decisions && (
                  <div className="rounded-lg bg-canvas border border-line p-3.5 space-y-1">
                    <div className="text-xs font-semibold text-ink">
                      Kararlar
                    </div>
                    <MarkdownView content={mt.decisions} />
                  </div>
                )}

                {mt.privateNotes && (
                  <div className="rounded-lg bg-brand-yellow/15 border border-brand-yellow/50 px-3.5 py-2.5 text-xs text-ink flex items-start gap-2">
                    <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{mt.privateNotes}</span>
                  </div>
                )}

                {participants.length > 0 && (
                  <div className="pt-3 border-t border-line space-y-2">
                    <div className="text-xs font-medium text-ink-muted">
                      Hızlı Yoklama
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {participants.map((p) => {
                        const cur = mtAtt[p.id];
                        return (
                          <div
                            key={p.id}
                            className="flex items-center justify-between gap-2 rounded-lg bg-canvas border border-line px-3 py-1.5 text-xs"
                          >
                            <span className="text-ink truncate">
                              {p.name ?? p.githubUsername}{" "}
                              <span className="font-mono text-ink-muted">
                                (@{p.githubUsername})
                              </span>
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              {STATUS_BUTTONS.map((btn) => (
                                <button
                                  key={btn.value}
                                  type="button"
                                  onClick={() =>
                                    setAttendance(mt.id, p.id, btn.value)
                                  }
                                  className={`px-2 py-0.5 rounded border text-[11px] transition-colors ${
                                    cur === btn.value
                                      ? btn.activeClass
                                      : "border-transparent text-ink-muted hover:text-ink"
                                  }`}
                                >
                                  {btn.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
