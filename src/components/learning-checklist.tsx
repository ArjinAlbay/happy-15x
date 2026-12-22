"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, Circle, Clock, ExternalLink } from "lucide-react";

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
  items: TrackItemView[];
}

export function LearningChecklist({ tracks }: { tracks: TrackView[] }) {
  const router = useRouter();
  const [activeTrackId, setActiveTrackId] = useState<string>(tracks[0]?.id ?? "");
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

  const activeTrack =
    tracks.find((t) => t.id === activeTrackId) ?? tracks[0] ?? null;

  const grouped = useMemo(() => {
    if (!activeTrack) return [];
    const groups: Array<{ name: string; items: TrackItemView[] }> = [];
    const indexByName = new Map<string, number>();

    for (const item of activeTrack.items) {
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
  }, [activeTrack]);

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
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {tracks.map((track) => {
          const done = track.items.filter(
            (i) => statuses[i.id] === "COMPLETED",
          ).length;
          const isActive = track.id === activeTrack?.id;
          return (
            <button
              key={track.id}
              type="button"
              onClick={() => setActiveTrackId(track.id)}
              className={`px-4 py-2 rounded-lg text-sm border transition-colors flex items-center gap-2.5 ${
                isActive
                  ? "bg-brand-yellow border-ink/15 text-brand-ink font-semibold"
                  : "bg-panel border-line text-ink-muted hover:text-ink"
              }`}
            >
              <span>{track.title}</span>
              <span
                className={`font-mono text-xs ${
                  isActive ? "text-brand-ink/80" : "text-ink-muted"
                }`}
              >
                {done}/{track.items.length}
              </span>
            </button>
          );
        })}
      </div>

      {activeTrack && (
        <div className="space-y-3">
          {activeTrack.description && (
            <p className="text-xs text-ink-muted">{activeTrack.description}</p>
          )}

          {grouped.length === 0 ? (
            <div className="bg-panel border border-line rounded-xl px-5 py-6 text-sm text-ink-muted">
              Bu parkurda henüz tanımlı adım yok.
            </div>
          ) : (
            grouped.map((group, idx) => {
              const groupDone = group.items.filter(
                (i) => statuses[i.id] === "COMPLETED",
              ).length;

              return (
                <details
                  key={group.name}
                  open={idx === 0}
                  className="group bg-panel border border-line rounded-xl overflow-hidden"
                >
                  <summary className="cursor-pointer list-none px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-canvas/60 transition-colors">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ChevronDown className="w-4 h-4 text-ink-muted shrink-0 transition-transform group-open:rotate-180" />
                      <h2 className="font-display text-sm sm:text-base font-semibold text-ink truncate">
                        {group.name}
                      </h2>
                    </div>
                    <span
                      className={`font-mono text-xs shrink-0 ${
                        groupDone === group.items.length && group.items.length > 0
                          ? "text-status-ok font-medium"
                          : "text-ink-muted"
                      }`}
                    >
                      {groupDone} / {group.items.length}
                    </span>
                  </summary>

                  <ul className="divide-y divide-line border-t border-line">
                    {group.items.map((item) => {
                      const status = statuses[item.id] ?? "NOT_STARTED";
                      const isBusy = busyId === item.id;

                      return (
                        <li
                          key={item.id}
                          className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                updateStatus(
                                  item.id,
                                  status === "COMPLETED"
                                    ? "NOT_STARTED"
                                    : "COMPLETED",
                                )
                              }
                              aria-label={`${item.title} durumunu değiştir`}
                              className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center border shrink-0 transition-colors ${
                                status === "COMPLETED"
                                  ? "bg-status-ok border-status-ok text-white"
                                  : status === "IN_PROGRESS"
                                    ? "bg-brand-yellow border-ink/25 text-brand-ink"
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
                                      ? "bg-status-ok/15 border-status-ok/40 text-status-ok font-medium"
                                      : value === "IN_PROGRESS"
                                        ? "bg-brand-yellow border-ink/15 text-brand-ink font-medium"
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
                </details>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
