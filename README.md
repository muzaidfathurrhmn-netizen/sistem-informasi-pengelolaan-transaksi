# Arus — Sistem Informasi Pengelolaan Transaksi Distributor Layanan Digital

Aplikasi web untuk membantu pengelolaan data produk pulsa, nomor tujuan, transaksi, validasi transaksi, dan riwayat transaksi pada distributor layanan digital.

Proyek ini dikembangkan menggunakan pendekatan **Agile** dengan pemisahan frontend dan backend serta database MySQL.

## Teknologi

### Frontend
- React 18
- Vite 6
- TailwindCSS 3
- lucide-react

### Backend
- Node.js
- Express.js
- REST API
- JSON Web Token (JWT)
- Zod untuk validasi data
- Helmet dan CORS untuk keamanan aplikasi

### Database
- MySQL
- Database: `arus_digital_db`

## Fitur Utama

- Login dan autentikasi pengguna.
- Pengelolaan data produk pulsa.
- Pengelolaan data nomor tujuan pelanggan.
- Pencatatan transaksi.
- Validasi dan pengecekan transaksi oleh Admin.
- Riwayat transaksi dengan pencarian dan filter.
- Detail transaksi dan catatan validasi.
- Ekspor riwayat transaksi ke format CSV.
- Pembatasan hak akses berdasarkan role Admin dan Operator.
- Pencegahan transaksi ganda menggunakan Idempotency Key.

## Menjalankan Project

Pastikan Node.js dan npm sudah terpasang. Database MySQL juga harus aktif.

### 1. Menjalankan Backend

Buka terminal, masuk ke folder backend:

```bash
cd backend
```

Install dependency:

```bash
npm install
```

Pastikan konfigurasi database dan environment sudah tersedia pada file `.env` sesuai kebutuhan project.

Jalankan backend:

```bash
npm run dev
```

Backend berjalan pada:

```text
http://localhost:4001
```

Base URL API:

```text
http://localhost:4001/api/v1
```

Pemeriksaan kesehatan backend:

```text
GET http://localhost:4001/api/v1/health
```

### 2. Menjalankan Frontend

Buka terminal baru dari folder utama project.

Install dependency jika belum dilakukan:

```bash
npm install
```

Jalankan frontend:

```bash
npm run dev
```

Buka URL lokal yang ditampilkan Vite, umumnya:

```text
http://localhost:5173
```

### 3. Build Frontend

Untuk membuat hasil build frontend:

```bash
npm run build
```

## Akun Demo

### Admin

- Email: `admin@arus.id`
- Password: `admin123`

### Operator

- Email: `operator@arus.id`
- Password: `operator123`

Admin memiliki akses pengelolaan data dan validasi transaksi. Operator dapat melakukan pencatatan transaksi serta melihat data sesuai hak aksesnya.

Gunakan akun demo untuk kebutuhan pengujian lokal.

## Struktur Repository

```text
sistem-informasi-pengelolaan-transaksi/
├── backend/
│   ├── src/
│   ├── package.json
│   └── README.md
├── docs/
│   ├── PRD.md
│   ├── UI-GUIDELINE.md
│   └── IMPLEMENTATION_PLAN.md
├── sot_backend/
│   └── docs/
│       └── API_SPECH.md
├── src/
│   └── aplikasi frontend
├── AGENTS.md
├── PROMPT_EXECUTION.md
├── package.json
└── README.md
```

## Dokumentasi

Dokumentasi pengembangan project tersedia pada:

- `docs/PRD.md` — Product Requirements Document.
- `docs/UI-GUIDELINE.md` — Panduan desain antarmuka.
- `docs/IMPLEMENTATION_PLAN.md` — Rencana implementasi.
- `AGENTS.md` — Panduan kerja AI Agent.
- `PROMPT_EXECUTION.md` — Prompt pelaksanaan pengembangan.
- `backend/README.md` — Panduan backend dan integrasi frontend.
- `sot_backend/docs/API_SPECH.md` — Spesifikasi endpoint REST API.

## Arsitektur Sistem

Aplikasi terdiri dari tiga bagian utama:

1. **Frontend:** React dan Vite sebagai antarmuka pengguna.
2. **Backend:** Node.js dan Express.js sebagai layanan REST API.
3. **Database:** MySQL untuk menyimpan data pengguna, produk, nomor tujuan, transaksi, dan riwayat validasi.

Komunikasi frontend dan backend dilakukan melalui REST API. Autentikasi menggunakan JWT dan hak akses dibedakan berdasarkan role Admin dan Operator.

## Batasan Sistem

- Integrasi dengan provider pulsa nyata belum tersedia.
- Payment gateway belum tersedia.
- Pengiriman transaksi ke provider eksternal belum diimplementasikan.
- Sistem digunakan untuk kebutuhan demonstrasi dan pengujian lokal.
- Konfigurasi produksi dan keamanan deployment perlu disesuaikan sebelum digunakan secara operasional.