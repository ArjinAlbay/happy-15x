# Sıralı Eğitim Takvimi, 2 Günlük Oyun Karakteri Hatırlatıcısı ve Dashboard AI Özeti Temizliği

- **Tarih & Saat:** 2026-12-23 23:45
- **Talimat:** Her kullanıcı ve her eğitim için sıralı aktifleşen kişisel takvim ekle (Git & GitHub 1 hafta → tamamlanınca Python 1 ay → tamamlanınca Kitap/CS 4 ay); 2 gün boyunca rapor girmeyen kullanıcıları deadline havasına sokan komik oyun karakteri ekle; yönetici dashboard'undaki AI özeti yapılarını kaldır.

## Yapılan Değişiklikler
- [x] **Veritabanı & Sıralı Takvim Motoru (`prisma/schema.prisma`, `src/lib/schedule.ts`):**
  - `UserTrackSchedule` tablosu (kullanıcı + parkur bazlı özel süre ve başlangıç tarihi) eklendi ve `happy-15x` Supabase veritabanına RLS açık olacak şekilde uygulandı. Henüz migrate edilmemiş veritabanları için otomatik varsayılan sıralı takvime düşen güvenli okuma katmanı eklendi.
  - Varsayılan süreler (`GIT_GITHUB: 7 gün / 1 hafta`, `PYTHON: 30 gün / 1 ay`, `COMMUNITY_SCIENCE: 120 gün / 4 ay`) tanımlandı. Önceki eğitim %100 tamamlanmadan sonraki eğitimin süresi başlamaz (`LOCKED`), önceki tamamlandığı anda sonraki eğitim otomatik olarak aktifleşir.
- [x] **2 Günlük Komik Oyun Karakteri Hatırlatıcısı (`src/components/report-nudge-mascot.tsx`):**
  - Son rapordan bu yana 2+ gün geçtiğinde (veya aktif eğitim süresi aşıldığında) katılımcı `/dashboard` (tam RPG kartı) ve `/learning` (kompakt şerit) ekranlarında etkileşimli piksel oyun karakteri görünür.
  - Süreye göre 3 ruh hali seviyesi (`WARNING`, `URGENT`, `CRITICAL`), tıklayınca değişen esprili Türkçe diyaloglar, `RAPOR HP` barı, aktif deadline bilgisi ve doğrudan `/reports` yönlendirmesi eklendi.
- [x] **Katılımcı & Yönetici Takvim Arayüzleri:**
  - Katılımcı `/dashboard` ve `/learning` sayfalarına sıralı **Eğitim Takvimim** yol haritası, kilit/süre/gecikme rozetleri ve aktif aşamayı otomatik açan akordeon eklendi.
  - Yönetici `/admin/participants/[id]` sayfasına **Eğitim Takvimi & Süre Yönetimi** (`src/components/admin-participant-schedule.tsx`) ve `PATCH /api/admin/participants/[id]/schedule` ucu eklendi.
- [x] **Dashboard AI Özeti Temizliği (`src/app/admin/page.tsx`, `src/components/admin-quick-actions.tsx`):**
  - `Son AI Brifingi`, `Önceki Brifingler`, `Haftalık AI Özeti Üret` butonu ve `/api/admin/summary` linki yönetim özetinden kaldırıldı; yerine tıklanabilir **2+ gündür rapor girmeyenler** ve **eğitim süresi dolan / yaklaşanlar** sinyalleri eklendi.
- [x] **Doğrulama:** `pnpm typecheck`, `pnpm lint`, takvim/hatırlatma assertion testleri, `APP_PROFILE=happy pnpm build` ve `APP_PROFILE=gondwana pnpm build` hatasız geçti.

## Etkilenen / Eklenen Dosyalar
- `prisma/schema.prisma`
- `src/lib/schedule.ts`
- `src/app/api/admin/participants/[id]/schedule/route.ts`
- `src/components/report-nudge-mascot.tsx`
- `src/components/admin-participant-schedule.tsx`
- `src/components/learning-checklist.tsx`
- `src/components/admin-quick-actions.tsx`
- `src/app/(participant)/dashboard/page.tsx`
- `src/app/(participant)/learning/page.tsx`
- `src/app/admin/page.tsx`
- `src/app/admin/participants/[id]/page.tsx`
- `changelog/2026-12-23_23-45_sequential-schedule-game-mascot-and-remove-ai-summary.md`
