# Lo-Fi Radyo Sayfa Geçişlerinde Kesintisiz Çalma

- **Tarih & Saat:** 2026-12-31 12:51
- **Talimat:** Sayfa ve layout geçişlerinde duran Lo-Fi chill radyonun kesintisiz çalmaya devam etmesi.

## Yapılan Değişiklikler
- [x] **Kalıcı Singleton Audio (`src/components/lofi-player.tsx`):**
  - `AppShell` farklı route layout'larında (`(participant)`, `admin`, `resources`, `showcase`) yeniden mount edildiği için inline `<audio>` elementi kaldırıldı.
  - `globalThis.__happyLofiStore` üzerinde tekil `HTMLAudioElement` ve abonelik tabanlı state store oluşturuldu; `LofiPlayer` unmount olduğunda ses durdurulmaz, yeni sayfada mount olan bileşen mevcut yayın durumuna otomatik senkronize olur.
- [x] **Doğrulama:** `tsc --noEmit`, `next lint --file src/components/lofi-player.tsx`, `pnpm build` ve `APP_PROFILE=gondwana pnpm build` hatasız geçti.

## Etkilenen / Eklenen Dosyalar
- `src/components/lofi-player.tsx`
- `changelog/2026-12-31_12-51_persistent-lofi-player-singleton.md`
