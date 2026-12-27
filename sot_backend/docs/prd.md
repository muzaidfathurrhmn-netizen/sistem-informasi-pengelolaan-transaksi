# Backend PRD — Arus Digital Distributor

> Versi 1.0 · Baseline SOT Backend · Status: Menunggu Approval User (Phase 0)  
> Stack: Express.js + MySQL 8+ (`mysql2/promise`) — **Tanpa ORM**  
> Referensi SOT Frontend: `docs/PRD.md`, `docs/UI-GUIDELINE.md`, `docs/IMPLEMENTATION_PLAN.md`, `src/data/dummyData.js`

---

## 1. Product Vision

Membangun layanan REST API internal berbasis Express.js dan MySQL yang aman, modular, konsisten, dan siap menjadi tulang punggung permanen bagi aplikasi web **Arus Digital Distributor** (*Sistem Informasi Pengelolaan Transaksi Distributor Layanan Digital*). Backend ini menggantikan penyimpanan simulasi `localStorage` pada prototype frontend tanpa mengubah enam ruang lingkup fitur inti PRD.

---

## 2. Problem Statement

Pada prototype frontend saat ini (`docs/PRD.md` v1.0):
1. Seluruh data (`productData`, `numberData`, `transactions`, `validationLogs`) hanya tersimpan sementara di `localStorage` browser sehingga mudah hilang dan tidak sinkron antar operator/perangkat.
2. Autentikasi dan pembatasan peran (*Admin* vs *Operator*) masih bersifat simulasi UI (`LoginPage.jsx`) tanpa verifikasi server-side maupun token JWT.
3. Pencegahan duplikasi nomor tujuan, validasi nominal/margin, serta idempotensi transaksi belum dijamin secara atomik oleh database.
4. Proses persetujuan/penolakan transaksi dan pencatatan `LogValidasi` belum berjalan di dalam satu transaksi database atomik (*all-or-nothing*), berisiko menimbulkan *race condition* atau data audit tidak konsisten.
5. Ekspor CSV riwayat transaksi masih berupa *alert* UI.

---

## 3. Goals & Non-Goals

### 3.1 Goals
- Menyediakan REST API `/api/v1/*` yang 100% selaras dengan keenam fitur inti PRD frontend: Login/Logout, Data Pulsa, Nomor Tujuan, Transaksi, Validasi/Pengecekan, dan Riwayat (ditambah metrik Dashboard & konfigurasi operasional pendukung).
- Menerapkan autentikasi berbasis JWT (*Bearer token*), hashing kata sandi `bcryptjs`, dan otorisasi RBAC (*Admin* vs *Operator*) di sisi server.
- Menjamin integritas data menggunakan MySQL 8+ InnoDB, *foreign keys*, *unique constraints*, *CHECK constraints*, *parameterized queries*, dan transaksi SQL atomik (`BEGIN` / `COMMIT` / `ROLLBACK`).
- Mencegah duplikasi transaksi melalui mekanisme `idempotency_key` (`Idempotency-Key` header atau field payload).
- Menyediakan arsitektur berlapis tanpa ORM: `routes` → `middleware` → `controllers` → `services` → `repositories` → `mysql2/promise` pool.
- Menyediakan format respons API seragam (`{ success, message, data, meta }`) serta *error handling* terpusat.

### 3.2 Non-Goals (Di Luar Scope MVP Backend)
- Integrasi langsung ke API provider/server pulsa nyata (pengiriman pulsa riil).
- Integrasi *payment gateway*, top-up saldo distributor otomatis, refund, retry otomatis, atau rekonsiliasi bank.
- Fitur *multi-tenant*, registrasi akun mandiri publik, *forgot password* via email/OTP, atau SSO eksternal.
- Penggunaan ORM (Prisma, Sequelize, TypeORM, Knex, Drizzle, dll.).
- Modul bisnis di luar enam fitur PRD frontend (misal akuntansi, HR, invoice pajak, manajemen reseller).
- Deployment produksi otomatis atau provisioning cloud infrastructure.

---

## 4. Target Consumer & Actor (RBAC Matrix)

**Target Consumer API:** Aplikasi frontend React + Vite (`distributor-transaksi-sot`) dan pengujian internal (Postman / Thunder Client / curl).

| Fitur / Resource | Admin | Operator | Keterangan |
|---|---|---|---|
| `GET /health` | Publik | Publik | Pemeriksaan kesehatan server & koneksi MySQL |
| `POST /auth/login` | Publik | Publik | Autentikasi email + kata sandi → JWT |
| `POST /auth/logout` | Diizinkan | Diizinkan | Pencatatan logout / instruksi hapus token klien |
| `GET /auth/me` | Diizinkan | Diizinkan | Profil & peran pengguna aktif dari JWT |
| `GET /configs` | Diizinkan | Diizinkan | Baca parameter operasional publik (`is_public = 1`) |
| `GET /dashboard/summary` | Diizinkan | Diizinkan | Metrik KPI, persentase donut chart, 4 transaksi terbaru |
| `GET /products` & `GET /products/:id` | Diizinkan | Diizinkan* | Admin mengelola penuh; Operator hanya baca untuk dropdown halaman Transaksi |
| `POST / PUT / DELETE /products` | Diizinkan | **403 Ditolak** | Khusus Administrator (sesuai `App.jsx` & `PRD.md`) |
| `GET /destination-numbers` & `/:id` | Diizinkan | Diizinkan* | Admin mengelola penuh; Operator hanya baca untuk dropdown halaman Transaksi |
| `POST / PUT / DELETE /destination-numbers` | Diizinkan | **403 Ditolak** | Khusus Administrator (sesuai `App.jsx` & `PRD.md`) |
| `POST /transactions` | Diizinkan | Diizinkan | Membuat transaksi baru berstatus awal `Menunggu` |
| `GET /transactions` & `/:id` & `/export` | Diizinkan | Diizinkan | Riwayat, pencarian, filter tanggal/status, detail, export CSV |
| `GET /validations/queue` | Diizinkan | Diizinkan | Daftar transaksi berstatus `Menunggu` |
| `POST /validations/:id/approve` | Diizinkan | Diizinkan | Setujui transaksi → `Berhasil` + catat `validation_logs` |
| `POST /validations/:id/reject` | Diizinkan | Diizinkan | Tolak transaksi → `Gagal` + alasan + catat `validation_logs` |
| `GET /validation-logs` | Diizinkan | Diizinkan | Audit trail perubahan status transaksi |

> `*` Catatan keselarasan frontend: Pada `Sidebar.jsx`, Operator tidak dapat membuka menu **Data Pulsa** dan **Nomor Tujuan**, tetapi tetap membutuhkan daftar produk & nomor tujuan di dropdown halaman **Transaksi** (`TransaksiPage.jsx`). Karena itu `GET` diizinkan untuk Operator (hanya data baca), sedangkan seluruh mutasi (`POST/PUT/DELETE`) dikunci khusus **Admin**.

---

## 5. Database Schema Overview

Skema lengkap didefinisikan pada [`sot_backend/database/demoData.sql`](../database/demoData.sql) untuk MySQL 8.0+ (`InnoDB`, `utf8mb4_unicode_ci`). Seluruh nama kolom menghindari *reserved keywords* SQL.

```mermaid
erDiagram
    users ||--o{ transactions : "creates (operator_user_id)"
    users ||--o{ validation_logs : "validates (validator_user_id)"
    pulsa_products ||--o{ transactions : "referenced by (product_id)"
    destination_numbers ||--o{ transactions : "referenced by (destination_number_id)"
    transactions ||--o{ validation_logs : "audited by (transaction_id)"

    users {
        varchar id PK "USR-XXX"
        varchar full_name
        varchar email UK
        varchar password_hash
        enum user_role "Admin | Operator"
        enum account_status "Aktif | Nonaktif"
        datetime last_login_at
    }

    app_configs {
        varchar config_key PK
        varchar config_value
        enum value_type "string | number | boolean | json"
        varchar description
        tinyint is_public
    }

    pulsa_products {
        varchar id PK "PLS-XXX"
        enum provider_name "Telkomsel | XL | Indosat | Tri | Smartfren"
        varchar nominal_label "Rp50.000"
        bigint nominal_amount
        bigint purchase_price
        enum stock_status "Tersedia | Nonaktif"
        date updated_date
    }

    destination_numbers {
        varchar id PK "NTJ-XXX"
        varchar customer_name
        varchar phone_number UK
        enum provider_name "Telkomsel | XL | Indosat | Tri | Smartfren"
        enum category_tag "Perusahaan | Retail"
    }

    transactions {
        varchar id PK "TRX-YYMMDD-XXXX"
        varchar idempotency_key UK
        varchar product_id FK "NULL ON DELETE"
        varchar destination_number_id FK "NULL ON DELETE"
        varchar operator_user_id FK "NULL ON DELETE"
        datetime transaction_at
        date transaction_date
        varchar customer_name_snapshot
        varchar phone_raw_snapshot
        varchar phone_masked
        varchar product_label_snapshot
        bigint unit_nominal
        bigint unit_cost_price
        tinyint qty "CHECK 1..20"
        bigint total_amount
        bigint total_cost_price
        bigint total_margin
        enum trx_status "Menunggu | Berhasil | Gagal"
        varchar operator_name_snapshot
        varchar transaction_note
        varchar rejection_reason
    }

    validation_logs {
        varchar id PK "LOG-XXX"
        varchar transaction_id FK
        varchar validator_user_id FK "NULL ON DELETE"
        varchar validator_label
        enum status_before "Menunggu | Berhasil | Gagal"
        enum status_after "Menunggu | Berhasil | Gagal"
        varchar validation_note
        datetime validated_at
    }
```

### Pemetaan Tabel ↔ Data Dummy Frontend (`src/data/dummyData.js`)

| Tabel MySQL | Sumber Frontend | Mapping Field Utama (DB → JSON API) |
|---|---|---|
| `users` | `LoginPage.jsx` + referensi operator `dummyData.js` | `id`, `full_name→name`, `email`, `user_role→role`, `account_status→status` |
| `app_configs` | Konstanta `TransaksiPage.jsx` & `NomorTujuanPage.jsx` | `config_key→key`, `config_value→value`, `value_type→valueType`, `description` |
| `pulsa_products` | `initialProducts` (5 baris) | `id`, `provider_name→provider`, `nominal_label→nominal`, `nominal_amount→nominalAmount`, `purchase_price→price`, `stock_status→stock`, `updated_date→updated/updatedDate` |
| `destination_numbers` | `initialNumbers` (4 baris) | `id`, `customer_name→name`, `phone_number→phone`, `provider_name→provider`, `category_tag→tag` |
| `transactions` | `initialTransactions` (5 baris) | `id`, `transaction_at→date`, `transaction_date→dateIso`, `customer_name_snapshot→customer`, `phone_masked→phone`, `product_label_snapshot→product`, `qty`, `total_amount→amount`, `total_cost_price→costPrice`, `total_margin→margin`, `trx_status→status`, `operator_name_snapshot→operator`, `transaction_note→note`, `rejection_reason→rejectionReason` |
| `validation_logs` | `initialValidationLogs` (3 baris) | `id`, `transaction_id→transaksi_id`, `validator_label→validator_id`, `status_before→status_sebelum`, `status_after→status_sesudah`, `validation_note→catatan`, `validated_at→validated_at` |

> **Catatan data referensi:** `USR-003` (`Rizky`, `rizky.operator@arus.id`) ditambahkan sebagai data seed dummy internal agar *foreign key* pada `TRX-261102-0080`, `TRX-261102-0078`, dan `LOG-002` tetap valid.

---

## 6. Functional Requirements

### FR-01 — Autentikasi & Sesi Pengguna (Selaras F01)
- Sistem menyediakan `POST /api/v1/auth/login` yang memverifikasi `email` dan `password` terhadap `password_hash` (`bcryptjs.compare`) dan memastikan `account_status = 'Aktif'`.
- Jika valid, server memperbarui `last_login_at`, mengembalikan JWT *access token* (klaim: `sub`, `email`, `name`, `role`), waktu kedaluwarsa, dan objek profil pengguna tanpa `password_hash`.
- Jika kredensial salah atau akun `Nonaktif`, kembalikan `401 Unauthorized` dengan pesan umum yang aman (tidak membocorkan apakah email terdaftar).
- `GET /api/v1/auth/me` mengembalikan profil pengguna aktif berdasarkan token yang valid.
- `POST /api/v1/auth/logout` mengembalikan respons sukses; penghapusan token dilakukan di sisi klien (stateless JWT pada MVP).

### FR-02 — Ringkasan Dashboard (Selaras Dashboard Frontend)
- `GET /api/v1/dashboard/summary` menghitung langsung dari tabel `transactions` menggunakan agregasi SQL (parameterized):
  - `totalCount`, `successCount`, `pendingCount`, `failedCount`
  - `totalVolume` (akumulasi `total_amount`)
  - `successPct`, `pendingPct`, `failedPct` (pembulatan 1 desimal, aman terhadap pembagian nol)
  - `latestTransactions` (maksimal 4 transaksi terbaru diurutkan `transaction_at DESC, id DESC`).

### FR-03 — Pengelolaan Master Data Pulsa (Selaras F02)
- Mendukung `GET /products` dengan query filter `search`, `provider`, `stock`, `page`, dan `limit`.
- Mendukung `GET /products/:id`, `POST /products`, `PUT /products/:id`, dan `DELETE /products/:id`.
- Mutasi (`POST`, `PUT`, `DELETE`) hanya diizinkan untuk `user_role = 'Admin'`.
- Validasi server-side:
  - `provider` ∈ `['Telkomsel', 'XL', 'Indosat', 'Tri', 'Smartfren']`.
  - `nominalAmount` integer > 0; `nominal_label` otomatis diformat server (`Rp50.000`).
  - `price` (harga beli distributor) integer > 0.
  - `stock` ∈ `['Tersedia', 'Nonaktif']`.
  - Kombinasi `(provider_name, nominal_amount)` harus unik (`409 Conflict` bila duplikat).
- ID baru dihasilkan dengan format `PLS-XXX`.

### FR-04 — Pengelolaan Master Data Nomor Tujuan (Selaras F03)
- Mendukung `GET /destination-numbers` dengan query filter `search`, `category`, `provider`, `page`, dan `limit`.
- Mendukung `GET /destination-numbers/:id`, `POST /destination-numbers`, `PUT /destination-numbers/:id`, dan `DELETE /destination-numbers/:id`.
- Mutasi hanya diizinkan untuk `user_role = 'Admin'`.
- Validasi server-side:
  - `name` minimal 3 karakter.
  - `phone` wajib memenuhi regex `^08[0-9]{8,12}$` (10–14 digit angka, awalan `08`).
  - `phone` wajib unik (`UNIQUE KEY uq_destination_phone`); duplikasi mengembalikan `409 Conflict` beserta pesan yang jelas.
  - Jika `provider` tidak dikirim, server dapat melakukan deteksi otomatis berdasarkan 4 digit prefix nomor (selaras `detectProviderFromPhone` pada `NomorTujuanPage.jsx`).
  - `tag` ∈ `['Perusahaan', 'Retail']`.
- ID baru dihasilkan dengan format `NTJ-XXX`.

### FR-05 — Pembuatan Transaksi Pulsa (Selaras F04)
- `POST /api/v1/transactions` dapat diakses oleh `Admin` dan `Operator`.
- Input menerima `destinationNumberId`, `productId`, `qty` (1–20), `note` (opsional, maks 255 karakter), dan `idempotencyKey` (via header `Idempotency-Key` atau body field).
- **Idempotensi wajib:** jika `idempotency_key` sudah pernah tersimpan di tabel `transactions`, kembalikan `200 OK` / `409 Conflict` secara konsisten — standar yang dipakai pada `API_SPECH.md` adalah mengembalikan transaksi eksisting dengan flag `meta.idempotentReplay: true` (`200 OK`) agar aman saat retry jaringan.
- Server melakukan validasi & kalkulasi ulang (TIDAK mempercayai angka nominal/margin dari client):
  - Nomor tujuan harus ada di `destination_numbers`.
  - Produk harus ada di `pulsa_products` dan berstatus `stock_status = 'Tersedia'` (bila `Nonaktif`, kembalikan `422 Unprocessable Entity`).
  - `qty` wajib berada pada rentang `min_transaction_qty`..`max_transaction_qty` (default `1`..`20`).
  - `total_amount = unit_nominal * qty`, `total_cost_price = unit_cost_price * qty`, `total_margin = total_amount - total_cost_price`.
  - `phone_masked` dihasilkan server (format `0812••••8821`).
  - `operator_user_id` dan `operator_name_snapshot` diambil dari klaim JWT (bukan dari body request).
  - Status awal **selalu** `Menunggu`.
- ID transaksi dibuat server dengan format `TRX-YYMMDD-XXXX`.

### FR-06 — Validasi Transaksi & Audit Trail Atomik (Selaras F05)
- `GET /api/v1/validations/queue` menampilkan transaksi berstatus `Menunggu` dengan dukungan query `search`, `page`, dan `limit`.
- `POST /api/v1/validations/:transactionId/approve`:
  - Dijalankan dalam **SQL Transaction** (`START TRANSACTION` → `SELECT ... FOR UPDATE` → validasi status saat ini harus `'Menunggu'` → `UPDATE transactions` menjadi `'Berhasil'` → `INSERT INTO validation_logs` → `COMMIT`).
  - Jika transaksi tidak ditemukan → `404 Not Found`.
  - Jika status sudah bukan `'Menunggu'` → `409 Conflict` (mencegah validasi ganda / *double approve*).
- `POST /api/v1/validations/:transactionId/reject`:
  - Sama-sama atomik dalam SQL Transaction + `SELECT ... FOR UPDATE`.
  - Alasan penolakan (`reason`) wajib diisi minimal 5 karakter; dapat digabung dengan catatan tambahan.
  - Mengubah status menjadi `'Gagal'`, menyimpan `rejection_reason`, serta mencatat baris baru di `validation_logs`.
- `GET /api/v1/validation-logs` menampilkan audit trail (`validation_logs`) diurutkan `validated_at DESC, id DESC`, mendukung filter `transactionId`, `statusAfter`, `page`, dan `limit`.
- Identitas validator (`validator_user_id`, `validator_label` format `Nama (Role)`) selalu diambil dari JWT.

### FR-07 — Riwayat Transaksi, Detail & Export CSV (Selaras F06)
- `GET /api/v1/transactions` mendukung pencarian (`search`: ID, nama pelanggan, nomor tersamarkan/asli, produk, operator), filter `status` (`Berhasil` | `Menunggu` | `Gagal`), filter rentang tanggal (`startDate`, `endDate` format `YYYY-MM-DD`), sorting default terbaru (`transaction_at DESC`), serta pagination (`page`, `limit`).
- `GET /api/v1/transactions/:id` mengembalikan rincian lengkap transaksi beserta `validationLog` terkait (jika ada).
- `GET /api/v1/transactions/export` menerapkan filter yang sama dengan `GET /transactions` dan mengembalikan stream file `text/csv; charset=utf-8` dengan header `Content-Disposition: attachment` serta sanitasi *CSV formula injection* (escape sel yang diawali `=`, `+`, `-`, `@`).

### FR-08 — Konfigurasi Operasional & Health Check
- `GET /api/v1/configs` mengembalikan daftar konfigurasi `is_public = 1` (mata uang, batas qty, biaya admin, regex nomor HP) agar aturan validasi frontend dan backend selalu sinkron.
- `GET /api/v1/health` mengembalikan status HTTP server, uptime, timestamp, dan hasil `SELECT 1` pada pool MySQL (`200 OK` jika sehat, `503 Service Unavailable` jika koneksi DB gagal).

---

## 7. Non-Functional Requirements

### 7.1 Keamanan
- **Parameterized Queries 100%:** Seluruh query SQL wajib menggunakan placeholder `?` pada `mysql2/promise` (`pool.execute(sql, params)`). Dilarang keras string concatenation atau interpolasi `${...}` untuk data input pengguna.
- **Password Hashing:** `bcryptjs` (salt rounds minimal 10). Field `password_hash` tidak pernah dikirim dalam respons API atau log.
- **JWT & Secret Management:** Secret key (`JWT_SECRET`) wajib dari environment variable `.env`, minimal 32 karakter; dilarang hardcode di source code atau commit file `.env`.
- **RBAC Server-Side:** Middleware `requireRole('Admin')` wajib melindungi seluruh endpoint mutasi master data.
- **HTTP Hardening:** Menggunakan `helmet`, konfigurasi `cors` berbasis whitelist `CORS_ORIGIN`, pembatasan ukuran body JSON (`express.json({ limit: '100kb' })`), dan sanitasi input dengan `zod`.
- **Rate Limiting:** Disarankan untuk endpoint `POST /auth/login` pada fase implementasi/finalisasi guna mencegah brute force.
- **Masking Nomor:** Daftar publik/riwayat mengembalikan `phone_masked` (contoh `0812••••8821`) selaras tampilan frontend.

### 7.2 Konsistensi Data & Transaksi SQL
- Operasi yang menyentuh lebih dari satu tabel atau rentan *race condition* (terutama **Approve / Reject Validasi** dan **Pembuatan Transaksi dengan ID berurutan / Idempotency**) wajib menggunakan `connection.beginTransaction()`, `SELECT ... FOR UPDATE`, `commit()`, dan `rollback()` di blok `catch` dengan `connection.release()` di `finally`.
- Pool koneksi MySQL dikonfigurasi dengan `connectionLimit`, `waitForConnections: true`, `timezone: '+07:00'`, dan `dateStrings` yang terkontrol agar tidak terjadi pergeseran tanggal `YYYY-MM-DD`.

### 7.3 Format Respons Seragam & Error Handling
- Seluruh endpoint JSON (kecuali stream CSV `/transactions/export`) wajib mengikuti envelope `{ success, message, data, meta }`.
- Error ditangani secara terpusat melalui `errorHandler` middleware; pesan internal SQL / stack trace hanya dicetak ke log server (mode development boleh menyertakan info ringkas, mode production **tidak boleh** membocorkan stack trace).
- Kode error MySQL dipetakan dengan benar:
  - `ER_DUP_ENTRY` → `409 Conflict`
  - `ER_NO_REFERENCED_ROW_2` → `400 Bad Request` / `422 Unprocessable Entity`
  - `ER_ROW_IS_REFERENCED_2` → `409 Conflict`
  - `ER_CHECK_CONSTRAINT_VIOLATED` → `422 Unprocessable Entity`

### 7.4 Observabilitas & Kinerja
- Setiap request memiliki `requestId` (`X-Request-Id`) yang dicatat oleh logger HTTP (`morgan`) dan disertakan pada `meta.requestId` saat terjadi error.
- Seluruh query pencarian dan filter rentang tanggal didukung index MySQL (`idx_transactions_date`, `idx_transactions_status`, `idx_transactions_at`, `uq_destination_phone`, dll.).
- Pagination default `page=1`, `limit=10`, maksimum `limit=100` agar tidak memicu *unbounded query*.

---

## 8. Asumsi & Keputusan Terbuka

1. **Format waktu tampilan:** Database menyimpan `DATETIME` (`YYYY-MM-DD HH:mm:ss`, WIB `+07:00`). Server mengembalikan baik nilai terformat (`02 Nov 2026, 09:42`) agar langsung selaras UI maupun field ISO (`2026-11-02`) untuk kebutuhan filter/sorting.
2. **Penghapusan master data yang pernah dipakai transaksi:** Foreign key di `transactions` memakai `ON DELETE SET NULL`, sehingga menghapus produk/nomor di master tidak merusak riwayat transaksi (data snapshot tetap utuh). Jika pemilik produk nantinya menginginkan *soft delete* saja untuk master data, aturan tersebut dapat ditinjau sebelum Phase 3.
3. **Alur JWT:** MVP menggunakan *access token* tunggal (misal masa berlaku `8h`). Refresh token tidak termasuk scope MVP.
4. **Definisi "Berhasil":** Pada MVP, status `Berhasil` ditetapkan melalui validasi manual operator/admin, belum dari callback provider pulsa.
5. **Lokasi direktori kode backend:** Disarankan ditempatkan di folder terpisah `backend/` (di dalam repo yang sama atau repo terpisah) agar tidak mengganggu `package.json` dan build Vite frontend di root workspace.
