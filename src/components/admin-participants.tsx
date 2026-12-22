"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Trash2, UserPlus } from "lucide-react";

interface TeamOption {
  id: string;
  name: string;
}

interface ParticipantRow {
  id: string;
  githubUsername: string;
  name: string | null;
  role: "ADMIN" | "PARTICIPANT";
  status: "INVITED" | "ACTIVE" | "PAUSED";
  teamId: string | null;
  personalRepoUrl: string | null;
  statusNote: string | null;
  lastActiveLabel: string;
  reportsCount: number;
  completedLearningCount: number;
  githubEventsCount: number;
}

export function AdminParticipantsClient({
  teams,
  users,
  totalLearningItems,
}: {
  teams: TeamOption[];
  users: ParticipantRow[];
  totalLearningItems: number;
}) {
  const router = useRouter();
  const [githubUsername, setGithubUsername] = useState("");
  const [name, setName] = useState("");
  const [teamId, setTeamId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/participants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          githubUsername,
          name: name || undefined,
          teamId: teamId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Katılımcı eklenemedi.");
      } else {
        setGithubUsername("");
        setName("");
        setTeamId("");
        router.refresh();
      }
    } catch {
      setError("Bağlantı hatası.");
    } finally {
      setSaving(false);
    }
  }

  async function updateUser(
    id: string,
    payload: { teamId?: string | null; status?: "INVITED" | "ACTIVE" | "PAUSED" },
  ) {
    await fetch(`/api/admin/participants/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    router.refresh();
  }

  async function removeUser(id: string) {
    const res = await fetch(`/api/admin/participants/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      router.refresh();
    }
  }

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleAdd}
        className="bg-panel border border-line rounded-xl p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-ink" />
          <h2 className="font-display text-base font-semibold text-ink">
            Katılımcı Ekle (GitHub Allowlist)
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={githubUsername}
            onChange={(e) => setGithubUsername(e.target.value)}
            placeholder="GitHub kullanıcı adı"
            className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm font-mono text-ink placeholder:text-ink-muted/70"
          />
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ad Soyad (opsiyonel)"
            className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
          />
          <select
            value={teamId}
            onChange={(e) => setTeamId(e.target.value)}
            className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink"
          >
            <option value="">Takım seç (opsiyonel)</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-brand-yellow hover:bg-brand-yellowHover border border-ink/15 text-brand-ink font-semibold text-sm px-4 py-2 disabled:opacity-50 transition-colors"
          >
            {saving ? "Ekleniyor..." : "Katılımcıyı Ekle"}
          </button>
        </div>

        {error && <p className="text-xs text-status-alert">{error}</p>}
      </form>

      <section className="bg-panel border border-line rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line text-xs text-ink-muted bg-canvas/60">
                <th className="py-3 px-4 font-medium">Katılımcı</th>
                <th className="py-3 px-4 font-medium">Takım</th>
                <th className="py-3 px-4 font-medium">Eğitim / Rapor / GH</th>
                <th className="py-3 px-4 font-medium">Durum</th>
                <th className="py-3 px-4 font-medium">Son Aktivite</th>
                <th className="py-3 px-4 font-medium text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-sm">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 px-4 text-center text-ink-muted">
                    Henüz katılımcı eklenmedi.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="align-top">
                    <td className="py-3 px-4">
                      <div className="font-medium text-ink">
                        <Link
                          href={`/admin/participants/${u.id}`}
                          className="hover:underline underline-offset-4"
                        >
                          {u.name ?? u.githubUsername}
                        </Link>
                        {u.role === "ADMIN" && (
                          <span className="ml-2 text-[11px] px-1.5 py-0.5 rounded bg-brand-yellow text-brand-ink font-semibold">
                            Admin
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <a
                          href={`https://github.com/${u.githubUsername}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-mono text-ink-muted hover:underline"
                        >
                          @{u.githubUsername}
                        </a>
                        {u.personalRepoUrl && (
                          <a
                            href={u.personalRepoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 text-xs text-ink hover:underline"
                          >
                            kişisel repo
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      {u.statusNote && (
                        <div className="mt-1 text-xs text-status-wait">
                          Not: {u.statusNote}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      {u.role === "PARTICIPANT" ? (
                        <select
                          value={u.teamId ?? ""}
                          onChange={(e) =>
                            updateUser(u.id, { teamId: e.target.value || null })
                          }
                          className="rounded-md border border-line bg-canvas px-2.5 py-1 text-xs text-ink"
                        >
                          <option value="">Takımsız</option>
                          {teams.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-xs text-ink-muted">—</span>
                      )}
                    </td>

                    <td className="py-3 px-4 font-mono text-xs text-ink">
                      {u.completedLearningCount}/{totalLearningItems} eğitim ·{" "}
                      {u.reportsCount} rapor · {u.githubEventsCount} gh
                    </td>

                    <td className="py-3 px-4">
                      {u.role === "PARTICIPANT" ? (
                        <select
                          value={u.status}
                          onChange={(e) =>
                            updateUser(u.id, {
                              status: e.target.value as "INVITED" | "ACTIVE" | "PAUSED",
                            })
                          }
                          className="rounded-md border border-line bg-canvas px-2 py-1 text-xs text-ink"
                        >
                          <option value="INVITED">Davetli</option>
                          <option value="ACTIVE">Aktif</option>
                          <option value="PAUSED">Duraklatıldı</option>
                        </select>
                      ) : (
                        <span className="text-xs text-status-ok">Aktif</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-xs text-ink-muted">
                      {u.lastActiveLabel}
                    </td>

                    <td className="py-3 px-4 text-right">
                      {u.role !== "ADMIN" && (
                        <button
                          type="button"
                          onClick={() => removeUser(u.id)}
                          title="Katılımcıyı kaldır"
                          className="p-1.5 rounded-md text-ink-muted hover:text-status-alert hover:bg-canvas transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
