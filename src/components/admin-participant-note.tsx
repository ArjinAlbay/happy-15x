"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";

export function AdminParticipantNote({
  userId,
  initialNote,
}: {
  userId: string;
  initialNote: string | null;
}) {
  const router = useRouter();
  const [note, setNote] = useState(initialNote ?? "");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    try {
      const res = await fetch(`/api/admin/participants/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminNote: note }),
      });
      if (res.ok) {
        setSavedMsg("Not kaydedildi.");
        router.refresh();
      } else {
        setSavedMsg("Kaydedilemedi.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="bg-panel border border-line rounded-xl p-5 space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-ink-muted" />
          <h2 className="font-display text-base font-semibold text-ink">
            Özel Mentör Notu
          </h2>
        </div>
        <span className="text-[11px] text-ink-muted">
          Yalnızca admin görebilir
        </span>
      </div>

      <textarea
        rows={3}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Katılımcı hakkındaki gözlemlerin, 1-on-1 notların..."
        className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70"
      />

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-ink text-panel text-xs font-medium px-4 py-1.5 hover:opacity-90 disabled:opacity-50"
        >
          {saving ? "Kaydediliyor..." : "Notu Kaydet"}
        </button>
        {savedMsg && <span className="text-xs text-ink-muted">{savedMsg}</span>}
      </div>
    </form>
  );
}
