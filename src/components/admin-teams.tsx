"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, GitBranch, RefreshCw, Trash2 } from "lucide-react";

interface TeamView {
  id: string;
  name: string;
  projectName: string;
  description: string | null;
  githubRepo: string | null;
  demoUrl: string | null;
  members: Array<{ id: string; handle: string; name: string | null }>;
  recentEvents: Array<{
    id: string;
    eventType: string;
    title: string;
    url: string;
    authorLogin: string | null;
    occurredAtLabel: string;
  }>;
}

export function AdminTeamsClient({
  teams,
  githubOrg,
  githubSyncEnabled = true,
  projectPlaceholder = "Proje adı",
}: {
  teams: TeamView[];
  githubOrg: string;
  githubSyncEnabled?: boolean;
  projectPlaceholder?: string;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [projectName, setProjectName] = useState("");
  const [githubRepo, setGithubRepo] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [description, setDescription] = useState("");
  const [demoEdits, setDemoEdits] = useState<Record<string, string>>(() => {
    const m: Record<string, string> = {};
    for (const t of teams) m[t.id] = t.demoUrl ?? "";
    return m;
  });
  const [saving, setSaving] = useState(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          projectName,
          ...(githubSyncEnabled ? { githubRepo } : {}),
          demoUrl,
          description,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Takım eklenemedi.");
      } else {
        setName("");
        setProjectName("");
        setGithubRepo("");
        setDemoUrl("");
        setDescription("");
        router.refresh();
      }
    } catch {
      setError("Bağlantı hatası.");
    } finally {
      setSaving(false);
    }
  }

  async function syncTeam(teamId: string) {
    setSyncingId(teamId);
    setSyncMessage(null);
    try {
      const res = await fetch("/api/admin/github/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamId }),
      });
      const data = await res.json();
      const first = data.results?.[0];
      if (first?.error) {
        setSyncMessage(`${first.teamName}: ${first.error}`);
      } else {
        setSyncMessage(
          `${first?.teamName ?? "Takım"} senkronize edildi (${first?.synced ?? 0} kayıt).`,
        );
        router.refresh();
      }
    } finally {
      setSyncingId(null);
    }
  }

  async function saveDemoUrl(teamId: string) {
    setSyncMessage(null);
    const res = await fetch(`/api/admin/teams/${teamId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ demoUrl: demoEdits[teamId] ?? "" }),
    });
    const data = await res.json();
    if (!res.ok) {
      setSyncMessage(data.error ?? "Demo URL kaydedilemedi.");
    } else {
      setSyncMessage("Canlı demo linki güncellendi.");
      router.refresh();
    }
  }

  async function deleteTeam(teamId: string) {
    const res = await fetch(`/api/admin/teams/${teamId}`, { method: "DELETE" });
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
        <h2 className="font-display text-base font-semibold text-ink">
          Yeni Takım & Proje Ekle
        </h2>
        <div
          className={`grid grid-cols-1 gap-3 ${
            githubSyncEnabled ? "md:grid-cols-3" : "md:grid-cols-2"
          }`}
        >
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Takım adı (Örn: Takım 01)"
            className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
          />
          <input
            type="text"
            required
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            placeholder={projectPlaceholder}
            className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
          />
          {githubSyncEnabled && (
            <input
              type="text"
              value={githubRepo}
              onChange={(e) => setGithubRepo(e.target.value)}
              placeholder={`${githubOrg}/proje-repo`}
              className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm font-mono text-ink placeholder:text-ink-muted/70"
            />
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Kısa proje açıklaması (opsiyonel)"
            className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
          />
          <input
            type="url"
            value={demoUrl}
            onChange={(e) => setDemoUrl(e.target.value)}
            placeholder="Canlı demo URL (opsiyonel — Proje Vitrini için)"
            className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
          />
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-brand-yellow hover:bg-brand-yellowHover border border-ink/15 text-brand-ink font-semibold text-sm px-5 py-2 disabled:opacity-50 transition-colors"
          >
            {saving ? "Ekleniyor..." : "Takımı Oluştur"}
          </button>
        </div>

        {error && <p className="text-xs text-status-alert">{error}</p>}
      </form>

      {syncMessage && (
        <div className="rounded-lg bg-panel border border-line px-4 py-2.5 text-xs text-ink">
          {syncMessage}
        </div>
      )}

      {teams.length === 0 ? (
        <div className="bg-panel border border-line rounded-xl p-6 text-sm text-ink-muted">
          {githubSyncEnabled ? (
            <>
              Henüz takım eklenmedi. Yukarıdan 5 takımı ve{" "}
              <code className="font-mono text-xs">{githubOrg}</code>{" "}
              organizasyonundaki repolarını bağlayabilirsin.
            </>
          ) : (
            "Henüz takım eklenmedi. Yukarıdaki formdan yeni takım ve proje oluşturabilirsin."
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {teams.map((team) => (
            <section
              key={team.id}
              className="bg-panel border border-line rounded-xl p-5 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-semibold text-ink">
                    {team.name} — {team.projectName}
                  </h3>
                  {team.description && (
                    <p className="text-xs text-ink-muted mt-0.5">{team.description}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 mt-2 text-xs">
                    {githubSyncEnabled &&
                      (team.githubRepo ? (
                        <a
                          href={`https://github.com/${team.githubRepo}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 font-mono text-ink hover:underline"
                        >
                          <GitBranch className="w-3.5 h-3.5" />
                          {team.githubRepo}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-ink-muted">GitHub reposu bağlanmadı</span>
                      ))}
                    <span className="text-ink-muted">
                      Üyeler:{" "}
                      {team.members.length > 0
                        ? team.members.map((m) => `@${m.handle}`).join(", ")
                        : "Henüz yok"}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-3">
                    <input
                      type="url"
                      value={demoEdits[team.id] ?? ""}
                      onChange={(e) =>
                        setDemoEdits((cur) => ({
                          ...cur,
                          [team.id]: e.target.value,
                        }))
                      }
                      placeholder="Canlı demo URL (https://...)"
                      className="rounded-md border border-line bg-canvas px-2.5 py-1 text-xs text-ink w-64"
                    />
                    <button
                      type="button"
                      onClick={() => saveDemoUrl(team.id)}
                      className="rounded-md border border-line bg-canvas hover:bg-brand-yellow/25 px-2.5 py-1 text-xs text-ink font-medium"
                    >
                      Demo Linkini Kaydet
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {githubSyncEnabled && team.githubRepo && (
                    <button
                      type="button"
                      disabled={syncingId === team.id}
                      onClick={() => syncTeam(team.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas hover:bg-brand-yellow/25 px-3 py-1.5 text-xs font-medium text-ink disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${syncingId === team.id ? "animate-spin" : ""}`}
                      />
                      Senkronize Et
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteTeam(team.id)}
                    title="Takımı sil"
                    className="p-1.5 rounded-md text-ink-muted hover:text-status-alert hover:bg-canvas"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {githubSyncEnabled &&
                (team.recentEvents.length > 0 ? (
                  <ul className="divide-y divide-line border-t border-line pt-2">
                    {team.recentEvents.map((ev) => (
                      <li
                        key={ev.id}
                        className="py-2 flex items-center justify-between gap-4 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono px-1.5 py-0.5 rounded bg-canvas border border-line text-ink-muted shrink-0">
                            {ev.eventType}
                          </span>
                          <a
                            href={ev.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-ink hover:underline truncate"
                          >
                            {ev.title}
                          </a>
                        </div>
                        <span className="text-ink-muted shrink-0">
                          {ev.authorLogin ? `@${ev.authorLogin} · ` : ""}
                          {ev.occurredAtLabel}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-ink-muted border-t border-line pt-3">
                    Henüz senkronize edilmiş GitHub hareketi yok.
                  </p>
                ))}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
