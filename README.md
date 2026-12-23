# happy-15x

Happy Hacking Space 15X yazılım eğitimi programı için güven odaklı, düşük sürtünmeli takip ve raporlama paneli.

## Mimari

- **Uygulama:** Next.js 15 (App Router, TypeScript, Tailwind CSS)
- **Veritabanı:** PostgreSQL 16 + Prisma ORM (8 tablo)
- **Kimlik Doğrulama:** GitHub OAuth (NextAuth v5) + GitHub kullanıcı adı allowlist
- **GitHub Takibi:** `happyhackingspace` organizasyonundaki 5 takım reposu için webhook (`/api/webhooks/github`) + REST backfill sync (`/api/admin/github/sync`)
- **AI Kontrolü:** Haftalık özet üretimi (`/api/admin/ai-briefing`) ve harici AI araçları için salt-okunur JSON özet endpoint'i (`/api/admin/summary`)

## Hızlı Başlangıç

1. Ortam dosyasını oluştur:
   ```bash
   cp .env.example .env
   ```
   `.env` içinde en azından şu alanları doldur:
   - `AUTH_SECRET` (`openssl rand -base64 32`)
   - `AUTH_GITHUB_ID` ve `AUTH_GITHUB_SECRET` (GitHub OAuth App; callback: `http://localhost:3000/api/auth/callback/github`)
   - `ADMIN_GITHUB_USERNAMES` (kendi GitHub kullanıcı adın)

2. PostgreSQL'i başlat:
   ```bash
   docker compose up -d db
   ```

3. Bağımlılıklar, şema ve başlangıç parkurlarını (Python & Community Science) yükle:
   ```bash
   pnpm install
   pnpm db:push
   pnpm db:seed
   ```

4. Geliştirme sunucusunu çalıştır:
   ```bash
   pnpm dev
   ```

## Harici AI ile Kontrol

`.env` içine `ADMIN_API_KEY` tanımladıktan sonra herhangi bir AI aracından veya scriptten haftalık canlı özeti çekebilirsin:

```bash
curl -H "Authorization: Bearer $ADMIN_API_KEY" http://localhost:3000/api/admin/summary
```

## Vercel + Supabase Deploy (`happy15x.happyhacking.space`)

1. Vercel ortam değişkenlerine ekle:
   - `DATABASE_URL`: Supabase **Transaction Pooler** bağlantısı (`:6543`, `?pgbouncer=true` ile)
   - `DIRECT_URL`: Supabase **Session / Direct** bağlantısı (`:5432`)
   - `AUTH_SECRET`, `AUTH_URL=https://happy15x.happyhacking.space`
   - `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`, `ADMIN_GITHUB_USERNAMES`
   - `GITHUB_ORG=happyhackingspace`, `GITHUB_WEBHOOK_SECRET`, (opsiyonel) `GITHUB_SYNC_TOKEN`, `ADMIN_API_KEY`
2. GitHub App / OAuth Callback URL: `https://happy15x.happyhacking.space/api/auth/callback/github`
3. GitHub Webhook URL: `https://happy15x.happyhacking.space/api/webhooks/github`

## Çoklu Profil: Gondwana Deploy (`gondwana.vercel.app`)

Aynı repo ikinci bir Vercel projesi olarak bağlanıp `APP_PROFILE=gondwana` ile tamamen izole marka, renk paleti, modül seti ve kullanıcı adı/şifre girişiyle çalıştırılabilir:

1. Vercel'de aynı repoyu ikinci proje (`gondwana`) olarak ekleyin ve ayrı bir PostgreSQL/Supabase veritabanı bağlayın:
   - `APP_PROFILE=gondwana`
   - `DATABASE_URL` ve `DIRECT_URL` (Gondwana'ya özel ayrı DB)
   - `AUTH_SECRET` (yeni `openssl rand -base64 32`)
   - `AUTH_URL=https://gondwana.vercel.app`
   - (GitHub OAuth değişkenlerine gerek yoktur.)
2. Gondwana veritabanına şemayı uygulayın ve ilk yönetici hesabını oluşturun:
   ```bash
   DATABASE_URL="..." DIRECT_URL="..." pnpm db:push
   DATABASE_URL="..." DIRECT_URL="..." ADMIN_USERNAME="..." ADMIN_PASSWORD="..." pnpm admin:create
   ```
3. Sonraki tüm kullanıcıları `/admin/participants` üzerinden kullanıcı adı ve şifre (otomatik veya elle) ile oluşturabilirsiniz.

