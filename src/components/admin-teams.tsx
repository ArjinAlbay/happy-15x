"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  GitBranch,
  Globe,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";

export interface TeamMemberView {
  id: string;
  displayName: string;
  handle: string;
  initials: string;
  avatarUrl: string | null;
  status: "INVITED" | "ACTIVE" | "PAUSED";
  reportsCount: number;
}

export interface TeamView {
  id: string;
  name: string;
  projectName: string;
  description: string | null;
  githubRepo: string | null;
  demoUrl: string | null;
  members: TeamMemberView[];
  recentEvents: Array<{
    id: string;
    eventType: string;
    title: string;
    url: string;
    authorLogin: string | null;
    occurredAtLabel: string;
  }>;
}

type TeamFilter = "ALL" | "WITH_DEMO" | "WITH_REPO" | "EMPTY";

const MEMBER_STATUS_META: Record<
  TeamMemberView["status"],
  { label: string; className: string } | null
> = {
  ACTIVE: null,
  INVITED: {
    label: "Davetli",
    className: "bg-canvas border-line text-ink-muted",
  },
  PAUSED: {
    label: "Duraklatıldı",
    className: "bg-status-wait/10 border-status-wait/30 text-status-wait",
  },
};

export function AdminTeamsClient({
  teams,
  githubOrg,
  githubSyncEnabled = true,
  projectPlaceholder = "Proje adı",
  unassignedCount = 0,
}: {
  teams: TeamView[];
  githubOrg: string;
  githubSyncEnabled?: boolean;
  projectPlaceholder?: string;
  unassignedCount?: number;
}) {
  const router = useRouter();
  const [teamList, setTeamList] = useState<TeamView[]>(teams);
  const [showCreate, setShowCreate] = useState(teams.length === 0);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<TeamFilter>("ALL");

  // Create form state
  const [name, setName] = useState("");
  const [projectName, setProjectName] = useState("");
  const [githubRepo, setGithubRepo] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Inline edit state
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editProjectName, setEditProjectName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editDemoUrl, setEditDemoUrl] = useState("");
  const [editGithubRepo, setEditGithubRepo] = useState("");
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Delete confirmation & GitHub activity disclosures
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [expandedEvents, setExpandedEvents] = useState<Record<string, boolean>>(
    {},
  );
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    setTeamList(teams);
  }, [teams]);

  const stats = useMemo(() => {
    let totalMembers = 0;
    let withDemo = 0;
    let withRepo = 0;
    let empty = 0;
    for (const t of teamList) {
      totalMembers += t.members.length;
      if (t.demoUrl) withDemo++;
      if (t.githubRepo) withRepo++;
      if (t.members.length === 0) empty++;
    }
    return { totalMembers, withDemo, withRepo, empty };
  }, [teamList]);

  const visibleTeams = useMemo(() => {
    const q = query.trim().toLowerCase();
    return teamList.filter((t) => {
      if (filter === "WITH_DEMO" && !t.demoUrl) return false;
      if (filter === "WITH_REPO" && !t.githubRepo) return false;
      if (filter === "EMPTY" && t.members.length > 0) return false;
      if (!q) return true;
      const inTeam =
        t.name.toLowerCase().includes(q) ||
        t.projectName.toLowerCase().includes(q) ||
        (t.description ?? "").toLowerCase().includes(q) ||
        (t.githubRepo ?? "").toLowerCase().includes(q);
      if (inTeam) return true;
      return t.members.some(
        (m) =>
          m.displayName.toLowerCase().includes(q) ||
          m.handle.toLowerCase().includes(q),
      );
    });
  }, [teamList, filter, query]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setCreateError(null);
    setFeedback(null);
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
        setCreateError(data.error ?? "Takım eklenemedi.");
      } else {
        const created = data.team;
        if (created) {
          setTeamList((cur) =>
            [
              ...cur,
              {
                id: created.id,
                name: created.name,
                projectName: created.projectName,
                description: created.description ?? null,
                githubRepo: created.githubRepo ?? null,
                demoUrl: created.demoUrl ?? null,
                members: [],
                recentEvents: [],
              },
            ].sort((a, b) =>
              a.name.localeCompare(b.name, "tr", {
                numeric: true,
                sensitivity: "base",
              }),
            ),
          );
        }
        setName("");
        setProjectName("");
        setGithubRepo("");
        setDemoUrl("");
        setDescription("");
        setShowCreate(false);
        setFeedback({ type: "ok", text: `${name.trim()} oluşturuldu.` });
        router.refresh();
      }
    } catch {
      setCreateError("Bağlantı hatası oluştu.");
    } finally {
      setSaving(false);
    }
  }

  function startEdit(team: TeamView) {
    setEditingTeamId(team.id);
    setConfirmDeleteId(null);
    setEditName(team.name);
    setEditProjectName(team.projectName);
    setEditDescription(team.description ?? "");
    setEditDemoUrl(team.demoUrl ?? "");
    setEditGithubRepo(team.githubRepo ?? "");
    setEditError(null);
  }

  async function handleSaveEdit(e: React.FormEvent, teamId: string) {
    e.preventDefault();
    setEditSaving(true);
    setEditError(null);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/teams/${teamId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName,
          projectName: editProjectName,
          description: editDescription || null,
          demoUrl: editDemoUrl || null,
          ...(githubSyncEnabled ? { githubRepo: editGithubRepo || null } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error ?? "Takım bilgileri kaydedilemedi.");
      } else {
        const updated = data.team;
        setTeamList((cur) =>
          cur
            .map((t) =>
              t.id === teamId
                ? {
                    ...t,
                    name: updated?.name ?? editName.trim(),
                    projectName: updated?.projectName ?? editProjectName.trim(),
                    description: updated?.description ?? (editDescription.trim() || null),
                    demoUrl: updated?.demoUrl ?? (editDemoUrl.trim() || null),
                    githubRepo: githubSyncEnabled
                      ? (updated?.githubRepo ?? (editGithubRepo.trim() || null))
                      : t.githubRepo,
                  }
                : t,
            )
            .sort((a, b) =>
              a.name.localeCompare(b.name, "tr", {
                numeric: true,
                sensitivity: "base",
              }),
            ),
        );
        setEditingTeamId(null);
        setFeedback({ type: "ok", text: "Takım bilgileri güncellendi." });
        router.refresh();
      }
    } catch {
      setEditError("Bağlantı hatası oluştu.");
    } finally {
      setEditSaving(false);
    }
  }

  async function syncTeam(teamId: string) {
    setSyncingId(teamId);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/github/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamId }),
      });
      const data = await res.json();
      const first = data.results?.[0];
      if (first?.error) {
        setFeedback({
          type: "error",
          text: `${first.teamName}: ${first.error}`,
        });
      } else {
        setFeedback({
          type: "ok",
          text: `${first?.teamName ?? "Takım"} senkronize edildi (${first?.synced ?? 0} kayıt).`,
        });
        router.refresh();
      }
    } catch {
      setFeedback({ type: "error", text: "GitHub senkronizasyonu başarısız oldu." });
    } finally {
      setSyncingId(null);
    }
  }

  async function deleteTeam(team: TeamView) {
    setDeletingId(team.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/teams/${team.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setTeamList((cur) => cur.filter((t) => t.id !== team.id));
        setConfirmDeleteId(null);
        setFeedback({ type: "ok", text: `${team.name} silindi.` });
        router.refresh();
      } else {
        setFeedback({ type: "error", text: "Takım silinemedi." });
      }
    } catch {
      setFeedback({ type: "error", text: "Bağlantı hatası oluştu." });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Top Toolbar: Search + Quick Filters + New Team CTA */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Takım, proje veya üye adı / kullanıcı adı ara..."
              className="w-full rounded-lg border border-line bg-panel pl-9 pr-9 py-2 text-sm text-ink placeholder:text-ink-muted/70"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Aramayı temizle"
                className="p-1 text-ink-muted hover:text-ink absolute right-2 top-1/2 -translate-y-1/2"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg text-sm font-semibold px-4 py-2 transition-colors shrink-0 ${
              showCreate
                ? "border border-line bg-panel text-ink hover:border-ink/30"
                : "bg-brand-primary hover:bg-brand-primaryHover text-brand-ink border border-ink/10"
            }`}
          >
            {showCreate ? (
              <>
                <X className="w-4 h-4" />
                <span>Formu kapat</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                <span>Yeni Takım</span>
              </>
            )}
          </button>
        </div>

        {/* Summary & Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ["ALL", `Tümü (${teamList.length})`, true],
                ["WITH_DEMO", `Demo ekli (${stats.withDemo})`, stats.withDemo > 0],
                [
                  "WITH_REPO",
                  `Repo bağlı (${stats.withRepo})`,
                  githubSyncEnabled && stats.withRepo > 0,
                ],
                ["EMPTY", `Üyesiz (${stats.empty})`, stats.empty > 0],
              ] as const
            )
              .filter(([, , show]) => show)
              .map(([val, label]) => {
                const active = filter === val;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setFilter(val)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${
                      active
                        ? "bg-brand-primary border-ink/15 text-brand-ink font-semibold"
                        : "bg-panel border-line text-ink-muted hover:text-ink"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              <span>
                {teamList.length} takım, {stats.totalMembers} üye
              </span>
            </span>
            {unassignedCount > 0 && (
              <Link
                href="/admin/participants"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-brand-primary/15 border border-brand-primary/40 text-ink font-medium hover:bg-brand-primary/25 transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{unassignedCount} takımsız katılımcı</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Collapsible Create Team Panel */}
      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="bg-panel border border-line rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-ink">
                Yeni Takım & Proje Ekle
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Takımı oluşturduktan sonra katılımcılar ekranından üye atayabilirsin.
              </p>
            </div>
            {teamList.length > 0 && (
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                aria-label="Formu kapat"
                className="p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-canvas"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div
            className={`grid grid-cols-1 gap-3 ${
              githubSyncEnabled ? "md:grid-cols-3" : "md:grid-cols-2"
            }`}
          >
            <label className="block space-y-1">
              <span className="text-xs font-medium text-ink">Takım adı</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Örn: Takım 01"
                className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-ink">Proje adı</span>
              <input
                type="text"
                required
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder={projectPlaceholder}
                className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
              />
            </label>
            {githubSyncEnabled && (
              <label className="block space-y-1">
                <span className="text-xs font-medium text-ink">
                  GitHub reposu (opsiyonel)
                </span>
                <input
                  type="text"
                  value={githubRepo}
                  onChange={(e) => setGithubRepo(e.target.value)}
                  placeholder={`${githubOrg}/proje-repo`}
                  className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm font-mono text-ink placeholder:text-ink-muted/70"
                />
              </label>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-ink">
                Kısa açıklama (opsiyonel)
              </span>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Projenin ne yaptığını kısaca özetle"
                className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-ink">
                Canlı demo URL (opsiyonel)
              </span>
              <input
                type="url"
                value={demoUrl}
                onChange={(e) => setDemoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
              />
            </label>
          </div>

          {createError && (
            <p className="text-xs text-status-alert flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{createError}</span>
            </p>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-primary hover:bg-brand-primaryHover border border-ink/10 text-brand-ink font-semibold text-sm px-4 py-2 disabled:opacity-50 transition-colors"
            >
              <Check className="w-4 h-4" />
              <span>{saving ? "Oluşturuluyor..." : "Takımı Oluştur"}</span>
            </button>
            {teamList.length > 0 && (
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg border border-line px-3.5 py-2 text-sm text-ink-muted hover:text-ink transition-colors"
              >
                Vazgeç
              </button>
            )}
          </div>
        </form>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm flex items-center justify-between gap-3 ${
            feedback.type === "error"
              ? "border-status-alert/40 bg-status-alert/10 text-status-alert"
              : "border-line bg-panel text-ink"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Bildirimi kapat"
            className="p-1 opacity-70 hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Teams Grid */}
      {teamList.length === 0 ? (
        <div className="bg-panel border border-line rounded-xl p-8 text-center space-y-2">
          <div className="font-display text-base font-semibold text-ink">
            Henüz takım eklenmedi
          </div>
          <p className="text-sm text-ink-muted max-w-md mx-auto">
            {githubSyncEnabled
              ? `Yukarıdaki formdan yeni takımlar oluşturup ${githubOrg} organizasyonundaki repolarını bağlayabilirsin.`
              : "Yukarıdaki formdan yeni takım ve proje oluşturabilirsin."}
          </p>
        </div>
      ) : visibleTeams.length === 0 ? (
        <div className="bg-panel border border-line rounded-xl p-8 text-center space-y-3">
          <div className="font-display text-base font-semibold text-ink">
            Aramana uygun takım veya üye bulunamadı
          </div>
          <p className="text-sm text-ink-muted">
            Farklı bir takım adı, proje adı ya da katılımcı adı deneyebilirsin.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setFilter("ALL");
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas hover:border-ink/30 px-3.5 py-1.5 text-xs font-medium text-ink"
          >
            Filtreleri temizle
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {visibleTeams.map((team) => {
            const isEditing = editingTeamId === team.id;
            const isConfirmingDelete = confirmDeleteId === team.id;
            const eventsOpen = Boolean(expandedEvents[team.id]);

            return (
              <section
                key={team.id}
                className="bg-panel border border-line rounded-xl flex flex-col overflow-hidden"
              >
                {/* Card Header or Inline Edit Form */}
                <div className="p-5 space-y-3.5">
                  {isEditing ? (
                    <form
                      onSubmit={(e) => handleSaveEdit(e, team.id)}
                      className="space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-sm font-semibold text-ink">
                          Takımı Düzenle
                        </h3>
                        <button
                          type="button"
                          onClick={() => setEditingTeamId(null)}
                          className="p-1 text-ink-muted hover:text-ink"
                          aria-label="Düzenlemeyi kapat"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <label className="block space-y-1">
                          <span className="text-xs font-medium text-ink-muted">
                            Takım adı
                          </span>
                          <input
                            type="text"
                            required
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full rounded-lg border border-line bg-canvas px-3 py-1.5 text-sm text-ink"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="text-xs font-medium text-ink-muted">
                            Proje adı
                          </span>
                          <input
                            type="text"
                            required
                            value={editProjectName}
                            onChange={(e) => setEditProjectName(e.target.value)}
                            className="w-full rounded-lg border border-line bg-canvas px-3 py-1.5 text-sm text-ink"
                          />
                        </label>
                      </div>

                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-ink-muted">
                          Kısa açıklama
                        </span>
                        <input
                          type="text"
                          value={editDescription}
                          onChange={(e) => setEditDescription(e.target.value)}
                          placeholder="Opsiyonel proje açıklaması"
                          className="w-full rounded-lg border border-line bg-canvas px-3 py-1.5 text-sm text-ink"
                        />
                      </label>

                      <div
                        className={`grid grid-cols-1 gap-2.5 ${
                          githubSyncEnabled ? "sm:grid-cols-2" : ""
                        }`}
                      >
                        <label className="block space-y-1">
                          <span className="text-xs font-medium text-ink-muted">
                            Canlı demo URL
                          </span>
                          <input
                            type="url"
                            value={editDemoUrl}
                            onChange={(e) => setEditDemoUrl(e.target.value)}
                            placeholder="https://..."
                            className="w-full rounded-lg border border-line bg-canvas px-3 py-1.5 text-sm text-ink"
                          />
                        </label>

                        {githubSyncEnabled && (
                          <label className="block space-y-1">
                            <span className="text-xs font-medium text-ink-muted">
                              GitHub reposu
                            </span>
                            <input
                              type="text"
                              value={editGithubRepo}
                              onChange={(e) => setEditGithubRepo(e.target.value)}
                              placeholder={`${githubOrg}/proje-repo`}
                              className="w-full rounded-lg border border-line bg-canvas px-3 py-1.5 text-sm font-mono text-ink"
                            />
                          </label>
                        )}
                      </div>

                      {editError && (
                        <p className="text-xs text-status-alert">{editError}</p>
                      )}

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="submit"
                          disabled={editSaving}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-primary hover:bg-brand-primaryHover text-brand-ink text-xs font-semibold px-3.5 py-2 disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{editSaving ? "Kaydediliyor..." : "Kaydet"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingTeamId(null)}
                          className="rounded-lg border border-line px-3 py-2 text-xs font-medium text-ink-muted hover:text-ink"
                        >
                          Vazgeç
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-display text-lg font-bold tracking-tight text-ink leading-snug">
                            {team.name}
                          </h3>
                          <div className="text-sm font-medium text-ink-muted mt-0.5">
                            {team.projectName}
                          </div>
                          {team.description && (
                            <p className="text-xs text-ink-muted mt-2 leading-relaxed line-clamp-2">
                              {team.description}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEdit(team)}
                            title="Takımı düzenle"
                            className="inline-flex items-center gap-1 rounded-lg border border-line bg-canvas hover:border-ink/30 px-2.5 py-1.5 text-xs font-medium text-ink transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5 text-ink-muted" />
                            <span>Düzenle</span>
                          </button>
                          {githubSyncEnabled && team.githubRepo && (
                            <button
                              type="button"
                              disabled={syncingId === team.id}
                              onClick={() => syncTeam(team.id)}
                              title="GitHub hareketlerini senkronize et"
                              className="p-1.5 rounded-lg border border-line bg-canvas hover:border-ink/30 text-ink disabled:opacity-50 transition-colors"
                            >
                              <RefreshCw
                                className={`w-3.5 h-3.5 ${
                                  syncingId === team.id ? "animate-spin" : ""
                                }`}
                              />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDeleteId((cur) =>
                                cur === team.id ? null : team.id,
                              )
                            }
                            title="Takımı sil"
                            className="p-1.5 rounded-lg text-ink-muted hover:text-status-alert hover:bg-canvas transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Project Links Row */}
                      <div className="flex flex-wrap items-center gap-2">
                        {team.demoUrl && /^https?:\/\//i.test(team.demoUrl) ? (
                          <a
                            href={team.demoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-primary/15 border border-brand-primary/40 hover:bg-brand-primary/25 px-2.5 py-1 text-xs font-medium text-ink transition-colors"
                          >
                            <Globe className="w-3.5 h-3.5 shrink-0" />
                            <span>Canlı Demo</span>
                            <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startEdit(team)}
                            className="inline-flex items-center gap-1 rounded-lg border border-dashed border-line hover:border-ink/30 px-2.5 py-1 text-xs text-ink-muted hover:text-ink transition-colors"
                          >
                            <Globe className="w-3 h-3" />
                            <span>Demo linki ekle</span>
                          </button>
                        )}

                        {githubSyncEnabled &&
                          (team.githubRepo ? (
                            <a
                              href={`https://github.com/${team.githubRepo}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-lg bg-canvas border border-line hover:border-ink/30 px-2.5 py-1 text-xs font-mono text-ink transition-colors max-w-full"
                            >
                              <GitBranch className="w-3.5 h-3.5 shrink-0 text-ink-muted" />
                              <span className="truncate">{team.githubRepo}</span>
                              <ExternalLink className="w-3 h-3 shrink-0 text-ink-muted" />
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() => startEdit(team)}
                              className="inline-flex items-center gap-1 rounded-lg border border-dashed border-line hover:border-ink/30 px-2.5 py-1 text-xs text-ink-muted hover:text-ink transition-colors"
                            >
                              <GitBranch className="w-3 h-3" />
                              <span>GitHub reposu bağla</span>
                            </button>
                          ))}
                      </div>

                      {/* Safe Delete Confirmation */}
                      {isConfirmingDelete && (
                        <div className="rounded-lg border border-status-alert/40 bg-status-alert/10 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs text-status-alert font-medium">
                            Takım silinsin mi? Üyeler silinmez, takımdan ayrılır.
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deletingId === team.id}
                              onClick={() => deleteTeam(team)}
                              className="rounded-md bg-status-alert text-white px-2.5 py-1 text-xs font-semibold hover:opacity-90 disabled:opacity-50"
                            >
                              {deletingId === team.id ? "Siliniyor..." : "Evet, Sil"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-md border border-line bg-panel px-2.5 py-1 text-xs text-ink"
                            >
                              İptal
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Members Directory — Large, Readable, Clickable Cards */}
                <div className="px-5 py-4 bg-canvas/55 border-t border-line flex-1 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-ink-muted">
                      Üyeler ({team.members.length})
                    </span>
                    <Link
                      href="/admin/participants"
                      className="text-xs font-medium text-ink-muted hover:text-ink transition-colors"
                    >
                      Üye ata
                    </Link>
                  </div>

                  {team.members.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-line bg-panel/60 px-4 py-4 text-center space-y-1.5">
                      <p className="text-xs text-ink-muted">
                        Bu takıma henüz katılımcı atanmadı.
                      </p>
                      <Link
                        href="/admin/participants"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-ink hover:underline underline-offset-2"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Katılımcılardan üye ekle</span>
                      </Link>
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {team.members.map((member) => {
                        const statusBadge = MEMBER_STATUS_META[member.status];

                        return (
                          <li key={member.id}>
                            <Link
                              href={`/admin/participants/${member.id}`}
                              className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-panel border border-line hover:border-ink/35 hover:bg-panel/90 transition-colors group"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                {member.avatarUrl ? (
                                  <Image
                                    src={member.avatarUrl}
                                    alt={member.handle}
                                    width={36}
                                    height={36}
                                    className="w-9 h-9 rounded-full object-cover border border-line shrink-0"
                                  />
                                ) : (
                                  <div className="w-9 h-9 rounded-full bg-brand-primary/15 border border-brand-primary/35 text-ink text-xs font-display font-semibold flex items-center justify-center shrink-0">
                                    {member.initials}
                                  </div>
                                )}

                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="text-[15px] font-semibold text-ink group-hover:underline underline-offset-2 truncate">
                                      {member.displayName}
                                    </span>
                                    {statusBadge && (
                                      <span
                                        className={`text-[11px] px-1.5 py-0.5 rounded border shrink-0 ${statusBadge.className}`}
                                      >
                                        {statusBadge.label}
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-ink-muted mt-0.5">
                                    <span className="font-mono truncate">
                                      @{member.handle}
                                    </span>
                                    <span>
                                      {member.reportsCount > 0
                                        ? `${member.reportsCount} rapor`
                                        : "Henüz rapor yok"}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <ChevronRight className="w-4 h-4 text-ink-muted group-hover:text-ink group-hover:translate-x-0.5 transition-all shrink-0" />
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                {/* Collapsible Recent GitHub Activity (Happy Profile Only) */}
                {githubSyncEnabled && team.recentEvents.length > 0 && (
                  <div className="border-t border-line bg-panel">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedEvents((cur) => ({
                          ...cur,
                          [team.id]: !cur[team.id],
                        }))
                      }
                      className="w-full px-5 py-2.5 flex items-center justify-between text-xs font-medium text-ink-muted hover:text-ink transition-colors"
                    >
                      <span>
                        Son GitHub hareketleri ({team.recentEvents.length})
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${
                          eventsOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {eventsOpen && (
                      <ul className="px-5 pb-3.5 divide-y divide-line border-t border-line/70">
                        {team.recentEvents.map((ev) => (
                          <li
                            key={ev.id}
                            className="py-2 flex items-center justify-between gap-3 text-xs"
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
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
