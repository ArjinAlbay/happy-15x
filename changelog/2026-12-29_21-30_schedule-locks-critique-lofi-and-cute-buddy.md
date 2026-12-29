# Takvim Kuralları, Özeleştiri Mektubu, Lo-Fi Müzik Çalar ve Minimal Motivasyon

- **Tarih & Saat:** 2026-12-29 21:30
- **Talimat:** Hem `happy-15x` hem `gondwana` için Git & GitHub'a 2 günlük ek süre ve sonrasında rapor kilidi, tamamlanmayan eğitimler için "Özeleştirini Yaz" mektubu, dersin son günü rapor kilidi, zorluk derecesine göre kademeli Python modül hedefleri, Python + Kitap paralel uzun takvim, harici Lo-Fi chill müzik çalar ve minimal sevimli motivasyon öğeleri ekle.

## Yapılan Değişiklikler
- [x] **Takvim & Kilit Motoru (`src/lib/schedule.ts`):**
  - Git & GitHub süresi `7 + 2 gün ek süre` (`9 gün`) olarak güncellendi; 2 günlük ek süre dolduğunda (`EXPIRED_LOCKED`) rapor gönderimi kapatılır ve `needsSelfCritique = true` olur.
  - Dersin son günü (son 24 saat, `LAST_DAY_LOCKED`) rapor gönderimi API (`POST /api/reports`, HTTP 403) ve UI (`/reports`, `/learning`) katmanında kilitlenir.
  - Python toplam süresi `70 gün` (~10 hafta) yapıldı ve 9 modül için zorluk derecesine göre kademeli hedef süreler (`Temel 12g`, `Orta 10g/5g`, `Orta-Zor 8g`, `Zor 10g/14g`, `Tekrar 3g`, `Sınav 3g`) eklendi.
  - Python ve Computer Science (Kitap) 2. aşamada **paralel** başlar; Kitap süresi `180 gün` (6 ay) olarak uzatıldı.
- [x] **"Özeleştirini Yaz" Mektup Sistemi (`prisma/schema.prisma`, `src/lib/self-critique.ts`, `src/app/api/self-critiques/route.ts`, `src/components/self-critique-letter.tsx`):**
  - `SelfCritique` tablosu hem `public` (`happy-15x`) hem `gondwana` şemasına RLS etkin şekilde eklendi (ayrıca `gondwana."UserTrackSchedule"` sahipliği düzeltildi).
  - Süresi dolup tamamlanmamış eğitimi olan katılımcılara `/dashboard`, `/learning` ve `/reports` üzerinde "Özeleştirini Yaz" mektup formu gösterilir; gönderilen mektuplar `/admin` ve `/admin/participants/[id]` ekranlarında "Okundu" işaretleme özelliğiyle listelenir.
- [x] **Lo-Fi Chill Müzik Çalar (`src/components/lofi-player.tsx`, `src/components/app-shell.tsx`):**
  - Sidebar'a 4 canlı harici HTTPS SomaFM kanalı (`Lo-Fi Beats`, `Groove Salad`, `Lush Chill`, `Deep Focus`), ses/susturma kontrolü ve kanal geçişi içeren minimal oynatıcı eklendi.
- [x] **Minimal Sevimli Motivasyon (`src/components/cute-study-buddy.tsx`, `src/components/report-composer.tsx`):**
  - Tamamlanan adım sayısına göre 5 aşamada büyüyen (Tohum → Ulu Çınar) etkileşimli minimal çalışma fidesi eklendi; rapor tamamlandığında kutlama bildirimi gösterilir.
- [x] **Doğrulama:** Takvim/kilit kural testleri, `pnpm typecheck`, `pnpm lint`, `pnpm build` ve `APP_PROFILE=gondwana pnpm build` hatasız geçti.

## Etkilenen / Eklenen Dosyalar
- `prisma/schema.prisma`
- `src/lib/schedule.ts`, `src/lib/self-critique.ts`
- `src/app/api/self-critiques/route.ts`, `src/app/api/reports/route.ts`
- `src/components/lofi-player.tsx`, `src/components/cute-study-buddy.tsx`, `src/components/self-critique-letter.tsx`
- `src/components/app-shell.tsx`, `src/components/learning-checklist.tsx`, `src/components/report-composer.tsx`, `src/components/admin-participant-schedule.tsx`
- `src/app/(participant)/dashboard/page.tsx`, `src/app/(participant)/learning/page.tsx`, `src/app/(participant)/reports/page.tsx`
- `src/app/admin/page.tsx`, `src/app/admin/participants/[id]/page.tsx`
- `changelog/2026-12-29_21-30_schedule-locks-critique-lofi-and-cute-buddy.md`
