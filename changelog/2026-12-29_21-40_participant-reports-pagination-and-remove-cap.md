# Katılımcı Geçmiş Raporlarım Sayfasında Limitin Kaldırılması ve Sayfalama

- **Tarih & Saat:** 2026-12-29 21:40
- **Talimat:** Katılımcıların "Geçmiş Raporların" bölümündeki eksik sayfalama ve rapor görememe sorununu gider.

## Yapılan Değişiklikler
- [x] `src/app/(participant)/reports/page.tsx`: `take: 40` limiti kaldırıldı, `createdAt desc` sıralaması ve `export const dynamic = "force-dynamic"` eklendi; katılımcının tüm raporları taze ve eksiksiz yüklenir.
- [x] `src/components/report-composer.tsx`: "Geçmiş Raporların" bölümüne arama kutusu (başlık/içerik/konu/hafta/not), durum filtresi (`Tümü / Gönderildi / İncelendi`) ve sayfalama (`10 / 20 / 50 rapor`, Önceki/Sonraki, sayfa numaraları, yeni rapor sonrası 1. sayfaya dönüş) eklendi.
- [x] `src/app/admin/participants/[id]/page.tsx`: Katılımcı detay sayfasındaki `take: 30` rapor limiti kaldırıldı.
- [x] `pnpm typecheck`, `pnpm lint` ve `pnpm build` doğrulamaları hatasız geçti.

## Etkilenen / Eklenen Dosyalar
- `src/app/(participant)/reports/page.tsx`
- `src/components/report-composer.tsx`
- `src/app/admin/participants/[id]/page.tsx`
- `changelog/2026-12-29_21-40_participant-reports-pagination-and-remove-cap.md`
