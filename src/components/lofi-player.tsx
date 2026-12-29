"use client";

import { useEffect, useRef, useState } from "react";
import {
  Headphones,
  Pause,
  Play,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";

interface LofiStation {
  id: string;
  name: string;
  vibe: string;
  url: string;
}

const LOFI_STATIONS: LofiStation[] = [
  {
    id: "fluid",
    name: "Lo-Fi Beats",
    vibe: "Instrumental chillhop",
    url: "https://ice1.somafm.com/fluid-128-mp3",
  },
  {
    id: "groovesalad",
    name: "Groove Salad",
    vibe: "Ambient chill",
    url: "https://ice1.somafm.com/groovesalad-128-mp3",
  },
  {
    id: "lush",
    name: "Lush Chill",
    vibe: "Yumuşak odak",
    url: "https://ice1.somafm.com/lush-128-mp3",
  },
  {
    id: "dronezone",
    name: "Deep Focus",
    vibe: "Derin ambient",
    url: "https://ice1.somafm.com/dronezone-128-mp3",
  },
];

const STORAGE_KEY_STATION = "focus-lofi-station-v1";
const STORAGE_KEY_VOLUME = "focus-lofi-volume-v1";

export function LofiPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [stationIdx, setStationIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.45);
  const [error, setError] = useState<string | null>(null);

  const station = LOFI_STATIONS[stationIdx] ?? LOFI_STATIONS[0];

  useEffect(() => {
    try {
      const savedStation = localStorage.getItem(STORAGE_KEY_STATION);
      if (savedStation) {
        const idx = LOFI_STATIONS.findIndex((s) => s.id === savedStation);
        if (idx >= 0) setStationIdx(idx);
      }
      const savedVol = Number(localStorage.getItem(STORAGE_KEY_VOLUME));
      if (!Number.isNaN(savedVol) && savedVol >= 0 && savedVol <= 1) {
        setVolume(savedVol);
      }
    } catch {
      // localStorage erişilemiyorsa varsayılanla devam et
    }
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = muted ? 0 : volume;
  }, [volume, muted]);

  async function startStream(targetUrl: string) {
    const audio = audioRef.current;
    if (!audio) return;
    setError(null);
    setLoading(true);
    try {
      if (audio.src !== targetUrl) {
        audio.src = targetUrl;
      }
      audio.volume = muted ? 0 : volume;
      await audio.play();
      setPlaying(true);
    } catch {
      setPlaying(false);
      setError("Yayın başlatılamadı, tekrar dene.");
    } finally {
      setLoading(false);
    }
  }

  async function togglePlay() {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
      setLoading(false);
      return;
    }
    await startStream(station.url);
  }

  async function nextStation() {
    const nextIdx = (stationIdx + 1) % LOFI_STATIONS.length;
    setStationIdx(nextIdx);
    try {
      localStorage.setItem(STORAGE_KEY_STATION, LOFI_STATIONS[nextIdx].id);
    } catch {
      // yoksay
    }
    if (playing) {
      await startStream(LOFI_STATIONS[nextIdx].url);
    }
  }

  function handleVolumeChange(val: number) {
    setVolume(val);
    if (val > 0 && muted) setMuted(false);
    try {
      localStorage.setItem(STORAGE_KEY_VOLUME, String(val));
    } catch {
      // yoksay
    }
  }

  return (
    <div className="px-3 pb-3">
      <div className="rounded-xl border border-line bg-canvas/80 px-3 py-2.5 space-y-2">
        <audio
          ref={audioRef}
          preload="none"
          onError={() => {
            setPlaying(false);
            setLoading(false);
            setError("Akışa bağlanılamadı.");
          }}
        />

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border ${
                playing
                  ? "bg-brand-primary/20 border-brand-primary/50 text-ink"
                  : "bg-panel border-line text-ink-muted"
              }`}
            >
              {playing ? (
                <span
                  className="inline-flex items-end gap-0.5 h-3"
                  aria-hidden="true"
                >
                  <span className="w-0.5 h-2 bg-current rounded-full animate-pulse" />
                  <span className="w-0.5 h-3 bg-current rounded-full animate-pulse [animation-delay:150ms]" />
                  <span className="w-0.5 h-1.5 bg-current rounded-full animate-pulse [animation-delay:300ms]" />
                </span>
              ) : (
                <Headphones className="w-3.5 h-3.5" />
              )}
            </span>

            <div className="min-w-0">
              <div className="text-xs font-semibold text-ink truncate leading-tight">
                {station.name}
              </div>
              <div className="text-[10px] text-ink-muted truncate">
                {loading ? "Bağlanıyor..." : station.vibe}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={togglePlay}
              disabled={loading}
              aria-label={playing ? "Müziği duraklat" : "Lo-Fi müziği başlat"}
              title={playing ? "Duraklat" : "Odak müziği çal"}
              className="w-7 h-7 rounded-lg bg-brand-primary hover:bg-brand-primaryHover text-brand-ink border border-ink/10 inline-flex items-center justify-center transition-colors disabled:opacity-50"
            >
              {playing ? (
                <Pause className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5 translate-x-[0.5px]" />
              )}
            </button>
            <button
              type="button"
              onClick={nextStation}
              aria-label="Sonraki Lo-Fi kanalı"
              title="Kanal değiştir"
              className="w-6 h-7 rounded-lg border border-line bg-panel hover:border-ink/30 text-ink-muted hover:text-ink inline-flex items-center justify-center transition-colors"
            >
              <SkipForward className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? "Sesi aç" : "Sesi kapat"}
            className="text-ink-muted hover:text-ink transition-colors shrink-0"
          >
            {muted || volume === 0 ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            onChange={(e) => handleVolumeChange(Number(e.target.value))}
            aria-label="Müzik ses seviyesi"
            className="w-full h-1 accent-brand-primary cursor-pointer"
          />
        </div>

        {error && (
          <p className="text-[10px] text-status-alert leading-tight">{error}</p>
        )}
      </div>
    </div>
  );
}
