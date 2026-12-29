"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Mail, Pencil, Send } from "lucide-react";

export interface OverdueTrackLetterItem {
  trackId: string;
  trackTitle: string;
  doneItems: number;
  totalItems: number;
  overdueDays: number;
  deadlineLabel: string | null;
  existingLetter: {
    id: string;
    content: string;
    plan: string | null;
    updatedAtLabel: string;
    readByAdmin: boolean;
  } | null;
}

export function SelfCritiqueLetter({
  studentName,
  items,
}: {
  studentName: string;
  items: OverdueTrackLetterItem[];
}) {
  const router = useRouter();
  const [editingTrackId, setEditingTrackId] = useState<string | null>(() => {
    const firstMissing = items.find((i) => !i.existingLetter);
    return firstMissing ? firstMissing.trackId : null;
  });
  const [drafts, setDrafts] = useState<
    Record<string, { content: string; plan: string }>
  >(() => {
    const map: Record<string, { content: string; plan: string }> = {};
    for (const it of items) {
      map[it.trackId] = {
        content: it.existingLetter?.content ?? "",
        plan: it.existingLetter?.plan ?? "",
      };
    }
    return map;
  });
  const [busyTrackId, setBusyTrackId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<
    Record<string, { type: "ok" | "error"; text: string }>
  >({});

  if (items.length === 0) return null;

  async function handleSubmit(e: React.FormEvent, trackId: string) {
    e.preventDefault();
    const draft = drafts[trackId] ?? { content: "", plan: "" };
    setBusyTrackId(trackId);
    setFeedback((cur) => {
      const next = { ...cur };
      delete next[trackId];
      return next;
    });

    try {
      const res = await fetch("/api/self-critiques", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackId,
          content: draft.content,
          plan: draft.plan,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback((cur) => ({
          ...cur,
          [trackId]: {
            type: "error",
            text: data.error ?? "Mektup gönderilemedi.",
          },
        }));
      } else {
        setFeedback((cur) => ({
          ...cur,
          [trackId]: {
            type: "ok",
            text: "Özeleştiri mektubun kaydedildi ve yöneticiye iletildi.",
          },
        }));
        setEditingTrackId(null);
        router.refresh();
      }
    } catch {
      setFeedback((cur) => ({
        ...cur,
        [trackId]: { type: "error", text: "Bağlantı hatası oluştu." },
      }));
    } finally {
      setBusyTrackId(null);
    }
  }

  return (
    <section
      aria-label="Özeleştirini Yaz Mektubu"
      className="space-y-4"
    >
      {items.map((item) => {
        const isEditing =
          editingTrackId === item.trackId || !item.existingLetter;
        const draft = drafts[item.trackId] ?? { content: "", plan: "" };
        const isBusy = busyTrackId === item.trackId;
        const fb = feedback[item.trackId];

        return (
          <div
            key={item.trackId}
            className="rounded-2xl bg-panel border-2 border-status-alert/45 overflow-hidden"
          >
            {/* Mektup Başlığı */}
            <div className="px-5 py-3.5 bg-status-alert/10 border-b border-status-alert/25 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-panel border border-status-alert/35 text-status-alert flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-sm sm:text-base font-bold text-ink truncate">
                    Özeleştirini Yaz — {item.trackTitle}
                  </h2>
                  <p className="text-[11px] font-mono text-ink-muted">
                    İlerleme: {item.doneItems}/{item.totalItems} adım · Süre{" "}
                    {item.overdueDays} gün önce doldu
                    {item.deadlineLabel ? ` (${item.deadlineLabel})` : ""}
                  </p>
                </div>
              </div>

              {item.existingLetter && !isEditing && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-status-ok/15 border border-status-ok/30 text-status-ok shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>
                    {item.existingLetter.readByAdmin
                      ? "Yönetici okudu"
                      : "Mektubun iletildi"}
                  </span>
                </span>
              )}
            </div>

            <div className="p-5 space-y-4">
              {/* Mektup Metni */}
              <div className="rounded-xl bg-canvas border border-line px-4 py-3 text-sm text-ink leading-relaxed space-y-1.5">
                <p className="font-medium">Sevgili {studentName},</p>
                <p className="text-ink-muted text-xs sm:text-sm">
                  <strong className="text-ink">{item.trackTitle}</strong>{" "}
                  eğitimini belirlenen süre içinde tamamlayamadın (
                  {item.doneItems}/{item.totalItems} adım) ve bu eğitim için
                  rapor gönderimi kapandı. Bu mektup bir ceza değil; durup
                  kendine dürüstçe bakma ve bir sonraki aşamayı daha sağlam
                  planlama alanıdır. Neden yetişmediğini ve bundan sonra neyi
                  farklı yapacağını samimiyetle yazıp yöneticiye ilet.
                </p>
              </div>

              {fb && (
                <div
                  className={`rounded-lg border px-3.5 py-2 text-xs ${
                    fb.type === "error"
                      ? "border-status-alert/40 bg-status-alert/10 text-status-alert"
                      : "border-status-ok/30 bg-status-ok/10 text-status-ok"
                  }`}
                >
                  {fb.text}
                </div>
              )}

              {isEditing ? (
                <form
                  onSubmit={(e) => handleSubmit(e, item.trackId)}
                  className="space-y-3.5"
                >
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-ink">
                      Özeleştirin (neden tamamlayamadın, seni en çok ne
                      yavaşlattı?)
                    </span>
                    <textarea
                      required
                      minLength={20}
                      rows={4}
                      value={draft.content}
                      onChange={(e) =>
                        setDrafts((cur) => ({
                          ...cur,
                          [item.trackId]: {
                            ...draft,
                            content: e.target.value,
                          },
                        }))
                      }
                      placeholder="Örn: Hafta içi zaman planlaması yapamadım, son günlere bıraktım ve terminal komutlarında takıldığımda erken destek istemedim..."
                      className="w-full rounded-lg border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink leading-relaxed placeholder:text-ink-muted/70"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-ink">
                      Bundan sonraki adımda neyi farklı yapacaksın? (opsiyonel)
                    </span>
                    <textarea
                      rows={2}
                      value={draft.plan}
                      onChange={(e) =>
                        setDrafts((cur) => ({
                          ...cur,
                          [item.trackId]: {
                            ...draft,
                            plan: e.target.value,
                          },
                        }))
                      }
                      placeholder="Örn: Her gün 45 dakika sabit çalışma saati koyup 2 günde bir düzenli rapor gireceğim."
                      className="w-full rounded-lg border border-line bg-canvas px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/70"
                    />
                  </label>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="submit"
                      disabled={isBusy}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-brand-primary hover:bg-brand-primaryHover text-brand-ink border border-ink/15 text-xs font-semibold px-4 py-2 transition-colors disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {isBusy
                          ? "Gönderiliyor..."
                          : item.existingLetter
                            ? "Mektubu Güncelle"
                            : "Özeleştiri Mektubunu Gönder"}
                      </span>
                    </button>

                    {item.existingLetter && (
                      <button
                        type="button"
                        onClick={() => setEditingTrackId(null)}
                        className="rounded-lg border border-line bg-canvas px-3 py-2 text-xs text-ink-muted hover:text-ink"
                      >
                        Vazgeç
                      </button>
                    )}
                  </div>
                </form>
              ) : (
                item.existingLetter && (
                  <div className="space-y-3">
                    <div className="rounded-xl bg-canvas border border-line p-4 space-y-2 text-sm text-ink">
                      <p className="whitespace-pre-wrap leading-relaxed">
                        {item.existingLetter.content}
                      </p>
                      {item.existingLetter.plan && (
                        <div className="pt-2 border-t border-line/70 text-xs text-ink-muted">
                          <strong className="text-ink">Sonraki plan:</strong>{" "}
                          {item.existingLetter.plan}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                      <span>Son güncelleme: {item.existingLetter.updatedAtLabel}</span>
                      <button
                        type="button"
                        onClick={() => setEditingTrackId(item.trackId)}
                        className="inline-flex items-center gap-1 rounded-md border border-line bg-canvas hover:border-ink/30 px-2.5 py-1 text-xs font-medium text-ink"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Düzenle</span>
                      </button>
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}

export function AdminSelfCritiqueReadButton({
  id,
  initialRead,
}: {
  id: string;
  initialRead: boolean;
}) {
  const router = useRouter();
  const [read, setRead] = useState(initialRead);
  const [busy, setBusy] = useState(false);

  async function toggleRead() {
    setBusy(true);
    try {
      const next = !read;
      const res = await fetch("/api/self-critiques", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, readByAdmin: next }),
      });
      if (res.ok) {
        setRead(next);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={toggleRead}
      className={`inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-full border transition-colors disabled:opacity-50 ${
        read
          ? "bg-status-ok/10 border-status-ok/30 text-status-ok"
          : "bg-panel border-line text-ink hover:border-ink/30"
      }`}
    >
      <CheckCircle2 className="w-3 h-3" />
      <span>{read ? "Okundu" : "Okundu işaretle"}</span>
    </button>
  );
}
