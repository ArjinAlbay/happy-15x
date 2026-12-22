"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Megaphone } from "lucide-react";

export function AdminAnnouncementForm({
  initialMessage,
  initialLinkUrl,
  initialActive,
}: {
  initialMessage: string;
  initialLinkUrl: string;
  initialActive: boolean;
}) {
  const router = useRouter();
  const [message, setMessage] = useState(initialMessage);
  const [linkUrl, setLinkUrl] = useState(initialLinkUrl);
  const [active, setActive] = useState(initialActive);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/announcement", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, linkUrl, active }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error ?? "Duyuru kaydedilemedi.");
      } else {
        setFeedback("Duyuru güncellendi.");
        router.refresh();
      }
    } catch {
      setFeedback("Bağlantı hatası.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="bg-panel border border-line rounded-xl p-5 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Megaphone className="w-4 h-4 text-ink" />
          <h2 className="font-display text-sm font-semibold text-ink">
            Haftalık Duyuru / Odak Bandı
          </h2>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-ink-muted cursor-pointer">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="rounded border-line"
          />
          Katılımcı panelinde göster
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Örn: Çarşamba 20:00 toplantı · Bu hafta odak: Loops & Chapter 2"
          className="md:col-span-2 rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
        />
        <input
          type="url"
          value={linkUrl}
          onChange={(e) => setLinkUrl(e.target.value)}
          placeholder="Toplantı / detay linki (opsiyonel)"
          className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
        />
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-ink text-panel text-xs font-medium px-3.5 py-1.5 hover:opacity-90 disabled:opacity-50"
        >
          {saving ? "Kaydediliyor..." : "Duyuruyu Kaydet"}
        </button>
        {feedback && <span className="text-xs text-ink-muted">{feedback}</span>}
      </div>
    </form>
  );
}
