# /admin/curriculum Sayfasının Kaldırılması

- **Tarih & Saat:** 2026-12-22 23:36
- **Talimat:** Gereksiz görünen `/admin/curriculum` sayfasını kaldır ve geçmiş AI brifinglerini `/admin` özetine taşı.

## Yapılan Değişiklikler
- [x] `src/app/admin/curriculum/page.tsx` ve `src/components/admin-curriculum.tsx` kaldırıldı.
- [x] `src/components/app-shell.tsx` sol menüsünden `Müfredat & AI` bağlantısı çıkarıldı.
- [x] `src/app/admin/page.tsx` içine geçmiş AI brifingleri listesi eklendi.

## Etkilenen / Eklenen Dosyalar
- `src/components/app-shell.tsx`
- `src/app/admin/page.tsx`
- `src/app/admin/curriculum/page.tsx` *(kaldırıldı)*
- `src/components/admin-curriculum.tsx` *(kaldırıldı)*
- `changelog/2026-12-22_23-36_remove-admin-curriculum-page.md`
