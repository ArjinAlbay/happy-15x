# Gondwana Çoklu Profil Mimarisi, Marka İzolasyonu ve Şifreli Giriş

- **Tarih & Saat:** 2026-12-23 10:33
- **Talimat:** Tek repo üzerinden `happy-15x` ve `Gondwana` (`gondwana.vercel.app`) sürümlerini ayrı marka/tema/modül seti ve Gondwana için GitHub zorunluluğu olmadan kullanıcı adı + şifre girişiyle çalışacak şekilde ayır.

## Yapılan Değişiklikler
- [x] **Profil & Özellik Bayrağı Katmanı (`src/config/profile.ts`):** `APP_PROFILE=happy | gondwana` (varsayılan `happy`) profil yapısı eklendi. Gondwana profilinde yalnızca **Eğitimler/Müfredat, Raporlar, Takımlar, Kaynaklar ve Proje Vitrini** modülleri açık; **Toplantılar** ve **GitHub Takibi** tamamen kapalı (menü, sayfa ve API düzeyinde 404/gizli).
- [x] **Gondwana Marka & Renk Paleti İzolasyonu:** `gondwana-brand` reposundan logolar ve favicon `public/gondwana/` altına kopyalandı; `src/app/globals.css`, `tailwind.config.ts` ve `src/app/layout.tsx` içinde `[data-brand="gondwana"]` için ayrı renk paleti (`#e7662c` ember turuncu, nötr gri/zinc yüzeyler, DM Sans fontu) ve ayrı metadata/favicon tanımlandı. Gondwana profilinde `happy-15x` varlığı, metni veya sarı renk paleti yer almaz.
- [x] **Kullanıcı Adı + Şifre Kimlik Doğrulama:** `prisma/schema.prisma` içinde `User.githubUsername` opsiyonel yapıldı; `User.username` ve `User.passwordHash` alanları eklendi (mevcut Happy kayıtlarıyla geriye tam uyumlu). Node.js yerleşik `crypto.scrypt` + `timingSafeEqual` tabanlı `src/lib/password.ts`, `Credentials` provider (`src/lib/auth.ts`), Gondwana giriş formu (`src/components/credentials-login-form.tsx`, `src/app/login/actions.ts`, `src/app/login/page.tsx`) ve ilk admin oluşturma betiği (`prisma/create-admin.ts` / `pnpm admin:create`) eklendi.
- [x] **Admin Kullanıcı & Şifre Yönetimi:** `/admin/participants` ve `/api/admin/participants/*` uçlarına Gondwana profili için kullanıcı adı/şifre (elle veya otomatik üretim) ile hesap açma, tek seferlik kopyalanabilir şifre gösterimi ve mevcut kullanıcılar için şifre sıfırlama eklendi.
- [x] **Doğrulama:** `pnpm typecheck`, `pnpm lint`, `APP_PROFILE=gondwana pnpm build` ve `password.ts`/`profile.ts` doğrulama kontrolleri hatasız geçti.

## Etkilenen / Eklenen Dosyalar
- `public/gondwana/favicon.ico`, `public/gondwana/favicon.png`, `public/gondwana/logo-icon.png`, `public/gondwana/logo-light.png`, `public/gondwana/logo-dark.png`
- `prisma/schema.prisma`, `prisma/create-admin.ts`, `package.json`, `.env.example`, `README.md`
- `tailwind.config.ts`, `src/app/globals.css`, `src/app/layout.tsx`
- `src/config/profile.ts`, `src/lib/password.ts`, `src/lib/user-handle.ts`, `src/lib/auth.ts`, `src/lib/summary.ts`, `src/types/next-auth.d.ts`
- `src/app/login/page.tsx`, `src/app/login/actions.ts`, `src/components/credentials-login-form.tsx`
- `src/components/app-shell.tsx`, `src/components/theme-toggle.tsx`, `src/components/admin-participants.tsx`, `src/components/admin-teams.tsx`, `src/components/admin-quick-actions.tsx`, `src/components/profile-quick-form.tsx`, `src/components/resources-client.tsx`, `src/components/report-composer.tsx`
- `src/app/admin/page.tsx`, `src/app/admin/participants/page.tsx`, `src/app/admin/participants/[id]/page.tsx`, `src/app/admin/reports/page.tsx`, `src/app/admin/teams/page.tsx`, `src/app/admin/meetings/page.tsx`
- `src/app/(participant)/dashboard/page.tsx`, `src/app/(participant)/team/page.tsx`, `src/app/(participant)/reports/page.tsx`
- `src/app/resources/layout.tsx`, `src/app/resources/page.tsx`, `src/app/showcase/layout.tsx`, `src/app/showcase/page.tsx`
- `src/app/api/health/route.ts`, `src/app/api/view-mode/route.ts`, `src/app/api/profile/route.ts`, `src/app/api/reports/route.ts`, `src/app/api/resources/route.ts`
- `src/app/api/admin/participants/route.ts`, `src/app/api/admin/participants/[id]/route.ts`, `src/app/api/admin/teams/route.ts`, `src/app/api/admin/teams/[id]/route.ts`
- `src/app/api/admin/meetings/route.ts`, `src/app/api/admin/meetings/[id]/route.ts`, `src/app/api/admin/meetings/[id]/attendance/route.ts`
- `src/app/api/admin/github/sync/route.ts`, `src/app/api/webhooks/github/route.ts`
- `changelog/2026-12-23_10-33_gondwana-multi-profile-and-credentials-auth.md`
