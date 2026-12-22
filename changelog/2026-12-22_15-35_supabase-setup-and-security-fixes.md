# Supabase Kurulumu ve Güvenlik Bulgularının Giderilmesi

- **Tarih & Saat:** 2026-12-22 15:35
- **Talimat:** Supabase projesi oluştur, Prisma'yı Vercel + Supabase pooler uyumlu hale getir, tablolarda RLS'yi etkinleştir ve `/go-scan` güvenlik bulgularını kapat.

## Yapılan Değişiklikler
- [x] Supabase üzerinde `happy-15x` projesi (`eu-central-1`) oluşturuldu; 8 tablo, indeksler (`LearningProgress.itemId` dahil), RLS kilidi (`anon`/`authenticated` kapalı) ve `Python` / `Community Science` başlangıç parkurları migration ile uygulandı.
- [x] `prisma/schema.prisma` içine `directUrl = env("DIRECT_URL")` ve `LearningProgress` foreign key indeksi eklendi; `.env.example` ve `docker-compose.yml` güncellendi.
- [x] `/go-scan` (Trivy + Checkov) bulguları kapatıldı: `next-auth@5.0.0-beta.32`, `@auth/core >= 0.41.3`, `postcss >= 8.5.35`, `effect >= 3.22.1 < 4.0.0`, `deepmerge-ts >= 8.0.0` yükseltildi ve `Dockerfile`'a `/api/health` tabanlı `HEALTHCHECK` eklendi.
- [x] `README.md` içine Vercel + Supabase + `happy15x.happyhacking.space` kurulum notları eklendi.

## Etkilenen / Eklenen Dosyalar
- `package.json`, `pnpm-lock.yaml`
- `prisma/schema.prisma`
- `Dockerfile`, `docker-compose.yml`, `.env.example`, `README.md`
- `changelog/2026-12-22_15-35_supabase-setup-and-security-fixes.md`
