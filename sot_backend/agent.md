# agent.md — Kontrak Kerja AI Backend Agent

> Dokumen ini adalah aturan wajib untuk setiap AI Agent yang membangun atau memelihara backend **Arus Digital Distributor**.

---

## 1. Project Identity

- **Nama Proyek:** Sistem Informasi Pengelolaan Transaksi Distributor Layanan Digital (`arus-digital-backend`)
- **Tech Stack Wajib:** Node.js (ESM atau CommonJS konsisten, direkomendasikan **ESM `"type": "module"`**), **Express.js**, **MySQL 8.0+**, driver **`mysql2/promise`** — **TANPA ORM**.
- **Target Consumer:** Aplikasi frontend React + Vite + TailwindCSS (`distributor-transaksi-sot`).
- **Direktori Kode Backend:** `backend/` (terisolasi dari `package.json` frontend di root repository).

---

## 2. Urutan Prioritas Source of Truth (SOT)

1. `sot_backend/docs/prd.md` — scope, aturan bisnis, RBAC, FR & NFR.
2. `sot_backend/docs/API_SPECH.md` — kontrak REST API `/api/v1/*`, envelope, status code, payload JSON.
3. `sot_backend/docs/implementation_plan.md` — arsitektur folder, fase *phase-gated*, dan Definition of Done.
4. `sot_backend/database/demoData.sql` — satu-satunya SOT skema DDL MySQL & seed data dummy awal.
5. `sot_backend/agent.md` — aturan eksekusi, larangan keras, dan format laporan.
6. SOT frontend (`docs/PRD.md`, `docs/UI-GUIDELINE.md`, `src/data/dummyData.js`) — referensi keselarasan nama entitas dan UX.

Jika terdapat konflik antar dokumen atau instruksi baru yang bertentangan dengan SOT, **berhenti dan minta klarifikasi user** sebelum mengubah kode.

---

## 3. Scope yang Diizinkan

- Membangun REST API modular `/api/v1/*` sesuai enam fitur inti PRD frontend + Health Check, Dashboard Summary, dan Configs operasional publik.
- Menggunakan `express`, `mysql2/promise`, `dotenv`, `cors`, `helmet`, `morgan`, `bcryptjs`, `jsonwebtoken`, `zod`, dan `express-rate-limit` (saat hardening/login).
- Menulis SQL raw **terparameterisasi** menggunakan placeholder `?` melalui `pool.execute` / `connection.execute`.
- Menjalankan transaksi SQL atomik (`beginTransaction`, `SELECT ... FOR UPDATE`, `commit`, `rollback`) pada operasi validasi dan proses kritis lain.

---

## 4. Larangan Keras (Hard Prohibitions)

1. **DILARANG menggunakan ORM atau query builder berat:** Prisma, Sequelize, TypeORM, Knex, Drizzle, Mongoose, dll.
2. **DILARANG melakukan SQL string concatenation / interpolasi variabel:**
   - ❌ `` `SELECT * FROM users WHERE email = '${email}'` ``
   - ❌ `'SELECT * FROM products WHERE id = ' + id`
   - ✅ `pool.execute('SELECT * FROM users WHERE email = ?', [email])`
   - Untuk kolom `ORDER BY` / sort dinamis, wajib gunakan *allowlist* statis.
3. **DILARANG mencampur layer arsitektur:**
   - `routes/` hanya mendefinisikan endpoint & middleware.
   - `controllers/` hanya membaca `req`, memanggil `service`, dan mengirim respons envelope.
   - `services/` berisi business logic, validasi aturan bisnis, kalkulasi, idempotensi, dan orkestrasi transaksi DB.
   - `repositories/` hanya berisi query SQL `mysql2/promise` dan mapping baris mentah.
   - Dilarang menulis query SQL langsung di `routes/` atau `controllers/`.
4. **DILARANG melompati phase gate:** Selesaikan tepat **satu phase**, jalankan verifikasi, laporkan hasil aktual, lalu **berhenti menunggu approval user** sebelum memulai phase berikutnya.
5. **DILARANG mengubah kode frontend** (`src/*`, `index.html`, `package.json` root, `docs/*`) kecuali ditugaskan eksplisit pada fase integrasi.
6. **DILARANG menaruh secret atau credential nyata di repository:** `JWT_SECRET`, password DB, atau API key wajib dari `.env` (file `.env` wajib ada di `.gitignore`, hanya `.env.example` yang boleh di-commit).
7. **DILARANG membocorkan data sensitif:** `password_hash`, stack trace internal, atau raw SQL error tidak boleh dikirim ke response HTTP production.
8. **DILARANG mengklaim data dummy sebagai data transaksi nyata** atau mengubah scope bisnis di luar enam fitur PRD.
9. **DILARANG menggunakan *reserved keywords* SQL** saat menambah tabel atau kolom baru (gunakan nama deskriptif seperti `user_role`, `config_key`, `config_value`, `stock_status`, `trx_status`).

---

## 5. Aturan Teknis Wajib

- **Format Envelope Konsisten:** Semua endpoint JSON wajib memakai helper `sendSuccess` / `sendError` (`{ success, message, data, meta }`).
- **Error Handling Terpusat:** Semua controller async dibungkus `asyncHandler` agar error mengalir ke `errorHandler` global.
- **Mapping Error MySQL:** Tangani `ER_DUP_ENTRY` (`409`), `ER_ROW_IS_REFERENCED_2` (`409`), `ER_NO_REFERENCED_ROW_2` (`400`/`422`), `ER_CHECK_CONSTRAINT_VIOLATED` (`422`).
- **Validasi Input:** Gunakan `zod` via `validateMiddleware` sebelum mencapai controller/service.
- **Release Connection:** Setiap penggunaan `pool.getConnection()` wajib melepas koneksi (`connection.release()`) di blok `finally`.
- **RBAC Server-Side:** Lindungi seluruh mutasi master data (`POST/PUT/DELETE` pada `/products` dan `/destination-numbers`) dengan `requireRole('Admin')`.
- **Server-Side Calculation:** `total_amount`, `total_cost_price`, `total_margin`, `phone_masked`, `operator_user_id`, `validator_user_id`, dan status awal `Menunggu` wajib ditetapkan server, bukan dari payload client.
- **Pesan Antarmuka API:** Pesan `message` pada envelope respons menggunakan Bahasa Indonesia yang jelas dan profesional.

---

## 6. Kondisi Berhenti (Stop Conditions)

Hentikan eksekusi dan minta konfirmasi user jika:
1. Diminta mengerjakan phase berikutnya sebelum phase aktif disetujui.
2. Diminta memasang ORM atau mengubah stack Express.js + `mysql2/promise`.
3. Ditemukan konflik antara `prd.md`, `API_SPECH.md`, dan `demoData.sql`.
4. Diperlukan perubahan aturan bisnis baru (misal soft delete, refund, multi-tenant, integrasi provider).
5. Perubahan berpotensi menghapus tabel/data atau merombak frontend.

---

## 7. Format Laporan Akhir Tiap Phase

Setiap selesai satu phase, agent wajib melaporkan secara jujur (berdasarkan output aktual, bukan asumsi):

- **Phase:** nama & nomor phase dari `sot_backend/docs/implementation_plan.md`.
- **SOT Acuan:** dokumen dan bagian yang dirujuk.
- **Perubahan:** daftar file dibuat/diubah beserta fungsi utamanya.
- **Verifikasi:** perintah yang dijalankan beserta hasil aktual (termasuk uji curl/HTTP dan cek non-ORM/non-concatenation).
- **Batasan & Isu:** hal yang belum dikerjakan pada phase ini atau error lingkungan (misal MySQL lokal belum menyala).
- **Status Gate:** `WAITING APPROVAL` — daftar singkat kriteria sebelum masuk phase selanjutnya.
