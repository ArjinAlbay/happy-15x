# Brute-Force Koruması, Google İndeks Engeli ve Cloudflare WAF Kurulumu

- **Tarih & Saat:** 2026-12-23 11:00
- **Talimat:** Giriş ekranı için brute-force koruması ekle, sitenin Google tarafından indekslenmesini engelle ve Cloudflare tarafında güvenlik önlemlerini uygula.

## Yapılan Değişiklikler
- [x] **Veritabanı Tabanlı Login Rate-Limit & Kilitleme (`src/lib/login-rate-limit.ts`, `prisma/schema.prisma`):** Serverless ortamda kalıcı çalışan PostgreSQL `LoginAttempt` tablosu (RLS kilitli) eklendi. 15 dakikada kullanıcı başına en fazla 5, HMAC-hash'li IP başına en fazla 15 başarısız deneme sınırı, başarısız denemelerde 250–450 ms gecikme ve kullanıcı adı keşfini önlemek için sabit `DUMMY_PASSWORD_HASH` doğrulaması (`src/lib/password.ts`, `src/lib/auth.ts`, `src/app/login/actions.ts`) uygulandı.
- [x] **Arama Motoru İndeks Engeli & Güvenlik Başlıkları:** `src/app/robots.ts` (`Disallow: /`), `src/app/layout.tsx` (`robots: noindex, nofollow, nocache`) ve `next.config.ts` (`X-Robots-Tag: noindex, nofollow, noarchive, nosnippet`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`) eklendi.
- [x] **Cloudflare Edge Güvenliği (`akademi.gondwanabilisim.com`):** Cloudflare Proxy (`proxied: true`, SSL `full`) açıldı; yalnızca `akademi.gondwanabilisim.com` için 3 WAF özel kuralı (tarayıcı/probe yolları engeli, `/robots.txt` hariç bot/crawler engeli, TR dışı login/auth POST isteklerine Managed Challenge) ve 1 Rate Limiting kuralı (`/login` ve `/api/auth/*` POST: 10 sn / 5 istek) tanımlandı.

## Etkilenen / Eklenen Dosyalar
- `prisma/schema.prisma`
- `src/lib/login-rate-limit.ts`
- `src/lib/password.ts`
- `src/lib/auth.ts`
- `src/app/login/actions.ts`
- `src/app/robots.ts`
- `src/app/layout.tsx`
- `next.config.ts`
- `changelog/2026-12-23_11-00_login-brute-force-protection-and-noindex.md`
