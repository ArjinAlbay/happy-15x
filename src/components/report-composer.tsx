"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Lock,
  Pencil,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type { TrackReportLockState } from "@/lib/schedule";
import { MarkdownView } from "./markdown-view";

interface LearningOption {
  id: string;
  title: string;
  groupTitle: string | null;
  trackTitle: string;
  completed: boolean;
  locked?: boolean;
  lockReason?: string | null;
}

interface TrackNotice {
  trackId: string;
  trackTitle: string;
  lockState: TrackReportLockState;
  message: string;
}

interface ReportItem {
  id: string;
  weekStart: string;
  weekLabel: string;
  title: string;
  content: string;
  completedItemLabels: string[];
  links: string[];
  blockers: string | null;
  adminNote: string | null;
  status: "SUBMITTED" | "REVIEWED" | "REVISION_REQUESTED";
  createdAtLabel: string;
}

const PAST_PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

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

export function ReportComposer({
  currentWeekLabel,
  initialSelectedItemId,
  initialEditReportId,
  isParticipant = false,
  learningOptions,
  recentGithubHints,
  initialReports,
  linkPlaceholder = "https://...",
  trackNotices = [],
  generalReportBlockedMessage = null,
}: {
  currentWeekLabel: string;
  initialSelectedItemId?: string;
  initialEditReportId?: string;
  isParticipant?: boolean;
  learningOptions: LearningOption[];
  recentGithubHints: Array<{ title: string; url: string; eventType: string }>;
  initialReports: ReportItem[];
  linkPlaceholder?: string;
  trackNotices?: TrackNotice[];
  generalReportBlockedMessage?: string | null;
}) {
  const router = useRouter();
  const preselectedOption = initialSelectedItemId
    ? learningOptions.find((o) => o.id === initialSelectedItemId && !o.locked)
    : undefined;
  const initialEditReport = initialEditReportId
    ? initialReports.find((r) => r.id === initialEditReportId)
    : undefined;

  const [title, setTitle] = useState(
    preselectedOption
      ? `${preselectedOption.trackTitle}: ${preselectedOption.title}`
      : "",
  );
  const [content, setContent] = useState("");
  const [linksText, setLinksText] = useState("");
  const [blockers, setBlockers] = useState("");
  const [selectedItemId, setSelectedItemId] = useState<string>(
    preselectedOption ? preselectedOption.id : "",
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Rapor düzenleme state
  const [editingId, setEditingId] = useState<string | null>(
    initialEditReport ? initialEditReport.id : null,
  );
  const [editTitle, setEditTitle] = useState(initialEditReport?.title ?? "");
  const [editContent, setEditContent] = useState(
    initialEditReport?.content ?? "",
  );
  const [editLinks, setEditLinks] = useState(
    initialEditReport ? initialEditReport.links.join("\n") : "",
  );
  const [editBlockers, setEditBlockers] = useState(
    initialEditReport?.blockers ?? "",
  );
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Geçmiş raporlar arama, filtre ve sayfalama
  const [historyQuery, setHistoryQuery] = useState("");
  const [historyStatus, setHistoryStatus] = useState<
    "ALL" | "SUBMITTED" | "REVIEWED" | "REVISION_REQUESTED"
  >("ALL");
  const [historyPage, setHistoryPage] = useState(1);
  const [historyPageSize, setHistoryPageSize] = useState<number>(10);

  const filteredReports = useMemo(() => {
    const q = historyQuery.trim().toLowerCase();
    return initialReports.filter((r) => {
      if (historyStatus !== "ALL" && r.status !== historyStatus) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.content.toLowerCase().includes(q) ||
        r.weekLabel.toLowerCase().includes(q) ||
        (r.blockers ?? "").toLowerCase().includes(q) ||
        (r.adminNote ?? "").toLowerCase().includes(q) ||
        r.completedItemLabels.some((lbl) => lbl.toLowerCase().includes(q))
      );
    });
  }, [initialReports, historyQuery, historyStatus]);

  const totalHistoryPages = Math.max(
    1,
    Math.ceil(filteredReports.length / historyPageSize),
  );
  const currentHistoryPage = Math.min(historyPage, totalHistoryPages);
  const historyRangeStart =
    filteredReports.length === 0
      ? 0
      : (currentHistoryPage - 1) * historyPageSize + 1;
  const historyRangeEnd = Math.min(
    filteredReports.length,
    currentHistoryPage * historyPageSize,
  );
  const pagedReports = useMemo(() => {
    const start = (currentHistoryPage - 1) * historyPageSize;
    return filteredReports.slice(start, start + historyPageSize);
  }, [filteredReports, currentHistoryPage, historyPageSize]);

  useEffect(() => {
    setHistoryPage(1);
  }, [historyQuery, historyStatus, historyPageSize]);

  const optionById = useMemo(
    () => new Map(learningOptions.map((o) => [o.id, o])),
    [learningOptions],
  );

  const groupedOptions = useMemo(() => {
    const groups = new Map<string, LearningOption[]>();
    for (const opt of learningOptions) {
      const list = groups.get(opt.trackTitle) ?? [];
      list.push(opt);
      groups.set(opt.trackTitle, list);
    }
    return Array.from(groups.entries());
  }, [learningOptions]);

  function handleTopicChange(nextId: string) {
    const prevOpt = selectedItemId ? optionById.get(selectedItemId) : undefined;
    const prevAutoTitle = prevOpt
      ? `${prevOpt.trackTitle}: ${prevOpt.title}`
      : "";
    const nextOpt = nextId ? optionById.get(nextId) : undefined;
    const nextAutoTitle = nextOpt
      ? `${nextOpt.trackTitle}: ${nextOpt.title}`
      : "";

    setSelectedItemId(nextId);
    if (!title.trim() || (prevAutoTitle && title === prevAutoTitle)) {
      setTitle(nextAutoTitle);
    }
  }

  const selectedOption = selectedItemId
    ? optionById.get(selectedItemId)
    : undefined;
  const revisionReports = useMemo(
    () => initialReports.filter((r) => r.status === "REVISION_REQUESTED"),
    [initialReports],
  );
  const revisionLockMessage =
    isParticipant && revisionReports.length > 0
      ? `Tekrar yazılması istenen ${revisionReports.length} raporun var. Yeni rapor yazmadan önce yukarıdaki "Tekrar Yazılması İstenen Raporlar" bölümünden mevcut raporunu düzenleyip tekrar gönder.`
      : null;
  const activeBlockMessage =
    revisionLockMessage ??
    (selectedOption?.locked
      ? (selectedOption.lockReason ??
        "Bu eğitim için rapor gönderimi şu an kapalıdır.")
      : !selectedItemId && generalReportBlockedMessage
        ? generalReportBlockedMessage
        : null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (activeBlockMessage) {
      setError(activeBlockMessage);
      return;
    }
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    const links = linksText
      .split(/\n|,/)
      .map((l) => l.trim())
      .filter(Boolean);

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          content,
          links,
          blockers,
          completedItemIds: selectedItemId ? [selectedItemId] : [],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Rapor gönderilemedi.");
      } else {
        setTitle("");
        setContent("");
        setLinksText("");
        setBlockers("");
        setSelectedItemId("");
        setHistoryPage(1);
        const completedCount = (data.completedItemIds ?? []).length;
        setSuccess(
          completedCount > 0
            ? "Harika iş! Raporun kaydedildi ve seçili konu tamamlandı — çalışma fiden biraz daha büyüdü!"
            : "Harika iş! Raporun kaydedildi.",
        );
        router.refresh();
      }
    } catch {
      setError("Bağlantı hatası oluştu.");
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(report: ReportItem) {
    setEditingId(report.id);
    setEditTitle(report.title);
    setEditContent(report.content);
    setEditLinks(report.links.join("\n"));
    setEditBlockers(report.blockers ?? "");
    setEditError(null);
    if (
      report.status === "REVISION_REQUESTED" &&
      typeof document !== "undefined"
    ) {
      requestAnimationFrame(() => {
        document
          .getElementById("revision-reports-card")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }

  async function saveEdit(id: string) {
    setEditSaving(true);
    setEditError(null);
    const links = editLinks
      .split(/\n|,/)
      .map((l) => l.trim())
      .filter(Boolean);

    try {
      const res = await fetch(`/api/reports/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle,
          content: editContent,
          links,
          blockers: editBlockers || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error ?? "Güncellenemedi.");
      } else {
        setEditingId(null);
        router.refresh();
      }
    } catch {
      setEditError("Bağlantı hatası.");
    } finally {
      setEditSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/reports/${id}`, { method: "DELETE" });
    if (res.ok) {
      router.refresh();
    }
  }

  function renderEditForm(
    report: ReportItem,
    saveLabel: string = "Değişiklikleri Kaydet",
  ) {
    return (
      <div className="space-y-3">
        <input
          type="text"
          value={editTitle}
          onChange={(e) => setEditTitle(e.target.value)}
          className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm font-medium text-ink"
        />
        <textarea
          rows={5}
          value={editContent}
          onChange={(e) => setEditContent(e.target.value)}
          className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink"
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <textarea
            rows={2}
            value={editLinks}
            onChange={(e) => setEditLinks(e.target.value)}
            placeholder="Linkler (her satıra bir URL)"
            className="w-full rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs font-mono text-ink"
          />
          <textarea
            rows={2}
            value={editBlockers}
            onChange={(e) => setEditBlockers(e.target.value)}
            placeholder="Takıldığın yer (opsiyonel)"
            className="w-full rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs text-ink"
          />
        </div>
        {editError && (
          <p className="text-xs text-status-alert">{editError}</p>
        )}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={editSaving}
            onClick={() => saveEdit(report.id)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-yellow hover:bg-brand-yellowHover text-brand-ink text-xs font-semibold px-3.5 py-1.5 border border-ink/15 disabled:opacity-50"
          >
            <Check className="w-3.5 h-3.5" />
            {editSaving ? "Kaydediliyor..." : saveLabel}
          </button>
          <button
            type="button"
            onClick={() => setEditingId(null)}
            className="rounded-lg border border-line px-3 py-1.5 text-xs text-ink-muted hover:text-ink"
          >
            Vazgeç
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {revisionReports.length > 0 && (
        <section
          id="revision-reports-card"
          className="rounded-xl border border-status-alert/40 bg-status-alert/5 p-5 space-y-4"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-status-alert shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold text-status-alert">
                Tekrar Yazılması İstenen Raporlar ({revisionReports.length})
              </h2>
              <p className="text-xs sm:text-sm text-ink-muted">
                {isParticipant
                  ? "Bu raporları düzenleyip tekrar göndermeden yeni rapor yazamaz ve diğer adımlara geçemezsin."
                  : "Katılımcının düzenleyip tekrar göndermesi beklenen raporlar."}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {revisionReports.map((rev) => {
              const isEditingRev = editingId === rev.id;
              return (
                <div
                  key={rev.id}
                  className="rounded-lg bg-panel border border-status-alert/30 p-4 space-y-3"
                >
                  {isEditingRev ? (
                    <>
                      <div>
                        <h3 className="font-display font-semibold text-base text-ink">
                          {rev.title}
                        </h3>
                        {rev.adminNote && (
                          <div className="mt-2 rounded-lg bg-status-alert/10 border border-status-alert/35 px-3.5 py-2.5 text-xs text-ink">
                            <span className="font-semibold text-status-alert">
                              Mentor notu:
                            </span>{" "}
                            {rev.adminNote}
                          </div>
                        )}
                      </div>
                      {renderEditForm(rev, "Güncelle ve Tekrar Gönder")}
                    </>
                  ) : (
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <h3 className="font-display font-semibold text-base text-ink">
                          {rev.title}
                        </h3>
                        {rev.adminNote ? (
                          <p className="text-xs text-ink">
                            <span className="font-semibold text-status-alert">
                              Mentor notu:
                            </span>{" "}
                            {rev.adminNote}
                          </p>
                        ) : (
                          <p className="text-xs text-ink-muted">
                            Mentor notu eklenmedi.
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => startEdit(rev)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-status-alert/40 bg-status-alert/10 hover:bg-status-alert/20 text-status-alert text-xs font-semibold px-3.5 py-2 transition-colors shrink-0"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Düzenle ve Tekrar Gönder</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {trackNotices.length > 0 && (
        <div className="space-y-2">
          {trackNotices.map((notice) => {
            const isGrace = notice.lockState === "GRACE_PERIOD";
            const isLastDay = notice.lockState === "LAST_DAY_LOCKED";
            return (
              <div
                key={notice.trackId}
                className={`rounded-xl border px-4 py-3 text-xs sm:text-sm flex items-start gap-2.5 ${
                  isGrace
                    ? "bg-brand-primary/15 border-brand-primary/50 text-ink"
                    : isLastDay
                      ? "bg-status-wait/10 border-status-wait/40 text-ink"
                      : "bg-status-alert/10 border-status-alert/40 text-status-alert"
                }`}
              >
                {isGrace ? (
                  <Clock className="w-4 h-4 shrink-0 mt-0.5" />
                ) : isLastDay ? (
                  <Lock className="w-4 h-4 shrink-0 mt-0.5 text-status-wait" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{notice.message}</span>
              </div>
            );
          })}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-panel border border-line rounded-xl p-6 space-y-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-ink">
            Yeni Rapor Yaz
          </h2>
          <span className="text-xs font-mono text-ink-muted">
            Hafta: {currentWeekLabel}
          </span>
        </div>

        <label className="block">
          <span className="text-xs font-medium text-ink">
            Eğitim konusu (opsiyonel — en fazla 1 konu)
          </span>
          <select
            value={selectedItemId}
            onChange={(e) => handleTopicChange(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-line bg-canvas px-3.5 py-2 text-sm text-ink"
          >
            <option value="">Genel rapor (konu seçilmedi)</option>
            {groupedOptions.map(([trackTitle, items]) => (
              <optgroup key={trackTitle} label={trackTitle}>
                {items.map((opt) => (
                  <option
                    key={opt.id}
                    value={opt.id}
                    disabled={Boolean(opt.locked)}
                  >
                    {opt.locked ? "🔒 " : opt.completed ? "✓ " : ""}
                    {opt.groupTitle ? `${opt.groupTitle} — ` : ""}
                    {opt.title}
                    {opt.locked
                      ? " (Rapor kapalı)"
                      : opt.completed
                        ? " (Tamamlandı)"
                        : ""}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        {recentGithubHints.length > 0 && (
          <div className="rounded-lg bg-canvas border border-line px-3.5 py-2.5">
            <div className="text-xs font-medium text-ink mb-1">
              Bu haftaki GitHub hareketlerin (hatırlatma için):
            </div>
            <ul className="space-y-1">
              {recentGithubHints.map((ev, idx) => (
                <li key={idx} className="text-xs text-ink-muted truncate">
                  <span className="font-mono mr-1.5">[{ev.eventType}]</span>
                  <a
                    href={ev.url}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:underline text-ink"
                  >
                    {ev.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        <label className="block">
          <span className="text-xs font-medium text-ink">Başlık</span>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Örn: Python döngüler ve Chapter 1 notları"
            className="mt-1.5 w-full rounded-lg border border-line bg-canvas px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/70"
          />
        </label>

        <label className="block">
          <span className="text-xs font-medium text-ink">
            Bu hafta neler yaptın / neleri bitirdin? (Markdown destekler)
          </span>
          <textarea
            required
            rows={5}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="- Bitirdiğin konular, çıkardığın notlar, `kod` veya proje ilerlemesi..."
            className="mt-1.5 w-full rounded-lg border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink leading-relaxed placeholder:text-ink-muted/70"
          />
        </label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-ink">
              Linkler (opsiyonel — her satıra bir URL)
            </span>
            <textarea
              rows={3}
              value={linksText}
              onChange={(e) => setLinksText(e.target.value)}
              placeholder={linkPlaceholder}
              className="mt-1.5 w-full rounded-lg border border-line bg-canvas px-3 py-2 text-xs font-mono text-ink placeholder:text-ink-muted/70"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-ink">
              Takıldığın / destek istediğin bir yer var mı? (opsiyonel)
            </span>
            <textarea
              rows={3}
              value={blockers}
              onChange={(e) => setBlockers(e.target.value)}
              placeholder="Varsa kısaca yaz, konuşup çözelim."
              className="mt-1.5 w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
            />
          </label>
        </div>

        {activeBlockMessage && (
          <div className="rounded-lg border border-status-alert/35 bg-status-alert/10 px-4 py-2.5 text-xs sm:text-sm text-status-alert flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0" />
            <span>{activeBlockMessage}</span>
          </div>
        )}
        {error && !activeBlockMessage && (
          <div className="rounded-lg border border-status-alert/30 bg-status-alert/5 px-4 py-2.5 text-sm text-status-alert">
            {error}
          </div>
        )}
        {success && (
          <div className="rounded-lg border border-status-ok/35 bg-status-ok/10 px-4 py-2.5 text-sm text-status-ok flex items-center gap-2">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || Boolean(activeBlockMessage)}
          className="rounded-lg bg-brand-yellow hover:bg-brand-yellowHover text-brand-ink font-semibold text-sm px-5 py-2.5 border border-ink/15 disabled:opacity-50 transition-colors"
        >
          {submitting
            ? "Gönderiliyor..."
            : revisionLockMessage
              ? "Önce Tekrar İstenen Raporu Düzenle"
              : activeBlockMessage
                ? "Rapor Gönderimi Kapalı"
                : "Raporu Kaydet"}
        </button>
      </form>

      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <h2 className="font-display text-lg font-semibold text-ink">
            Geçmiş Raporların ({initialReports.length})
          </h2>

          {initialReports.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-56">
                <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={historyQuery}
                  onChange={(e) => setHistoryQuery(e.target.value)}
                  placeholder="Rapor veya konu ara..."
                  className="w-full rounded-lg border border-line bg-panel pl-8 pr-7 py-1.5 text-xs text-ink placeholder:text-ink-muted/70"
                />
                {historyQuery && (
                  <button
                    type="button"
                    onClick={() => setHistoryQuery("")}
                    aria-label="Aramayı temizle"
                    className="p-1 text-ink-muted hover:text-ink absolute right-1 top-1/2 -translate-y-1/2"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              <select
                value={historyStatus}
                onChange={(e) =>
                  setHistoryStatus(
                    e.target.value as
                      | "ALL"
                      | "SUBMITTED"
                      | "REVIEWED"
                      | "REVISION_REQUESTED",
                  )
                }
                aria-label="Rapor durumuna göre filtrele"
                className="rounded-lg border border-line bg-panel px-2.5 py-1.5 text-xs text-ink"
              >
                <option value="ALL">Tümü</option>
                <option value="SUBMITTED">Gönderildi</option>
                <option value="REVIEWED">İncelendi</option>
                <option value="REVISION_REQUESTED">Tekrar Yazılmalı</option>
              </select>
            </div>
          )}
        </div>

        {initialReports.length === 0 ? (
          <div className="bg-panel border border-line rounded-xl p-6 text-sm text-ink-muted">
            Henüz rapor eklemedin. Yukarıdan ilk raporunu paylaşabilirsin.
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="bg-panel border border-line rounded-xl p-6 text-sm text-ink-muted flex flex-wrap items-center justify-between gap-2">
            <span>Arama veya filtreyle eşleşen rapor bulunamadı.</span>
            <button
              type="button"
              onClick={() => {
                setHistoryQuery("");
                setHistoryStatus("ALL");
              }}
              className="text-xs font-medium text-ink underline underline-offset-4"
            >
              Filtreleri temizle
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {pagedReports.map((report) => {
              const isRevision = report.status === "REVISION_REQUESTED";
              const isEditing =
                editingId === report.id && !isRevision;

              return (
                <article
                  key={report.id}
                  className={`border rounded-xl p-5 space-y-3 ${
                    isRevision
                      ? "border-status-alert/40 bg-status-alert/5"
                      : "bg-panel border-line"
                  }`}
                >
                  {isEditing ? (
                    renderEditForm(report)
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <h3 className="font-display font-semibold text-base text-ink">
                              {report.title}
                            </h3>
                            {isRevision ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full border bg-status-alert/10 border-status-alert/40 text-status-alert">
                                <AlertTriangle className="w-3 h-3" />
                                Tekrar Yazılmalı
                              </span>
                            ) : (
                              <span
                                className={`text-xs px-2 py-0.5 rounded-full border ${
                                  report.status === "REVIEWED"
                                    ? "bg-status-ok/10 border-status-ok/30 text-status-ok"
                                    : "bg-canvas border-line text-ink-muted"
                                }`}
                              >
                                {report.status === "REVIEWED"
                                  ? "İncelendi"
                                  : "Gönderildi"}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-ink-muted mt-0.5">
                            Hafta: {report.weekLabel} — {report.createdAtLabel}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEdit(report)}
                            title="Raporu düzenle"
                            className="p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-canvas transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          {report.status !== "REVISION_REQUESTED" && (
                            <button
                              type="button"
                              onClick={() => handleDelete(report.id)}
                              title="Raporu sil"
                              className="p-1.5 rounded-md text-ink-muted hover:text-status-alert hover:bg-canvas transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      {report.completedItemLabels.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {report.completedItemLabels.map((lbl, idx) => (
                            <span
                              key={idx}
                              className="text-[11px] px-2 py-0.5 rounded bg-status-ok/10 border border-status-ok/30 text-status-ok"
                            >
                              ✓ {lbl}
                            </span>
                          ))}
                        </div>
                      )}

                      <MarkdownView content={report.content} />

                      {report.links.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {report.links
                            .filter((link) => /^https?:\/\//i.test(link))
                            .map((link, idx) => (
                              <a
                                key={idx}
                                href={link}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-mono px-2.5 py-1 rounded-md bg-canvas border border-line text-ink hover:underline"
                              >
                                {link.replace(/^https?:\/\//, "").slice(0, 48)}
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            ))}
                        </div>
                      )}

                      {report.blockers && (
                        <div className="rounded-lg bg-brand-yellow/15 border border-brand-yellow/60 px-3.5 py-2.5 text-xs text-ink">
                          <span className="font-semibold">Takıldığın yer:</span>{" "}
                          {report.blockers}
                        </div>
                      )}

                      {report.adminNote && (
                        <div className="rounded-lg bg-canvas border border-line px-3.5 py-2.5 text-xs text-ink">
                          <span className="font-semibold">Yönetici notu:</span>{" "}
                          {report.adminNote}
                        </div>
                      )}
                    </>
                  )}
                </article>
              );
            })}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs text-ink-muted">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono">
                  {historyRangeStart}–{historyRangeEnd} /{" "}
                  {filteredReports.length} rapor
                </span>
                <label className="inline-flex items-center gap-1.5">
                  <span>Sayfa başı:</span>
                  <select
                    value={historyPageSize}
                    onChange={(e) => setHistoryPageSize(Number(e.target.value))}
                    aria-label="Sayfa başına rapor sayısı"
                    className="rounded-md border border-line bg-panel px-2 py-1 text-xs font-mono text-ink"
                  >
                    {PAST_PAGE_SIZE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt} rapor
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {totalHistoryPages > 1 && (
                <nav
                  aria-label="Geçmiş raporlar sayfalama"
                  className="flex flex-wrap items-center gap-1"
                >
                  <button
                    type="button"
                    disabled={currentHistoryPage <= 1}
                    onClick={() =>
                      setHistoryPage(Math.max(1, currentHistoryPage - 1))
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-line bg-panel hover:border-ink/30 px-2.5 py-1 text-xs font-medium text-ink disabled:opacity-40 disabled:pointer-events-none transition-colors"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Önceki</span>
                  </button>

                  {getPageNumbers(currentHistoryPage, totalHistoryPages).map(
                    (entry, idx) =>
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
                          aria-current={
                            entry === currentHistoryPage ? "page" : undefined
                          }
                          onClick={() => setHistoryPage(entry)}
                          className={`min-w-7 rounded-md border px-2 py-1 text-xs font-mono transition-colors ${
                            entry === currentHistoryPage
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
                    disabled={currentHistoryPage >= totalHistoryPages}
                    onClick={() =>
                      setHistoryPage(
                        Math.min(totalHistoryPages, currentHistoryPage + 1),
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-line bg-panel hover:border-ink/30 px-2.5 py-1 text-xs font-medium text-ink disabled:opacity-40 disabled:pointer-events-none transition-colors"
                  >
                    <span>Sonraki</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </nav>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
