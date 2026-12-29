"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  Lock,
  Pencil,
  RotateCcw,
  X,
} from "lucide-react";
import type { SerializedTrackSchedule } from "@/lib/schedule";

const DURATION_PRESETS = [
  { label: "7 + 2 gün", days: 9 },
  { label: "2 hafta", days: 14 },
  { label: "70 gün (Python)", days: 70 },
  { label: "6 ay (Kitap)", days: 180 },
];

function toDateInputValue(iso: string | null): string {
  if (!iso) return "";
  return iso.slice(0, 10);
}

export function AdminParticipantSchedule({
  userId,
  schedules,
}: {
  userId: string;
  schedules: SerializedTrackSchedule[];
}) {
  const router = useRouter();
  const [editingTrackId, setEditingTrackId] = useState<string | null>(null);
  const [durationInput, setDurationInput] = useState("");
  const [startDateInput, setStartDateInput] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  function startEdit(s: SerializedTrackSchedule) {
    setEditingTrackId(s.trackId);
    setDurationInput(String(s.durationDays));
    setStartDateInput(s.isCustomStart ? toDateInputValue(s.startedAtIso) : "");
    setMessage(null);
  }

  async function saveSchedule(trackId: string) {
    const parsedDays = Number(durationInput);
    if (!Number.isInteger(parsedDays) || parsedDays < 1 || parsedDays > 730) {
      setMessage({
        type: "error",
        text: "Süre 1 ile 730 gün arasında tam sayı olmalıdır.",
      });
      return;
    }

    setBusyId(trackId);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/participants/${userId}/schedule`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackId,
          durationDays: parsedDays,
          startedAt: startDateInput ? `${startDateInput}T00:00:00.000Z` : null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.error ?? "Takvim güncellenemedi.",
        });
      } else {
        setEditingTrackId(null);
        setMessage({ type: "ok", text: "Eğitim takvimi güncellendi." });
        router.refresh();
      }
    } catch {
      setMessage({ type: "error", text: "Bağlantı hatası." });
    } finally {
      setBusyId(null);
    }
  }

  async function resetSchedule(trackId: string) {
    setBusyId(trackId);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/participants/${userId}/schedule`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trackId, reset: true }),
      });
      if (!res.ok) {
        setMessage({ type: "error", text: "Takvim sıfırlanamadı." });
      } else {
        setEditingTrackId(null);
        setMessage({
          type: "ok",
          text: "Otomatik sıralı takvime geri dönüldü.",
        });
        router.refresh();
      }
    } catch {
      setMessage({ type: "error", text: "Bağlantı hatası." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="bg-panel border border-line rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-semibold text-ink">
            Eğitim Takvimi & Süre Yönetimi
          </h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Varsayılan süreler: Git & GitHub (7 + 2 gün ek süre) bittiğinde Python (70 gün) ve Kitap (6 ay) birlikte başlar. İstersen bu katılımcı için özel süre veya başlangıç tarihi tanımlayabilirsin.
          </p>
        </div>
      </div>

      {message && (
        <div
          className={`rounded-lg border px-3.5 py-2 text-xs ${
            message.type === "error"
              ? "border-status-alert/40 bg-status-alert/10 text-status-alert"
              : "border-status-ok/30 bg-status-ok/10 text-status-ok"
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
        {schedules.map((s) => {
          const isEditing = editingTrackId === s.trackId;
          const isBusy = busyId === s.trackId;
          const isLocked = s.state === "LOCKED";
          const isOverdue = s.state === "OVERDUE";
          const isCompleted = s.state === "COMPLETED";

          return (
            <div
              key={s.trackId}
              className={`rounded-xl border p-4 space-y-3 ${
                isOverdue
                  ? "bg-status-alert/5 border-status-alert/40"
                  : isCompleted
                    ? "bg-status-ok/5 border-status-ok/30"
                    : "bg-canvas border-line"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-mono text-ink-muted">
                    {s.phaseNumber}. Aşama
                    {s.isParallelPhase ? " (Paralel)" : ""} · {s.durationLabel}
                    {(s.isCustomDuration || s.isCustomStart) && " (özel)"}
                  </div>
                  <h3 className="font-display text-sm font-semibold text-ink truncate mt-0.5">
                    {s.title}
                  </h3>
                </div>

                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => startEdit(s)}
                    className="inline-flex items-center gap-1 rounded-md border border-line bg-panel hover:border-ink/30 px-2 py-1 text-[11px] font-medium text-ink shrink-0"
                  >
                    <Pencil className="w-3 h-3 text-ink-muted" />
                    <span>Düzenle</span>
                  </button>
                )}
              </div>

              {isEditing ? (
                <div className="space-y-3 pt-1">
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-medium text-ink-muted block">
                      Süre (gün)
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={730}
                      value={durationInput}
                      onChange={(e) => setDurationInput(e.target.value)}
                      className="w-full rounded-lg border border-line bg-panel px-2.5 py-1.5 text-sm text-ink"
                    />
                    <div className="flex flex-wrap gap-1">
                      {DURATION_PRESETS.map((p) => (
                        <button
                          key={p.days}
                          type="button"
                          onClick={() => setDurationInput(String(p.days))}
                          className="text-[11px] px-2 py-0.5 rounded bg-panel border border-line text-ink-muted hover:text-ink"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-ink-muted">
                      Özel başlangıç tarihi (boş bırakılırsa otomatik sırayla başlar)
                    </span>
                    <input
                      type="date"
                      value={startDateInput}
                      onChange={(e) => setStartDateInput(e.target.value)}
                      className="w-full rounded-lg border border-line bg-panel px-2.5 py-1.5 text-xs text-ink"
                    />
                  </label>

                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => saveSchedule(s.trackId)}
                      className="inline-flex items-center gap-1 rounded-lg bg-brand-primary hover:bg-brand-primaryHover text-brand-ink text-xs font-semibold px-3 py-1.5 disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isBusy ? "Kaydediliyor..." : "Kaydet"}</span>
                    </button>

                    {(s.isCustomDuration || s.isCustomStart) && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => resetSchedule(s.trackId)}
                        className="inline-flex items-center gap-1 rounded-lg border border-line bg-panel px-2.5 py-1.5 text-xs text-ink-muted hover:text-ink"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Otomatik</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setEditingTrackId(null)}
                      className="p-1.5 text-ink-muted hover:text-ink"
                      aria-label="Vazgeç"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 text-xs">
                  {isCompleted ? (
                    <div className="inline-flex items-center gap-1.5 text-status-ok font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Tamamlandı ({s.completedAtLabel})</span>
                    </div>
                  ) : isLocked ? (
                    <div className="inline-flex items-center gap-1.5 text-ink-muted">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>Önceki eğitim bitince otomatik başlar</span>
                    </div>
                  ) : isOverdue ? (
                    <div className="inline-flex items-center gap-1.5 text-status-alert font-semibold">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Süre {s.overdueDays} gün aşıldı ({s.startedAtLabel} →{" "}
                        {s.deadlineAtLabel})
                      </span>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 text-ink">
                      <CalendarClock className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                      <span>
                        <strong>{Math.max(0, s.remainingDays ?? 0)} gün kaldı</strong>{" "}
                        <span className="text-ink-muted">
                          ({s.startedAtLabel} → {s.deadlineAtLabel})
                        </span>
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-ink-muted pt-1">
                    <span>İlerleme</span>
                    <span className="font-mono text-ink">
                      {s.doneItems}/{s.totalItems} (%{s.progressPct})
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
