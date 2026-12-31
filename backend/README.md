# Arus Digital Distributor — Backend REST API

Backend layanan operasional internal untuk **Arus Digital Distributor** (*Sistem Informasi Pengelolaan Transaksi Distributor Layanan Digital*). Dibangun menggunakan **Express.js + MySQL 8+ / MariaDB 10.11+ (`mysql2/promise`) — tanpa ORM**.

## Sumber Kebenaran (SOT)
- [`../sot_backend/docs/prd.md`](../sot_backend/docs/prd.md) — Kebutuhan fungsional, nonfungsional, dan matriks RBAC.
- [`../sot_backend/docs/API_SPECH.md`](../sot_backend/docs/API_SPECH.md) — Kontrak REST API `/api/v1/*`, envelope, status code, dan contoh JSON.
- [`../sot_backend/docs/implementation_plan.md`](../sot_backend/docs/implementation_plan.md) — Arsitektur folder dan roadmap phase-gated.
- [`../sot_backend/database/demoData.sql`](../sot_backend/database/demoData.sql) — Skema DDL & seed data dummy lokal.
- [`../sot_backend/agent.md`](../sot_backend/agent.md) — Kontrak kerja & larangan keras AI backend agent.

## Arsitektur Modular
```text
routes/ -> middleware/ (Auth, RBAC, Zod Validate, Rate Limit) -> controllers/ -> services/ -> repositories/ (mysql2/promise raw parameterized SQL) -> MySQL/MariaDB
```

## Prasyarat
- Node.js `>= 18`
- MySQL `8.0+` atau MariaDB `10.11+`

## Langkah Menjalankan (Lokal)

1. Masuk ke folder `backend` dan pasang dependency:
   ```bash
   cd backend
   npm install
   ```
   *(Pada Windows PowerShell dengan execution policy ketat, gunakan `npm.cmd`.)*

2. Salin `.env.example` menjadi `.env`, lalu sesuaikan koneksi database dan isi `JWT_SECRET` acak minimal 32 karakter:
   ```bash
   copy .env.example .env
   ```

3. Import skema & data dummy awal ke MySQL/MariaDB:
   ```bash
   mysql -h 127.0.0.1 -P 3306 -u root < ../sot_backend/database/demoData.sql
   ```

4. Generate hash `bcryptjs` untuk akun **demo** lokal pada tabel `users`:
   ```bash
   npm run seed:users
   ```
   > **Catatan keamanan:** Kredensial demo (`admin@arus.id` / `operator@arus.id` / `rizky.operator@arus.id`) hanya untuk pengembangan lokal, bukan kredensial produksi.

5. Jalankan server:
   ```bash
   npm run dev   # development (nodemon)
   npm start     # production
   ```
   Base URL default: `http://localhost:4001/api/v1`

## Daftar Endpoint (`/api/v1`)

| Method | Endpoint | Auth | Role | Deskripsi |
|---|---|---|---|---|
| `GET` | `/health` | Tidak | Publik | Status server & koneksi DB (`200` / `503`) |
| `POST` | `/auth/login` | Tidak | Publik | Login email + kata sandi → JWT Bearer (rate-limited) |
| `POST` | `/auth/logout` | Ya | Admin, Operator | Konfirmasi logout klien |
| `GET` | `/auth/me` | Ya | Admin, Operator | Profil pengguna aktif |
| `GET` | `/configs` | Ya | Admin, Operator | Konfigurasi operasional publik (`is_public = 1`) |
| `GET` | `/dashboard/summary` | Ya | Admin, Operator | Metrik KPI, persentase status, 4 transaksi terbaru |
| `GET` | `/products` | Ya | Admin, Operator | Daftar master pulsa (search, filter, pagination) |
| `GET` | `/products/:id` | Ya | Admin, Operator | Detail produk pulsa |
| `POST` | `/products` | Ya | **Admin** | Tambah produk pulsa |
| `PUT` | `/products/:id` | Ya | **Admin** | Perbarui produk pulsa |
| `DELETE` | `/products/:id` | Ya | **Admin** | Hapus produk pulsa |
| `GET` | `/destination-numbers` | Ya | Admin, Operator | Daftar nomor tujuan (search, filter, pagination) |
| `GET` | `/destination-numbers/:id` | Ya | Admin, Operator | Detail nomor tujuan |
| `POST` | `/destination-numbers` | Ya | **Admin** | Tambah nomor tujuan (auto-detect prefix) |
| `PUT` | `/destination-numbers/:id` | Ya | **Admin** | Perbarui nomor tujuan |
| `DELETE` | `/destination-numbers/:id` | Ya | **Admin** | Hapus nomor tujuan |
| `GET` | `/transactions` | Ya | Admin, Operator | Riwayat transaksi (search, status, tanggal, pagination) |
| `GET` | `/transactions/export` | Ya | Admin, Operator | Export riwayat ke CSV (proteksi formula injection) |
| `GET` | `/transactions/:id` | Ya | Admin, Operator | Detail transaksi + `validationLog` terkait |
| `POST` | `/transactions` | Ya | Admin, Operator | Buat transaksi baru (`Menunggu`, idempotent, kalkulasi server-side) |
| `GET` | `/validations/queue` | Ya | Admin, Operator | Antrean transaksi berstatus `Menunggu` |
| `POST` | `/validations/:transactionId/approve` | Ya | Admin, Operator | Setujui atomik (`Berhasil`) + audit log |
| `POST` | `/validations/:transactionId/reject` | Ya | Admin, Operator | Tolak atomik (`Gagal`) + alasan + audit log |
| `GET` | `/validation-logs` | Ya | Admin, Operator | Audit trail validasi transaksi |

## Panduan Singkat Integrasi Frontend (Tahap Terpisah)
- Ganti penyimpanan `localStorage` pada `src/App.jsx` dengan HTTP client (`fetch`/axios) mengarah ke `VITE_API_BASE_URL` (contoh `http://localhost:4001/api/v1`).
- Sertakan header `Authorization: Bearer <token>` pada setiap request setelah login dan tangani status `401` dengan redirect ke halaman login.
- Gunakan header `Idempotency-Key` (UUID per submit form) saat memanggil `POST /transactions` agar retry jaringan tidak menciptakan transaksi ganda.
- Format payload & respons JSON telah diselaraskan dengan properti frontend (`id`, `provider`, `nominal`, `price`, `stock`, `updated`, `name`, `phone`, `tag`, `customer`, `product`, `amount`, `costPrice`, `margin`, `status`, `operator`, `transaksi_id`, `validator_id`, `status_sebelum`, `status_sesudah`, `catatan`).
- Gunakan `GET /configs` untuk menyinkronkan batas `qty` (1–20), mata uang, dan regex nomor HP secara dinamis.

## Catatan Keamanan & Batasan MVP
- Seluruh query SQL memakai placeholder `?` melalui `mysql2/promise` tanpa ORM.
- Perubahan status transaksi dan pencatatan audit log berjalan dalam transaksi atomik (`BEGIN` → `SELECT ... FOR UPDATE` → `COMMIT`/`ROLLBACK`).
- Error internal & stack trace disembunyikan ketika `NODE_ENV=production`.
- Tidak mencakup integrasi provider pulsa nyata, payment gateway, refresh token, atau *multi-tenant*.
- Pastikan **mengganti** `JWT_SECRET`, kredensial database, dan kata sandi akun sebelum digunakan di luar lingkungan lokal/demo.

