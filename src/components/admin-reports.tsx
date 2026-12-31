"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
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
  status: "SUBMITTED" | "REVIEWED" | "REVISION_REQUESTED";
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

type StatusTab = "SUBMITTED" | "REVIEWED" | "REVISION_REQUESTED" | "ALL";

const GROUP_PAGE_SIZE_OPTIONS = [5, 10, 20] as const;
const FLAT_PAGE_SIZE_OPTIONS = [25, 50, 100] as const;

function getPageNumbers(current: number, total: number): Array<number | "..."> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | "..."> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("...");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("...");
  pages.push(total);
  return pages;
}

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
  const [groupByAuthor, setGroupByAuthor] = useState(true);
  const [page, setPage] = useState(1);
  const [groupPageSize, setGroupPageSize] = useState<number>(5);
  const [flatPageSize, setFlatPageSize] = useState<number>(25);
  const [collapsedAuthors, setCollapsedAuthors] = useState<
    Record<string, boolean>
  >({});
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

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
    previousStatus: "SUBMITTED" | "REVIEWED" | "REVISION_REQUESTED";
    nextStatus: "SUBMITTED" | "REVIEWED" | "REVISION_REQUESTED";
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
    let revisionRequested = 0;
    for (const r of items) {
      if (r.status === "SUBMITTED") pending++;
      else if (r.status === "REVISION_REQUESTED") revisionRequested++;
      else reviewed++;
    }
    return { pending, reviewed, revisionRequested, all: items.length };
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
        (r.blockers ?? "").toLowerCase().includes(q) ||
        r.completedItemLabels.some((lbl) => lbl.toLowerCase().includes(q))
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

  const activePageSize = groupByAuthor ? groupPageSize : flatPageSize;
  const totalUnitCount = groupByAuthor ? groupedByAuthor.length : visible.length;
  const totalPages = Math.max(1, Math.ceil(totalUnitCount / activePageSize));
  const currentPage = Math.min(page, totalPages);
  const rangeStart =
    totalUnitCount === 0 ? 0 : (currentPage - 1) * activePageSize + 1;
  const rangeEnd = Math.min(totalUnitCount, currentPage * activePageSize);

  const pagedGroups = useMemo(() => {
    if (!groupByAuthor) return [];
    const start = (currentPage - 1) * groupPageSize;
    return groupedByAuthor.slice(start, start + groupPageSize);
  }, [groupByAuthor, groupedByAuthor, currentPage, groupPageSize]);

  const pagedFlatReports = useMemo(() => {
    if (groupByAuthor) return [];
    const start = (currentPage - 1) * flatPageSize;
    return visible.slice(start, start + flatPageSize);
  }, [groupByAuthor, visible, currentPage, flatPageSize]);

  useEffect(() => {
    setPage(1);
  }, [filter, teamFilter, query, groupByAuthor, groupPageSize, flatPageSize]);

  function toggleAuthorGroup(authorId: string) {
    setCollapsedAuthors((cur) => ({ ...cur, [authorId]: !cur[authorId] }));
  }

  function toggleRow(id: string) {
    setExpandedIds((cur) => ({ ...cur, [id]: !cur[id] }));
  }

  async function updateReportReview(
    report: AdminReportItem,
    nextStatus: "SUBMITTED" | "REVIEWED" | "REVISION_REQUESTED",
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
        setErrorMessage(
          data.error ?? "Rapor güncellenemedi. Lütfen tekrar dene.",
        );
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
      if (nextStatus === "REVIEWED" && filter === "SUBMITTED") {
        setExpandedIds((cur) => {
          const next = { ...cur };
          delete next[report.id];
          return next;
        });
      }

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

  function renderReportRow(r: AdminReportItem, hideAuthorColumn = false) {
    const isReviewed = r.status === "REVIEWED";
    const isOpen = Boolean(expandedIds[r.id]);
    const isBusy = busyId === r.id;
    const isEditingNote = editingNoteId === r.id;
    const validLinks = r.links.filter((link) => /^https?:\/\//i.test(link));

    return (
      <div
        key={r.id}
        className={`transition-colors ${isOpen ? "bg-canvas/40" : ""}`}
      >
        {/* Minimal Clickable Table Row */}
        <div
          role="button"
          tabIndex={0}
          aria-expanded={isOpen}
          onClick={() => toggleRow(r.id)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              toggleRow(r.id);
            }
          }}
          className={`w-full text-left px-4 py-3 cursor-pointer hover:bg-canvas/70 transition-colors grid items-center gap-3 ${
            hideAuthorColumn
              ? "grid-cols-[auto_1fr_auto] md:grid-cols-[auto_1fr_130px_110px]"
              : "grid-cols-[auto_1fr_auto] md:grid-cols-[auto_190px_1fr_105px_125px_104px]"
          }`}
        >
          {/* Expand Chevron */}
          <span className="text-ink-muted flex items-center justify-center w-4 h-4 shrink-0">
            {isOpen ? (
              <ChevronDown className="w-4 h-4 text-ink" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </span>

          {/* Author Column (desktop) */}
          {!hideAuthorColumn && (
            <div className="hidden md:flex items-center gap-2.5 min-w-0">
              {r.authorAvatarUrl ? (
                <Image
                  src={r.authorAvatarUrl}
                  alt={r.authorHandle}
                  width={26}
                  height={26}
                  className="w-6 h-6 rounded-full object-cover border border-line shrink-0"
                />
              ) : (
                <span className="w-6 h-6 rounded-full bg-brand-primary/15 border border-brand-primary/35 text-ink text-[10px] font-display font-semibold flex items-center justify-center shrink-0">
                  {r.authorInitials}
                </span>
              )}
              <Link
                href={`/admin/participants/${r.authorId}`}
                onClick={(e) => e.stopPropagation()}
                className="text-sm font-medium text-ink hover:underline underline-offset-2 truncate"
              >
                {r.authorName}
              </Link>
            </div>
          )}

          {/* Title + Mobile Meta */}
          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm font-medium text-ink truncate">
                {r.title}
              </span>
              {r.status === "REVISION_REQUESTED" && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-status-alert/10 border border-status-alert/40 text-status-alert shrink-0">
                  <AlertTriangle className="w-3 h-3" />
                  <span>Tekrar İstendi</span>
                </span>
              )}
              {r.blockers && (
                <span
                  title="Destek / takıldığı nokta notu var"
                  className="inline-flex items-center text-status-wait shrink-0"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                </span>
              )}
              {r.adminNote && (
                <span
                  title="Yönetici notu var"
                  className="inline-flex items-center text-ink-muted shrink-0"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                </span>
              )}
            </div>
            {/* Mobile compact subtitle */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-muted mt-0.5 md:hidden">
              {!hideAuthorColumn && (
                <span className="font-medium text-ink/90">{r.authorName}</span>
              )}
              {r.teamName && !hideAuthorColumn && <span>{r.teamName}</span>}
              <span className="font-mono text-[11px]">{r.createdAtLabel}</span>
            </div>
          </div>

          {/* Team Column (desktop) */}
          {!hideAuthorColumn && (
            <div className="hidden md:block text-xs text-ink-muted truncate">
              {r.teamName ?? "—"}
            </div>
          )}

          {/* Date Column (desktop) */}
          <div className="hidden md:block text-xs font-mono text-ink-muted truncate">
            {r.createdAtLabel}
          </div>

          {/* Status Pill */}
          <div className="flex items-center justify-end shrink-0">
            {isReviewed ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-status-ok/10 border border-status-ok/30 text-status-ok">
                <CheckCircle2 className="w-3 h-3" />
                <span>İncelendi</span>
              </span>
            ) : r.status === "REVISION_REQUESTED" ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-status-alert/10 border border-status-alert/40 text-status-alert">
                <AlertTriangle className="w-3 h-3" />
                <span>Tekrar İstendi</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full bg-brand-primary/15 border border-brand-primary/40 text-ink">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-primary" />
                <span>Bekliyor</span>
              </span>
            )}
          </div>
        </div>

        {/* Expanded Dropdown Content */}
        {isOpen && (
          <div className="px-4 sm:px-6 pb-4 pt-1">
            <div className="rounded-xl bg-panel border border-line overflow-hidden">
              {/* Sub-header with full title, week & profile link */}
              <div className="px-4 py-3 border-b border-line/70 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <Link
                    href={`/admin/participants/${r.authorId}`}
                    className="font-semibold text-ink hover:underline underline-offset-2"
                  >
                    {r.authorName}
                  </Link>
                  <span className="font-mono">@{r.authorHandle}</span>
                  {r.teamName && (
                    <span className="px-1.5 py-0.5 rounded bg-canvas border border-line">
                      {r.teamName}
                    </span>
                  )}
                  <span>Hafta: {r.weekLabel}</span>
                </div>

                <Link
                  href={`/admin/participants/${r.authorId}`}
                  className="inline-flex items-center gap-1 text-ink hover:underline underline-offset-2 font-medium shrink-0"
                >
                  <span>Katılımcı profili</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {/* Body */}
              <div className="px-4 py-4 space-y-3.5">
                <h3 className="font-display text-base font-semibold text-ink leading-snug">
                  {r.title}
                </h3>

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

                <MarkdownView content={r.content} size="base" />

                {validLinks.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {validLinks.map((link, idx) => (
                      <a
                        key={idx}
                        href={link}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-md bg-canvas border border-line text-ink hover:border-ink/30 transition-colors"
                      >
                        <span>
                          {link.replace(/^https?:\/\//, "").slice(0, 56)}
                        </span>
                        <ExternalLink className="w-3 h-3 shrink-0 text-ink-muted" />
                      </a>
                    ))}
                  </div>
                )}

                {r.blockers && (
                  <div className="rounded-lg bg-brand-primary/10 border border-brand-primary/40 px-3.5 py-2.5 text-sm text-ink leading-relaxed">
                    <span className="text-xs font-semibold block mb-0.5">
                      Takıldığı yer / destek notu
                    </span>
                    {r.blockers}
                  </div>
                )}
              </div>

              {/* Review Action Bar */}
              <div className="px-4 py-3 bg-canvas/60 border-t border-line">
                {!isReviewed ? (
                  <div className="space-y-2.5">
                    {r.status === "REVISION_REQUESTED" && (
                      <div className="rounded-lg bg-status-alert/10 border border-status-alert/35 px-3.5 py-2.5 text-xs sm:text-sm text-ink">
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-status-alert mb-0.5">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Tekrar yazılması istendi
                        </span>
                        {r.adminNote ? (
                          <p>
                            <span className="font-semibold">Not:</span>{" "}
                            {r.adminNote}
                          </p>
                        ) : (
                          <p className="text-ink-muted">
                            Katılımcıya iletilecek not eklenmedi.
                          </p>
                        )}
                      </div>
                    )}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        updateReportReview(r, "REVIEWED");
                      }}
                      className="flex flex-col sm:flex-row gap-2"
                    >
                      <input
                        type="text"
                        value={notes[r.id] ?? ""}
                        onChange={(e) =>
                          setNotes((cur) => ({ ...cur, [r.id]: e.target.value }))
                        }
                        placeholder="Kısa geri bildirim notu (opsiyonel)..."
                        className="flex-1 rounded-lg border border-line bg-panel px-3 py-1.5 text-sm text-ink placeholder:text-ink-muted/70"
                      />
                      <div className="flex flex-col sm:flex-row gap-2 shrink-0">
                        <button
                          type="submit"
                          disabled={isBusy}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-primary hover:bg-brand-primaryHover text-brand-ink border border-ink/10 text-xs font-semibold px-3.5 py-2 transition-colors disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>
                            {isBusy ? "Kaydediliyor..." : "İncelendi işaretle"}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            updateReportReview(r, "REVISION_REQUESTED")
                          }
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-status-alert/40 bg-status-alert/5 hover:bg-status-alert/15 text-status-alert text-xs font-semibold px-3.5 py-2 transition-colors disabled:opacity-50"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>
                            {r.status === "REVISION_REQUESTED"
                              ? "Tekrar İste / Notu Güncelle"
                              : "Tekrar İste"}
                          </span>
                        </button>
                      </div>
                    </form>
                  </div>
                ) : isEditingNote ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      updateReportReview(r, "REVIEWED", notes[r.id] ?? "", false);
                    }}
                    className="flex flex-col sm:flex-row gap-2"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={notes[r.id] ?? ""}
                      onChange={(e) =>
                        setNotes((cur) => ({ ...cur, [r.id]: e.target.value }))
                      }
                      placeholder="Yönetici notunu yaz..."
                      className="flex-1 rounded-lg border border-line bg-panel px-3 py-1.5 text-sm text-ink placeholder:text-ink-muted/70"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="submit"
                        disabled={isBusy}
                        className="inline-flex items-center gap-1 rounded-lg bg-brand-primary hover:bg-brand-primaryHover text-brand-ink text-xs font-semibold px-3 py-1.5 disabled:opacity-50"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{isBusy ? "Kaydediliyor..." : "Kaydet"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNotes((cur) => ({
                            ...cur,
                            [r.id]: r.adminNote ?? "",
                          }));
                          setEditingNoteId(null);
                        }}
                        className="rounded-lg border border-line bg-panel px-2.5 py-1.5 text-xs text-ink-muted hover:text-ink"
                      >
                        Vazgeç
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-xs text-status-ok font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          İncelendi
                          {r.reviewedAtLabel ? ` (${r.reviewedAtLabel})` : ""}
                        </span>
                      </div>
                      {r.adminNote && (
                        <p className="text-xs sm:text-sm text-ink">
                          Not: {r.adminNote}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setNotes((cur) => ({
                            ...cur,
                            [r.id]: r.adminNote ?? "",
                          }));
                          setEditingNoteId(r.id);
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-line bg-panel hover:border-ink/30 px-2.5 py-1 text-xs font-medium text-ink transition-colors disabled:opacity-50"
                      >
                        <Pencil className="w-3 h-3 text-ink-muted" />
                        <span>{r.adminNote ? "Notu düzenle" : "Not ekle"}</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          updateReportReview(
                            r,
                            "REVISION_REQUESTED",
                            notes[r.id] ?? r.adminNote ?? "",
                            true,
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-status-alert/40 bg-status-alert/5 hover:bg-status-alert/15 px-2.5 py-1 text-xs font-medium text-status-alert transition-colors disabled:opacity-50"
                      >
                        <AlertTriangle className="w-3 h-3" />
                        <span>Tekrar İste</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          updateReportReview(
                            r,
                            "SUBMITTED",
                            r.adminNote ?? "",
                            true,
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-line bg-panel hover:border-ink/30 px-2.5 py-1 text-xs font-medium text-ink-muted hover:text-ink transition-colors disabled:opacity-50"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Tekrar incelemeye al</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Compact Filter & Search Toolbar */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="inline-flex items-center p-1 rounded-xl bg-panel border border-line">
            {(
              [
                ["SUBMITTED", "Bekleyenler", counts.pending],
                ["REVISION_REQUESTED", "Tekrar İstenenler", counts.revisionRequested],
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
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    active
                      ? "bg-brand-primary text-brand-ink"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  <span>{label}</span>
                  <span
                    className={`font-mono text-[11px] px-1.5 py-0.5 rounded ${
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
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              groupByAuthor
                ? "bg-brand-primary/15 border-brand-primary/50 text-ink"
                : "bg-panel border-line text-ink-muted hover:text-ink"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Kişiye göre grupla</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Başlık, içerik, konu, katılımcı veya takım ara..."
              className="w-full rounded-lg border border-line bg-panel pl-9 pr-8 py-1.5 text-sm text-ink placeholder:text-ink-muted/70"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Aramayı temizle"
                className="p-1 text-ink-muted hover:text-ink absolute right-1.5 top-1/2 -translate-y-1/2"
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
              className="sm:w-48 rounded-lg border border-line bg-panel px-3 py-1.5 text-sm text-ink"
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
        <div className="rounded-lg border border-status-alert/40 bg-status-alert/10 px-3.5 py-2.5 text-xs sm:text-sm text-status-alert flex items-center justify-between gap-3">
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
        <div className="rounded-lg border border-line bg-panel px-3.5 py-2.5 text-xs sm:text-sm text-ink flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-status-ok shrink-0" />
            <span className="truncate">
              <strong className="font-semibold">{lastAction.title}</strong>{" "}
              {lastAction.nextStatus === "REVIEWED"
                ? "incelendi olarak işaretlendi."
                : lastAction.nextStatus === "REVISION_REQUESTED"
                  ? "tekrar yazılması için istendi."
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

      {/* Minimal Table / Expandable List */}
      {visible.length === 0 ? (
        <div className="bg-panel border border-line rounded-xl p-8 text-center space-y-3">
          {filter === "SUBMITTED" && !query && teamFilter === "ALL" ? (
            <>
              <div className="w-9 h-9 rounded-full bg-status-ok/15 text-status-ok mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div className="font-display text-base font-semibold text-ink">
                Bekleyen rapor kalmadı
              </div>
              <p className="text-sm text-ink-muted max-w-md mx-auto">
                Gönderilen tüm raporlar incelendi.
              </p>
              {counts.reviewed > 0 && (
                <button
                  type="button"
                  onClick={() => setFilter("REVIEWED")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas hover:border-ink/30 px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors"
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
        <div className="space-y-4">
          {pagedGroups.map((group) => {
            const isCollapsed = Boolean(collapsedAuthors[group.authorId]);
            return (
              <section
                key={group.authorId}
                className="bg-panel border border-line rounded-xl overflow-hidden"
              >
                <div
                  role="button"
                  tabIndex={0}
                  aria-expanded={!isCollapsed}
                  onClick={() => toggleAuthorGroup(group.authorId)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggleAuthorGroup(group.authorId);
                    }
                  }}
                  className="px-4 py-2.5 bg-canvas/60 border-b border-line flex items-center justify-between gap-3 cursor-pointer hover:bg-canvas transition-colors"
                >
                  <div className="inline-flex items-center gap-2.5 min-w-0">
                    <span className="text-ink-muted flex items-center justify-center w-4 h-4 shrink-0">
                      {isCollapsed ? (
                        <ChevronRight className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-ink" />
                      )}
                    </span>
                    <Link
                      href={`/admin/participants/${group.authorId}`}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-2.5 min-w-0 group"
                    >
                      {group.authorAvatarUrl ? (
                        <Image
                          src={group.authorAvatarUrl}
                          alt={group.authorHandle}
                          width={26}
                          height={26}
                          className="w-6 h-6 rounded-full object-cover border border-line shrink-0"
                        />
                      ) : (
                        <span className="w-6 h-6 rounded-full bg-brand-primary/15 border border-brand-primary/35 text-ink text-[10px] font-display font-semibold flex items-center justify-center shrink-0">
                          {group.authorInitials}
                        </span>
                      )}
                      <span className="text-sm font-semibold text-ink group-hover:underline truncate">
                        {group.authorName}
                      </span>
                      <span className="text-xs font-mono text-ink-muted hidden sm:inline">
                        @{group.authorHandle}
                      </span>
                      {group.teamName && (
                        <span className="text-xs text-ink-muted hidden sm:inline">
                          — {group.teamName}
                        </span>
                      )}
                    </Link>
                  </div>
                  <span className="text-xs font-mono text-ink-muted shrink-0">
                    {group.reports.length} rapor
                  </span>
                </div>

                {!isCollapsed && (
                  <div className="divide-y divide-line">
                    {group.reports.map((r) => renderReportRow(r, true))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="bg-panel border border-line rounded-xl overflow-hidden">
          {/* Desktop Table Column Header */}
          <div className="hidden md:grid grid-cols-[auto_190px_1fr_105px_125px_104px] items-center gap-3 px-4 py-2.5 bg-canvas/60 border-b border-line text-xs font-medium text-ink-muted">
            <span className="w-4" />
            <span>Katılımcı</span>
            <span>Rapor</span>
            <span>Takım</span>
            <span>Tarih</span>
            <span className="text-right">Durum</span>
          </div>

          <div className="divide-y divide-line">
            {pagedFlatReports.map((r) => renderReportRow(r, false))}
          </div>
        </div>
      )}

      {/* Pagination Bar */}
      {visible.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs text-ink-muted">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono">
              {groupByAuthor
                ? `${rangeStart}–${rangeEnd} / ${totalUnitCount} katılımcı (${visible.length} rapor)`
                : `${rangeStart}–${rangeEnd} / ${totalUnitCount} rapor`}
            </span>
            <label className="inline-flex items-center gap-1.5">
              <span>Sayfa başı:</span>
              <select
                value={activePageSize}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (groupByAuthor) setGroupPageSize(val);
                  else setFlatPageSize(val);
                }}
                aria-label="Sayfa başına gösterim sayısı"
                className="rounded-md border border-line bg-panel px-2 py-1 text-xs font-mono text-ink"
              >
                {(groupByAuthor
                  ? GROUP_PAGE_SIZE_OPTIONS
                  : FLAT_PAGE_SIZE_OPTIONS
                ).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt} {groupByAuthor ? "kişi" : "rapor"}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Sayfalama"
              className="flex flex-wrap items-center gap-1"
            >
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage(Math.max(1, currentPage - 1))}
                className="inline-flex items-center gap-1 rounded-md border border-line bg-panel hover:border-ink/30 px-2.5 py-1 text-xs font-medium text-ink disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Önceki</span>
              </button>

              {getPageNumbers(currentPage, totalPages).map((entry, idx) =>
                entry === "..." ? (
                  <span
                    key={`ellipsis-${idx}`}
                    className="px-1.5 text-ink-muted select-none"
                  >
                    …
                  </span>
                ) : (
                  <button
                    key={entry}
                    type="button"
                    aria-current={entry === currentPage ? "page" : undefined}
                    onClick={() => setPage(entry)}
                    className={`min-w-7 rounded-md border px-2 py-1 text-xs font-mono transition-colors ${
                      entry === currentPage
                        ? "bg-brand-primary border-ink/15 text-brand-ink font-semibold"
                        : "bg-panel border-line text-ink hover:border-ink/30"
                    }`}
                  >
                    {entry}
                  </button>
                ),
              )}

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
                className="inline-flex items-center gap-1 rounded-md border border-line bg-panel hover:border-ink/30 px-2.5 py-1 text-xs font-medium text-ink disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                <span>Sonraki</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}
