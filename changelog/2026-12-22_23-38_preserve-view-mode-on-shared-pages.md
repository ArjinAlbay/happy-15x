# Ortak Sayfalarda (/resources, /showcase) Katılımcı Görünümünün Korunması

- **Tarih & Saat:** 2026-12-22 23:38
- **Talimat:** Admin katılımcı görünümündeyken `/resources` ve `/showcase` sayfalarına geçtiğinde admin menüsüne dönmesini düzelt.

## Yapılan Değişiklikler
- [x] `src/app/api/view-mode/route.ts` eklendi (`happy15x_view` HttpOnly cookie ile adminin aktif görünüm modunu saklar).
- [x] `src/components/app-shell.tsx` geçiş butonu `/api/view-mode` üzerinden çalışacak şekilde güncellendi.
- [x] `src/app/resources/layout.tsx` ve `src/app/showcase/layout.tsx` aktif görünüm modunu cookie'den okuyarak doğru menüde kalacak şekilde güncellendi.

## Etkilenen / Eklenen Dosyalar
- `src/app/api/view-mode/route.ts`
- `src/components/app-shell.tsx`
- `src/app/resources/layout.tsx`
- `src/app/showcase/layout.tsx`
- `changelog/2026-12-22_23-38_preserve-view-mode-on-shared-pages.md`
