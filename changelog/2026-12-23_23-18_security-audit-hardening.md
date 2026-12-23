# Güvenlik Sıkılaştırması (URL Protokolü, IP Güvenilirliği, Vercel SSO Kilidi)

- **Tarih & Saat:** 2026-12-23 23:18
- **Talimat:** Güvenlik denetiminde tespit edilen 3 sıkılaştırmayı uygula (rapor linklerinde `http(s)` protokol zorunluluğu, `x-vercel-forwarded-for` destekli IP çıkarımı ve Gondwana `*.vercel.app` adreslerinin Vercel SSO arkasına kilitlenmesi).

## Yapılan Değişiklikler
- [x] `src/app/api/reports/route.ts` ve `src/app/api/reports/[id]/route.ts` içinde `links` doğrulaması yalnızca `http:` ve `https:` protokollerine izin verecek şekilde sıkılaştırıldı; `src/components/admin-reports.tsx` ve `src/components/report-composer.tsx` içinde savunmacı `^https?:\/\/` filtresi eklendi.
- [x] `src/lib/login-rate-limit.ts` içinde `cf-connecting-ip` yalnızca `cf-ray` ile birlikte okunacak, aksi durumda istemcinin sahteleyemediği `x-vercel-forwarded-for` başlığı önceliklendirilecek şekilde güncellendi.
- [x] Vercel `gondwana` projesinde `ssoProtection: "all_except_custom_domains"` etkinleştirilerek `*.vercel.app` adreslerinden Cloudflare WAF atlatma yüzeyi kapatıldı (yalnızca `akademi.gondwanabilisim.com` dışarıya açık).

## Etkilenen / Eklenen Dosyalar
- `src/app/api/reports/route.ts`
- `src/app/api/reports/[id]/route.ts`
- `src/components/admin-reports.tsx`
- `src/components/report-composer.tsx`
- `src/lib/login-rate-limit.ts`
- `changelog/2026-12-23_23-18_security-audit-hardening.md`
