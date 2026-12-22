# happy-15x İlk Kurulum ve Çekirdek Platform

- **Tarih & Saat:** 2026-12-22 15:15
- **Talimat:** Güven odaklı, düşük sürtünmeli, GitHub OAuth destekli ve `happyhackingspace` organizasyonu + AI özet entegrasyonlu `happy-15x` yazılım eğitimi takip panelini Next.js Full-Stack + PostgreSQL + Prisma + Docker mimarisiyle sıfırdan oluştur.

## Yapılan Değişiklikler
- [x] Next.js 15 (App Router, TypeScript, Tailwind CSS) proje iskeleti ve Happy Hacking Space amblemi (`public/hhs-logo.svg`) eklendi.
- [x] 8 çekirdek tablodan oluşan Prisma şeması (`User`, `Team`, `LearningTrack`, `LearningItem`, `LearningProgress`, `Report`, `GithubEvent`, `AiBriefing`) ve yapısal parkur seed dosyası (`Python`, `Community Science`) oluşturuldu.
- [x] GitHub OAuth (NextAuth v5) + GitHub kullanıcı adı allowlist ve kalıcı `githubId` bağlama mantığı kuruldu (`src/lib/auth.ts`).
- [x] `happyhackingspace` organizasyonu için HMAC-SHA256 imzalı webhook (`/api/webhooks/github`) ve REST API backfill sync (`/api/admin/github/sync`) eklendi.
- [x] Harici AI asistanları için salt-okunur JSON özet endpoint'i (`/api/admin/summary`) ve panel içi haftalık AI brifing üreticisi (`/api/admin/ai-briefing`) geliştirildi.
- [x] Katılımcı ekranları (`/dashboard`, `/learning`, `/reports`, `/team`) ve yönetici ekranları (`/admin`, `/admin/participants`, `/admin/reports`, `/admin/teams`, `/admin/curriculum`) oluşturuldu.
- [x] Multi-stage `Dockerfile`, `docker-compose.yml`, `.env.example` ve `README.md` eklendi.

## Etkilenen / Eklenen Dosyalar
- `package.json`, `tsconfig.json`, `next.config.ts`, `tailwind.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`
- `Dockerfile`, `docker-compose.yml`, `.dockerignore`, `.gitignore`, `.env.example`, `README.md`
- `public/hhs-logo.svg`
- `prisma/schema.prisma`, `prisma/seed.ts`
- `src/lib/*`, `src/types/next-auth.d.ts`
- `src/app/api/**/*`
- `src/app/**/*`, `src/components/*`
- `changelog/2026-12-22_15-15_initial-happy-15x-platform.md`
