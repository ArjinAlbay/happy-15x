# Sidebar Yüksekliğinin Ekrana Sabitlenmesi (Sticky Viewport Height)

- **Tarih & Saat:** 2026-12-22 22:36
- **Talimat:** Sayfa içeriği uzadıkça sidebar'ın aşağıya doğru uzayıp alt kısımdaki butonları ekrandan taşırmasını düzelt.

## Yapılan Değişiklikler
- [x] `src/components/app-shell.tsx` içinde `<aside>` elemanı `md:min-h-screen` yerine `md:sticky md:top-0 md:h-screen md:overflow-y-auto` ile ekran yüksekliğine sabitlendi.

## Etkilenen / Eklenen Dosyalar
- `src/components/app-shell.tsx`
- `changelog/2026-12-22_22-36_sticky-sidebar.md`
