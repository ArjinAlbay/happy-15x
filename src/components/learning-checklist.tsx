"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Circle, Clock, ExternalLink } from "lucide-react";

interface TrackItemView {
  id: string;
  title: string;
  resourceUrl: string | null;
  targetWeek: number | null;
  status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
}

interface TrackView {
  id: string;
  title: string;
  description: string | null;
  items: TrackItemView[];
}

export function LearningChecklist({ tracks }: { tracks: TrackView[] }) {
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

  async function updateStatus(
    itemId: string,
    nextStatus: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED",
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
    <div className="space-y-8">
      {tracks.map((track) => {
        const doneCount = track.items.filter(
          (i) => statuses[i.id] === "COMPLETED",
        ).length;

        return (
          <section
            key={track.id}
            className="bg-panel border border-line rounded-xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">
                  {track.title}
                </h2>
                {track.description && (
                  <p className="text-xs text-ink-muted mt-0.5">
                    {track.description}
                  </p>
                )}
              </div>
              <div className="font-mono text-xs text-ink-muted shrink-0">
                {doneCount} / {track.items.length} tamamlandı
              </div>
            </div>

            {track.items.length === 0 ? (
              <div className="px-5 py-6 text-sm text-ink-muted">
                Bu parkurda henüz tanımlı adım yok.
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {track.items.map((item) => {
                  const status = statuses[item.id] ?? "NOT_STARTED";
                  const isBusy = busyId === item.id;

                  return (
                    <li
                      key={item.id}
                      className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            updateStatus(
                              item.id,
                              status === "COMPLETED" ? "NOT_STARTED" : "COMPLETED",
                            )
                          }
                          aria-label={`${item.title} durumunu değiştir`}
                          className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center border shrink-0 transition-colors ${
                            status === "COMPLETED"
                              ? "bg-status-ok border-status-ok text-white"
                              : status === "IN_PROGRESS"
                                ? "bg-brand-yellow border-ink/30 text-ink"
                                : "bg-canvas border-line text-transparent hover:border-ink/40"
                          }`}
                        >
                          {status === "COMPLETED" ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : status === "IN_PROGRESS" ? (
                            <Clock className="w-3 h-3" />
                          ) : (
                            <Circle className="w-3 h-3" />
                          )}
                        </button>

                        <div className="min-w-0">
                          <div
                            className={`text-sm font-medium ${
                              status === "COMPLETED"
                                ? "line-through text-ink-muted"
                                : "text-ink"
                            }`}
                          >
                            {item.title}
                          </div>
                          <div className="flex items-center gap-3 mt-0.5 text-xs text-ink-muted">
                            {item.targetWeek && (
                              <span>Hedef: {item.targetWeek}. hafta</span>
                            )}
                            {item.resourceUrl && (
                              <a
                                href={item.resourceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-ink hover:underline"
                              >
                                Kaynağa git
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0">
                        {(
                          [
                            ["NOT_STARTED", "Başlanmadı"],
                            ["IN_PROGRESS", "Devam ediyor"],
                            ["COMPLETED", "Bitti"],
                          ] as const
                        ).map(([value, label]) => (
                          <button
                            key={value}
                            type="button"
                            disabled={isBusy}
                            onClick={() => updateStatus(item.id, value)}
                            className={`px-2.5 py-1 rounded-md text-xs border transition-colors ${
                              status === value
                                ? value === "COMPLETED"
                                  ? "bg-status-ok/10 border-status-ok/40 text-status-ok font-medium"
                                  : value === "IN_PROGRESS"
                                    ? "bg-brand-yellow/60 border-ink/20 text-ink font-medium"
                                    : "bg-canvas border-ink/30 text-ink font-medium"
                                : "bg-transparent border-transparent text-ink-muted hover:bg-canvas"
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
