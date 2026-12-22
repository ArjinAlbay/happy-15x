"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Plus, Trash2 } from "lucide-react";

interface TrackWithItems {
  id: string;
  title: string;
  description: string | null;
  items: Array<{
    id: string;
    title: string;
    resourceUrl: string | null;
    targetWeek: number | null;
  }>;
}

export function AdminCurriculumClient({
  tracks,
}: {
  tracks: TrackWithItems[];
}) {
  const router = useRouter();
  const [trackId, setTrackId] = useState(tracks[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [resourceUrl, setResourceUrl] = useState("");
  const [targetWeek, setTargetWeek] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    if (!trackId) return;
    setSaving(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/curriculum", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackId,
          title,
          resourceUrl,
          targetWeek: targetWeek ? Number(targetWeek) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Adım eklenemedi.");
      } else {
        setTitle("");
        setResourceUrl("");
        setTargetWeek("");
        router.refresh();
      }
    } catch {
      setError("Bağlantı hatası.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteItem(id: string) {
    const res = await fetch(`/api/admin/curriculum/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      router.refresh();
    }
  }

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleAddItem}
        className="bg-panel border border-line rounded-xl p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Plus className="w-4 h-4 text-ink" />
          <h2 className="font-display text-base font-semibold text-ink">
            Müfredat Adımı Ekle
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <select
            value={trackId}
            onChange={(e) => setTrackId(e.target.value)}
            className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink"
          >
            {tracks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>

          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Başlık (Örn: Bölüm 1 veya Python Döngüler)"
            className="md:col-span-2 rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
          />

          <input
            type="number"
            min={1}
            max={52}
            value={targetWeek}
            onChange={(e) => setTargetWeek(e.target.value)}
            placeholder="Hedef hafta (ops.)"
            className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="url"
            value={resourceUrl}
            onChange={(e) => setResourceUrl(e.target.value)}
            placeholder="Kaynak URL (opsiyonel — https://freecodecamp.org/...)"
            className="flex-1 rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
          />
          <button
            type="submit"
            disabled={saving || tracks.length === 0}
            className="rounded-lg bg-brand-yellow hover:bg-brand-yellowHover border border-ink/15 text-ink font-semibold text-sm px-5 py-2 disabled:opacity-50"
          >
            {saving ? "Ekleniyor..." : "Adımı Ekle"}
          </button>
        </div>

        {error && <p className="text-xs text-status-alert">{error}</p>}
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {tracks.map((track) => (
          <section
            key={track.id}
            className="bg-panel border border-line rounded-xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-line">
              <h3 className="font-display text-base font-semibold text-ink">
                {track.title} ({track.items.length})
              </h3>
              {track.description && (
                <p className="text-xs text-ink-muted mt-0.5">{track.description}</p>
              )}
            </div>

            {track.items.length === 0 ? (
              <div className="p-5 text-xs text-ink-muted">
                Henüz adım eklenmedi.
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {track.items.map((item) => (
                  <li
                    key={item.id}
                    className="px-5 py-3 flex items-center justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-ink truncate">
                        {item.title}
                      </div>
                      <div className="flex items-center gap-2.5 text-xs text-ink-muted mt-0.5">
                        {item.targetWeek && <span>{item.targetWeek}. hafta</span>}
                        {item.resourceUrl && (
                          <a
                            href={item.resourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-ink hover:underline"
                          >
                            Kaynak
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => deleteItem(item.id)}
                      title="Adımı sil"
                      className="p-1.5 rounded-md text-ink-muted hover:text-status-alert hover:bg-canvas shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
