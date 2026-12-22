# Rapor Tabanlı Konu Tamamlama, Detay Ekranı, Toplantılar, Duyuru, Kaynaklar, Ritim ve Vitrin

- **Tarih & Saat:** 2026-12-22 23:14
- **Talimat:** Katılımcı detay ekranı, haftalık duyuru bandı, toplantı notları & hızlı yoklama, rapor düzenleme + Markdown, ortak kaynak köşesi, rekabetsiz kişisel ilerleme grafiği, proje vitrini (Showcase) ve rapor ekleyerek konu tamamlama akışını ekle.

## Yapılan Değişiklikler
- [x] `prisma/schema.prisma` ve Supabase veritabanına `Announcement`, `Meeting`, `MeetingAttendance`, `Resource` tabloları (RLS aktif + `anon`/`authenticated` kapalı) ile `User.adminNote` ve `Team.demoUrl` alanları eklendi.
- [x] **Rapor Tabanlı Konu Tamamlama:** `POST /api/learning/progress` doğrudan `COMPLETED` işaretlemesini engeller; `POST /api/reports` içinde seçilen `completedItemIds` transaction ile otomatik `COMPLETED` yapılır. `/learning` ekranında daireye/Rapor Ekle butonuna tıklayınca hızlı rapor modalı açılır; `/reports` ekranında aranabilir konu seçiciyle toplu tamamlama yapılır.
- [x] **Rapor Düzenleme & Markdown:** XSS-güvenli `src/components/markdown-view.tsx` bileşeni eklendi; `/reports` ekranına inline **Düzenle** akışı eklendi.
- [x] **Katılımcı Detay Ekranı (`/admin/participants/[id]`):** Özel mentör notu (`adminNote`), Python/CS bölüm bazlı ilerleme, raporlar, GitHub hareketleri ve toplantı katılımı tek ekranda birleştirildi.
- [x] **Haftalık Duyuru Bandı:** `/admin` içinden yönetilen duyuru (`/api/admin/announcement`) katılımcı `/dashboard` üstünde görünür.
- [x] **Toplantılar & Hızlı Yoklama (`/admin/meetings`):** Toplantı notları, kararlar, özel admin notu ve tek tık yoklama (`/api/admin/meetings/*`) eklendi.
- [x] **Ortak Kaynak Köşesi (`/resources`) ve Proje Vitrini (`/showcase`):** Paylaşımlı kaynak listesi (`/api/resources/*`), takım demo linki yönetimi ve 5 spor projesi vitrin sayfası eklendi.
- [x] **Kişisel Ritim Grafiği:** `/dashboard` içinde yalnızca katılımcının kendi gördüğü son 8 haftalık aktivite ritim grafiği ve parkur ilerleme çubukları eklendi.

## Etkilenen / Eklenen Dosyalar
- `prisma/schema.prisma`
- `src/app/api/learning/progress/route.ts`, `src/app/api/reports/route.ts`, `src/app/api/admin/participants/[id]/route.ts`, `src/app/api/admin/teams/route.ts`, `src/app/api/admin/teams/[id]/route.ts`
- `src/app/api/admin/announcement/route.ts`, `src/app/api/admin/meetings/route.ts`, `src/app/api/admin/meetings/[id]/route.ts`, `src/app/api/admin/meetings/[id]/attendance/route.ts`
- `src/app/api/resources/route.ts`, `src/app/api/resources/[id]/route.ts`
- `src/components/markdown-view.tsx`, `src/components/learning-checklist.tsx`, `src/components/report-composer.tsx`, `src/components/admin-reports.tsx`, `src/components/admin-participants.tsx`, `src/components/admin-participant-note.tsx`, `src/components/admin-announcement-form.tsx`, `src/components/admin-meetings.tsx`, `src/components/admin-teams.tsx`, `src/components/resources-client.tsx`, `src/components/app-shell.tsx`
- `src/app/(participant)/dashboard/page.tsx`, `src/app/(participant)/reports/page.tsx`, `src/app/admin/page.tsx`, `src/app/admin/participants/[id]/page.tsx`, `src/app/admin/meetings/page.tsx`, `src/app/admin/teams/page.tsx`, `src/app/resources/*`, `src/app/showcase/*`
- `changelog/2026-12-22_23-14_core-platform-features-and-report-completion.md`
