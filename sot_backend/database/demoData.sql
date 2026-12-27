-- ============================================================================
-- demoData.sql — Arus Digital Distributor (Backend SOT Database Schema & Seed)
-- ============================================================================
-- Target DBMS   : MySQL 8.0+ (InnoDB, utf8mb4_unicode_ci)
-- Sumber Data   : src/data/dummyData.js & src/pages/LoginPage.jsx (frontend)
-- Tujuan        : Schema DDL awal + seed data demo lokal untuk pengujian backend
-- Catatan       : SELURUH DATA DI FILE INI ADALAH DATA DUMMY/DEMO.
--                 Dilarang digunakan sebagai data transaksi produksi nyata.
--                 Hindari reserved keywords SQL pada seluruh nama kolom/tabel.
-- ============================================================================

SET NAMES utf8mb4;
SET time_zone = '+07:00';

-- Buat database bila belum tersedia (sesuaikan nama DB pada file .env)
CREATE DATABASE IF NOT EXISTS `arus_digital_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `arus_digital_db`;

-- Nonaktifkan sementara cek FK agar seed idempoten dapat dijalankan ulang dengan aman
SET FOREIGN_KEY_CHECKS = 0;

-- ============================================================================
-- 1. TABEL: users (Akun Operasional & RBAC)
-- ============================================================================
-- Mengacu ke docs/PRD.md Bagian 9 & simulasi login src/pages/LoginPage.jsx
-- Catatan nama kolom: memakai `user_role` dan `account_status` agar aman dari
-- kata kunci SQL/konflik ORM/tooling.
CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(20) NOT NULL COMMENT 'Format: USR-XXX',
  `full_name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(120) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL COMMENT 'Hash bcrypt (diisi oleh script seed backend)',
  `user_role` ENUM('Admin', 'Operator') NOT NULL DEFAULT 'Operator',
  `account_status` ENUM('Aktif', 'Nonaktif') NOT NULL DEFAULT 'Aktif',
  `last_login_at` DATETIME NULL DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`),
  KEY `idx_users_role_status` (`user_role`, `account_status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Akun pengguna internal (Admin & Operator) untuk autentikasi JWT dan RBAC';

-- ============================================================================
-- 2. TABEL: app_configs (Konfigurasi Operasional Sistem)
-- ============================================================================
-- Menggantikan nilai hardcode frontend (batas qty, biaya admin, mata uang, regex).
-- Memakai `config_key` dan `config_value` untuk menghindari reserved keyword KEY/VALUE.
CREATE TABLE IF NOT EXISTS `app_configs` (
  `config_key` VARCHAR(64) NOT NULL,
  `config_value` VARCHAR(255) NOT NULL,
  `value_type` ENUM('string', 'number', 'boolean', 'json') NOT NULL DEFAULT 'string',
  `description` VARCHAR(255) NULL DEFAULT NULL,
  `is_public` TINYINT(1) NOT NULL DEFAULT 1 COMMENT '1 = dapat dibaca frontend saat login',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`config_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Parameter operasional aplikasi distributor pulsa';

-- ============================================================================
-- 3. TABEL: pulsa_products (Master Data Pulsa)
-- ============================================================================
-- Konversi dari `initialProducts` di src/data/dummyData.js
-- Mapping ke frontend:
--   id              -> id
--   provider_name   -> provider
--   nominal_label   -> nominal (contoh: 'Rp50.000')
--   nominal_amount  -> nilai numerik nominal untuk kalkulasi margin server-side
--   purchase_price  -> price (harga beli distributor / modal)
--   stock_status    -> stock ('Tersedia' | 'Nonaktif')
--   updated_date    -> updated (format tampilan '02 Nov 2026' dibentuk di API/FE)
CREATE TABLE IF NOT EXISTS `pulsa_products` (
  `id` VARCHAR(20) NOT NULL COMMENT 'Format: PLS-XXX',
  `provider_name` ENUM('Telkomsel', 'XL', 'Indosat', 'Tri', 'Smartfren') NOT NULL,
  `nominal_label` VARCHAR(30) NOT NULL COMMENT 'Label Rupiah, misal Rp50.000',
  `nominal_amount` BIGINT UNSIGNED NOT NULL COMMENT 'Nilai nominal dalam Rupiah tanpa titik',
  `purchase_price` BIGINT UNSIGNED NOT NULL COMMENT 'Harga beli distributor (modal) dalam Rupiah',
  `stock_status` ENUM('Tersedia', 'Nonaktif') NOT NULL DEFAULT 'Tersedia',
  `updated_date` DATE NOT NULL COMMENT 'Tanggal pembaruan terakhir katalog',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_pulsa_provider` (`provider_name`),
  KEY `idx_pulsa_stock_status` (`stock_status`),
  UNIQUE KEY `uq_pulsa_provider_nominal` (`provider_name`, `nominal_amount`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Master katalog produk pulsa distributor';

-- ============================================================================
-- 4. TABEL: destination_numbers (Master Data Nomor Tujuan)
-- ============================================================================
-- Konversi dari `initialNumbers` di src/data/dummyData.js
-- Mapping ke frontend:
--   id            -> id
--   customer_name -> name
--   phone_number  -> phone (UNIQUE untuk cegah duplikasi sesuai PRD)
--   provider_name -> provider
--   category_tag  -> tag ('Perusahaan' | 'Retail')
CREATE TABLE IF NOT EXISTS `destination_numbers` (
  `id` VARCHAR(20) NOT NULL COMMENT 'Format: NTJ-XXX',
  `customer_name` VARCHAR(120) NOT NULL,
  `phone_number` VARCHAR(20) NOT NULL COMMENT 'Format 08xxxxxxxxxx (10-14 digit)',
  `provider_name` ENUM('Telkomsel', 'XL', 'Indosat', 'Tri', 'Smartfren') NOT NULL,
  `category_tag` ENUM('Perusahaan', 'Retail') NOT NULL DEFAULT 'Retail',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_destination_phone` (`phone_number`),
  KEY `idx_destination_provider` (`provider_name`),
  KEY `idx_destination_category` (`category_tag`),
  KEY `idx_destination_customer` (`customer_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Master nomor tujuan pelanggan dan mitra perusahaan';

-- ============================================================================
-- 5. TABEL: transactions (Transaksi Pulsa)
-- ============================================================================
-- Konversi dari `initialTransactions` di src/data/dummyData.js & payload TransaksiPage.jsx
-- Menyimpan FK ke master data (ON DELETE SET NULL) serta kolom snapshot agar
-- riwayat audit tetap utuh walau master produk/nomor diedit atau dihapus.
-- Mapping ke frontend:
--   id                     -> id
--   transaction_at         -> date (format tampilan id-ID)
--   transaction_date       -> dateIso ('YYYY-MM-DD')
--   customer_name_snapshot -> customer
--   phone_masked           -> phone (masking 0812••••8821)
--   product_label_snapshot -> product (contoh: 'Telkomsel 50.000')
--   qty                    -> qty
--   total_amount           -> amount (nominal * qty)
--   total_cost_price       -> costPrice (harga beli * qty)
--   total_margin           -> margin (total_amount - total_cost_price)
--   trx_status             -> status ('Menunggu' | 'Berhasil' | 'Gagal')
--   operator_name_snapshot -> operator
--   transaction_note       -> note
--   rejection_reason       -> rejectionReason
CREATE TABLE IF NOT EXISTS `transactions` (
  `id` VARCHAR(25) NOT NULL COMMENT 'Format: TRX-YYMMDD-XXXX',
  `idempotency_key` VARCHAR(100) NULL DEFAULT NULL COMMENT 'Cegah duplikasi submit transaksi (PRD Bagian 7)',
  `product_id` VARCHAR(20) NULL DEFAULT NULL,
  `destination_number_id` VARCHAR(20) NULL DEFAULT NULL,
  `operator_user_id` VARCHAR(20) NULL DEFAULT NULL,
  `transaction_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `transaction_date` DATE NOT NULL COMMENT 'Untuk filter rentang tanggal (dateIso)',
  `customer_name_snapshot` VARCHAR(120) NOT NULL,
  `phone_raw_snapshot` VARCHAR(20) NOT NULL COMMENT 'Nomor asli saat transaksi dibuat',
  `phone_masked` VARCHAR(25) NOT NULL COMMENT 'Nomor tersamarkan untuk tabel/riwayat',
  `product_label_snapshot` VARCHAR(80) NOT NULL COMMENT 'Contoh: Telkomsel 50.000',
  `unit_nominal` BIGINT UNSIGNED NOT NULL,
  `unit_cost_price` BIGINT UNSIGNED NOT NULL,
  `qty` TINYINT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Rentang valid: 1..20',
  `total_amount` BIGINT UNSIGNED NOT NULL COMMENT 'unit_nominal * qty',
  `total_cost_price` BIGINT UNSIGNED NOT NULL COMMENT 'unit_cost_price * qty',
  `total_margin` BIGINT NOT NULL COMMENT 'total_amount - total_cost_price',
  `trx_status` ENUM('Menunggu', 'Berhasil', 'Gagal') NOT NULL DEFAULT 'Menunggu',
  `operator_name_snapshot` VARCHAR(100) NOT NULL,
  `transaction_note` VARCHAR(255) NULL DEFAULT NULL,
  `rejection_reason` VARCHAR(255) NULL DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_transactions_idempotency_key` (`idempotency_key`),
  KEY `idx_transactions_status` (`trx_status`),
  KEY `idx_transactions_date` (`transaction_date`),
  KEY `idx_transactions_at` (`transaction_at`),
  KEY `idx_transactions_product_id` (`product_id`),
  KEY `idx_transactions_destination_id` (`destination_number_id`),
  KEY `idx_transactions_operator_id` (`operator_user_id`),
  CONSTRAINT `fk_trx_product`
    FOREIGN KEY (`product_id`) REFERENCES `pulsa_products` (`id`)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT `fk_trx_destination`
    FOREIGN KEY (`destination_number_id`) REFERENCES `destination_numbers` (`id`)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT `fk_trx_operator_user`
    FOREIGN KEY (`operator_user_id`) REFERENCES `users` (`id`)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT `chk_transactions_qty` CHECK (`qty` BETWEEN 1 AND 20)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Catatan transaksi pulsa dengan snapshot nominal, modal, margin, dan status';

-- ============================================================================
-- 6. TABEL: validation_logs (Audit Trail Validasi Transaksi)
-- ============================================================================
-- Konversi dari `initialValidationLogs` di src/data/dummyData.js
-- Mapping ke frontend:
--   id              -> id
--   transaction_id  -> transaksi_id
--   validator_label -> validator_id (contoh: 'Nadia (Operator)')
--   status_before   -> status_sebelum
--   status_after    -> status_sesudah
--   validation_note -> catatan
--   validated_at    -> validated_at
CREATE TABLE IF NOT EXISTS `validation_logs` (
  `id` VARCHAR(20) NOT NULL COMMENT 'Format: LOG-XXX',
  `transaction_id` VARCHAR(25) NOT NULL,
  `validator_user_id` VARCHAR(20) NULL DEFAULT NULL,
  `validator_label` VARCHAR(120) NOT NULL COMMENT 'Snapshot tampilan: Nama (Role)',
  `status_before` ENUM('Menunggu', 'Berhasil', 'Gagal') NOT NULL,
  `status_after` ENUM('Menunggu', 'Berhasil', 'Gagal') NOT NULL,
  `validation_note` VARCHAR(255) NULL DEFAULT NULL,
  `validated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_validation_logs_trx` (`transaction_id`),
  KEY `idx_validation_logs_validator` (`validator_user_id`),
  KEY `idx_validation_logs_validated_at` (`validated_at`),
  CONSTRAINT `fk_log_transaction`
    FOREIGN KEY (`transaction_id`) REFERENCES `transactions` (`id`)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT `fk_log_validator_user`
    FOREIGN KEY (`validator_user_id`) REFERENCES `users` (`id`)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Audit trail persetujuan dan penolakan transaksi oleh operator/admin';

-- ============================================================================
-- 7. SEED DATA DUMMY (Idempoten dengan ON DUPLICATE KEY UPDATE)
-- ============================================================================

-- 7.1 Seed: users
-- PENTING: `password_hash` di bawah adalah placeholder DEMO dan TIDAK menyimpan
-- credential produksi. Saat Phase 1/2 dijalankan, script `src/scripts/seedUsers.js`
-- wajib meng-hash kata sandi demo menggunakan `bcryptjs` sebelum login diuji:
--   - admin@arus.id          -> akun demo Admin  (frontend: admin123)
--   - operator@arus.id       -> akun demo Nadia  (frontend: operator123)
--   - rizky.operator@arus.id -> akun dummy referensi operator Rizky pada dummyData.js
INSERT INTO `users`
  (`id`, `full_name`, `email`, `password_hash`, `user_role`, `account_status`, `last_login_at`)
VALUES
  ('USR-001', 'Admin Demo', 'admin@arus.id', '$2b$10$REPLACE_WITH_BCRYPT_HASH_FROM_SEED_SCRIPT_USR001', 'Admin', 'Aktif', '2026-11-02 08:30:00'),
  ('USR-002', 'Nadia', 'operator@arus.id', '$2b$10$REPLACE_WITH_BCRYPT_HASH_FROM_SEED_SCRIPT_USR002', 'Operator', 'Aktif', '2026-11-02 09:00:00'),
  ('USR-003', 'Rizky', 'rizky.operator@arus.id', '$2b$10$REPLACE_WITH_BCRYPT_HASH_FROM_SEED_SCRIPT_USR003', 'Operator', 'Aktif', '2026-11-02 08:50:00')
ON DUPLICATE KEY UPDATE
  `full_name` = VALUES(`full_name`),
  `user_role` = VALUES(`user_role`),
  `account_status` = VALUES(`account_status`);

-- 7.2 Seed: app_configs
INSERT INTO `app_configs`
  (`config_key`, `config_value`, `value_type`, `description`, `is_public`)
VALUES
  ('app_name', 'Arus Digital Distributor', 'string', 'Nama aplikasi operasional internal', 1),
  ('currency_code', 'IDR', 'string', 'Mata uang tunggal MVP sesuai PRD', 1),
  ('min_transaction_qty', '1', 'number', 'Jumlah minimal transaksi per pemesanan', 1),
  ('max_transaction_qty', '20', 'number', 'Jumlah maksimal transaksi per pemesanan', 1),
  ('admin_service_fee', '0', 'number', 'Biaya layanan admin per transaksi (Rupiah)', 1),
  ('default_transaction_status', 'Menunggu', 'string', 'Status awal transaksi baru sebelum validasi', 1),
  ('phone_validation_regex', '^08[0-9]{8,12}$', 'string', 'Regex validasi nomor tujuan (10-14 digit awalan 08)', 1),
  ('validation_mode', 'manual', 'string', 'Mode validasi MVP (manual oleh operator/admin)', 0)
ON DUPLICATE KEY UPDATE
  `config_value` = VALUES(`config_value`),
  `description` = VALUES(`description`),
  `is_public` = VALUES(`is_public`);

-- 7.3 Seed: pulsa_products (5 baris dari initialProducts)
INSERT INTO `pulsa_products`
  (`id`, `provider_name`, `nominal_label`, `nominal_amount`, `purchase_price`, `stock_status`, `updated_date`)
VALUES
  ('PLS-001', 'Telkomsel', 'Rp50.000', 50000, 48500, 'Tersedia', '2026-11-02'),
  ('PLS-002', 'Telkomsel', 'Rp20.000', 20000, 19500, 'Tersedia', '2026-11-02'),
  ('PLS-003', 'XL',        'Rp25.000', 25000, 24200, 'Tersedia', '2026-11-01'),
  ('PLS-004', 'Indosat',   'Rp100.000', 100000, 97800, 'Tersedia', '2026-11-01'),
  ('PLS-005', 'Tri',       'Rp50.000', 50000, 48700, 'Nonaktif', '2026-10-30')
ON DUPLICATE KEY UPDATE
  `provider_name` = VALUES(`provider_name`),
  `nominal_label` = VALUES(`nominal_label`),
  `nominal_amount` = VALUES(`nominal_amount`),
  `purchase_price` = VALUES(`purchase_price`),
  `stock_status` = VALUES(`stock_status`),
  `updated_date` = VALUES(`updated_date`);

-- 7.4 Seed: destination_numbers (4 baris dari initialNumbers)
INSERT INTO `destination_numbers`
  (`id`, `customer_name`, `phone_number`, `provider_name`, `category_tag`)
VALUES
  ('NTJ-001', 'PT Sinar Abadi',     '081234568821', 'Telkomsel', 'Perusahaan'),
  ('NTJ-002', 'CV Maju Jaya',       '085712341204', 'XL',        'Perusahaan'),
  ('NTJ-003', 'Toko Berkah',        '082134564432', 'Indosat',   'Retail'),
  ('NTJ-004', 'Koperasi Sejahtera', '089512340091', 'Tri',       'Retail')
ON DUPLICATE KEY UPDATE
  `customer_name` = VALUES(`customer_name`),
  `phone_number` = VALUES(`phone_number`),
  `provider_name` = VALUES(`provider_name`),
  `category_tag` = VALUES(`category_tag`);

-- 7.5 Seed: transactions (5 baris dari initialTransactions)
INSERT INTO `transactions`
  (`id`, `idempotency_key`, `product_id`, `destination_number_id`, `operator_user_id`,
   `transaction_at`, `transaction_date`, `customer_name_snapshot`, `phone_raw_snapshot`,
   `phone_masked`, `product_label_snapshot`, `unit_nominal`, `unit_cost_price`,
   `qty`, `total_amount`, `total_cost_price`, `total_margin`, `trx_status`,
   `operator_name_snapshot`, `transaction_note`, `rejection_reason`)
VALUES
  ('TRX-261102-0081', 'seed-trx-261102-0081', 'PLS-001', 'NTJ-001', 'USR-002',
   '2026-11-02 09:42:00', '2026-11-02', 'PT Sinar Abadi', '081234568821',
   '0812••••8821', 'Telkomsel 50.000', 50000, 48500,
   1, 50000, 48500, 1500, 'Berhasil',
   'Nadia', NULL, NULL),
  ('TRX-261102-0080', 'seed-trx-261102-0080', 'PLS-003', 'NTJ-002', 'USR-003',
   '2026-11-02 09:28:00', '2026-11-02', 'CV Maju Jaya', '085712341204',
   '0857••••1204', 'XL 25.000', 25000, 24200,
   1, 25000, 24200, 800, 'Menunggu',
   'Rizky', NULL, NULL),
  ('TRX-261102-0079', 'seed-trx-261102-0079', 'PLS-004', 'NTJ-003', 'USR-002',
   '2026-11-02 09:14:00', '2026-11-02', 'Toko Berkah', '082134564432',
   '0821••••4432', 'Indosat 100.000', 100000, 97800,
   1, 100000, 97800, 2200, 'Berhasil',
   'Nadia', NULL, NULL),
  ('TRX-261102-0078', 'seed-trx-261102-0078', 'PLS-002', 'NTJ-001', 'USR-003',
   '2026-11-02 08:56:00', '2026-11-02', 'PT Sinar Abadi', '081234568821',
   '0812••••8821', 'Telkomsel 20.000', 20000, 19500,
   1, 20000, 19500, 500, 'Gagal',
   'Rizky', NULL, 'Nomor tujuan berada dalam masa tenggang operator.'),
  ('TRX-261101-0077', 'seed-trx-261101-0077', 'PLS-005', 'NTJ-004', 'USR-002',
   '2026-11-01 16:20:00', '2026-11-01', 'Koperasi Sejahtera', '089512340091',
   '0895••••0091', 'Tri 50.000', 50000, 48700,
   1, 50000, 48700, 1300, 'Berhasil',
   'Nadia', NULL, NULL)
ON DUPLICATE KEY UPDATE
  `trx_status` = VALUES(`trx_status`),
  `rejection_reason` = VALUES(`rejection_reason`),
  `operator_name_snapshot` = VALUES(`operator_name_snapshot`);

-- 7.6 Seed: validation_logs (3 baris dari initialValidationLogs)
INSERT INTO `validation_logs`
  (`id`, `transaction_id`, `validator_user_id`, `validator_label`,
   `status_before`, `status_after`, `validation_note`, `validated_at`)
VALUES
  ('LOG-001', 'TRX-261102-0081', 'USR-002', 'Nadia (Operator)',
   'Menunggu', 'Berhasil', 'Transaksi pulsa telah diverifikasi dan disetujui.', '2026-11-02 09:43:00'),
  ('LOG-002', 'TRX-261102-0078', 'USR-003', 'Rizky (Operator)',
   'Menunggu', 'Gagal', 'Nomor tujuan berada dalam masa tenggang operator.', '2026-11-02 08:58:00'),
  ('LOG-003', 'TRX-261101-0077', 'USR-002', 'Nadia (Operator)',
   'Menunggu', 'Berhasil', 'Verifikasi saldo dan nomor pelanggan valid.', '2026-11-01 16:22:00')
ON DUPLICATE KEY UPDATE
  `status_after` = VALUES(`status_after`),
  `validation_note` = VALUES(`validation_note`),
  `validated_at` = VALUES(`validated_at`);

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- VERIFIKASI RINGKAS (Opsional dijalankan manual setelah import)
-- ============================================================================
-- SELECT 'users' AS table_name, COUNT(*) AS total_rows FROM users
-- UNION ALL SELECT 'app_configs', COUNT(*) FROM app_configs
-- UNION ALL SELECT 'pulsa_products', COUNT(*) FROM pulsa_products
-- UNION ALL SELECT 'destination_numbers', COUNT(*) FROM destination_numbers
-- UNION ALL SELECT 'transactions', COUNT(*) FROM transactions
-- UNION ALL SELECT 'validation_logs', COUNT(*) FROM validation_logs;
-- Ekspektasi: users=3, app_configs=8, pulsa_products=5, destination_numbers=4,
--             transactions=5, validation_logs=3.
