# Yeni Rapor Formundan Çoklu Konu Seçicinin Kaldırılması ve Tek Konu Seçimine Geçiş

- **Tarih & Saat:** 2026-12-24 18:30
- **Talimat:** `Yeni Rapor Yaz` bölümündeki çoklu konu seçici alanını ("Bitirdiğin konuları seç (rapor kaydedilince otomatik tamamlandı işaretlenir):") kaldır; yalnızca en fazla 1 konu seçilebilmesini sağla.

## Yapılan Değişiklikler
- [x] `src/components/report-composer.tsx`: Çoklu seçim yapılan arama kutulu konu listesi ("Bitirdiğin konuları seç...") kaldırıldı; yerine parkurlara göre gruplanmış tekli seçim (`<select>`) alanı eklendi (`Genel rapor (konu seçilmedi)` varsayılanı ve `/reports?item=<id>` ön seçimi korundu). GitHub aktivite hatırlatma bloğu sadeleştirilerek korundu.
- [x] `src/app/(participant)/reports/page.tsx`: Sayfa alt başlığı tek konu seçimini yansıtacak şekilde güncellendi.
- [x] `src/app/api/reports/route.ts`: `POST /api/reports` doğrulamasında `completedItemIds` üst sınırı `50` yerine `1` olarak sınırlandı.
- [x] Doğrulama: `pnpm typecheck`, `pnpm lint` ve `APP_PROFILE=happy pnpm build` çalıştırıldı.

## Etkilenen / Eklenen Dosyalar
- `src/components/report-composer.tsx`
- `src/app/(participant)/reports/page.tsx`
- `src/app/api/reports/route.ts`
- `changelog/2026-12-24_18-30_single-topic-report-selector.md`
