# Yönetici Raporlar Sayfasında Limitin Kaldırılması, Sayfalama ve Varsayılan Kişi Gruplaması

- **Tarih & Saat:** 2026-12-29 19:14
- **Talimat:** `/admin/reports` sayfasındaki `take: 150` limitini kaldır, sayfalama (pagination) ekle ve varsayılan görünümü kişiye göre gruplu yap.

## Yapılan Değişiklikler
- [x] `src/app/admin/reports/page.tsx`: `prisma.report.findMany` sorgusundaki `take: 150` limiti kaldırıldı; tüm raporlar eksiksiz yüklenir ve aramaya dahil olur.
- [x] `src/components/admin-reports.tsx`:
  - `groupByAuthor` varsayılan değeri `true` yapıldı (sayfa varsayılan olarak kişiye göre gruplu açılır) ve kişi kartlarına aç/kapa başlık davranışı eklendi.
  - Kişiye göre gruplu görünümde katılımcı bazlı (`5 / 10 / 20 kişi`), düz tablo görünümünde rapor bazlı (`25 / 50 / 100 rapor`) sayfalama (Önceki/Sonraki, sayfa numaraları, aralık göstergesi, filtre değişiminde 1. sayfaya sıfırlama) eklendi.
  - Canlı arama kapsamına tamamlanan müfredat konu etiketleri (`completedItemLabels`) eklendi.
- [x] `pnpm typecheck`, `pnpm lint` ve `pnpm build` doğrulamaları hatasız geçti.

## Etkilenen / Eklenen Dosyalar
- `src/app/admin/reports/page.tsx`
- `src/components/admin-reports.tsx`
- `changelog/2026-12-29_19-14_admin-reports-pagination-and-default-grouping.md`
