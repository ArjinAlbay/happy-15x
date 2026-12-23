"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Plus, Trash2 } from "lucide-react";

type Category = "PYTHON" | "COMPUTER_SCIENCE" | "PROJECT" | "GENERAL";

const DEFAULT_CATEGORY_LABELS: Record<Category, string> = {
  PYTHON: "Python",
  COMPUTER_SCIENCE: "Computer Science",
  PROJECT: "Projeler",
  GENERAL: "Genel",
};

interface ResourceView {
  id: string;
  title: string;
  url: string;
  category: Category;
  note: string | null;
  authorLabel: string;
  createdAtLabel: string;
  canDelete: boolean;
}

export function ResourcesClient({
  resources,
  projectCategoryLabel = "Projeler",
}: {
  resources: ResourceView[];
  projectCategoryLabel?: string;
}) {
  const CATEGORY_LABELS: Record<Category, string> = {
    ...DEFAULT_CATEGORY_LABELS,
    PROJECT: projectCategoryLabel,
  };
  const router = useRouter();
  const [filter, setFilter] = useState<"ALL" | Category>("ALL");
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [category, setCategory] = useState<Category>("PYTHON");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const visible = resources.filter((r) =>
    filter === "ALL" ? true : r.category === filter,
  );

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/resources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, url, category, note }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Kaynak eklenemedi.");
      } else {
        setTitle("");
        setUrl("");
        setNote("");
        router.refresh();
      }
    } catch {
      setError("Bağlantı hatası.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/resources/${id}`, { method: "DELETE" });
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
          <Plus className="w-4 h-4 text-ink" />
          <h2 className="font-display text-base font-semibold text-ink">
            Faydalı Kaynak Paylaş
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Başlık (Örn: Python Visualizer, CS50 Videosu)"
            className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
          />
          <input
            type="url"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://..."
            className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm font-mono text-ink placeholder:text-ink-muted/70"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as Category)}
            className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink"
          >
            {(Object.keys(CATEGORY_LABELS) as Category[]).map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Neden faydalı? (opsiyonel kısa not)"
            maxLength={500}
            className="flex-1 rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
          />
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-brand-yellow hover:bg-brand-yellowHover border border-ink/15 text-brand-ink font-semibold text-sm px-5 py-2 disabled:opacity-50"
          >
            {saving ? "Paylaşılıyor..." : "Kaynağı Ekle"}
          </button>
        </div>

        {error && <p className="text-xs text-status-alert">{error}</p>}
      </form>

      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFilter("ALL")}
            className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
              filter === "ALL"
                ? "bg-brand-yellow border-ink/15 text-brand-ink font-semibold"
                : "bg-panel border-line text-ink-muted hover:text-ink"
            }`}
          >
            Tümü ({resources.length})
          </button>
          {(Object.keys(CATEGORY_LABELS) as Category[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                filter === cat
                  ? "bg-brand-yellow border-ink/15 text-brand-ink font-semibold"
                  : "bg-panel border-line text-ink-muted hover:text-ink"
              }`}
            >
              {CATEGORY_LABELS[cat]} (
              {resources.filter((r) => r.category === cat).length})
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="bg-panel border border-line rounded-xl p-6 text-sm text-ink-muted">
            Bu kategoride henüz paylaşılmış kaynak yok.
          </div>
        ) : (
          <div className="divide-y divide-line bg-panel border border-line rounded-xl overflow-hidden">
            {visible.map((res) => (
              <article
                key={res.id}
                className="px-5 py-4 flex items-start justify-between gap-4 hover:bg-canvas/40 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-display text-sm sm:text-base font-semibold text-ink hover:underline inline-flex items-center gap-1.5"
                    >
                      <span>{res.title}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                    <span className="text-[11px] px-2 py-0.5 rounded border border-line bg-canvas text-ink-muted">
                      {CATEGORY_LABELS[res.category]}
                    </span>
                  </div>
                  {res.note && (
                    <p className="text-xs text-ink-muted leading-relaxed max-w-2xl">
                      {res.note}
                    </p>
                  )}
                  <div className="text-[11px] text-ink-muted">
                    {res.authorLabel} — {res.createdAtLabel}
                  </div>
                </div>

                {res.canDelete && (
                  <button
                    type="button"
                    onClick={() => handleDelete(res.id)}
                    title="Kaynağı sil"
                    className="p-1.5 rounded-md text-ink-muted hover:text-status-alert hover:bg-canvas shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
