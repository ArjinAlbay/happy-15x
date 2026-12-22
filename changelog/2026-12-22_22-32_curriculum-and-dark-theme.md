# Detaylı Müfredat (Python + Computer Science) ve Dark Theme

- **Tarih & Saat:** 2026-12-22 22:32
- **Talimat:** freeCodeCamp Python (v9) ve Computer Science (Brookshear) kitabını tüm alt başlıklarıyla sisteme yükle, parkur adını Computer Science yap ve siteye koyu tema (Dark Theme) ekle.

## Yapılan Değişiklikler
- [x] `prisma/schema.prisma` ve Supabase veritabanına `LearningItem.groupTitle` alanı eklendi; `Community Science` parkur başlığı `Computer Science` olarak güncellendi.
- [x] Supabase veritabanına ve `prisma/curriculum-data.json` + `prisma/seed.ts` dosyalarına **90 Python (`python-v9`)** ve **86 Computer Science (Chapter 0–12)** alt başlığı (toplam **176 madde**) yüklendi.
- [x] Katılımcı `/learning` ve yönetici `/admin/curriculum` ekranları modül/bölüm bazlı açılır-kapanır (`<details>`) gruplu görünüme geçirildi; `/api/admin/curriculum` `groupTitle` desteği eklendi.
- [x] Tüm uygulama için Dark Theme (`tailwind.config.ts`, `src/app/globals.css`, zero-FOUC init script in `src/app/layout.tsx`, `src/components/theme-toggle.tsx`) ve sarı buton/rozet kontrast (`brand-ink`) uyumu eklendi.

## Etkilenen / Eklenen Dosyalar
- `prisma/schema.prisma`, `prisma/seed.ts`, `prisma/curriculum-data.json`
- `tailwind.config.ts`, `src/app/globals.css`, `src/app/layout.tsx`
- `src/components/theme-toggle.tsx`, `src/components/app-shell.tsx`, `src/components/nav-link.tsx`
- `src/components/learning-checklist.tsx`, `src/components/admin-curriculum.tsx`
- `src/app/(participant)/learning/page.tsx`, `src/app/(participant)/dashboard/page.tsx`, `src/app/(participant)/team/page.tsx`
- `src/app/login/page.tsx`, `src/app/admin/curriculum/page.tsx`, `src/app/api/admin/curriculum/route.ts`
- `src/components/report-composer.tsx`, `src/components/admin-quick-actions.tsx`, `src/components/admin-participants.tsx`, `src/components/admin-reports.tsx`, `src/components/admin-teams.tsx`
- `changelog/2026-12-22_22-32_curriculum-and-dark-theme.md`
