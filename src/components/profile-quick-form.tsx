"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ProfileQuickForm({
  initialPersonalRepoUrl,
  initialStatusNote,
}: {
  initialPersonalRepoUrl: string | null;
  initialStatusNote: string | null;
}) {
  const router = useRouter();
  const [personalRepoUrl, setPersonalRepoUrl] = useState(
    initialPersonalRepoUrl ?? "",
  );
  const [statusNote, setStatusNote] = useState(initialStatusNote ?? "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ personalRepoUrl, statusNote }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Kaydedilemedi.");
      } else {
        setMessage("Kaydedildi.");
        router.refresh();
      }
    } catch {
      setError("Bağlantı hatası oluştu.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="bg-panel border border-line rounded-xl p-5 space-y-4"
    >
      <div>
        <h2 className="font-display text-base font-semibold text-ink">
          Kişisel GitHub & Durum Notu
        </h2>
        <p className="text-xs text-ink-muted mt-0.5">
          Kendi çalışma reponu veya sınav/izin gibi kısa bir müsaitlik notunu paylaşabilirsin.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <label className="block">
          <span className="text-xs font-medium text-ink">
            Kişisel GitHub Repo URL (opsiyonel)
          </span>
          <input
            type="url"
            value={personalRepoUrl}
            onChange={(e) => setPersonalRepoUrl(e.target.value)}
            placeholder="https://github.com/kullanici/python-calismalarim"
            className="mt-1.5 w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
          />
        </label>

        <label className="block">
          <span className="text-xs font-medium text-ink">
            Müsaitlik / Durum Notu (opsiyonel)
          </span>
          <input
            type="text"
            value={statusNote}
            onChange={(e) => setStatusNote(e.target.value)}
            placeholder="Örn: Bu hafta final sınavlarım var"
            maxLength={240}
            className="mt-1.5 w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
          />
        </label>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-ink text-panel text-xs font-medium px-4 py-2 hover:opacity-90 disabled:opacity-50 transition-opacity"
        >
          {saving ? "Kaydediliyor..." : "Bilgileri Kaydet"}
        </button>
        {message && <span className="text-xs text-status-ok">{message}</span>}
        {error && <span className="text-xs text-status-alert">{error}</span>}
      </div>
    </form>
  );
}
