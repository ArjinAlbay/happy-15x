"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Layers,
  MessageSquare,
  Pencil,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { MarkdownView } from "./markdown-view";

export interface AdminReportItem {
  id: string;
  weekLabel: string;
  title: string;
  content: string;
  completedItemLabels: string[];
  links: string[];
  blockers: string | null;
  adminNote: string | null;
  status: "SUBMITTED" | "REVIEWED";
  createdAtLabel: string;
  reviewedAtLabel: string | null;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorInitials: string;
  authorAvatarUrl: string | null;
  teamId: string | null;
  teamName: string | null;
}

interface TeamOption {
  id: string;
  name: string;
}

type StatusTab = "SUBMITTED" | "REVIEWED" | "ALL";

function formatNowLabelTR(): string {
  return new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());
}

export function AdminReportsClient({
  reports,
  teams,
}: {
  reports: AdminReportItem[];
  teams: TeamOption[];
}) {
  const router = useRouter();
  const [items, setItems] = useState<AdminReportItem[]>(reports);
  const [filter, setFilter] = useState<StatusTab>(() =>
    reports.some((r) => r.status === "SUBMITTED") ? "SUBMITTED" : "ALL",
  );
  const [query, setQuery] = useState("");
  const [teamFilter, setTeamFilter] = useState<string>("ALL");
  const [groupByAuthor, setGroupByAuthor] = useState(false);

  const [notes, setNotes] = useState<Record<string, string>>(() => {
    const m: Record<string, string> = {};
    for (const r of reports) {
      m[r.id] = r.adminNote ?? "";
    }
    return m;
  });
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastAction, setLastAction] = useState<{
    reportId: string;
    title: string;
    previousStatus: "SUBMITTED" | "REVIEWED";
    nextStatus: "SUBMITTED" | "REVIEWED";
  } | null>(null);

  useEffect(() => {
    setItems(reports);
    setNotes((prev) => {
      const next: Record<string, string> = { ...prev };
      for (const r of reports) {
        if (next[r.id] === undefined) {
          next[r.id] = r.adminNote ?? "";
        }
      }
      return next;
    });
  }, [reports]);

  const counts = useMemo(() => {
    let pending = 0;
    let reviewed = 0;
    for (const r of items) {
      if (r.status === "SUBMITTED") pending++;
      else reviewed++;
    }
    return { pending, reviewed, all: items.length };
  }, [items]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((r) => {
      if (filter !== "ALL" && r.status !== filter) return false;
      if (teamFilter !== "ALL") {
        if (teamFilter === "UNASSIGNED") {
          if (r.teamId !== null) return false;
        } else if (r.teamId !== teamFilter) {
          return false;
        }
      }
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.content.toLowerCase().includes(q) ||
        r.authorName.toLowerCase().includes(q) ||
        r.authorHandle.toLowerCase().includes(q) ||
        (r.teamName ?? "").toLowerCase().includes(q) ||
        (r.blockers ?? "").toLowerCase().includes(q)
      );
    });
  }, [items, filter, teamFilter, query]);

  const groupedByAuthor = useMemo(() => {
    if (!groupByAuthor) return [];
    const map = new Map<
      string,
      {
        authorId: string;
        authorName: string;
        authorHandle: string;
        authorInitials: string;
        authorAvatarUrl: string | null;
        teamName: string | null;
        reports: AdminReportItem[];
      }
    >();
    for (const r of visible) {
      const existing = map.get(r.authorId);
      if (existing) {
        existing.reports.push(r);
      } else {
        map.set(r.authorId, {
          authorId: r.authorId,
          authorName: r.authorName,
          authorHandle: r.authorHandle,
          authorInitials: r.authorInitials,
          authorAvatarUrl: r.authorAvatarUrl,
          teamName: r.teamName,
          reports: [r],
        });
      }
    }
    return Array.from(map.values());
  }, [groupByAuthor, visible]);

  async function updateReportReview(
    report: AdminReportItem,
    nextStatus: "SUBMITTED" | "REVIEWED",
    noteValue?: string,
    trackUndo = true,
  ) {
    setBusyId(report.id);
    setErrorMessage(null);
    const trimmedNote = (noteValue ?? notes[report.id] ?? "").trim();

    try {
      const res = await fetch(`/api/reports/${report.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminNote: trimmedNote,
          status: nextStatus,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMessage(data.error ?? "Rapor güncellenemedi. Lütfen tekrar dene.");
        return;
      }

      const nextReviewedLabel =
        nextStatus === "REVIEWED"
          ? report.status === "REVIEWED" && report.reviewedAtLabel
            ? report.reviewedAtLabel
            : formatNowLabelTR()
          : null;

      setItems((cur) =>
        cur.map((item) =>
          item.id === report.id
            ? {
                ...item,
                status: nextStatus,
                adminNote: trimmedNote || null,
                reviewedAtLabel: nextReviewedLabel,
              }
            : item,
        ),
      );
      setNotes((cur) => ({ ...cur, [report.id]: trimmedNote }));
      setEditingNoteId((cur) => (cur === report.id ? null : cur));

      if (trackUndo && report.status !== nextStatus) {
        setLastAction({
          reportId: report.id,
          title: report.title,
          previousStatus: report.status,
          nextStatus,
        });
      } else if (!trackUndo) {
        setLastAction(null);
      }

      router.refresh();
    } catch {
      setErrorMessage("Sunucuya bağlanılamadı. Lütfen tekrar dene.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleUndo() {
    if (!lastAction) return;
    const target = items.find((i) => i.id === lastAction.reportId);
    if (!target) {
      setLastAction(null);
      return;
    }
    await updateReportReview(
      target,
      lastAction.previousStatus,
      target.adminNote ?? "",
      false,
    );
  }

  function renderReportCard(r: AdminReportItem, hideAuthorHeader = false) {
    const isReviewed = r.status === "REVIEWED";
    const isBusy = busyId === r.id;
    const isEditingNote = editingNoteId === r.id;
    const validLinks = r.links.filter((link) => /^https?:\/\//i.test(link));

    return (
      <article
        key={r.id}
        className={`bg-panel border border-line rounded-xl overflow-hidden transition-colors ${
          isReviewed
            ? "border-l-[3px] border-l-status-ok/60"
            : "border-l-[3px] border-l-brand-primary"
        }`}
      >
        {/* Top Meta Strip */}
        <div className="px-5 pt-4 pb-3 border-b border-line/70 flex flex-wrap items-center justify-between gap-3">
          {hideAuthorHeader ? (
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
              <span className="font-medium text-ink">Hafta: {r.weekLabel}</span>
              <span>•</span>
              <span>{r.createdAtLabel}</span>
            </div>
          ) : (
            <div className="flex items-center gap-3 min-w-0">
              <Link
                href={`/admin/participants/${r.authorId}`}
                className="shrink-0 group"
                title={`${r.authorName} profilini aç`}
              >
                {r.authorAvatarUrl ? (
                  <Image
                    src={r.authorAvatarUrl}
                    alt={r.authorHandle}
                    width={38}
                    height={38}
                    className="w-9 h-9 rounded-full object-cover border border-line group-hover:border-ink/40 transition-colors"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-brand-primary/15 border border-brand-primary/35 text-ink text-xs font-display font-semibold flex items-center justify-center group-hover:bg-brand-primary/25 transition-colors">
                    {r.authorInitials}
                  </div>
                )}
              </Link>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <Link
                    href={`/admin/participants/${r.authorId}`}
                    className="text-sm font-semibold text-ink hover:underline underline-offset-2 truncate"
                  >
                    {r.authorName}
                  </Link>
                  <span className="text-xs font-mono text-ink-muted">
                    @{r.authorHandle}
                  </span>
                  {r.teamName && (
                    <span className="text-xs px-2 py-0.5 rounded-md bg-canvas border border-line text-ink-muted font-medium">
                      {r.teamName}
                    </span>
                  )}
                </div>
                <div className="text-xs text-ink-muted mt-0.5">
                  Hafta: {r.weekLabel} — {r.createdAtLabel}
                </div>
              </div>
            </div>
          )}

          <span
            className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border shrink-0 ${
              isReviewed
                ? "bg-status-ok/10 border-status-ok/30 text-status-ok"
                : "bg-brand-primary/15 border-brand-primary/40 text-ink"
            }`}
          >
            {isReviewed ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>İncelendi</span>
              </>
            ) : (
              <span>İncelenmeyi bekliyor</span>
            )}
          </span>
        </div>

        {/* Main Reading Body */}
        <div className="px-5 py-4 space-y-4">
          <div className="space-y-2">
            <h2 className="font-display text-base sm:text-[17px] font-semibold leading-snug text-ink">
              {r.title}
            </h2>

            {r.completedItemLabels.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {r.completedItemLabels.map((lbl, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md bg-status-ok/10 border border-status-ok/25 text-status-ok"
                  >
                    <Check className="w-3 h-3 shrink-0" />
                    <span>{lbl}</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="pt-0.5">
            <MarkdownView content={r.content} size="base" />
          </div>

          {validLinks.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {validLinks.map((link, idx) => (
                <a
                  key={idx}
                  href={link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-mono px-2.5 py-1.5 rounded-lg bg-canvas border border-line text-ink hover:border-ink/30 transition-colors"
                >
                  <span>{link.replace(/^https?:\/\//, "").slice(0, 56)}</span>
                  <ExternalLink className="w-3 h-3 shrink-0 text-ink-muted" />
                </a>
              ))}
            </div>
          )}

          {r.blockers && (
            <div className="rounded-lg bg-brand-primary/10 border border-brand-primary/40 px-4 py-3 text-sm text-ink leading-relaxed">
              <div className="text-xs font-semibold text-ink mb-1">
                Takıldığı yer / destek notu
              </div>
              <div>{r.blockers}</div>
            </div>
          )}
        </div>

        {/* Action Footer — Distinct Pending vs Reviewed States */}
        <div className="px-5 py-3.5 bg-canvas/60 border-t border-line">
          {!isReviewed ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateReportReview(r, "REVIEWED");
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                value={notes[r.id] ?? ""}
                onChange={(e) =>
                  setNotes((cur) => ({ ...cur, [r.id]: e.target.value }))
                }
                placeholder="Kısa geri bildirim notu bırak (opsiyonel)..."
                className="flex-1 rounded-lg border border-line bg-panel px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/70"
              />
              <button
                type="submit"
                disabled={isBusy}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-primary hover:bg-brand-primaryHover text-brand-ink border border-ink/10 text-sm font-semibold px-4 py-2 transition-colors disabled:opacity-50 shrink-0"
              >
                <Check className="w-4 h-4" />
                <span>{isBusy ? "Kaydediliyor..." : "İncelendi işaretle"}</span>
              </button>
            </form>
          ) : isEditingNote ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateReportReview(r, "REVIEWED", notes[r.id] ?? "", false);
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                autoFocus
                value={notes[r.id] ?? ""}
                onChange={(e) =>
                  setNotes((cur) => ({ ...cur, [r.id]: e.target.value }))
                }
                placeholder="Yönetici notunu yaz..."
                className="flex-1 rounded-lg border border-line bg-panel px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/70"
              />
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="submit"
                  disabled={isBusy}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-primary hover:bg-brand-primaryHover text-brand-ink text-xs font-semibold px-3.5 py-2 transition-colors disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isBusy ? "Kaydediliyor..." : "Notu kaydet"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNotes((cur) => ({ ...cur, [r.id]: r.adminNote ?? "" }));
                    setEditingNoteId(null);
                  }}
                  className="rounded-lg border border-line bg-panel px-3 py-2 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
                >
                  Vazgeç
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-status-ok font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    İncelendi
                    {r.reviewedAtLabel ? ` (${r.reviewedAtLabel})` : ""}
                  </span>
                </div>
                {r.adminNote && (
                  <p className="text-sm text-ink flex items-start gap-2 pt-0.5">
                    <MessageSquare className="w-3.5 h-3.5 text-ink-muted mt-1 shrink-0" />
                    <span>{r.adminNote}</span>
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    setNotes((cur) => ({ ...cur, [r.id]: r.adminNote ?? "" }));
                    setEditingNoteId(r.id);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-panel hover:border-ink/30 px-3 py-1.5 text-xs font-medium text-ink transition-colors disabled:opacity-50"
                >
                  <Pencil className="w-3.5 h-3.5 text-ink-muted" />
                  <span>{r.adminNote ? "Notu düzenle" : "Not ekle"}</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    updateReportReview(r, "SUBMITTED", r.adminNote ?? "", true)
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-panel hover:border-ink/30 px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Tekrar incelemeye al</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </article>
    );
  }

  return (
    <div className="space-y-5">
      {/* Toolbar: Status Tabs + Search + Team Filter + Group Toggle */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center p-1 rounded-xl bg-panel border border-line">
            {(
              [
                ["SUBMITTED", "Bekleyenler", counts.pending],
                ["REVIEWED", "İncelenenler", counts.reviewed],
                ["ALL", "Tümü", counts.all],
              ] as const
            ).map(([val, label, count]) => {
              const active = filter === val;
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() => setFilter(val)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    active
                      ? "bg-brand-primary text-brand-ink"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  <span>{label}</span>
                  <span
                    className={`font-mono text-[11px] px-1.5 py-0.5 rounded-md ${
                      active
                        ? "bg-black/15 text-brand-ink"
                        : "bg-canvas text-ink-muted"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setGroupByAuthor((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
              groupByAuthor
                ? "bg-brand-primary/15 border-brand-primary/50 text-ink"
                : "bg-panel border-line text-ink-muted hover:text-ink"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Kişiye göre grupla</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Başlık, içerik, katılımcı veya takım ara..."
              className="w-full rounded-lg border border-line bg-panel pl-9 pr-9 py-2 text-sm text-ink placeholder:text-ink-muted/70"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Aramayı temizle"
                className="p-1 text-ink-muted hover:text-ink absolute right-2 top-1/2 -translate-y-1/2"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {teams.length > 0 && (
            <select
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value)}
              aria-label="Takıma göre filtrele"
              className="sm:w-52 rounded-lg border border-line bg-panel px-3 py-2 text-sm text-ink"
            >
              <option value="ALL">Tüm takımlar</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
              <option value="UNASSIGNED">Takımsız</option>
            </select>
          )}
        </div>
      </div>

      {/* Feedback & Undo Banners */}
      {errorMessage && (
        <div className="rounded-xl border border-status-alert/40 bg-status-alert/10 px-4 py-3 text-sm text-status-alert flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="p-1 hover:opacity-75"
            aria-label="Hatayı kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {lastAction && (
        <div className="rounded-xl border border-line bg-panel px-4 py-3 text-sm text-ink flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-status-ok shrink-0" />
            <span className="truncate">
              <strong className="font-semibold">{lastAction.title}</strong>{" "}
              {lastAction.nextStatus === "REVIEWED"
                ? "incelendi olarak işaretlendi."
                : "tekrar bekleyenlere alındı."}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={busyId === lastAction.reportId}
              onClick={handleUndo}
              className="inline-flex items-center gap-1 rounded-md border border-line bg-canvas hover:border-ink/30 px-2.5 py-1 text-xs font-medium text-ink transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Geri al</span>
            </button>
            <button
              type="button"
              onClick={() => setLastAction(null)}
              aria-label="Bildirimi kapat"
              className="p-1 text-ink-muted hover:text-ink"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Report List */}
      {visible.length === 0 ? (
        <div className="bg-panel border border-line rounded-xl p-8 text-center space-y-3">
          {filter === "SUBMITTED" && !query && teamFilter === "ALL" ? (
            <>
              <div className="w-10 h-10 rounded-full bg-status-ok/15 text-status-ok mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div className="font-display text-base font-semibold text-ink">
                Bekleyen rapor kalmadı
              </div>
              <p className="text-sm text-ink-muted max-w-md mx-auto">
                Gönderilen tüm raporlar incelendi. Geçmiş raporlara bakmak için incelenenler sekmesine geçebilirsin.
              </p>
              {counts.reviewed > 0 && (
                <button
                  type="button"
                  onClick={() => setFilter("REVIEWED")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas hover:border-ink/30 px-4 py-2 text-xs font-semibold text-ink transition-colors"
                >
                  <span>İncelenen raporları gör ({counts.reviewed})</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </>
          ) : (
            <>
              <div className="font-display text-base font-semibold text-ink">
                Eşleşen rapor bulunamadı
              </div>
              <p className="text-sm text-ink-muted">
                Arama metnini veya aktif filtreleri temizleyerek tüm raporları görebilirsin.
              </p>
              {(query || teamFilter !== "ALL") && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setTeamFilter("ALL");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas hover:border-ink/30 px-3.5 py-1.5 text-xs font-medium text-ink"
                >
                  Filtreleri temizle
                </button>
              )}
            </>
          )}
        </div>
      ) : groupByAuthor ? (
        <div className="space-y-7">
          {groupedByAuthor.map((group) => (
            <section key={group.authorId} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-line">
                <Link
                  href={`/admin/participants/${group.authorId}`}
                  className="inline-flex items-center gap-3 group"
                >
                  {group.authorAvatarUrl ? (
                    <Image
                      src={group.authorAvatarUrl}
                      alt={group.authorHandle}
                      width={36}
                      height={36}
                      className="w-9 h-9 rounded-full object-cover border border-line"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-brand-primary/15 border border-brand-primary/35 text-ink text-xs font-display font-semibold flex items-center justify-center">
                      {group.authorInitials}
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display text-base font-semibold text-ink group-hover:underline">
                        {group.authorName}
                      </span>
                      <span className="text-xs font-mono text-ink-muted">
                        @{group.authorHandle}
                      </span>
                      {group.teamName && (
                        <span className="text-xs px-2 py-0.5 rounded-md bg-panel border border-line text-ink-muted">
                          {group.teamName}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
                <span className="text-xs font-medium text-ink-muted">
                  {group.reports.length} rapor
                </span>
              </div>

              <div className="space-y-3.5">
                {group.reports.map((r) => renderReportCard(r, true))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((r) => renderReportCard(r, false))}
        </div>
      )}
    </div>
  );
}
