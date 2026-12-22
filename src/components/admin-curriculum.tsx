"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Code2,
  ExternalLink,
  GitBranch,
  Plus,
  Trash2,
} from "lucide-react";
import {
  badgeClassName,
  groupItemsByTitle,
  parseCurriculumTitle,
} from "@/lib/curriculum-ui";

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
    <div className="space-y-6">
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
            placeholder="Bölüm / Modül (Örn: 1. Python Basics)"
            className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
          />

          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Alt başlık (Örn: [Workshop] ...)"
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

      <div className="space-y-4">
        {tracks.map((track, trackIdx) => {
          const groups = groupItemsByTitle(track.items);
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
                  <span className="w-4 h-4 rounded-full border border-ink-muted/60 shrink-0" />
                  {isGit ? (
                    <GitBranch className="w-5 h-5 text-ink shrink-0" />
                  ) : isPython ? (
                    <Code2 className="w-5 h-5 text-ink shrink-0" />
                  ) : (
                    <BookOpen className="w-5 h-5 text-ink shrink-0" />
                  )}
                  <h3 className="font-display text-base sm:text-lg font-semibold text-ink truncate">
                    {track.title}
                  </h3>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs sm:text-sm font-mono text-ink-muted">
                    {track.items.length} adım
                  </span>
                  <ChevronDown className="w-4 h-4 text-ink-muted transition-transform group-open/track:rotate-180" />
                </div>
              </summary>

              <div className="border-t border-line divide-y divide-line/60">
                {groups.length === 0 ? (
                  <div className="px-6 py-5 text-xs text-ink-muted">
                    Henüz adım eklenmedi.
                  </div>
                ) : (
                  groups.map((grp, grpIdx) => (
                    <details
                      key={grp.name}
                      open={trackIdx === 0 && grpIdx === 0}
                      className="group/mod"
                    >
                      <summary className="cursor-pointer list-none px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-canvas/50 transition-colors select-none">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ChevronRight className="w-4 h-4 text-ink-muted shrink-0 transition-transform group-open/mod:rotate-90" />
                          <span className="w-4 h-4 rounded-full border border-ink-muted/60 shrink-0" />
                          <span className="text-sm font-medium text-ink truncate">
                            {grp.name}
                          </span>
                        </div>
                        <span className="text-xs font-mono text-ink-muted shrink-0">
                          {grp.items.length} adım
                        </span>
                      </summary>

                      <div className="pl-7 pr-4 pb-3">
                        <ul className="border-l border-line pl-4 space-y-0.5">
                          {grp.items.map((item) => {
                            const parsed = parseCurriculumTitle(item.title);
                            return (
                              <li
                                key={item.id}
                                className="group/row rounded-lg px-3 py-2 flex items-center justify-between gap-3 hover:bg-canvas transition-colors"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span className="w-3.5 h-3.5 rounded-full border border-ink-muted/50 shrink-0" />
                                  <span className="text-sm text-ink truncate">
                                    {parsed.label}
                                  </span>
                                  {parsed.badge && (
                                    <span
                                      className={`text-[11px] leading-none px-2 py-1 rounded border font-medium shrink-0 ${badgeClassName(parsed.tone)}`}
                                    >
                                      {parsed.badge}
                                    </span>
                                  )}
                                  {item.targetWeek && (
                                    <span className="text-[11px] font-mono text-ink-muted shrink-0">
                                      H{item.targetWeek}
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  {item.resourceUrl && (
                                    <a
                                      href={item.resourceUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      title="Kaynağa git"
                                      className="p-1 rounded text-ink-muted hover:text-ink transition-colors"
                                    >
                                      <ExternalLink className="w-3.5 h-3.5" />
                                    </a>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => deleteItem(item.id)}
                                    title="Adımı sil"
                                    className="p-1 rounded text-ink-muted hover:text-status-alert transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    </details>
                  ))
                )}
              </div>
            </details>
          );
        })}
      </div>
    </div>
  );
}
