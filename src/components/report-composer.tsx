"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Trash2 } from "lucide-react";

interface LearningOption {
  id: string;
  title: string;
  trackTitle: string;
}

interface ReportItem {
  id: string;
  weekStart: string;
  weekLabel: string;
  title: string;
  content: string;
  links: string[];
  blockers: string | null;
  adminNote: string | null;
  status: "SUBMITTED" | "REVIEWED";
  createdAtLabel: string;
}

export function ReportComposer({
  currentWeekLabel,
  completedOptions,
  recentGithubHints,
  initialReports,
}: {
  currentWeekLabel: string;
  completedOptions: LearningOption[];
  recentGithubHints: Array<{ title: string; url: string; eventType: string }>;
  initialReports: ReportItem[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [linksText, setLinksText] = useState("");
  const [blockers, setBlockers] = useState("");
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function toggleItem(id: string) {
    setSelectedItems((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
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
          completedItemIds: selectedItems,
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
        setSelectedItems([]);
        setSuccess("Rapor kaydedildi.");
        router.refresh();
      }
    } catch {
      setError("Bağlantı hatası oluştu.");
    } finally {
      setSubmitting(false);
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

        {(completedOptions.length > 0 || recentGithubHints.length > 0) && (
          <div className="rounded-lg bg-canvas border border-line p-4 space-y-3">
            {completedOptions.length > 0 && (
              <div>
                <div className="text-xs font-medium text-ink mb-2">
                  Tamamladığın eğitim adımları (istersen rapora bağla):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {completedOptions.map((opt) => {
                    const active = selectedItems.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleItem(opt.id)}
                        className={`text-xs px-2.5 py-1 rounded-md border transition-colors ${
                          active
                            ? "bg-brand-yellow border-ink/25 text-brand-ink font-medium"
                            : "bg-panel border-line text-ink-muted hover:text-ink"
                        }`}
                      >
                        {opt.trackTitle}: {opt.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {recentGithubHints.length > 0 && (
              <div>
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
          </div>
        )}

        <label className="block">
          <span className="text-xs font-medium text-ink">Başlık</span>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Örn: Python fonksiyonlar ve kitabın 2. bölümü"
            className="mt-1.5 w-full rounded-lg border border-line bg-canvas px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/70"
          />
        </label>

        <label className="block">
          <span className="text-xs font-medium text-ink">
            Bu hafta neler yaptın / neleri bitirdin?
          </span>
          <textarea
            required
            rows={5}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Dilediğin gibi serbestçe yazabilirsin: bitirdiğin konular, çıkardığın notlar, proje üzerine yaptıkların..."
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
              placeholder="https://github.com/..."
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

        {error && (
          <div className="rounded-lg border border-status-alert/30 bg-status-alert/5 px-4 py-2.5 text-sm text-status-alert">
            {error}
          </div>
        )}
        {success && (
          <div className="rounded-lg border border-status-ok/30 bg-status-ok/5 px-4 py-2.5 text-sm text-status-ok">
            {success}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-brand-yellow hover:bg-brand-yellowHover text-brand-ink font-semibold text-sm px-5 py-2.5 border border-ink/15 disabled:opacity-50 transition-colors"
        >
          {submitting ? "Gönderiliyor..." : "Raporu Kaydet"}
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
            {initialReports.map((report) => (
              <article
                key={report.id}
                className="bg-panel border border-line rounded-xl p-5 space-y-3"
              >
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
                        {report.status === "REVIEWED" ? "İncelendi" : "Gönderildi"}
                      </span>
                    </div>
                    <div className="text-xs text-ink-muted mt-0.5">
                      Hafta: {report.weekLabel} — {report.createdAtLabel}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(report.id)}
                    title="Raporu sil"
                    className="p-1.5 rounded-md text-ink-muted hover:text-status-alert hover:bg-canvas transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-sm text-ink whitespace-pre-wrap leading-relaxed max-w-3xl">
                  {report.content}
                </p>

                {report.links.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {report.links.map((link, idx) => (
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
                  <div className="rounded-lg bg-brand-yellow/20 border border-brand-yellow px-3.5 py-2.5 text-xs text-ink">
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
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
