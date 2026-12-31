# Deploy SWare ke Vercel, Supabase, dan Cloudflare

Panduan ini mengikuti kondisi repo SWare saat ini: Medusa v2 (`apps/backend`, API + Admin `/app`) dan Next.js 16 (`apps/storefront`). Isinya mencakup keputusan arsitektur, setup Supabase, deploy backend, deploy storefront ke Vercel, domain Cloudflare, dan verifikasi akhir.

## 1. Ringkasan jawaban

| Komponen | Bisa di Vercel? | Rekomendasi |
| --- | --- | --- |
| Storefront (`apps/storefront`) | Bisa, cocok | Deploy ke Vercel, domain `sware.me` |
| Backend + Admin (`apps/backend`) | Tidak cocok untuk kondisi sekarang | Deploy ke Railway, Render, Fly.io, VPS, atau Medusa Cloud; domain `admin.sware.me` |
| Database | Bisa | Supabase PostgreSQL, region terdekat (Singapore) |
| File upload | Tidak otomatis di Supabase Storage | Pakai volume persistent di host backend, atau refactor `src/lib/storage.ts` ke S3/object storage |

Arsitektur target:

```text
sware.me
  -> Vercel Project "sware-storefront"
     Root Directory: apps/storefront
     Next.js 16

admin.sware.me
  -> Railway/Render/Fly/VPS (satu service Node.js)
     apps/backend, Medusa build di .medusa/server
     /app = dashboard admin

PostgreSQL
  -> Supabase project (public schema milik Medusa)
  -> koneksi lewat Session Pooler port 5432

Upload file (payment proof, cloud files, hub media)
  -> volume persistent host backend, SWARE_STORAGE_DIR=/data/sware-storage
```

### Kenapa backend dan admin tidak disarankan di Vercel

Vercel menjalankan Vercel Functions, bukan proses Node.js long-running, dan beberapa fitur SWare bergantung pada proses serta filesystem tersebut:

1. **Upload besar.** Batas body Vercel Functions 4.5 MB secara default (20 MiB masih beta dan butuh Pro). SWare menerima file sampai 50 MB untuk Cloud Storage, 10 MB untuk preview Hub, dan 5 MB untuk bukti QRIS. Upload admin akan gagal dengan 413.
2. **Filesystem sementara.** `apps/backend/src/lib/storage.ts` menyimpan file di disk lokal (`.sware-storage` atau `SWARE_STORAGE_DIR`). Di Vercel file hilang setelah instance diganti, sehingga bukti bayar, file cloud, dan gambar Hub tidak bisa diunduh lagi.
3. **Job terjadwal Medusa.** Ada job QRIS tiap menit, stock monitoring tiap 15 menit, expiry SNode tiap 15 menit, dan Telegram sync tiap 5 menit. Job ini berjalan di proses Medusa. Di serverless proses dibekukan setelah request selesai, jadi job tidak andal. Vercel Cron juga hanya memanggil HTTP GET dan harus dibuat endpoint khusus.
4. **Build dan ukuran function.** `medusa build` menghasilkan backend dan admin statis (bundle admin sekitar 8 MB lebih). Medusa mengharapkan server Node.js dengan RAM memadai, minimal sekitar 2 GB untuk pengalaman produksi. Function Vercel dibatasi 250 MB uncompressed (large functions beta terpisah) dan carga cold start.
5. **Koneksi DB dan worker.** Medusa memakai koneksi Postgres persisten, session/cache, dan mode server/worker. Ini lebih sederhana di host container/VM. Untuk kondisi sekarang, satu instance `shared` sudah menjalankan API, admin, dan job sekaligus.

Kesimpulan: **deploy storefront ke Vercel, backend + admin ke host Node.js lain**. Kalau tetap memaksa backend ke Vercel, perlu refactor besar (storage object, upload langsung ke object storage, endpoint cron, serverless DB pooler, pemisahan worker). Itu bukan deploy "apa adanya" dan tidak disarankan untuk produksi SWare saat ini.

---

## 2. Prasyarat

Siapkan sebelum mulai:

- Repo SWare sudah di GitHub (repo lokal saat ini bisa di-`git init` lalu push; file `.env`, `.sware-storage`, `node_modules`, `.medusa` tidak ikut).
- Akun Vercel, Supabase, Cloudflare, dan host backend (contoh Railway/Render).
- Node.js 22.x atau 24.x di lokal untuk menjalankan migrasi dan build.
- Domain `sware.me` sudah aktif di Cloudflare.
- Aplikasi SNode API key dan konfigurasi n8n/Telegram yang akan dipakai di produksi.
- Password database kuat dan tidak disimpan di repo.

Urutan deploy yang disarankan:

1. Supabase dan database.
2. Migrasi + seed + admin user.
3. Backend + admin di host Node.js.
4. Domain `admin.sware.me`.
5. Publishable key Medusa.
6. Storefront di Vercel.
7. Domain `sware.me`.
8. Konfigurasi integrasi dan uji akhir.

---

## 3. Supabase sebagai database

### 3.1 Buat project

1. Buat project Supabase baru.
2. Pilih region terdekat dengan pengguna dan host backend, misalnya **Southeast Asia (Singapore)**.
3. Simpan database password di password manager.
4. Biarkan schema `public` dipakai Medusa. **Jangan membuat tabel Medusa secara manual di Table Editor.** Semua tabel dibuat oleh migrasi Medusa, termasuk tabel core dan tabel custom (`qris_*`, `cloud_*`, `hub_*`, feedback, `agent_*`, `snode_*`).
5. Jangan memakai Supabase Auth untuk login pelanggan/admin SWare. Autentikasi tetap milik Medusa.

### 3.2 Ambil connection string

Buka **Connect** di dashboard Supabase, lalu pilih connection string sesuai kebutuhan:

- **Backend persistent (Railway/Render/Fly/VPS): gunakan Shared Pooler, Session mode, port 5432.** Ini IPv4 dan mendukung prepared statement serta session state.
- **Migrasi/`pg_dump`:** bisa memakai direct connection jika jaringan mendukung IPv6; jika tidak, session pooler port 5432 juga bisa dipakai.
- **Jangan gunakan Transaction mode (port 6543) untuk backend persistent Medusa.** Transaction mode tidak mendukung prepared statement dan session state, berisiko error pada ORM/migrasi.

Contoh bentuk session pooler (salin host persis dari dashboard, jangan menebak):

```text
postgresql://postgres.<PROJECT_REF>:<PASSWORD_URL_ENCODED>@aws-0-<REGION>.pooler.supabase.com:5432/postgres?sslmode=require
```

Catatan:

- Username pooler adalah `postgres.<PROJECT_REF>`, berbeda dari direct connection yang memakai `postgres`.
- Password harus di-URL-encode jika mengandung `@`, `#`, `?`, `&`, `/`, atau karakter khusus lain.
- Tambahkan `?sslmode=require` pada `DATABASE_URL`.
- Simpan connection string ini untuk env `DATABASE_URL` di backend dan untuk menjalankan migrasi.

### 3.3 RLS dan keamanan Supabase

Medusa terhubung sebagai role `postgres` (pemilik tabel), sehingga RLS tidak memblokir Medusa. Risiko ada pada Data API Supabase (PostgREST) yang mengekspos schema `public` memakai kunci `anon`/`authenticated`.

Lakukan dua lapis pengamanan:

1. Di **Project Settings -> API / Data API**, matikan Data API jika tidak dipakai, atau batasi exposed schema sehingga `public` tidak terbuka ke publik.
2. Jalankan SQL RLS berikut di **SQL Editor** Supabase:

```sql
-- Aktifkan RLS pada semua tabel public yang sudah dibuat Medusa.
do $$
declare
  r record;
begin
  for r in
    select schemaname, tablename
    from pg_tables
    where schemaname = 'public'
  loop
    execute format(
      'alter table %I.%I enable row level security',
      r.schemaname,
      r.tablename
    );
  end loop;
end $$;

-- Cabut akses Data API dari role publik.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated;

-- Batasi default privilege untuk tabel baru yang dibuat migrasi berikutnya.
alter default privileges in schema public
  revoke all on tables from anon, authenticated;
alter default privileges in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges in schema public
  revoke all on functions from anon, authenticated;
```

Jangan membuat policy permisif untuk `anon` atau `authenticated`. SWare tidak memakai Supabase client library, jadi jangan menaruh `SUPABASE_ANON_KEY` atau `SUPABASE_SERVICE_ROLE_KEY` di storefront maupun backend.

Setelah migrasi baru yang membuat tabel baru, jalankan ulang blok `do $$ ... end $$;` agar RLS tabel baru juga aktif. Default privileges sudah mencabut grant untuk tabel baru, tetapi RLS perlu di-enable per tabel.

### 3.4 Jalankan migrasi dan seed

Gunakan database Supabase dari mesin lokal atau shell host backend. Jangan menaruh `DATABASE_URL` produksi ke file yang di-commit.

PowerShell contoh:

```powershell
cd apps/backend
$env:DATABASE_URL="postgresql://postgres.<PROJECT_REF>:<PASSWORD>@aws-0-<REGION>.pooler.supabase.com:5432/postgres?sslmode=require"
npm exec medusa db:migrate
npm exec medusa user -e admin@sware.me -p "GantiDenganPasswordKuat"
```

Yang terjadi:

- `medusa db:migrate` membuat semua tabel Medusa dan modul custom.
- Migration scripts ikut berjalan, termasuk seed awal, region Indonesia/IDR, QRIS settings, Hub projects, dan Agent defaults.
- `medusa user` membuat akun admin untuk login di `/app`.

Jika ingin memindahkan data lokal yang sudah ada:

```powershell
pg_dump "$env:LOCAL_DATABASE_URL" -Fc -f sware-local.dump
pg_restore --no-owner --no-privileges -d "$env:SUPABASE_DATABASE_URL" sware-local.dump
```

Setelah restore, jalankan `medusa db:migrate` sekali lagi untuk memastikan migrasi terbaru dan seed idempoten selesai.

### 3.5 Backup

- Aktifkan backup/PITR di Supabase sesuai plan yang dipakai.
- Simpan juga backup manual berkala dengan `pg_dump`.
- Jangan hanya mengandalkan volume host backend untuk data penting; database tetap di Supabase.

---

## 4. Backend dan admin di host Node.js

Pilih host yang memenuhi kebutuhan berikut:

- Node.js 22+ (sesuai `engines >=22.23.4`).
- RAM minimal 2 GB; build lebih nyaman dengan 4 GB atau `NODE_OPTIONS=--max-old-space-size=4096`.
- Persistent volume untuk upload, misalnya mount `/data`.
- Tidak sleep/scale-to-zero untuk produksi; job QRIS dan monitoring harus jalan terus.
- Mendukung custom domain `admin.sware.me` dan HTTPS.
- Region Singapore jika tersedia, supaya dekat Supabase dan pengguna Indonesia.
- Satu instance dulu (mode `shared`). Jangan scale ke beberapa replica tanpa Redis dan pemisahan worker.

### 4.1 Environment variable backend

Set di dashboard host (Production), bukan di repo:

| Variable | Nilai produksi | Keterangan |
| --- | --- | --- |
| `NODE_ENV` | `production` | Wajib |
| `DATABASE_URL` | session pooler Supabase | Wajib |
| `JWT_SECRET` | random panjang | Wajib, generate baru |
| `COOKIE_SECRET` | random panjang | Wajib, generate baru |
| `STORE_CORS` | `https://sware.me,https://www.sware.me` | Origin storefront |
| `ADMIN_CORS` | `https://admin.sware.me` | Origin admin |
| `AUTH_CORS` | `https://admin.sware.me,https://sware.me,https://www.sware.me` | Admin + storefront |
| `PORT` | `9000` | Samakan dengan target port host |
| `SWARE_STORAGE_DIR` | `/data/sware-storage` | Harus di volume persistent |
| `SWARE_ADMIN_URL` | `https://admin.sware.me` | Untuk link aksi Smart Monitoring/Telegram |
| `SNODE_API_URL` | `https://panel.snode.web.id/api/application` | Integrasi SNode |
| `SNODE_API_KEY` | key `papp_...` produksi | Jangan commit |
| `SNODE_PANEL_URL` | `https://panel.snode.web.id` | Tampilan panel |
| `SNODE_DEFAULT_EGG_NAME` | `Node.js generic` | Quick create server |
| `SWARE_N8N_SYNC_URL` | opsional | Override endpoint sync n8n |
| `AUTH_MFA_ENCRYPTION_KEY` | opsional/rekomendasi | Jika fitur MFA admin dipakai |
| `MEDUSA_BACKEND_URL` | `https://admin.sware.me` | Opsional, lihat catatan admin |

Generate secret:

```bash
openssl rand -base64 32
```

Jangan menyalin `.env` lokal apa adanya ke produksi. Ganti secret, key SNode, dan connection string.

Catatan Redis: konfigurasi `apps/backend/medusa-config.ts` saat ini tidak membaca `redisUrl`, jadi aplikasi berjalan dengan event bus/lock in-memory (single instance). Jangan mengisi `REDIS_URL` hanya di env tanpa menambahkan konfigurasi Redis di `medusa-config.ts`; lihat bagian 4.5.

### 4.2 Build dan start command

Medusa `build` menghasilkan aplikasi produksi di `apps/backend/.medusa/server`. Jalankan `start` dari folder tersebut, bukan dari `apps/backend`, supaya admin statis ditemukan.

Contoh untuk Railway (root repo, bukan root `apps/backend`):

- **Build Command**

```bash
npm run build --workspace @dtc/backend
```

- **Pre-deploy / Release Command** (jalankan migrasi setiap deploy)

```bash
cd apps/backend/.medusa/server && npm install --omit=dev --no-audit --no-fund && npx medusa db:migrate
```

- **Start Command**

```bash
cd apps/backend/.medusa/server && npm install --omit=dev --no-audit --no-fund && npm run start -- --port ${PORT:-9000}
```

Jika platform tidak punya pre-deploy command, gabungkan migrasi ke start command sebelum `npm run start`. Jika platform menjalankan root directory `apps/backend`, sesuaikan path menjadi `.medusa/server`.

Catatan penting:

- `medusa build` menaruh admin di `.medusa/server/public/admin`. Menjalankan `medusa start` dari `apps/backend` akan error `Could not find index.html in the admin build directory` kecuali folder itu disalin dulu. Karena itu gunakan start dari `.medusa/server`.
- Jika `npm install` di `.medusa/server` gagal karena workspace, jalankan install dependency produksi dari root atau gunakan strategi monorepo host. Repo ini tidak punya workspace package internal untuk backend, jadi install lokal di `.medusa/server` biasanya cukup.
- Jika build OOM, set `NODE_OPTIONS=--max-old-space-size=4096` di environment build.
- Health check host: `GET /health` harus mengembalikan `OK`.
- Target port host: `9000` (atau sesuaikan dengan `${PORT}`).
- Setelah deploy pertama, cek log startup untuk memastikan tidak ada error database, modul, atau admin.

### 4.3 Volume upload

Tanpa persistent volume, semua file upload akan hilang saat redeploy atau restart.

1. Buat volume di host, mount ke `/data` (atau path lain yang persistent).
2. Set `SWARE_STORAGE_DIR=/data/sware-storage`.
3. Pastikan aplikasi bisa menulis ke `/data/sware-storage`; kode membuat subfolder `payment-proofs`, `cloud-files`, `hub-media` otomatis.
4. Jika ingin memindahkan file lokal yang sudah ada, salin isi `.sware-storage` lokal ke volume:

```bash
scp -r .sware-storage/* user@host:/data/sware-storage/
```

5. Backup volume secara berkala. Jika nanti butuh object storage atau Supabase Storage, refactor `apps/backend/src/lib/storage.ts` dan route pemakaiannya; saat ini file disimpan di disk lokal.

Batas upload backend yang perlu dicek di host/proxy: Cloud Storage 50 MB, Hub preview 10 MB, Hub icon 5 MB, bukti QRIS 5 MB. Pastikan reverse proxy/host tidak memotong body lebih kecil dari 50 MB.

### 4.4 Custom domain admin.sware.me

1. Di host backend, tambahkan custom domain `admin.sware.me`.
2. Host akan memberi target DNS, misalnya CNAME ke `nama-service.up.railway.app` atau sejenisnya. Gunakan target yang diberikan host.
3. Di Cloudflare DNS, tambahkan record CNAME `admin` ke target tersebut.
4. Tunggu sertifikat SSL host aktif. Jika memakai proxy Cloudflare, aktifkan setelah SSL host valid dan gunakan SSL/TLS mode **Full (strict)**.
5. Cek `https://admin.sware.me/health` dan `https://admin.sware.me/app`.

Jika admin sudah satu origin dengan API (`admin.sware.me`), biasanya admin bisa memanggil API relatif. Jika setelah deploy admin menampilkan error koneksi API, tambahkan konfigurasi `admin.backendUrl` di `medusa-config.ts`:

```ts
admin: {
  backendUrl: process.env.MEDUSA_BACKEND_URL,
}
```

lalu set `MEDUSA_BACKEND_URL=https://admin.sware.me` dan redeploy. Kode saat ini belum mendefinisikan `admin.backendUrl`, jadi langkah ini baru diperlukan jika muncul masalah.

### 4.5 Opsional: pisah server dan worker + Redis

Untuk produksi awal, satu instance `shared` sudah menjalankan API, admin, dan job. Kelemahannya: job berat ikut membebani instance API, dan jika menambah replica, job bisa berjalan ganda.

Jika ingin naik ke mode produksi lebih matang:

1. Tambah Redis (Railway/Upstash/Redis Cloud).
2. Ubah `medusa-config.ts` untuk membaca `workerMode`, `redisUrl`, dan `admin.disable` dari env.
3. Deploy dua service dari repo yang sama:
   - `server`: `MEDUSA_WORKER_MODE=server`, `DISABLE_MEDUSA_ADMIN=false`.
   - `worker`: `MEDUSA_WORKER_MODE=worker`, `DISABLE_MEDUSA_ADMIN=true`.
4. Tambahkan modul Redis (cache, event bus, workflow engine, locking) sesuai panduan Medusa sebelum mengandalkan multi-instance.

Jangan menambah replica tanpa langkah ini. Cukup satu instance untuk tahap finish awal.

### 4.6 Admin user dan publishable key

1. Login ke `https://admin.sware.me/app` dengan admin yang dibuat via `medusa user`.
2. Aktifkan MFA admin jika dipakai, dan simpan recovery code.
3. Buka **Settings -> Publishable API Keys**, buat key untuk storefront (misalnya `sware-storefront`), hubungkan ke sales channel yang dipakai produk.
4. Simpan publishable key untuk env `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` di Vercel.
5. Cek **Settings -> Regions** dan catat country code region utama, biasanya `id` untuk region Indonesia yang di-seed repo ini.
6. Isi pengaturan integrasi di Admin: Automation (n8n webhook, AI, Telegram), SNode Server, QRIS settings.

---

## 5. Storefront di Vercel

Deploy backend dulu sebelum storefront. Build storefront bisa membutuhkan backend untuk mengambil region/produk, dan storefront tidak berguna tanpa API hidup.

### 5.1 Buat project Vercel

1. Vercel Dashboard -> **Add New -> Project** -> import repo GitHub SWare.
2. **Root Directory:** `apps/storefront`.
3. **Framework Preset:** Next.js.
4. **Install Command:** biarkan default `npm install` (Vercel mendeteksi npm workspace dan lockfile di root). Jika gagal, gunakan `cd ../.. && npm install`.
5. **Build Command:** `npm run build` (Vercel menjalankan di root directory `apps/storefront`).
6. **Output Directory:** `.next` (default).
7. **Node.js Version:** 22.x atau 24.x, minimal memenuhi `>=22.23.4`. Jika versi 22.x Vercel lebih rendah dari syarat engine, pilih 24.x atau sesuaikan `engines` di root `package.json`.
8. Jika build mengeluh file di luar root directory, aktifkan **Include source files outside of the Root Directory in the Build Step**.
9. Jangan set `NEXT_PUBLIC_*` lewat secret server; semua variabel `NEXT_PUBLIC_` di-inline saat build. Setelah mengubahnya, wajib redeploy.

### 5.2 Environment variable storefront

Set untuk Production (dan Preview jika perlu):

| Variable | Nilai |
| --- | --- |
| `NEXT_PUBLIC_MEDUSA_BACKEND_URL` | `https://admin.sware.me` |
| `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` | publishable key dari Admin Medusa |
| `NEXT_PUBLIC_DEFAULT_REGION` | `id` (sesuaikan dengan country code region di Admin) |
| `NEXT_PUBLIC_BASE_URL` | `https://sware.me` |
| `NEXT_PUBLIC_STRIPE_KEY` | opsional, jika memakai Stripe |
| `NEXT_PUBLIC_MEDUSA_PAYMENTS_PUBLISHABLE_KEY` | opsional |
| `NEXT_PUBLIC_ADYEN_CLIENT_KEY` | opsional |
| `NEXT_PUBLIC_ADYEN_ENVIRONMENT` | opsional (`test` atau `live`) |
| `MEDUSA_CLOUD_S3_HOSTNAME` | opsional, hanya untuk allowlist image domain |
| `MEDUSA_CLOUD_S3_PATHNAME` | opsional |

Catatan:

- `NEXT_PUBLIC_DEFAULT_REGION` di `.env.local` lokal saat ini `dk`. Untuk produksi Indonesia, set ke `id` jika region tersebut memang ada di database produksi. Jika tidak ada, storefront akan fallback ke region pertama yang dikembalikan backend.
- `NEXT_PUBLIC_BASE_URL` penting untuk canonical URL, Open Graph, dan endpoint UCP/MCP.
- Publishable key bukan secret, tetapi tetap jangan memakai service role key Supabase atau API key backend di env `NEXT_PUBLIC_*`.
- Environment Preview Vercel memakai backend produksi jika `NEXT_PUBLIC_MEDUSA_BACKEND_URL` diarahkan ke `admin.sware.me`. Jika tidak ingin preview menyentuh data produksi, buat backend staging terpisah. Minimal, jangan menaruh `DATABASE_URL` di project Vercel storefront karena storefront tidak membutuhkannya.

### 5.3 Domain sware.me di Vercel

1. Vercel Project -> **Settings -> Domains** -> tambahkan `sware.me` dan `www.sware.me`.
2. Pilih `sware.me` sebagai primary domain; redirect `www` ke apex (atau sebaliknya, sesuai keinginan).
3. Vercel akan menampilkan target DNS. Umumnya untuk apex memakai A record ke `76.76.21.21`, dan `www` memakai CNAME ke `cname.vercel-dns.com`. **Nilai final tetap ambil dari dashboard Vercel.**
4. Tambahkan record di Cloudflare.
5. Tunggu status domain **Valid** dan sertifikat SSL terbit.

### 5.4 Hal khusus SWare di Vercel

- **Upload bukti QRIS lewat `/api/payment-proof`:** storefront mem-proxy upload ke backend, dan batas body Vercel default 4.5 MB, sedangkan validasi SWare mengizinkan 5 MB. Pilih salah satu:
  - Turunkan `MAX_PAYMENT_PROOF_SIZE` di backend dan teks UI storefront menjadi 4 MB, lalu deploy ulang; atau
  - Di Vercel Pro, aktifkan Fluid Compute, function memory 4 GB, dan `VERCEL_SUPPORT_LARGE_REQUEST_BODY=1` untuk batas 20 MiB beta.
- **Download file besar:** route `/api/cloud-download`, `/api/payment-proof`, `/api/hub-asset/*` mengembalikan `upstream.body` streaming, jadi tidak terkena batas response 4.5 MB. Pastikan backend mengirim stream, bukan buffer raksasa.
- **UCP/MCP idempotency cache:** cache idempotency UCP disimpan in-memory per instance. Di Vercel dengan beberapa instance, idempotency tidak konsisten antar instance. Ini keterbatasan yang sudah ada; gunakan Redis/penyimpanan bersama jika perlu jaminan ketat.
- **Middleware region:** `src/middleware.ts` mengambil `/store/regions` dari backend. Pastikan backend hidup dan `NEXT_PUBLIC_MEDUSA_BACKEND_URL` benar sebelum menguji storefront.
- **Build env:** `check-env-variables.js` menggagalkan build jika `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` kosong.
- **Image optimization:** `next.config.js` memakai `images.unoptimized: true`; tidak perlu konfigurasi image Vercel tambahan.

---

## 6. Cloudflare, DNS, dan nameserver

### 6.1 Nameserver

Domain sudah di Cloudflare. **Tidak perlu memindahkan nameserver ke Vercel.** Cukup pakai Cloudflare DNS untuk menambahkan record A/CNAME ke Vercel dan host backend. Ini mempertahankan fitur Cloudflare (DNS, SSL, WAF, cache) dan mengurangi langkah cutover.

Opsi lain: memindahkan nameserver ke Vercel (`ns1.vercel-dns.com`, `ns2.vercel-dns.com`) lewat registrar. Ini hanya perlu jika ingin Vercel mengelola seluruh DNS. Konsekuensinya semua record (termasuk `admin`, email, verifikasi) harus dibuat di Vercel DNS, dan fitur DNS Cloudflare tidak dipakai. Untuk kebutuhan ini, **tetap di Cloudflare**.

### 6.2 Record DNS

Di Cloudflare Dashboard -> domain `sware.me` -> DNS -> Records:

| Type | Name | Target | Proxy | Keterangan |
| --- | --- | --- | --- | --- |
| A | `@` (sware.me) | `76.76.21.21` (cek dashboard Vercel) | DNS only dulu | Storefront Vercel |
| CNAME | `www` | `cname.vercel-dns.com` (cek dashboard Vercel) | DNS only dulu | Redirect ke apex |
| CNAME | `admin` | target custom domain dari host backend | DNS only dulu, lalu opsional proxied | Backend + admin |

Aturan proxy:

- Saat pertama setup, gunakan **DNS only** (awan abu-abu) untuk record Vercel. Ini memudahkan verifikasi domain dan penerbitan sertifikat SSL Vercel.
- Setelah Vercel menunjukkan domain valid dan SSL aktif, proxy Cloudflare boleh diaktifkan jika diinginkan. Gunakan SSL/TLS mode **Full (strict)**.
- Jangan gunakan mode **Flexible** untuk Vercel maupun backend; bisa menyebabkan redirect loop atau koneksi tidak aman.
- Untuk `admin.sware.me`, SSL Full (strict) hanya bisa dipakai setelah host backend punya sertifikat SSL valid untuk domain tersebut.
- Jangan mengubah record MX/TXT email yang sudah ada. Jika ada CAA record yang membatasi penerbit sertifikat, pastikan mengizinkan Let's Encrypt atau sertifikat yang dipakai Vercel/host.

Verifikasi DNS setelah propagasi (biasanya cepat, bisa sampai 24-48 jam):

```powershell
nslookup sware.me
nslookup www.sware.me
nslookup admin.sware.me
```

Atau cek dari dashboard Vercel dan host backend.

---

## 7. Urutan deploy dari awal sampai finish

1. **Push repo ke GitHub.**
   Pastikan `.env`, `.env.local`, `.sware-storage`, `node_modules`, `.medusa`, `.next`, `.vercel` tidak ikut ter-commit.

2. **Buat Supabase project.**
   Pilih region Singapore, simpan password, ambil session pooler connection string, dan jalankan SQL RLS/revoke dari bagian 3.3.

3. **Jalankan migrasi + seed + admin user.**
   Dari `apps/backend` dengan `DATABASE_URL` Supabase:
   `medusa db:migrate` lalu `medusa user -e admin@sware.me -p "..."`.
   Jalankan ulang SQL RLS setelah migrasi selesai.

4. **Deploy backend ke Railway/Render/Fly/VPS.**
   Root repo, build `npm run build --workspace @dtc/backend`, pre-deploy/start dari `apps/backend/.medusa/server`, set semua env backend, pasang volume `/data`, target port 9000, health check `/health`.

5. **Cek backend.**
   Buka `https://<url-host>/health`, pastikan `OK`. Buka `/app`, login admin. Jika admin belum bisa konek API, cek CORS dan `admin.backendUrl`.

6. **Pasang domain `admin.sware.me`.**
   Add custom domain di host, tambah CNAME `admin` di Cloudflare ke target host, tunggu SSL, lalu cek `https://admin.sware.me/health` dan `https://admin.sware.me/app`.

7. **Set CORS final dan restart backend.**
   Pastikan `STORE_CORS`, `ADMIN_CORS`, `AUTH_CORS` memakai domain final, bukan localhost.

8. **Buat publishable key Medusa dan catat region code.**
   Admin -> Settings -> Publishable API Keys, hubungkan ke sales channel. Cek Settings -> Regions untuk country code (contoh `id`).

9. **Deploy storefront ke Vercel.**
   Root Directory `apps/storefront`, framework Next.js, Node 22.x/24.x, isi env `NEXT_PUBLIC_*`, deploy. Pastikan build sukses dan log tidak ada error fetch region.

10. **Pasang domain `sware.me`.**
    Tambahkan `sware.me` dan `www.sware.me` di Vercel, salin target DNS ke Cloudflare, tunggu valid + SSL, pilih primary/redirect.

11. **Set `NEXT_PUBLIC_BASE_URL` final dan redeploy.**
    Pastikan nilainya `https://sware.me`, bukan localhost. Ubah env `NEXT_PUBLIC_*` selalu butuh redeploy.

12. **Konfigurasi integrasi di Admin.**
    - Automation: AI key/base URL/model, n8n webhook `https://n8n.nelsencreative.com/webhook/sware`, secret, chat id Telegram.
    - SNode Server: `SNODE_API_*` env sudah benar, buat preset Spek Config, tes buat user/server.
    - QRIS settings: payload, timeout, nomor/instruksi.
    - Cloud Storage/Hub: upload file tes dan pastikan tersimpan di volume.

13. **Uji end-to-end.**
    Lihat bagian 8.

14. **Aktifkan backup dan monitoring.**

---

## 8. Verifikasi akhir

Lakukan setelah domain dan env final:

- `GET https://admin.sware.me/health` mengembalikan `OK`.
- `https://admin.sware.me/app` bisa login admin.
- `https://admin.sware.me/store/regions` (dengan header publishable key) mengembalikan region, tanpa error CORS.
- `https://sware.me` tampil, tidak ada mixed content, canonical/OG memakai `https://sware.me`.
- Halaman produk, pencarian, kategori, Hub, Testimoni, dan checkout berjalan.
- Upload bukti QRIS dari storefront berhasil, muncul di admin, dan file tetap bisa diunduh setelah backend restart/redeploy.
- Upload Cloud Storage 10+ MB dari admin berhasil dan tersimpan di volume.
- Upload Hub icon/preview berhasil dan tampil di storefront.
- Job berjalan: log QRIS expiry, stock monitoring, SNode expiry, Telegram sync muncul sesuai jadwal (atau picu manual dari Admin untuk scan/test).
- n8n/Telegram menerima event dari domain produksi; `SWARE_ADMIN_URL` mengarah ke `https://admin.sware.me`.
- Cek tidak ada `http://localhost` yang tersisa di env produksi atau bundle storefront.
- Cek Data API Supabase tidak mengekspos tabel ke `anon`; query `select * from qris_payment` dari PostgREST anon harus ditolak.
- Restart/redeploy backend: file upload dan data DB tetap ada.

---

## 9. Troubleshooting umum

| Gejala | Penyebab umum | Solusi |
| --- | --- | --- |
| Build Vercel gagal `Missing required environment variables` | Publishable key belum diisi di environment build | Set `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` di Vercel lalu redeploy |
| Build storefront sukses tapi halaman error region | Backend belum hidup atau URL/key salah | Cek `NEXT_PUBLIC_MEDUSA_BACKEND_URL`, `STORE_CORS`, publishable key |
| Storefront kena CORS | `STORE_CORS`/`AUTH_CORS` belum memuat `https://sware.me` | Perbarui env backend, restart |
| Admin blank / API gagal | Start dari folder salah atau backend URL admin salah | Pastikan start dari `.medusa/server`; cek `MEDUSA_BACKEND_URL` dan `admin.backendUrl` |
| `Could not find index.html in the admin build directory` | `medusa start` dijalankan dari `apps/backend`, bukan `.medusa/server` | Jalankan dari `apps/backend/.medusa/server` setelah build |
| Database timeout / too many connections | Memakai direct IPv6 dari host IPv4 atau transaction pooler | Pakai session pooler port 5432, cek batas koneksi |
| `prepared statement` error | Memakai transaction pooler 6543 | Ganti ke session pooler 5432 |
| Upload 413 di Vercel | Body melebihi 4.5 MB | Turunkan batas bukti ke 4 MB atau aktifkan 20 MiB beta di Pro |
| Upload 413 di backend | Reverse proxy host membatasi body | Naikkan limit body host ke minimal 50 MB |
| File hilang setelah redeploy | Tidak ada volume persistent atau `SWARE_STORAGE_DIR` salah | Pasang volume `/data`, set `SWARE_STORAGE_DIR`, salin file lama |
| Job jalan ganda | Lebih dari satu replica tanpa worker mode/Redis | Jalankan satu instance shared atau pisahkan server/worker dengan Redis |
| Domain Vercel belum valid | Proxy Cloudflare aktif saat verifikasi atau record salah | Set DNS only dulu, samakan target dengan dashboard Vercel |
| Redirect loop | Cloudflare SSL Flexible | Ganti ke Full (strict) |
| Build backend OOM | Memory build kurang | Set `NODE_OPTIONS=--max-old-space-size=4096` |
| Env `NEXT_PUBLIC_*` tidak berubah | Value di-inline saat build | Redeploy setelah mengubah env |

---

## 10. Catatan biaya dan opsi backend

- Vercel: storefront Next.js biasanya masuk plan Hobby/Pro, tetapi perhatikan limit function/bandwidth jika traffic naik.
- Supabase: cek limit koneksi, storage, dan backup pada plan yang dipilih. Untuk produksi yang butuh backup/PITR, biasanya perlu plan berbayar.
- Host backend: butuh RAM minimal 2 GB dan persistent volume. Railway, Render, Fly.io, VPS, atau Medusa Cloud adalah pilihan yang lebih sesuai daripada Vercel Functions.
- Medusa Cloud bisa menjadi alternatif paling sedikit operasional untuk backend + database + Redis; storefront tetap bisa di Vercel dengan domain `sware.me`.

## 11. Referensi

- Medusa deployment: https://docs.medusajs.com/learn/deployment
- Medusa self-host dan worker mode: https://docs.medusajs.com/learn/deployment/general dan https://docs.medusajs.com/learn/production/worker-mode
- Supabase connect: https://supabase.com/docs/guides/database/connecting-to-postgres
- Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- Vercel Next.js: https://vercel.com/docs/frameworks/full-stack/nextjs
- Vercel domains/DNS: https://vercel.com/docs/domains dan https://vercel.com/docs/domains/working-with-dns
- Vercel Functions limits: https://vercel.com/docs/functions/limitations
