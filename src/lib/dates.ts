/**
 * Verilen tarihin (varsayılan: bugün) Pazartesi 00:00 UTC başlangıcını döndürür.
 * Haftalık rapor ve özetlerin ortak zaman anahtarı olarak kullanılır.
 */
export function getWeekStart(input: Date = new Date()): Date {
  // Europe/Istanbul (UTC+3) takvim gününe göre Pazartesi'yi hesapla
  const istanbulOffsetMs = 3 * 60 * 60 * 1000;
  const shifted = new Date(input.getTime() + istanbulOffsetMs);
  const day = shifted.getUTCDay(); // 0 = Pazar, 1 = Pazartesi ...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(
    Date.UTC(
      shifted.getUTCFullYear(),
      shifted.getUTCMonth(),
      shifted.getUTCDate() + diffToMonday,
      0,
      0,
      0,
      0,
    ),
  );
  return monday;
}

export function parseWeekStart(value?: string | null): Date {
  if (!value) return getWeekStart();
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return getWeekStart();
  return getWeekStart(parsed);
}

export function formatWeekRangeTR(weekStart: Date): string {
  const start = new Date(weekStart);
  const end = new Date(weekStart);
  end.setUTCDate(end.getUTCDate() + 6);

  const fmt = new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

  return `${fmt.format(start)} – ${fmt.format(end)}`;
}

export function formatDateTR(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Europe/Istanbul",
  }).format(d);
}

export function formatDateTimeTR(
  date: Date | string | null | undefined,
): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Istanbul",
  }).format(d);
}

export function daysSince(date: Date | string | null | undefined): number | null {
  if (!date) return null;
  const d = typeof date === "string" ? new Date(date) : date;
  const diffMs = Date.now() - d.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}
