"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  ExternalLink,
  KeyRound,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";

interface TeamOption {
  id: string;
  name: string;
}

interface ParticipantRow {
  id: string;
  handle: string;
  githubUsername: string | null;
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

interface IssuedCredentials {
  username: string;
  password: string;
  label: string;
}

export function AdminParticipantsClient({
  teams,
  users,
  totalLearningItems,
  authMode = "github",
  githubSyncEnabled = true,
}: {
  teams: TeamOption[];
  users: ParticipantRow[];
  totalLearningItems: number;
  authMode?: "github" | "credentials";
  githubSyncEnabled?: boolean;
}) {
  const router = useRouter();
  const [usernameInput, setUsernameInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [name, setName] = useState("");
  const [teamId, setTeamId] = useState("");
  const [role, setRole] = useState<"PARTICIPANT" | "ADMIN">("PARTICIPANT");
  const [saving, setSaving] = useState(false);
  const [resetBusyId, setResetBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [issued, setIssued] = useState<IssuedCredentials | null>(null);
  const [copied, setCopied] = useState(false);

  const isCredentials = authMode === "credentials";

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setIssued(null);

    try {
      const payload = isCredentials
        ? {
            username: usernameInput,
            password: passwordInput || undefined,
            name: name || undefined,
            teamId: teamId || null,
            role,
          }
        : {
            githubUsername: usernameInput,
            name: name || undefined,
            teamId: teamId || null,
          };

      const res = await fetch("/api/admin/participants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Katılımcı eklenemedi.");
      } else {
        if (isCredentials && data.generatedPassword && data.user?.username) {
          setIssued({
            username: data.user.username,
            password: data.generatedPassword,
            label: "Yeni hesap oluşturuldu — şifre yalnızca şimdi gösterilir",
          });
        }
        setUsernameInput("");
        setPasswordInput("");
        setName("");
        setTeamId("");
        setRole("PARTICIPANT");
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

  async function resetUserPassword(u: ParticipantRow) {
    setResetBusyId(u.id);
    setError(null);
    setIssued(null);
    try {
      const res = await fetch(`/api/admin/participants/${u.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resetPassword: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Şifre sıfırlanamadı.");
      } else if (data.generatedPassword) {
        setIssued({
          username: u.handle,
          password: data.generatedPassword,
          label: "Yeni şifre oluşturuldu — şifre yalnızca şimdi gösterilir",
        });
      }
    } catch {
      setError("Bağlantı hatası.");
    } finally {
      setResetBusyId(null);
    }
  }

  async function copyIssued() {
    if (!issued) return;
    try {
      await navigator.clipboard.writeText(
        `Kullanıcı adı: ${issued.username}\nŞifre: ${issued.password}`,
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable
    }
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
            {isCredentials
              ? "Yeni Kullanıcı Oluştur"
              : "Katılımcı Ekle (GitHub Allowlist)"}
          </h2>
        </div>

        {isCredentials ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              placeholder="Kullanıcı adı (örn: ahmet.yilmaz)"
              className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm font-mono text-ink placeholder:text-ink-muted/70"
            />
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ad Soyad (opsiyonel)"
              className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
            />
            <input
              type="text"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Şifre (boşsa otomatik üretilir)"
              className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm font-mono text-ink placeholder:text-ink-muted/70"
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
            <select
              value={role}
              onChange={(e) =>
                setRole(e.target.value as "PARTICIPANT" | "ADMIN")
              }
              className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink"
            >
              <option value="PARTICIPANT">Katılımcı</option>
              <option value="ADMIN">Yönetici</option>
            </select>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-brand-yellow hover:bg-brand-yellowHover border border-ink/15 text-brand-ink font-semibold text-sm px-4 py-2 disabled:opacity-50 transition-colors"
            >
              {saving ? "Oluşturuluyor..." : "Kullanıcı Oluştur"}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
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
        )}

        {error && <p className="text-xs text-status-alert">{error}</p>}
      </form>

      {issued && (
        <div className="rounded-xl border border-brand-primary/50 bg-brand-primary/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-ink">{issued.label}</div>
            <div className="text-xs font-mono text-ink flex flex-wrap gap-x-5 gap-y-1">
              <span>
                Kullanıcı adı:{" "}
                <strong className="select-all">{issued.username}</strong>
              </span>
              <span>
                Şifre: <strong className="select-all">{issued.password}</strong>
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={copyIssued}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-panel hover:bg-canvas px-3 py-1.5 text-xs font-medium text-ink"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-status-ok" />
                  Kopyalandı
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Bilgileri Kopyala
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setIssued(null)}
              title="Kapat"
              className="p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <section className="bg-panel border border-line rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line text-xs text-ink-muted bg-canvas/60">
                <th className="py-3 px-4 font-medium">Katılımcı</th>
                <th className="py-3 px-4 font-medium">Takım</th>
                <th className="py-3 px-4 font-medium">
                  {githubSyncEnabled ? "Eğitim / Rapor / GH" : "Eğitim / Rapor"}
                </th>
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
                          {u.name ?? u.handle}
                        </Link>
                        {u.role === "ADMIN" && (
                          <span className="ml-2 text-[11px] px-1.5 py-0.5 rounded bg-brand-yellow text-brand-ink font-semibold">
                            Admin
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        {githubSyncEnabled && u.githubUsername ? (
                          <a
                            href={`https://github.com/${u.githubUsername}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-mono text-ink-muted hover:underline"
                          >
                            @{u.handle}
                          </a>
                        ) : (
                          <span className="text-xs font-mono text-ink-muted">
                            @{u.handle}
                          </span>
                        )}
                        {githubSyncEnabled && u.personalRepoUrl && (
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
                      {u.reportsCount} rapor
                      {githubSyncEnabled ? ` · ${u.githubEventsCount} gh` : ""}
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
                      <div className="inline-flex items-center gap-1">
                        {isCredentials && (
                          <button
                            type="button"
                            disabled={resetBusyId === u.id}
                            onClick={() => resetUserPassword(u)}
                            title="Yeni şifre üret"
                            className="p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-canvas transition-colors disabled:opacity-50"
                          >
                            <KeyRound className="w-4 h-4" />
                          </button>
                        )}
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
                      </div>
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
