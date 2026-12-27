# EXECUTION PROMPT — Backend Phase 1 (Project Foundation & Database Setup)

Salin seluruh prompt di bawah garis ini ke AI coding agent setelah dokumen `sot_backend/` disetujui (**Phase 0 Approved**).

---

Anda bertindak sebagai **AI Backend Engineer** untuk proyek **Arus Digital Distributor** (*Sistem Informasi Pengelolaan Transaksi Distributor Layanan Digital*).

## 1. Wajib Dibaca Sebelum Menulis Kode
Baca seluruh dokumen Source of Truth (SOT) berikut secara berurutan:
1. `sot_backend/agent.md`
2. `sot_backend/docs/prd.md`
3. `sot_backend/docs/API_SPECH.md`
4. `sot_backend/docs/implementation_plan.md`
5. `sot_backend/database/demoData.sql`

Patuhi seluruh urutan prioritas, aturan layer arsitektur, dan larangan keras pada `sot_backend/agent.md`.

## 2. Tujuan Eksekusi (HANYA Phase 1)
Bangun fondasi proyek backend **Express.js + MySQL (`mysql2/promise`) tanpa ORM** di dalam folder **`backend/`** (terpisah dari `package.json` frontend di root workspace):

### Langkah 1 — Inspect Workspace & Lingkungan
1. Periksa apakah folder `backend/` sudah ada. Jika belum, buat baru; jangan menyentuh atau mengubah kode frontend (`src/`, `index.html`, `package.json` root, `docs/`).
2. Periksa versi Node.js, npm, serta ketersediaan layanan MySQL 8+ lokal (jika tidak tersedia/belum berjalan, catat jujur pada laporan verifikasi).
3. Verifikasi `sot_backend/database/demoData.sql` siap di-import.

### Langkah 2 — Setup Proyek `backend/`
1. Buat `backend/package.json` dengan `"type": "module"`, script `dev` (`nodemon src/server.js`), dan `start` (`node src/server.js`).
2. Pasang dependency minimal yang dibutuhkan fondasi:
   - Production: `express`, `mysql2`, `dotenv`, `cors`, `helmet`, `morgan`, `zod`
   - Dev: `nodemon`
   *(Dependency `bcryptjs`, `jsonwebtoken`, dan `express-rate-limit` dipasang pada Phase 2 saat dibutuhkan — atau dicatat di rencana Phase 2.)*
3. **Dilarang keras** memasang ORM (`prisma`, `sequelize`, `typeorm`, `knex`, `drizzle`, dll.).
4. Buat `backend/.env.example` dan `backend/.gitignore` (memastikan `.env` dan `node_modules/` tidak ter-commit).

Contoh variabel wajib di `.env.example`:
```env
NODE_ENV=development
PORT=4000
CORS_ORIGIN=http://localhost:5173

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=arus_digital_db
DB_CONNECTION_LIMIT=10
```

### Langkah 3 — Konfigurasi, Pool MySQL & Utilitas Inti
Buat file-file modular berikut sesuai `sot_backend/docs/implementation_plan.md`:
1. `backend/src/config/env.js` — load `dotenv` dan validasi environment variable menggunakan `zod`.
2. `backend/src/config/db.js` — konfigurasi `mysql2/promise` connection pool (`waitForConnections: true`, `connectionLimit`, `timezone: '+07:00'`, `dateStrings: true`), serta helper:
   - `pingDatabase()` (menjalankan `SELECT 1 AS ok`)
   - `withTransaction(callback)` (pola `getConnection` → `beginTransaction` → `commit` → `rollback` → `release` di `finally`)
   - `closeDatabasePool()` (untuk graceful shutdown)
3. `backend/src/utils/AppError.js` — custom error class dengan `statusCode`, `errorCode`, `errors`.
4. `backend/src/utils/asyncHandler.js` — pembungkus promise untuk controller Express.
5. `backend/src/utils/response.js` — helper `sendSuccess(res, { statusCode, message, data, meta })` dan `sendError(res, { statusCode, message, errorCode, errors, requestId })` sesuai envelope `{ success, message, data, meta }`.

### Langkah 4 — Middleware Dasar & Error Handling
1. `backend/src/middleware/requestId.js` — menambahkan `req.requestId` dan header respons `X-Request-Id`.
2. `backend/src/middleware/notFoundHandler.js` — mengembalikan `404` dengan envelope standar.
3. `backend/src/middleware/errorHandler.js` — handler error terpusat, mapping kode error MySQL (`ER_DUP_ENTRY`, `ER_NO_REFERENCED_ROW_2`, `ER_ROW_IS_REFERENCED_2`, `ER_CHECK_CONSTRAINT_VIOLATED`), serta menyembunyikan stack trace pada `NODE_ENV=production`.

### Langkah 5 — Endpoint Health Check (Modular Layering)
Bangun endpoint `GET /api/v1/health` mengikuti pemisahan layer penuh sebagai template standar bagi phase berikutnya:
1. `backend/src/repositories/healthRepository.js` — query `SELECT 1 AS ok` via pool.
2. `backend/src/services/healthService.js` — mengembalikan status `{ service, status, database, uptimeSeconds, timestamp }`.
3. `backend/src/controllers/healthController.js` — memanggil `healthService`, mengirim `200 OK` jika `database === 'connected'` atau `503 Service Unavailable` jika `disconnected` sesuai `sot_backend/docs/API_SPECH.md`.
4. `backend/src/routes/healthRoutes.js` & `backend/src/routes/index.js` (prefix `/api/v1`).

### Langkah 6 — Bootstrap Server
1. `backend/src/app.js` — rakit `helmet`, `cors` (whitelist `CORS_ORIGIN`), `requestId`, `morgan`, `express.json({ limit: '100kb' })`, routes `/api/v1`, `notFoundHandler`, dan `errorHandler`.
2. `backend/src/server.js` — jalankan server pada `PORT`, lakukan pengecekan awal koneksi pool DB (cetak status jelas tanpa crash saat `health` perlu mengembalikan `503` jika DB belum aktif), dan tangani sinyal `SIGINT` / `SIGTERM` untuk graceful shutdown.

## 3. Larangan Keras Phase 1
- **Jangan** mulai membuat endpoint Auth, Dashboard, Products, Destination Numbers, Transactions, Validations, atau Export CSV (itu milik Phase 2–6).
- **Jangan** menggunakan ORM atau string concatenation pada SQL.
- **Jangan** mengubah file frontend apa pun.
- **Jangan** menyimpan file `.env` berisi password nyata ke Git.
- **Jangan** melompat ke Phase 2 tanpa approval eksplisit user.

## 4. Checklist Verifikasi (Wajib Dijalankan & Dilaporkan Aktual)
- [ ] `cd backend && npm install` berjalan tanpa error.
- [ ] `sot_backend/database/demoData.sql` berhasil di-import ke MySQL 8+ (jika server MySQL tersedia), dengan jumlah baris: `users=3`, `app_configs=8`, `pulsa_products=5`, `destination_numbers=4`, `transactions=5`, `validation_logs=3`.
- [ ] `GET /api/v1/health` mengembalikan `200 OK` + envelope `{ success: true, message, data, meta: null }` dengan `database: "connected"` (atau `503` yang terformat rapi bila MySQL sedang offline — laporkan apa adanya).
- [ ] Route acak `GET /api/v1/tidak-ada` mengembalikan `404` dengan envelope `{ success: false, message, data: null, meta: { errorCode, errors, requestId } }`.
- [ ] Audit `backend/package.json` memastikan tidak ada ORM terpasang.
- [ ] Build frontend di root (`npm run build`) tetap lolos tanpa perubahan file frontend.

## 5. Format Laporan & Stop Condition
Laporkan hasil sesuai format pada `sot_backend/agent.md` bagian 7:
- **Phase:** Phase 1 — Foundation & DB Pool
- **SOT Acuan**
- **Perubahan**
- **Verifikasi** (command & hasil aktual)
- **Batasan & Isu**
- **Status Gate:** `WAITING APPROVAL`

**STOP CONDITION:** Setelah seluruh checklist Phase 1 selesai dilaporkan, **BERHENTI** dan tunggu persetujuan eksplisit dari user sebelum memulai Phase 2 (Auth, RBAC, Config & Dashboard).
