"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Code2,
  ExternalLink,
  FilePlus2,
  GitBranch,
  X,
} from "lucide-react";
import {
  badgeClassName,
  groupItemsByTitle,
  parseCurriculumTitle,
} from "@/lib/curriculum-ui";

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
      <span className="w-4 h-4 rounded-full border-2 border-brand-yellow bg-brand-yellow/25 shrink-0" />
    );
  }
  return (
    <span className="w-4 h-4 rounded-full border border-ink-muted/60 shrink-0" />
  );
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

  // Rapor ekleyerek tamamlama modalı
  const [modalItem, setModalItem] = useState<{
    id: string;
    label: string;
    trackTitle: string;
  } | null>(null);
  const [reportTitle, setReportTitle] = useState("");
  const [reportContent, setReportContent] = useState("");
  const [reportLinks, setReportLinks] = useState("");
  const [reportBlockers, setReportBlockers] = useState("");
  const [reportSaving, setReportSaving] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  function openCompleteModal(item: TrackItemView, trackTitle: string) {
    const parsed = parseCurriculumTitle(item.title);
    setModalItem({ id: item.id, label: parsed.label, trackTitle });
    setReportTitle(`${trackTitle}: ${parsed.label}`);
    setReportContent("");
    setReportLinks("");
    setReportBlockers("");
    setReportError(null);
  }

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

  async function submitCompletionReport(e: React.FormEvent) {
    e.preventDefault();
    if (!modalItem) return;
    setReportSaving(true);
    setReportError(null);

    const links = reportLinks
      .split(/\n|,/)
      .map((l) => l.trim())
      .filter(Boolean);

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: reportTitle,
          content: reportContent,
          links,
          blockers: reportBlockers,
          completedItemIds: [modalItem.id],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReportError(data.error ?? "Rapor kaydedilemedi.");
      } else {
        setStatuses((cur) => ({ ...cur, [modalItem.id]: "COMPLETED" }));
        setModalItem(null);
        router.refresh();
      }
    } catch {
      setReportError("Bağlantı hatası oluştu.");
    } finally {
      setReportSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-panel border border-line px-4 py-3 text-xs text-ink-muted flex flex-wrap items-center justify-between gap-2">
        <span>
          Bir konuyu <strong className="text-ink">Tamamlandı</strong> yapmak için daireye veya{" "}
          <strong className="text-ink">Rapor Ekle</strong> butonuna tıkla; kısa raporunu gönderdiğinde konu otomatik tamamlanır.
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

        return (
          <details
            key={track.id}
            open={trackIdx === 0}
            className="group/track bg-panel border border-line rounded-xl overflow-hidden"
          >
            <summary className="cursor-pointer list-none px-5 py-4 flex items-center justify-between gap-4 hover:bg-canvas/60 transition-colors select-none">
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

              <div className="flex items-center gap-3 shrink-0">
                <span className="text-xs sm:text-sm text-ink-muted font-mono">
                  {trackDone} / {track.items.length} tamamlandı
                </span>
                <ChevronDown className="w-4 h-4 text-ink-muted transition-transform group-open/track:rotate-180" />
              </div>
            </summary>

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

                  return (
                    <details
                      key={grp.name}
                      open={trackIdx === 0 && grpIdx === 0}
                      className="group/mod"
                    >
                      <summary className="cursor-pointer list-none px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-canvas/50 transition-colors select-none">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ChevronRight className="w-4 h-4 text-ink-muted shrink-0 transition-transform group-open/mod:rotate-90" />
                          <StatusRing
                            completed={grpDone}
                            total={grp.items.length}
                          />
                          <span className="text-sm sm:text-[15px] font-medium text-ink truncate">
                            {grp.name}
                          </span>
                        </div>
                        <span className="text-xs font-mono text-ink-muted shrink-0">
                          {grpDone} / {grp.items.length} adım
                        </span>
                      </summary>

                      <div className="pl-7 pr-4 pb-3">
                        <ul className="border-l border-line pl-4 space-y-0.5">
                          {grp.items.map((item) => {
                            const status = statuses[item.id] ?? "NOT_STARTED";
                            const isBusy = busyId === item.id;
                            const parsed = parseCurriculumTitle(item.title);

                            return (
                              <li
                                key={item.id}
                                className="group/row rounded-lg px-3 py-2 flex items-center justify-between gap-3 hover:bg-canvas transition-colors"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => {
                                      if (status === "COMPLETED") {
                                        openCompleteModal(item, track.title);
                                      } else {
                                        openCompleteModal(item, track.title);
                                      }
                                    }}
                                    title={
                                      status === "COMPLETED"
                                        ? "Tamamlandı (ek rapor ekleyebilirsin)"
                                        : "Rapor ekleyerek tamamla"
                                    }
                                    aria-label={`${parsed.label} için rapor ekle ve tamamla`}
                                    className={`w-4 h-4 rounded-full inline-flex items-center justify-center border shrink-0 transition-colors ${
                                      status === "COMPLETED"
                                        ? "bg-status-ok border-status-ok text-white"
                                        : status === "IN_PROGRESS"
                                          ? "bg-brand-yellow border-brand-yellow text-brand-ink"
                                          : "border-ink-muted/60 hover:border-brand-yellow"
                                    }`}
                                  >
                                    {status === "COMPLETED" && (
                                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                                    )}
                                    {status === "IN_PROGRESS" && (
                                      <Clock className="w-2.5 h-2.5" />
                                    )}
                                  </button>

                                  <span
                                    className={`text-sm truncate ${
                                      status === "COMPLETED"
                                        ? "line-through text-ink-muted"
                                        : "text-ink"
                                    }`}
                                  >
                                    {parsed.label}
                                  </span>

                                  {parsed.badge && (
                                    <span
                                      className={`text-[11px] leading-none px-2 py-1 rounded border font-medium shrink-0 ${badgeClassName(parsed.tone)}`}
                                    >
                                      {parsed.badge}
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  {status !== "COMPLETED" && (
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
                                            ? "bg-brand-yellow border-ink/15 text-brand-ink font-medium"
                                            : "opacity-0 group-hover/row:opacity-100 focus:opacity-100 border-line text-ink-muted hover:text-ink"
                                        }`}
                                      >
                                        Devam ediyor
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          openCompleteModal(item, track.title)
                                        }
                                        className="opacity-0 group-hover/row:opacity-100 focus:opacity-100 inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded border border-line bg-panel hover:border-brand-yellow text-ink font-medium transition-all"
                                      >
                                        <FilePlus2 className="w-3 h-3" />
                                        Rapor Ekle
                                      </button>
                                    </>
                                  )}

                                  {status === "COMPLETED" && (
                                    <span className="text-[11px] text-status-ok font-medium">
                                      Tamamlandı
                                    </span>
                                  )}

                                  {item.resourceUrl && (
                                    <a
                                      href={item.resourceUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      title="freeCodeCamp kaynağını aç"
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

      {modalItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-6"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-panel border border-line rounded-xl p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-ink">
                  Rapor Ekle &amp; Konuyu Tamamla
                </h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  {modalItem.trackTitle} — {modalItem.label}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalItem(null)}
                className="p-1 rounded text-ink-muted hover:text-ink hover:bg-canvas"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={submitCompletionReport} className="space-y-4">
              <label className="block">
                <span className="text-xs font-medium text-ink">Rapor başlığı</span>
                <input
                  type="text"
                  required
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-ink">
                  Ne öğrendin / ne yaptın? (Markdown destekler)
                </span>
                <textarea
                  required
                  rows={4}
                  value={reportContent}
                  onChange={(e) => setReportContent(e.target.value)}
                  placeholder="Kendi cümlelerinle kısa notlar, kod parçacığı veya çıkardığın özet..."
                  className="mt-1 w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-ink">
                    Linkler (opsiyonel, satır satır)
                  </span>
                  <textarea
                    rows={2}
                    value={reportLinks}
                    onChange={(e) => setReportLinks(e.target.value)}
                    placeholder="https://github.com/..."
                    className="mt-1 w-full rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs font-mono text-ink placeholder:text-ink-muted/70"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-ink">
                    Takıldığın bir yer var mı? (opsiyonel)
                  </span>
                  <textarea
                    rows={2}
                    value={reportBlockers}
                    onChange={(e) => setReportBlockers(e.target.value)}
                    placeholder="Varsa kısaca yaz..."
                    className="mt-1 w-full rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs text-ink placeholder:text-ink-muted/70"
                  />
                </label>
              </div>

              {reportError && (
                <div className="rounded-lg border border-status-alert/30 bg-status-alert/5 px-3 py-2 text-xs text-status-alert">
                  {reportError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalItem(null)}
                  className="rounded-lg border border-line px-4 py-2 text-xs font-medium text-ink-muted hover:text-ink"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  disabled={reportSaving}
                  className="rounded-lg bg-brand-yellow hover:bg-brand-yellowHover border border-ink/15 text-brand-ink text-xs font-semibold px-4 py-2 disabled:opacity-50"
                >
                  {reportSaving ? "Kaydediliyor..." : "Raporu Gönder & Tamamla"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
