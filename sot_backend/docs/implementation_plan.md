# Backend Implementation Plan — Arus Digital Distributor

> Versi 1.0 · Strategi: **Phase-Gated Execution**  
> Stack: Express.js + MySQL 8+ (`mysql2/promise`) — **Tanpa ORM**  
> Acuan: `sot_backend/docs/prd.md`, `sot_backend/docs/API_SPECH.md`, `sot_backend/database/demoData.sql`, `sot_backend/agent.md`

---

## 1. Prinsip Eksekusi Phase-Gated

1. **Satu fase per eksekusi.** Agent dilarang melompat ke fase berikutnya sebelum checklist *Definition of Done* (DoD) terpenuhi dan user memberikan **approval eksplisit**.
2. **Layered Architecture wajib.** Setiap fitur backend wajib mengikuti aliran:  
   `Route` → `Middleware (Auth/RBAC/Validate)` → `Controller` → `Service` → `Repository (mysql2/promise)` → `MySQL`.
3. **Frontend tetap utuh.** Selama pengembangan backend, agent tidak boleh mengubah kode frontend (`src/*`, `package.json` root, `docs/*`) kecuali ditugaskan khusus pada fase integrasi.
4. **Tanpa ORM & tanpa SQL string concatenation.** Semua query menggunakan placeholder `?`.

---

## 2. Struktur Arsitektur Folder Modular Backend

Direkomendasikan menempatkan aplikasi backend di folder `backend/` (terisolasi dari `package.json` frontend di root):

```text
backend/
├── .env.example
├── .gitignore
├── package.json
├── src/
│   ├── app.js                          # Inisialisasi Express, security middleware, routes, error handler
│   ├── server.js                       # Entry point server, cek koneksi DB pool, graceful shutdown
│   ├── config/
│   │   ├── env.js                      # Parsing & validasi environment variables (zod)
│   │   ├── db.js                       # Pool koneksi mysql2/promise + helper ping & withTransaction
│   │   └── constants.js                # Enum status, provider, kategori, default config
│   ├── middleware/
│   │   ├── requestId.js                # Lampirkan X-Request-Id ke setiap request
│   │   ├── authMiddleware.js           # Verifikasi JWT Bearer token
│   │   ├── roleMiddleware.js           # RBAC guard: requireRole('Admin' | 'Operator')
│   │   ├── validateMiddleware.js       # Validasi body/query/params via zod
│   │   ├── notFoundHandler.js          # Handler 404 dengan envelope standar
│   │   └── errorHandler.js             # Global error handler + mapping kode error MySQL
│   ├── validators/
│   │   ├── authValidator.js
│   │   ├── productValidator.js
│   │   ├── destinationNumberValidator.js
│   │   ├── transactionValidator.js
│   │   └── validationValidator.js
│   ├── repositories/                   # RAW SQL parameterized ONLY (mysql2/promise)
│   │   ├── healthRepository.js
│   │   ├── userRepository.js
│   │   ├── configRepository.js
│   │   ├── productRepository.js
│   │   ├── destinationNumberRepository.js
│   │   ├── transactionRepository.js
│   │   └── validationLogRepository.js
│   ├── services/                       # Business logic, kalkulasi, idempotency, DB transactions
│   │   ├── healthService.js
│   │   ├── authService.js
│   │   ├── configService.js
│   │   ├── dashboardService.js
│   │   ├── productService.js
│   │   ├── destinationNumberService.js
│   │   ├── transactionService.js
│   │   └── validationService.js
│   ├── controllers/                    # Parse req → panggil service → kirim response envelope
│   │   ├── healthController.js
│   │   ├── authController.js
│   │   ├── configController.js
│   │   ├── dashboardController.js
│   │   ├── productController.js
│   │   ├── destinationNumberController.js
│   │   ├── transactionController.js
│   │   └── validationController.js
│   ├── routes/
│   │   ├── index.js                    # Agregator router di bawah prefix /api/v1
│   │   ├── healthRoutes.js
│   │   ├── authRoutes.js
│   │   ├── configRoutes.js
│   │   ├── dashboardRoutes.js
│   │   ├── productRoutes.js
│   │   ├── destinationNumberRoutes.js
│   │   ├── transactionRoutes.js
│   │   └── validationRoutes.js
│   ├── utils/
│   │   ├── response.js                 # Helper sendSuccess / sendError (envelope standar)
│   │   ├── AppError.js                 # Custom error class dengan statusCode & errorCode
│   │   ├── asyncHandler.js             # Wrapper Promise catch untuk Express controller
│   │   ├── formatters.js               # Format Rupiah, tanggal id-ID, masking nomor HP
│   │   ├── providerDetector.js         # Deteksi otomatis provider dari 4 digit prefix
│   │   ├── idGenerator.js              # Format ID PLS-XXX, NTJ-XXX, TRX-YYMMDD-XXXX, LOG-XXX
│   │   └── csv.js                      # Generator CSV aman dari formula injection
│   └── scripts/
│       └── seedUsers.js                # Script hash bcryptjs untuk akun demo di tabel users
└── tests/                              # (Opsional Fase 7) Smoke / integration test script
```

> **Sumber skema database:** tetap mengacu ke `../sot_backend/database/demoData.sql` sebagai satu-satunya SOT DDL & seed awal (tidak perlu diduplikasi tanpa alasan).

---

## 3. Roadmap Implementasi Phase-Gated

| Phase | Fokus | Deliverables Utama | Gate / Definition of Done (DoD) |
|---|---|---|---|
| **Phase 0** | **SOT Approval** | `sot_backend/database/demoData.sql`, `sot_backend/docs/prd.md`, `sot_backend/docs/implementation_plan.md`, `sot_backend/docs/API_SPECH.md`, `sot_backend/agent.md`, `EXECUTION_PROMPT_BACKEND_PHASE_1.md` | Seluruh dokumen konsisten 100% dengan frontend dan disetujui user sebelum menulis kode backend |
| **Phase 1** | **Foundation & DB Pool** | Inisialisasi `backend/package.json`, `.env.example`, `.gitignore`, `src/config/env.js`, `src/config/db.js`, middleware dasar (`requestId`, `notFoundHandler`, `errorHandler`), `src/utils/response.js`, `AppError.js`, `asyncHandler.js`, endpoint `GET /api/v1/health`, `app.js`, `server.js` | `npm install` sukses; `demoData.sql` ter-import ke MySQL 8+; `GET /api/v1/health` merespons `200 OK` dengan status DB `connected`; tidak ada ORM; frontend build tidak rusak |
| **Phase 2** | **Auth, RBAC, Config & Dashboard** | Script `seedUsers.js` (`bcryptjs`), modul Auth (`POST /auth/login`, `POST /auth/logout`, `GET /auth/me`), `authMiddleware`, `roleMiddleware`, modul `GET /configs`, modul `GET /dashboard/summary` | Login demo Admin & Operator menghasilkan JWT valid; kredensial salah → `401`; akun nonaktif → `401`; `/auth/me` tanpa token → `401`; Dashboard mengembalikan metrik real-time akurat sesuai data `demoData.sql` (total 5, berhasil 3, menunggu 1, gagal 1, volume 245000) |
| **Phase 3** | **Master Data Modules** | Modul `pulsa_products` (`/products` CRUD + filter + pagination) & modul `destination_numbers` (`/destination-numbers` CRUD + regex + deteksi prefix + unique phone check) | Admin dapat CRUD penuh; Operator mendapat `403 Forbidden` pada `POST/PUT/DELETE` namun dapat `GET`; duplikasi `(provider, nominal)` atau `phone` mengembalikan `409 Conflict`; semua query terparameterisasi |
| **Phase 4** | **Core Transaction Logic** | Modul `transactions` (`POST /transactions`), validasi produk aktif & qty 1–20, kalkulasi nominal/modal/margin server-side, masking nomor HP, dukungan `idempotency_key` (`Idempotency-Key` header atau body) | Transaksi baru tersimpan berstatus `Menunggu`; produk `Nonaktif` → `422`; replay `idempotency_key` mengembalikan transaksi yang sama tanpa membuat baris ganda; margin dihitung di server; ID format `TRX-YYMMDD-XXXX` |
| **Phase 5** | **Validation Queue & Audit Trail** | Modul `validations` (`GET /validations/queue`, `POST /validations/:id/approve`, `POST /validations/:id/reject`, `GET /validation-logs`) dengan transaksi SQL atomik + `SELECT ... FOR UPDATE` | Approve mengubah status ke `Berhasil` & menambah `validation_logs`; Reject wajib alasan ≥5 karakter, mengubah ke `Gagal` & menambah `validation_logs`; validasi ulang pada transaksi non-`Menunggu` → `409 Conflict`; rollback teruji jika insert log gagal |
| **Phase 6** | **History, Filter & Export CSV** | Endpoint `GET /transactions` (search, status, `startDate`, `endDate`, pagination), `GET /transactions/:id` (lengkap dengan `validationLog`), `GET /transactions/export` (stream CSV + escape formula injection) | Filter tanggal & status cocok dengan `demoData.sql`; detail menampilkan `validationLog` bila ada; CSV dapat diunduh dengan header yang benar dan aman dari formula injection |
| **Phase 7** | **Final Verification & Handoff** | Checklist keamanan (audit SQL tanpa concatenation, no secret leaked, RBAC test matrix, CORS & Helmet, rate limit login), pengujian smoke end-to-end seluruh endpoint terhadap `API_SPECH.md`, dokumentasi `backend/README.md` & panduan integrasi frontend | Semua endpoint lolos uji positif & negatif; seluruh dokumen SOT sinkron; frontend siap diintegrasikan pada proyek/fase terpisah |

---

## 4. Rencana Pengujian Minimal per Fase

- **Phase 1:** Test `GET /api/v1/health` (DB hidup → `200`, DB mati → `503`), test route tidak ada → `404` envelope standar.
- **Phase 2:** Test login Admin, login Operator, password salah, token kedaluwarsa/invalid, `GET /dashboard/summary`, `GET /configs`.
- **Phase 3:** Test CRUD Admin, RBAC Operator (`403` untuk mutasi), duplicate product (`409`), duplicate phone (`409`), regex phone invalid (`422`), auto-detect provider.
- **Phase 4:** Test create transaksi valid, qty `0` / `21` (`422`), produk `Nonaktif` (`422`), replay `Idempotency-Key` (tidak double insert), cek `total_margin` & `phone_masked`.
- **Phase 5:** Test approve `TRX-261102-0080`, double approve (`409`), reject tanpa alasan (`422`), verifikasi record baru di `validation_logs`, rollback saat simulasi error.
- **Phase 6:** Test search, filter `status=Berhasil`, filter `startDate=2026-11-02&endDate=2026-11-02`, pagination, detail `TRX-261102-0081` dengan `LOG-001`, download CSV.
- **Phase 7:** Full regression matrix + audit grep ORM/concatenation/secret + `npm run build` di frontend root tetap hijau.

---

## 5. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| SQL Injection akibat interpolasi query | Kritis | Wajib `pool.execute(sql, params)` dengan `?`; untuk `ORDER BY` / kolom sort wajib gunakan *allowlist* statis |
| Race condition pada validasi transaksi | Tinggi | Gunakan `connection.beginTransaction()` + `SELECT trx_status FROM transactions WHERE id = ? FOR UPDATE` |
| Pergeseran timezone tanggal `YYYY-MM-DD` | Sedang | Set pool `timezone: '+07:00'` dan gunakan kolom `transaction_date DATE` terpisah untuk filter rentang tanggal |
| Double submit transaksi dari frontend | Tinggi | Wajib constraint `UNIQUE KEY uq_transactions_idempotency_key` dan dukungan header `Idempotency-Key` |
| Bentrok `package.json` frontend & backend | Tinggi | Pisahkan seluruh kode dan `package.json` backend di folder `backend/` |
| Password demo belum di-hash di SQL awal | Tinggi | Sediakan `src/scripts/seedUsers.js` berbasis `bcryptjs` pada Phase 2 sebelum menguji login |
| Error DB mentah bocor ke client | Tinggi | Centralized `errorHandler.js` memetakan kode MySQL dan menyembunyikan `err.sql` / stack trace di mode non-dev |
