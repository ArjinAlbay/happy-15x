"use client";

import { useState } from "react";
import Link from "next/link";
import { Clock, FileText, Flame, Sparkles } from "lucide-react";
import type { NudgeSeverity, ReportNudgePayload } from "@/lib/schedule";

function PixelGameCharacter({
  severity,
  poked,
}: {
  severity: NudgeSeverity;
  poked: boolean;
}) {
  const isCritical = severity === "CRITICAL";
  const isUrgent = severity === "URGENT";

  const bodyMain = isCritical
    ? "#ef4444"
    : isUrgent
      ? "#f59e0b"
      : "#38bdf8";
  const bodyShade = isCritical
    ? "#b91c1c"
    : isUrgent
      ? "#d97706"
      : "#0284c7";
  const belly = "#fef3c7";

  return (
    <svg
      viewBox="0 0 16 16"
      className={`w-16 h-16 sm:w-[72px] sm:h-[72px] shrink-0 transition-transform duration-150 ${
        poked ? "-translate-y-1.5 scale-105" : ""
      }`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Flame / Alert Pixels on top */}
      {isCritical && (
        <>
          <rect x="6" y="0" width="1" height="2" fill="#f97316" />
          <rect x="7" y="0" width="2" height="1" fill="#fde047" />
          <rect x="9" y="0" width="1" height="2" fill="#f97316" />
          <rect x="7" y="1" width="2" height="1" fill="#fb923c" />
        </>
      )}
      {isUrgent && (
        <>
          <rect x="13" y="1" width="1" height="3" fill="#ef4444" />
          <rect x="13" y="5" width="1" height="1" fill="#ef4444" />
        </>
      )}
      {!isCritical && !isUrgent && (
        <>
          <rect x="13" y="2" width="2" height="1" fill="#fbbf24" />
          <rect x="14" y="3" width="1" height="1" fill="#fde047" />
          <rect x="13" y="4" width="2" height="1" fill="#fbbf24" />
        </>
      )}

      {/* Ears / Horns */}
      <rect x="3" y="2" width="2" height="2" fill={bodyShade} />
      <rect x="11" y="2" width="2" height="2" fill={bodyShade} />

      {/* Head & Body */}
      <rect x="4" y="3" width="8" height="2" fill={bodyMain} />
      <rect x="3" y="5" width="10" height="7" fill={bodyMain} />
      <rect x="4" y="12" width="8" height="2" fill={bodyShade} />

      {/* Side shading */}
      <rect x="3" y="6" width="1" height="6" fill={bodyShade} />
      <rect x="12" y="6" width="1" height="6" fill={bodyShade} />

      {/* Headband on Urgent */}
      {isUrgent && (
        <>
          <rect x="3" y="4" width="10" height="1" fill="#dc2626" />
          <rect x="13" y="4" width="2" height="1" fill="#ef4444" />
          <rect x="14" y="5" width="1" height="1" fill="#ef4444" />
        </>
      )}

      {/* Face / Belly patch */}
      <rect x="5" y="9" width="6" height="3" fill={belly} />

      {/* Eyes */}
      {isCritical ? (
        <>
          {/* Retro Boss Shades */}
          <rect x="4" y="6" width="3" height="2" fill="#18181b" />
          <rect x="7" y="6" width="2" height="1" fill="#18181b" />
          <rect x="9" y="6" width="3" height="2" fill="#18181b" />
          <rect x="5" y="6" width="1" height="1" fill="#facc15" />
          <rect x="10" y="6" width="1" height="1" fill="#facc15" />
        </>
      ) : (
        <>
          {/* Expressive squint / wide eyes */}
          <rect x="5" y="6" width="2" height="2" fill="#ffffff" />
          <rect x="9" y="6" width="2" height="2" fill="#ffffff" />
          <rect x={poked ? "5" : "6"} y="7" width="1" height="1" fill="#18181b" />
          <rect x={poked ? "9" : "10"} y="7" width="1" height="1" fill="#18181b" />
          {/* Raised skeptical eyebrow on WARNING */}
          {!isUrgent && <rect x="9" y="5" width="2" height="1" fill="#18181b" />}
          {/* Sweat drop on URGENT */}
          {isUrgent && <rect x="11" y="5" width="1" height="2" fill="#7dd3fc" />}
        </>
      )}

      {/* Mouth */}
      {isCritical ? (
        <rect x="6" y="10" width="4" height="1" fill="#18181b" />
      ) : isUrgent ? (
        <>
          <rect x="7" y="10" width="2" height="2" fill="#18181b" />
        </>
      ) : (
        <>
          <rect x="6" y="10" width="3" height="1" fill="#18181b" />
          <rect x="9" y="9" width="1" height="1" fill="#18181b" />
        </>
      )}

      {/* Feet */}
      <rect x="4" y="14" width="2" height="2" fill="#18181b" />
      <rect x="10" y="14" width="2" height="2" fill="#18181b" />
    </svg>
  );
}

function getDialogues(nudge: ReportNudgePayload): string[] {
  const days = nudge.daysSinceReport;
  const trackName = nudge.activeTrackTitle;

  if (nudge.severity === "CRITICAL") {
    return [
      days >= 7
        ? `${days} gündür rapor yok! Piksel kule alarmda — tek bir kısa raporla efsanevi geri dönüş yap!`
        : `${trackName ?? "Aktif eğitim"} süresi ${nudge.activeTrackOverdueDays} gün aşıldı! Final boss modundan çıkmak için hemen rapor bırak.`,
      `Klavye tozlanmak üzere... 3 cümlelik ilerleme raporu bile can barını sıfırdan kurtarır!`,
      `Beni tıklamak yerine Rapor Yaz'a tıklasan şu an +100 XP kazanmıştın!`,
    ];
  }

  if (nudge.severity === "URGENT") {
    return [
      nudge.activeTrackOverdueDays > 0
        ? `${trackName ?? "Eğitim"} takvimi ${nudge.activeTrackOverdueDays} gün gecikti ve ${days} gündür rapor yok. Hadi toparlayalım!`
        : `${days} gündür ses seda yok! Rapor can barın kırmızıya düştü, deadline sayacı acımıyor.`,
      `Mükemmel rapor gerekmiyor; bugün neye baktıysan 2 dakikada yaz, komboyu kurtar!`,
      `Dürtme beni, deadline kapıda bekliyor! Bir rapor yaz da sakinleşeyim.`,
    ];
  }

  return [
    nudge.hasNeverReported
      ? `${days} gündür ilk raporunu bekliyorum! Klavyeyi ısıt, ilk adımı raporla kilitle.`
      : `${days} gündür rapor girmedin... Kodlar öksüz, zaman sayacı tıkır tıkır işliyor!`,
    trackName && nudge.activeTrackRemainingDays !== null
      ? `${trackName} için kalan süre ${Math.max(0, nudge.activeTrackRemainingDays)} gün. Kısa bir raporla ritmi yakala!`
      : `Kısa bir özet bile yeter — 3 dakikalık raporla görev serini canlı tut.`,
    `Beni dürtünce rapor kendi kendine yazılmıyor, denedim olmadı. Sıra sende!`,
  ];
}

export function ReportNudgeMascot({
  nudge,
  variant = "full",
}: {
  nudge: ReportNudgePayload;
  variant?: "full" | "compact";
}) {
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [poked, setPoked] = useState(false);

  if (!nudge.shouldNudge) {
    return null;
  }

  const dialogues = getDialogues(nudge);
  const currentQuote = dialogues[quoteIdx % dialogues.length];
  const isCritical = nudge.severity === "CRITICAL";
  const isUrgent = nudge.severity === "URGENT";

  const borderCls = isCritical
    ? "border-status-alert/60"
    : isUrgent
      ? "border-status-wait/60"
      : "border-brand-primary/60";

  const hpBarColor = isCritical
    ? "bg-status-alert"
    : isUrgent
      ? "bg-status-wait"
      : "bg-brand-primary";

  const badgeLabel = isCritical
    ? "Final Boss Alarmı"
    : isUrgent
      ? "Deadline Uyarısı"
      : "Rapor Hatırlatıcısı";

  function handlePoke() {
    setQuoteIdx((i) => i + 1);
    setPoked(true);
    setTimeout(() => setPoked(false), 260);
  }

  if (variant === "compact") {
    return (
      <div
        className={`rounded-xl bg-panel border-2 ${borderCls} px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handlePoke}
            title="Karakteri dürt!"
            className="shrink-0 rounded-lg bg-canvas border border-line p-1.5 hover:border-ink/30 transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 flex items-center justify-center [&>svg]:w-10 [&>svg]:h-10">
              <PixelGameCharacter severity={nudge.severity} poked={poked} />
            </div>
          </button>

          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono font-semibold text-ink">
                {badgeLabel}
              </span>
              {nudge.daysSinceReport >= 2 && (
                <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-canvas border border-line text-ink-muted">
                  {nudge.daysSinceReport} gündür rapor yok
                </span>
              )}
              {nudge.activeTrackOverdueDays > 0 ? (
                <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-status-alert/15 text-status-alert font-semibold">
                  Süre {nudge.activeTrackOverdueDays} gün aşıldı
                </span>
              ) : nudge.activeTrackRemainingDays !== null ? (
                <span className="font-mono text-[11px] text-ink-muted">
                  Aktif takvim: {Math.max(0, nudge.activeTrackRemainingDays)} gün kaldı
                </span>
              ) : null}
            </div>
            <p className="text-sm text-ink leading-snug">{currentQuote}</p>
          </div>
        </div>

        <Link
          href="/reports"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-primary hover:bg-brand-primaryHover text-brand-ink border border-ink/10 text-xs font-semibold px-3.5 py-2 transition-colors shrink-0"
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Rapor Yaz</span>
        </Link>
      </div>
    );
  }

  return (
    <section
      aria-label="Rapor ve deadline hatırlatıcısı"
      className={`rounded-2xl bg-panel border-2 ${borderCls} p-5 flex flex-col md:flex-row md:items-center justify-between gap-5`}
    >
      <div className="flex items-start sm:items-center gap-4 min-w-0">
        <button
          type="button"
          onClick={handlePoke}
          title="Yeni mesaj için karaktere tıkla"
          className="group relative rounded-xl bg-canvas border border-line p-2.5 hover:border-ink/35 transition-colors shrink-0 cursor-pointer"
        >
          <PixelGameCharacter severity={nudge.severity} poked={poked} />
          <span className="block text-[10px] font-mono text-ink-muted text-center mt-1 group-hover:text-ink">
            tıkla
          </span>
        </button>

        <div className="min-w-0 space-y-2.5 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 text-xs font-mono font-semibold px-2 py-0.5 rounded-md border ${
                isCritical
                  ? "bg-status-alert/15 border-status-alert/35 text-status-alert"
                  : isUrgent
                    ? "bg-status-wait/15 border-status-wait/35 text-status-wait"
                    : "bg-brand-primary/15 border-brand-primary/40 text-ink"
              }`}
            >
              {isCritical ? (
                <Flame className="w-3.5 h-3.5" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>{badgeLabel}</span>
            </span>

            {nudge.daysSinceReport >= 2 && (
              <span className="text-xs font-mono text-ink-muted">
                Sessizlik: <strong className="text-ink">{nudge.daysSinceReport} gün</strong>
              </span>
            )}

            {nudge.activeTrackTitle && (
              <span className="inline-flex items-center gap-1 text-xs font-mono px-2 py-0.5 rounded-md bg-canvas border border-line text-ink">
                <Clock className="w-3 h-3 text-ink-muted" />
                {nudge.activeTrackOverdueDays > 0 ? (
                  <span className="text-status-alert font-semibold">
                    Süre {nudge.activeTrackOverdueDays} gün aşıldı
                  </span>
                ) : nudge.activeTrackRemainingDays !== null ? (
                  <span>
                    {Math.max(0, nudge.activeTrackRemainingDays)} gün kaldı
                    {nudge.activeTrackDeadlineLabel
                      ? ` (${nudge.activeTrackDeadlineLabel})`
                      : ""}
                  </span>
                ) : null}
              </span>
            )}
          </div>

          {/* Speech Bubble */}
          <div className="rounded-xl bg-canvas border border-line px-4 py-2.5 text-sm sm:text-[15px] text-ink leading-relaxed font-medium">
            “{currentQuote}”
          </div>

          {/* Retro RPG HP Bar */}
          <div className="flex items-center gap-3 max-w-sm">
            <span className="text-[11px] font-mono font-semibold text-ink-muted shrink-0">
              RAPOR HP
            </span>
            <div className="flex-1 h-2.5 rounded-full bg-canvas border border-line overflow-hidden p-0.5">
              <div
                className={`h-full rounded-full transition-all ${hpBarColor}`}
                style={{ width: `${nudge.hpPercent}%` }}
              />
            </div>
            <span className="text-[11px] font-mono text-ink-muted shrink-0">
              %{nudge.hpPercent}
            </span>
          </div>
        </div>
      </div>

      <div className="flex sm:flex-row md:flex-col items-stretch sm:items-center md:items-end gap-2 shrink-0">
        <Link
          href="/reports"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-primary hover:bg-brand-primaryHover text-brand-ink border border-ink/10 font-semibold text-sm px-4 py-2.5 transition-colors"
        >
          <FileText className="w-4 h-4" />
          <span>Rapor Yaz & Canı Doldur</span>
        </Link>
        <button
          type="button"
          onClick={handlePoke}
          className="text-xs text-ink-muted hover:text-ink underline underline-offset-4 px-2 py-1"
        >
          Başka bir şey söyle
        </button>
      </div>
    </section>
  );
}
