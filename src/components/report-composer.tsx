"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  Clock,
  ExternalLink,
  Lock,
  Pencil,
  Sparkles,
  Trash2,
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
  status: "SUBMITTED" | "REVIEWED";
  createdAtLabel: string;
}

export function ReportComposer({
  currentWeekLabel,
  initialSelectedItemId,
  learningOptions,
  recentGithubHints,
  initialReports,
  linkPlaceholder = "https://...",
  trackNotices = [],
  generalReportBlockedMessage = null,
}: {
  currentWeekLabel: string;
  initialSelectedItemId?: string;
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
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editLinks, setEditLinks] = useState("");
  const [editBlockers, setEditBlockers] = useState("");
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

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
  const activeBlockMessage = selectedOption?.locked
    ? (selectedOption.lockReason ??
      "Bu eğitim için rapor gönderimi şu an kapalıdır.")
    : !selectedItemId && generalReportBlockedMessage
      ? generalReportBlockedMessage
      : null;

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

  return (
    <div className="space-y-8">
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
            : activeBlockMessage
              ? "Rapor Gönderimi Kapalı"
              : "Raporu Kaydet"}
        </button>
      </form>

      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-ink">
          Geçmiş Raporların ({initialReports.length})
        </h2>

        {initialReports.length === 0 ? (
          <div className="bg-panel border border-line rounded-xl p-6 text-sm text-ink-muted">
            Henüz rapor eklemedin. Yukarıdan ilk raporunu paylaşabilirsin.
          </div>
        ) : (
          <div className="space-y-3">
            {initialReports.map((report) => {
              const isEditing = editingId === report.id;

              return (
                <article
                  key={report.id}
                  className="bg-panel border border-line rounded-xl p-5 space-y-3"
                >
                  {isEditing ? (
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
                          {editSaving ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}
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
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <h3 className="font-display font-semibold text-base text-ink">
                              {report.title}
                            </h3>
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
                          <button
                            type="button"
                            onClick={() => handleDelete(report.id)}
                            title="Raporu sil"
                            className="p-1.5 rounded-md text-ink-muted hover:text-status-alert hover:bg-canvas transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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
        )}
      </section>
    </div>
  );
}
