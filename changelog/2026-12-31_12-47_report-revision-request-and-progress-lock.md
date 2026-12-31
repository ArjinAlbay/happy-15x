# Rapor Tekrarı İsteme (`REVISION_REQUESTED`) ve İlerleme Kilidi

- **Tarih & Saat:** 2026-12-31 12:47
- **Talimat:** Tekrar yazılması istenen rapor adımlarının katılımcının listesinde görünür olması, ilgili adım düzeltilip tekrar gönderilmeden sonraki adımlara ilerlenememesi ve Gondwana raporlarının kavram/pratik ayrımına göre incelenmesi.

## Yapılan Değişiklikler
- [x] **Veritabanı & Prisma Şeması (`prisma/schema.prisma`, `public` ve `gondwana` şemaları):**
  - `ReportStatus` enum'ına `REVISION_REQUESTED` değeri eklendi (her iki şemaya geriye uyumlu `ALTER TYPE ... ADD VALUE IF NOT EXISTS` ile uygulandı).
- [x] **Backend API & Kilit Mekanizması (`src/app/api/reports/[id]/route.ts`, `src/app/api/reports/route.ts`, `src/app/api/learning/progress/route.ts`):**
  - Admin bir raporu `REVISION_REQUESTED` olarak işaretlediğinde ilgili `completedItemIds` için başka `SUBMITTED`/`REVIEWED` rapor yoksa `LearningProgress` kaydı `IN_PROGRESS` (`completedAt: null`) durumuna çekilir.
  - Rapor sahibi `REVISION_REQUESTED` durumundaki raporunu düzenleyip kaydettiğinde durum otomatik `SUBMITTED` olur ve ilgili adımlar tekrar `COMPLETED` olarak güncellenir.
  - Katılımcının bekleyen `REVISION_REQUESTED` raporu varken `POST /api/reports` ve diğer adımlar için `POST /api/learning/progress` istekleri HTTP 403 ile engellenir; ayrıca katılımcı `REVISION_REQUESTED` raporunu silemez (`DELETE` -> HTTP 403).
- [x] **Admin & Katılımcı Arayüzleri (`admin-reports.tsx`, `learning-checklist.tsx`, `report-composer.tsx`, `learning/page.tsx`, `reports/page.tsx`, `dashboard/page.tsx`):**
  - Admin raporlar ekranına **"Tekrar İstenenler"** sekmesi ve **"Tekrar İste"** butonu eklendi.
  - Katılımcının `/learning` sayfasında tekrar istenen adımlar otomatik açılan modüller içinde **"Tekrar Yazılmalı"** rozeti, mentor notu ve **"Tekrar Yaz"** bağlantısıyla vurgulanır; diğer tamamlanmamış adımlar kilitlenir.
  - Katılımcının `/reports` sayfasında üstte **"Tekrar Yazılması İstenen Raporlar"** kartı ve doğrudan kart içi düzenleme (`?edit=<reportId>`) eklendi; yeni rapor formu kilitlenir.
  - Katılımcının `/dashboard` sayfasında tekrar istenen raporlar için uyarı banner'ı eklendi.
- [x] **Doğrulama:** `pnpm typecheck`, `pnpm lint`, `pnpm build` ve `APP_PROFILE=gondwana pnpm build` hatasız geçti.

## Etkilenen / Eklenen Dosyalar
- `prisma/schema.prisma`
- `src/app/api/reports/[id]/route.ts`
- `src/app/api/reports/route.ts`
- `src/app/api/learning/progress/route.ts`
- `src/components/admin-reports.tsx`
- `src/components/learning-checklist.tsx`
- `src/components/report-composer.tsx`
- `src/app/(participant)/learning/page.tsx`
- `src/app/(participant)/reports/page.tsx`
- `src/app/(participant)/dashboard/page.tsx`
- `changelog/2026-12-31_12-47_report-revision-request-and-progress-lock.md`
