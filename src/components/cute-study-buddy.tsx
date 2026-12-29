"use client";

import { useState } from "react";
import { Heart, Sparkles } from "lucide-react";

interface StageInfo {
  stage: number;
  name: string;
  min: number;
  nextAt: number | null;
  tagline: string;
}

const STAGES: StageInfo[] = [
  {
    stage: 0,
    name: "Minik Tohum",
    min: 0,
    nextAt: 1,
    tagline: "İlk adımını attığında filizleneceğim!",
  },
  {
    stage: 1,
    name: "Minik Filiz",
    min: 1,
    nextAt: 10,
    tagline: "Harika başlangıç! Her gün 1 küçük adım bile büyütüyor.",
  },
  {
    stage: 2,
    name: "Genç Fide",
    min: 10,
    nextAt: 26,
    tagline: "Ritim oturdu! Temellerin güçleniyor.",
  },
  {
    stage: 3,
    name: "Çiçeklenen Fide",
    min: 26,
    nextAt: 65,
    tagline: "Python ve kitap yolculuğun çiçek açıyor!",
  },
  {
    stage: 4,
    name: "Ulu Çınar",
    min: 65,
    nextAt: null,
    tagline: "İnanılmaz istikrar, neredeyse zirvedesin!",
  },
];

const CUTE_CHEERS = [
  "Bugün sadece 1 adım bile atsan dünkü halinden öndesin.",
  "Mükemmel olmak zorunda değil, devamlı olmak yeterli.",
  "Küçük commit'ler büyük projelere dönüşür — devam!",
  "Lo-Fi müziği aç, 25 dakika odaklan, gerisi kendiliğinden gelir.",
  "Takıldığın yer büyüdüğün yerdir; sormaktan hiç çekinme.",
  "Her biten konu fidene bir damla su gibi — eline sağlık!",
];

function CuteSproutSvg({
  stage,
  bouncing,
}: {
  stage: number;
  bouncing: boolean;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`w-11 h-11 shrink-0 transition-transform duration-200 ${
        bouncing ? "-translate-y-1 scale-110" : ""
      }`}
      aria-hidden="true"
    >
      {/* Cute tiny pot */}
      <rect x="7" y="16" width="10" height="2" rx="1" fill="#d97706" />
      <path d="M8 18h8l-1 4.5a1 1 0 0 1-1 .7h-4a1 1 0 0 1-1-.7L8 18z" fill="#b45309" />
      {/* Cute face on pot */}
      <circle cx="10.5" cy="20" r="0.65" fill="#fef3c7" />
      <circle cx="13.5" cy="20" r="0.65" fill="#fef3c7" />
      <path
        d="M11.2 21.1c.45.4 1.15.4 1.6 0"
        stroke="#fef3c7"
        strokeWidth="0.7"
        strokeLinecap="round"
        fill="none"
      />

      {/* Soil */}
      <ellipse cx="12" cy="16" rx="4.2" ry="0.9" fill="#78350f" />

      {/* Stage 0: Seed */}
      {stage === 0 && (
        <ellipse cx="12" cy="14.6" rx="1.7" ry="1.2" fill="#eab308" />
      )}

      {/* Stage 1: Tiny Sprout */}
      {stage === 1 && (
        <>
          <path d="M12 15.5V11" stroke="#16a34a" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M12 12c-2.5-.2-3.5-1.6-3.2-3 1.8-.3 3.2.8 3.2 3z" fill="#22c55e" />
          <path d="M12 12c2.5-.2 3.5-1.6 3.2-3-1.8-.3-3.2.8-3.2 3z" fill="#4ade80" />
        </>
      )}

      {/* Stage 2: Young Plant */}
      {stage === 2 && (
        <>
          <path d="M12 15.5V8.5" stroke="#16a34a" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M12 13c-3-.2-4.2-1.8-3.8-3.3 2.1-.3 3.8.9 3.8 3.3z" fill="#22c55e" />
          <path d="M12 12c3-.2 4.2-1.8 3.8-3.3-2.1-.3-3.8.9-3.8 3.3z" fill="#4ade80" />
          <path d="M12 9.2c-2.2-.3-3-1.7-2.6-3 1.7-.2 2.6.9 2.6 3z" fill="#15803d" />
          <path d="M12 9.2c2.2-.3 3-1.7 2.6-3-1.7-.2-2.6.9-2.6 3z" fill="#22c55e" />
        </>
      )}

      {/* Stage 3: Blooming Plant */}
      {stage === 3 && (
        <>
          <path d="M12 15.5V7.5" stroke="#16a34a" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M12 13.2c-3.2-.2-4.4-1.8-4-3.4 2.2-.3 4 .9 4 3.4z" fill="#22c55e" />
          <path d="M12 12.2c3.2-.2 4.4-1.8 4-3.4-2.2-.3-4 .9-4 3.4z" fill="#4ade80" />
          {/* Little blossom */}
          <circle cx="12" cy="5.2" r="1.4" fill="#fb7185" />
          <circle cx="10.2" cy="6.6" r="1.3" fill="#fda4af" />
          <circle cx="13.8" cy="6.6" r="1.3" fill="#fda4af" />
          <circle cx="12" cy="6.6" r="1.2" fill="#facc15" />
        </>
      )}

      {/* Stage 4: Full Cozy Tree */}
      {stage >= 4 && (
        <>
          <path d="M12 15.8V9" stroke="#92400e" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="12" cy="7.5" r="4.2" fill="#16a34a" />
          <circle cx="8.6" cy="9.2" r="2.9" fill="#22c55e" />
          <circle cx="15.4" cy="9.2" r="2.9" fill="#22c55e" />
          <circle cx="11.5" cy="5.8" r="2.6" fill="#4ade80" />
          <circle cx="9.8" cy="8.2" r="0.7" fill="#facc15" />
          <circle cx="14.3" cy="7.4" r="0.7" fill="#fb7185" />
        </>
      )}
    </svg>
  );
}

export function CuteStudyBuddy({
  completedTotal,
  thisWeekCompleted,
}: {
  completedTotal: number;
  thisWeekCompleted: number;
}) {
  const [cheerIdx, setCheerIdx] = useState<number | null>(null);
  const [bouncing, setBouncing] = useState(false);

  const currentStage =
    [...STAGES].reverse().find((s) => completedTotal >= s.min) ?? STAGES[0];
  const remainingForNext =
    currentStage.nextAt !== null
      ? Math.max(0, currentStage.nextAt - completedTotal)
      : 0;
  const stagePct =
    currentStage.nextAt !== null
      ? Math.min(
          100,
          Math.round(
            ((completedTotal - currentStage.min) /
              Math.max(1, currentStage.nextAt - currentStage.min)) *
              100,
          ),
        )
      : 100;

  const message =
    cheerIdx === null
      ? currentStage.tagline
      : CUTE_CHEERS[cheerIdx % CUTE_CHEERS.length];

  function handlePet() {
    setCheerIdx((i) => (i === null ? 0 : i + 1));
    setBouncing(true);
    setTimeout(() => setBouncing(false), 260);
  }

  return (
    <section
      aria-label="Çalışma arkadaşın"
      className="rounded-xl bg-panel border border-line px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={handlePet}
          title="Motivasyon notu için tıkla"
          className="relative rounded-xl bg-canvas border border-line p-1.5 hover:border-brand-primary/60 transition-colors shrink-0 cursor-pointer"
        >
          <CuteSproutSvg stage={currentStage.stage} bouncing={bouncing} />
          {bouncing && (
            <Heart className="w-3 h-3 text-rose-500 fill-rose-500 absolute -top-1 -right-1 animate-ping" />
          )}
        </button>

        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-ink">
              {currentStage.name}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono px-1.5 py-0.5 rounded bg-canvas border border-line text-ink-muted">
              <Sparkles className="w-3 h-3 text-brand-primary" />
              <span>{completedTotal} adım</span>
            </span>
            {thisWeekCompleted > 0 && (
              <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-status-ok/10 border border-status-ok/30 text-status-ok">
                +{thisWeekCompleted} bu hafta
              </span>
            )}
          </div>
          <p className="text-xs text-ink-muted leading-snug">{message}</p>
        </div>
      </div>

      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0 sm:w-40">
        <div className="w-28 sm:w-full h-1.5 rounded-full bg-canvas border border-line overflow-hidden">
          <div
            className="h-full bg-status-ok rounded-full transition-all"
            style={{ width: `${stagePct}%` }}
          />
        </div>
        <span className="text-[10px] font-mono text-ink-muted">
          {currentStage.nextAt !== null
            ? `Sonraki büyüme: ${remainingForNext} adım`
            : "Maksimum seviye!"}
        </span>
      </div>
    </section>
  );
}
