"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ExternalLink } from "lucide-react";
import { MarkdownView } from "./markdown-view";

interface AdminReportItem {
  id: string;
  weekLabel: string;
  title: string;
  content: string;
  links: string[];
  blockers: string | null;
  adminNote: string | null;
  status: "SUBMITTED" | "REVIEWED";
  createdAtLabel: string;
  authorName: string;
  authorGithub: string;
  teamName: string | null;
}

export function AdminReportsClient({
  reports,
}: {
  reports: AdminReportItem[];
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<"ALL" | "SUBMITTED" | "REVIEWED">("ALL");
  const [notes, setNotes] = useState<Record<string, string>>(() => {
    const m: Record<string, string> = {};
    for (const r of reports) {
      m[r.id] = r.adminNote ?? "";
    }
    return m;
  });
  const [busyId, setBusyId] = useState<string | null>(null);

  const visible = reports.filter((r) =>
    filter === "ALL" ? true : r.status === filter,
  );

  async function saveReview(id: string, status: "SUBMITTED" | "REVIEWED") {
    setBusyId(id);
    try {
      await fetch(`/api/reports/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminNote: notes[id] ?? "",
          status,
        }),
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        {(
          [
            ["ALL", `Tümü (${reports.length})`],
            [
              "SUBMITTED",
              `İncelenmedi (${reports.filter((r) => r.status === "SUBMITTED").length})`,
            ],
            [
              "REVIEWED",
              `İncelendi (${reports.filter((r) => r.status === "REVIEWED").length})`,
            ],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setFilter(val)}
            className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
              filter === val
                ? "bg-brand-yellow border-ink/20 text-brand-ink font-semibold"
                : "bg-panel border-line text-ink-muted hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="bg-panel border border-line rounded-xl p-6 text-sm text-ink-muted">
          Bu filtrede rapor bulunamadı.
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((r) => (
            <article
              key={r.id}
              className="bg-panel border border-line rounded-xl p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-display text-base font-semibold text-ink">
                      {r.title}
                    </h2>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full border ${
                        r.status === "REVIEWED"
                          ? "bg-status-ok/10 border-status-ok/30 text-status-ok"
                          : "bg-canvas border-line text-ink-muted"
                      }`}
                    >
                      {r.status === "REVIEWED" ? "İncelendi" : "Yeni"}
                    </span>
                  </div>
                  <div className="text-xs text-ink-muted mt-0.5">
                    <span className="font-medium text-ink">{r.authorName}</span>{" "}
                    <span className="font-mono">(@{r.authorGithub})</span>
                    {r.teamName ? ` — ${r.teamName}` : ""} — Hafta: {r.weekLabel}{" "}
                    ({r.createdAtLabel})
                  </div>
                </div>
              </div>

              <MarkdownView content={r.content} />

              {r.links.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {r.links
                    .filter((link) => /^https?:\/\//i.test(link))
                    .map((link, idx) => (
                      <a
                        key={idx}
                        href={link}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-mono px-2.5 py-1 rounded-md bg-canvas border border-line text-ink hover:underline"
                      >
                        {link.replace(/^https?:\/\//, "").slice(0, 52)}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                </div>
              )}

              {r.blockers && (
                <div className="rounded-lg bg-brand-yellow/25 border border-brand-yellow px-3.5 py-2.5 text-xs text-ink">
                  <span className="font-semibold">Takıldığı yer / destek notu:</span>{" "}
                  {r.blockers}
                </div>
              )}

              <div className="pt-3 border-t border-line flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={notes[r.id] ?? ""}
                  onChange={(e) =>
                    setNotes((cur) => ({ ...cur, [r.id]: e.target.value }))
                  }
                  placeholder="Kısa not veya geri bildirim bırak (opsiyonel)..."
                  className="flex-1 rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs text-ink placeholder:text-ink-muted/70"
                />
                <button
                  type="button"
                  disabled={busyId === r.id}
                  onClick={() => saveReview(r.id, "REVIEWED")}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-ink text-panel text-xs font-medium px-3.5 py-1.5 hover:opacity-90 disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  {busyId === r.id ? "Kaydediliyor..." : "İncelendi olarak kaydet"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
