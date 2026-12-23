"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, Sparkles } from "lucide-react";

export function AdminQuickActions({
  githubSyncEnabled = true,
}: {
  githubSyncEnabled?: boolean;
}) {
  const router = useRouter();
  const [briefingBusy, setBriefingBusy] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function runBriefing() {
    setBriefingBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/ai-briefing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (!res.ok) {
        setFeedback("AI özeti oluşturulamadı.");
      } else {
        setFeedback("Haftalık özet güncellendi.");
        router.refresh();
      }
    } catch {
      setFeedback("Bağlantı hatası.");
    } finally {
      setBriefingBusy(false);
    }
  }

  async function runGithubSync() {
    setSyncBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/github/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error ?? "GitHub senkronizasyonu başarısız.");
      } else {
        const count = (data.results ?? []).reduce(
          (acc: number, r: { synced?: number }) => acc + (r.synced ?? 0),
          0,
        );
        setFeedback(`GitHub senkronize edildi (${count} kayıt işlendi).`);
        router.refresh();
      }
    } catch {
      setFeedback("Bağlantı hatası.");
    } finally {
      setSyncBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {githubSyncEnabled && (
        <button
          type="button"
          onClick={runGithubSync}
          disabled={syncBusy}
          className="inline-flex items-center gap-2 rounded-lg bg-panel hover:bg-canvas border border-line text-ink text-xs font-medium px-3.5 py-2 disabled:opacity-50 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncBusy ? "animate-spin" : ""}`} />
          {syncBusy ? "Senkronize ediliyor..." : "GitHub Senkronize Et"}
        </button>
      )}

      <button
        type="button"
        onClick={runBriefing}
        disabled={briefingBusy}
        className="inline-flex items-center gap-2 rounded-lg bg-brand-yellow hover:bg-brand-yellowHover border border-ink/15 text-brand-ink text-xs font-semibold px-3.5 py-2 disabled:opacity-50 transition-colors"
      >
        <Sparkles className="w-3.5 h-3.5" />
        {briefingBusy ? "Özet üretiliyor..." : "Haftalık AI Özeti Üret"}
      </button>

      {feedback && <span className="text-xs text-ink-muted">{feedback}</span>}
    </div>
  );
}
