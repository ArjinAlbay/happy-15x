"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ExternalLink, Plus, Trash2 } from "lucide-react";

interface TrackWithItems {
  id: string;
  title: string;
  description: string | null;
  items: Array<{
    id: string;
    groupTitle: string | null;
    title: string;
    resourceUrl: string | null;
    targetWeek: number | null;
  }>;
}

function groupByTitle(items: TrackWithItems["items"]) {
  const groups: Array<{ name: string; items: TrackWithItems["items"] }> = [];
  const map = new Map<string, number>();
  for (const item of items) {
    const name = item.groupTitle?.trim() || "Genel";
    const idx = map.get(name);
    if (idx !== undefined) {
      groups[idx].items.push(item);
    } else {
      map.set(name, groups.length);
      groups.push({ name, items: [item] });
    }
  }
  return groups;
}

export function AdminCurriculumClient({
  tracks,
}: {
  tracks: TrackWithItems[];
}) {
  const router = useRouter();
  const [trackId, setTrackId] = useState(tracks[0]?.id ?? "");
  const [groupTitle, setGroupTitle] = useState("");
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
          groupTitle,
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
            value={groupTitle}
            onChange={(e) => setGroupTitle(e.target.value)}
            placeholder="Bölüm / Modül (Örn: Chapter 1)"
            className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
          />

          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Alt başlık / adım adı"
            className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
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
            className="rounded-lg bg-brand-yellow hover:bg-brand-yellowHover border border-ink/15 text-brand-ink font-semibold text-sm px-5 py-2 disabled:opacity-50"
          >
            {saving ? "Ekleniyor..." : "Adımı Ekle"}
          </button>
        </div>

        {error && <p className="text-xs text-status-alert">{error}</p>}
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {tracks.map((track) => {
          const groups = groupByTitle(track.items);
          return (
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

              {groups.length === 0 ? (
                <div className="p-5 text-xs text-ink-muted">
                  Henüz adım eklenmedi.
                </div>
              ) : (
                <div className="divide-y divide-line">
                  {groups.map((grp) => (
                    <details key={grp.name} className="group">
                      <summary className="cursor-pointer list-none px-5 py-3 flex items-center justify-between gap-2 text-xs font-semibold text-ink hover:bg-canvas/60">
                        <span className="flex items-center gap-2 min-w-0 truncate">
                          <ChevronDown className="w-3.5 h-3.5 text-ink-muted shrink-0 transition-transform group-open:rotate-180" />
                          <span className="truncate">{grp.name}</span>
                        </span>
                        <span className="font-mono text-ink-muted shrink-0">
                          {grp.items.length}
                        </span>
                      </summary>
                      <ul className="divide-y divide-line border-t border-line bg-canvas/30">
                        {grp.items.map((item) => (
                          <li
                            key={item.id}
                            className="px-5 py-2.5 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-medium text-ink truncate">
                                {item.title}
                              </div>
                              <div className="flex items-center gap-2.5 text-[11px] text-ink-muted mt-0.5">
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
                              className="p-1 rounded-md text-ink-muted hover:text-status-alert hover:bg-canvas shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </details>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
