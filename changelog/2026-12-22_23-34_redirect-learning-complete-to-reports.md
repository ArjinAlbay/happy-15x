# Konu Tamamlama Raporunu Popup Yerine /reports Sayfasına Yönlendirme

- **Tarih & Saat:** 2026-12-22 23:34
- **Talimat:** Eğitimlerim ekranından "Rapor Yaz" veya tamamlama dairesine tıklandığında popup açmak yerine doğrudan `/reports` sayfasını seçili konuyla aç.

## Yapılan Değişiklikler
- [x] `src/components/learning-checklist.tsx` içindeki popup modal kaldırıldı; daire ve "Rapor Yaz" aksiyonu `/reports?item=<id>` linkine bağlandı.
- [x] `src/app/(participant)/reports/page.tsx` ve `src/components/report-composer.tsx` içine `item` query parametresi desteği eklendi (ilgili konu otomatik seçilir ve başlık doldurulur).

## Etkilenen / Eklenen Dosyalar
- `src/components/learning-checklist.tsx`
- `src/app/(participant)/reports/page.tsx`
- `src/components/report-composer.tsx`
- `changelog/2026-12-22_23-34_redirect-learning-complete-to-reports.md`
