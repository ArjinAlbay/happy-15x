# Gondwana Favicon Düzeltmesi

- **Tarih & Saat:** 2026-12-23 11:01
- **Talimat:** Yanlışlıkla `gondwana-brand/favicons/` altından gelen Strapi favicon'u yerine gerçek Gondwana ikonunu (`logo-icon.png`) favicon olarak üret ve bağla.

## Yapılan Değişiklikler
- [x] `public/gondwana/favicon.png` (64x64) ve `public/gondwana/favicon.ico` (16/32/48) dosyaları gerçek Gondwana ikonu (`public/gondwana/logo-icon.png`) üzerinden yeniden üretildi.
- [x] `src/config/profile.ts` içinde tarayıcı önbelleğini temizlemek için `/gondwana/favicon.png?v=2` sürüm parametresi eklendi; `src/app/layout.tsx` içine `icon`, `shortcut` ve `apple` ikonları eklendi.

## Etkilenen / Eklenen Dosyalar
- `public/gondwana/favicon.png`, `public/gondwana/favicon.ico`
- `src/config/profile.ts`, `src/app/layout.tsx`
- `changelog/2026-12-23_11-01_fix-gondwana-favicon.md`
