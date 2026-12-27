# API Specification — Arus Digital Distributor

> Versi 1.0 · Prefix Base URL: `/api/v1` · Status: Baseline SOT (Menunggu Approval Phase 0)  
> Konsistensi Data: Mengacu 100% ke `sot_backend/database/demoData.sql` dan `src/data/dummyData.js`

---

## 1. Informasi Umum

- **Base URL (Local Development):** `http://localhost:4000/api/v1`
- **Format Body:** `application/json; charset=utf-8` (kecuali `GET /transactions/export` → `text/csv; charset=utf-8`)
- **Zona Waktu:** `Asia/Jakarta` (`+07:00`)
- **Autentikasi:** `Authorization: Bearer <jwt_access_token>` (wajib pada seluruh endpoint kecuali `/health` dan `/auth/login`)
- **Header Opsional:**
  - `X-Request-Id`: ID korelasi request (server membuat UUID otomatis bila tidak dikirim)
  - `Idempotency-Key`: Kunci unik untuk mencegah duplikasi pada `POST /transactions`

---

## 2. Standard Response Envelope

Seluruh endpoint JSON wajib mengembalikan struktur seragam:

### 2.1 Respons Sukses
```json
{
  "success": true,
  "message": "Data berhasil dimuat.",
  "data": {},
  "meta": null
}
```

Untuk endpoint daftar (*list*) dengan pagination, `meta.pagination` disertakan:
```json
{
  "success": true,
  "message": "Daftar produk pulsa berhasil dimuat.",
  "data": [],
  "meta": {
    "pagination": {
      "page": 1,
      "limit": 10,
      "totalItems": 5,
      "totalPages": 1
    }
  }
}
```

### 2.2 Respons Error
```json
{
  "success": false,
  "message": "Validasi input gagal.",
  "data": null,
  "meta": {
    "errorCode": "VALIDATION_ERROR",
    "errors": [
      {
        "field": "phone",
        "message": "Nomor tujuan harus berawalan 08 dan terdiri dari 10-14 digit angka."
      }
    ],
    "requestId": "9f6b1c82-3b7e-4d15-9b92-1234567890ab"
  }
}
```

---

## 3. HTTP Status Codes

| Status | Arti | Penggunaan |
|---|---|---|
| `200 OK` | Sukses | Read (`GET`), Update (`PUT`), Logout, Health OK, atau Idempotent Replay |
| `201 Created` | Resource dibuat | Create (`POST`) produk, nomor tujuan, transaksi baru |
| `400 Bad Request` | Request tidak valid | Format JSON rusak, parameter query tidak valid |
| `401 Unauthorized` | Belum terautentikasi | Login gagal, token hilang/tidak valid/kedaluwarsa, akun `Nonaktif` |
| `403 Forbidden` | Tidak punya akses | Role `Operator` mengakses mutasi master data |
| `404 Not Found` | Tidak ditemukan | Route tidak tersedia atau ID resource tidak ada |
| `409 Conflict` | Konflik state/data | Nomor HP duplikat, produk `(provider, nominal)` duplikat, transaksi sudah divalidasi |
| `422 Unprocessable Entity` | Validasi bisnis gagal | Input gagal schema zod, produk `Nonaktif` dipilih pada transaksi, qty di luar 1–20 |
| `429 Too Many Requests` | Rate limit terlampaui | Terlalu banyak percobaan login |
| `500 Internal Server Error` | Error tak terduga | Kegagalan internal server (stack trace disembunyikan di production) |
| `503 Service Unavailable` | Layanan tidak siap | Koneksi pool MySQL gagal pada `/health` |

---

## 4. Ringkasan Endpoint

| Method | Endpoint | Auth | Role | Deskripsi |
|---|---|---|---|---|
| `GET` | `/health` | Tidak | Publik | Status server & database MySQL |
| `POST` | `/auth/login` | Tidak | Publik | Login dan terima JWT |
| `POST` | `/auth/logout` | Ya | Admin, Operator | Konfirmasi logout klien |
| `GET` | `/auth/me` | Ya | Admin, Operator | Profil pengguna aktif |
| `GET` | `/configs` | Ya | Admin, Operator | Parameter operasional publik |
| `GET` | `/dashboard/summary` | Ya | Admin, Operator | Statistik KPI, persentase, 4 transaksi terbaru |
| `GET` | `/products` | Ya | Admin, Operator | Daftar master produk pulsa |
| `GET` | `/products/:id` | Ya | Admin, Operator | Detail satu produk pulsa |
| `POST` | `/products` | Ya | **Admin** | Tambah produk pulsa |
| `PUT` | `/products/:id` | Ya | **Admin** | Perbarui produk pulsa |
| `DELETE` | `/products/:id` | Ya | **Admin** | Hapus produk pulsa |
| `GET` | `/destination-numbers` | Ya | Admin, Operator | Daftar master nomor tujuan |
| `GET` | `/destination-numbers/:id` | Ya | Admin, Operator | Detail satu nomor tujuan |
| `POST` | `/destination-numbers` | Ya | **Admin** | Tambah nomor tujuan |
| `PUT` | `/destination-numbers/:id` | Ya | **Admin** | Perbarui nomor tujuan |
| `DELETE` | `/destination-numbers/:id` | Ya | **Admin** | Hapus nomor tujuan |
| `GET` | `/transactions` | Ya | Admin, Operator | Riwayat transaksi (search, status, tanggal, page) |
| `GET` | `/transactions/export` | Ya | Admin, Operator | Export riwayat transaksi ke CSV |
| `GET` | `/transactions/:id` | Ya | Admin, Operator | Detail transaksi + log validasi terkait |
| `POST` | `/transactions` | Ya | Admin, Operator | Buat transaksi baru (`Menunggu`) |
| `GET` | `/validations/queue` | Ya | Admin, Operator | Antrean transaksi berstatus `Menunggu` |
| `POST` | `/validations/:transactionId/approve` | Ya | Admin, Operator | Setujui transaksi (`Berhasil`) + audit log |
| `POST` | `/validations/:transactionId/reject` | Ya | Admin, Operator | Tolak transaksi (`Gagal`) + audit log |
| `GET` | `/validation-logs` | Ya | Admin, Operator | Daftar audit trail validasi |

---

## 5. Spesifikasi Detail Endpoint

### 5.1 Health Check

#### `GET /health`
**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Layanan backend berjalan normal.",
  "data": {
    "service": "arus-digital-backend",
    "status": "ok",
    "database": "connected",
    "uptimeSeconds": 142,
    "timestamp": "2026-12-27T16:50:00+07:00"
  },
  "meta": null
}
```

**Response `503 Service Unavailable` (jika MySQL gagal):**
```json
{
  "success": false,
  "message": "Koneksi database MySQL tidak tersedia.",
  "data": {
    "service": "arus-digital-backend",
    "status": "degraded",
    "database": "disconnected"
  },
  "meta": {
    "errorCode": "DB_UNAVAILABLE",
    "errors": [],
    "requestId": "req-health-001"
  }
}
```

---

### 5.2 Authentication

#### `POST /auth/login`
**Request Body:**
```json
{
  "email": "operator@arus.id",
  "password": "operator123"
}
```
> Nilai contoh di atas merujuk pada akun demo `LoginPage.jsx` (`admin@arus.id` / `operator@arus.id`), **bukan** kredensial produksi.

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Login berhasil.",
  "data": {
    "token": "<jwt_access_token>",
    "tokenType": "Bearer",
    "expiresIn": "8h",
    "user": {
      "id": "USR-002",
      "name": "Nadia",
      "email": "operator@arus.id",
      "role": "Operator",
      "status": "Aktif"
    }
  },
  "meta": null
}
```

**Response `401 Unauthorized`:**
```json
{
  "success": false,
  "message": "Email atau kata sandi tidak valid.",
  "data": null,
  "meta": {
    "errorCode": "INVALID_CREDENTIALS",
    "errors": [],
    "requestId": "req-auth-001"
  }
}
```

#### `GET /auth/me`
**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Profil pengguna berhasil dimuat.",
  "data": {
    "id": "USR-001",
    "name": "Admin Demo",
    "email": "admin@arus.id",
    "role": "Admin",
    "status": "Aktif"
  },
  "meta": null
}
```

#### `POST /auth/logout`
**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Logout berhasil. Silakan hapus token di sisi klien.",
  "data": null,
  "meta": null
}
```

---

### 5.3 App Configurations

#### `GET /configs`
Mengembalikan konfigurasi publik (`is_public = 1`) dari `app_configs`.

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Konfigurasi aplikasi berhasil dimuat.",
  "data": {
    "app_name": "Arus Digital Distributor",
    "currency_code": "IDR",
    "min_transaction_qty": 1,
    "max_transaction_qty": 20,
    "admin_service_fee": 0,
    "default_transaction_status": "Menunggu",
    "phone_validation_regex": "^08[0-9]{8,12}$"
  },
  "meta": null
}
```

---

### 5.4 Dashboard Summary

#### `GET /dashboard/summary`
Angka contoh berikut sesuai tepat dengan 5 transaksi seed di `demoData.sql`.

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Ringkasan dashboard berhasil dimuat.",
  "data": {
    "metrics": {
      "totalCount": 5,
      "successCount": 3,
      "pendingCount": 1,
      "failedCount": 1,
      "totalVolume": 245000,
      "successPct": 60.0,
      "pendingPct": 20.0,
      "failedPct": 20.0
    },
    "latestTransactions": [
      {
        "id": "TRX-261102-0081",
        "date": "02 Nov 2026, 09:42",
        "dateIso": "2026-11-02",
        "customer": "PT Sinar Abadi",
        "phone": "0812••••8821",
        "product": "Telkomsel 50.000",
        "amount": 50000,
        "status": "Berhasil",
        "operator": "Nadia"
      },
      {
        "id": "TRX-261102-0080",
        "date": "02 Nov 2026, 09:28",
        "dateIso": "2026-11-02",
        "customer": "CV Maju Jaya",
        "phone": "0857••••1204",
        "product": "XL 25.000",
        "amount": 25000,
        "status": "Menunggu",
        "operator": "Rizky"
      },
      {
        "id": "TRX-261102-0079",
        "date": "02 Nov 2026, 09:14",
        "dateIso": "2026-11-02",
        "customer": "Toko Berkah",
        "phone": "0821••••4432",
        "product": "Indosat 100.000",
        "amount": 100000,
        "status": "Berhasil",
        "operator": "Nadia"
      },
      {
        "id": "TRX-261102-0078",
        "date": "02 Nov 2026, 08:56",
        "dateIso": "2026-11-02",
        "customer": "PT Sinar Abadi",
        "phone": "0812••••8821",
        "product": "Telkomsel 20.000",
        "amount": 20000,
        "status": "Gagal",
        "operator": "Rizky"
      }
    ]
  },
  "meta": null
}
```

---

### 5.5 Master Data Pulsa (`/products`)

#### `GET /products`
**Query Parameters (opsional):**
- `search` — cari `id`, `provider_name`, `nominal_label`
- `provider` — `Telkomsel` | `XL` | `Indosat` | `Tri` | `Smartfren`
- `stock` — `Tersedia` | `Nonaktif`
- `page` (default `1`), `limit` (default `10`, max `100`)

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Daftar produk pulsa berhasil dimuat.",
  "data": [
    {
      "id": "PLS-001",
      "provider": "Telkomsel",
      "nominal": "Rp50.000",
      "nominalAmount": 50000,
      "price": 48500,
      "stock": "Tersedia",
      "updated": "02 Nov 2026",
      "updatedDate": "2026-11-02"
    },
    {
      "id": "PLS-005",
      "provider": "Tri",
      "nominal": "Rp50.000",
      "nominalAmount": 50000,
      "price": 48700,
      "stock": "Nonaktif",
      "updated": "30 Okt 2026",
      "updatedDate": "2026-10-30"
    }
  ],
  "meta": {
    "pagination": {
      "page": 1,
      "limit": 10,
      "totalItems": 5,
      "totalPages": 1
    }
  }
}
```

#### `GET /products/:id`
Mengembalikan satu objek produk (`200 OK`) atau `404 Not Found`.

#### `POST /products` *(Admin only)*
**Request Body:**
```json
{
  "provider": "Smartfren",
  "nominalAmount": 50000,
  "price": 48900,
  "stock": "Tersedia"
}
```

**Response `201 Created`:**
```json
{
  "success": true,
  "message": "Produk pulsa berhasil ditambahkan.",
  "data": {
    "id": "PLS-006",
    "provider": "Smartfren",
    "nominal": "Rp50.000",
    "nominalAmount": 50000,
    "price": 48900,
    "stock": "Tersedia",
    "updated": "27 Des 2026",
    "updatedDate": "2026-12-27"
  },
  "meta": null
}
```

#### `PUT /products/:id` *(Admin only)*
**Request Body:** sama dengan `POST /products`. Mengembalikan `200 OK`, `404 Not Found`, atau `409 Conflict`.

#### `DELETE /products/:id` *(Admin only)*
**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Produk pulsa PLS-006 berhasil dihapus.",
  "data": { "id": "PLS-006" },
  "meta": null
}
```

---

### 5.6 Master Data Nomor Tujuan (`/destination-numbers`)

#### `GET /destination-numbers`
**Query Parameters (opsional):**
- `search` — cari `id`, `customer_name`, `phone_number`, `provider_name`
- `category` — `Perusahaan` | `Retail`
- `provider` — `Telkomsel` | `XL` | `Indosat` | `Tri` | `Smartfren`
- `page` (default `1`), `limit` (default `10`, max `100`)

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Daftar nomor tujuan berhasil dimuat.",
  "data": [
    {
      "id": "NTJ-001",
      "name": "PT Sinar Abadi",
      "phone": "081234568821",
      "provider": "Telkomsel",
      "tag": "Perusahaan"
    },
    {
      "id": "NTJ-003",
      "name": "Toko Berkah",
      "phone": "082134564432",
      "provider": "Indosat",
      "tag": "Retail"
    }
  ],
  "meta": {
    "pagination": {
      "page": 1,
      "limit": 10,
      "totalItems": 4,
      "totalPages": 1
    }
  }
}
```

#### `GET /destination-numbers/:id`
Mengembalikan satu objek nomor tujuan (`200 OK`) atau `404 Not Found`.

#### `POST /destination-numbers` *(Admin only)*
`provider` opsional: jika dikosongkan, server mendeteksi otomatis dari 4 digit prefix nomor.

**Request Body:**
```json
{
  "name": "PT Harapan Baru",
  "phone": "081398765432",
  "provider": "Telkomsel",
  "tag": "Perusahaan"
}
```

**Response `201 Created`:**
```json
{
  "success": true,
  "message": "Nomor tujuan berhasil ditambahkan.",
  "data": {
    "id": "NTJ-005",
    "name": "PT Harapan Baru",
    "phone": "081398765432",
    "provider": "Telkomsel",
    "tag": "Perusahaan"
  },
  "meta": null
}
```

**Response `409 Conflict` (nomor sudah terdaftar):**
```json
{
  "success": false,
  "message": "Nomor ini sudah terdaftar atas nama PT Sinar Abadi.",
  "data": null,
  "meta": {
    "errorCode": "DUPLICATE_PHONE",
    "errors": [
      { "field": "phone", "message": "Nomor tujuan harus unik." }
    ],
    "requestId": "req-ntj-dup"
  }
}
```

#### `PUT /destination-numbers/:id` *(Admin only)*
**Request Body:** sama dengan `POST /destination-numbers`.

#### `DELETE /destination-numbers/:id` *(Admin only)*
**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Nomor tujuan NTJ-005 berhasil dihapus.",
  "data": { "id": "NTJ-005" },
  "meta": null
}
```

---

### 5.7 Transaksi & Riwayat (`/transactions`)

#### `POST /transactions`
**Headers Opsional:** `Idempotency-Key: trx-req-20261227-001`  
**Request Body:**
```json
{
  "destinationNumberId": "NTJ-001",
  "productId": "PLS-001",
  "qty": 2,
  "note": "Pembelian voucher bulanan cabang.",
  "idempotencyKey": "trx-req-20261227-001"
}
```
> Nilai nominal, modal, margin, nama operator, status awal (`Menunggu`), dan nomor tersamarkan **selalu dihitung server-side**.

**Response `201 Created`:**
```json
{
  "success": true,
  "message": "Transaksi berhasil dibuat dan masuk antrean validasi.",
  "data": {
    "id": "TRX-261227-4812",
    "date": "27 Des 2026, 16:50",
    "dateIso": "2026-12-27",
    "customer": "PT Sinar Abadi",
    "phone": "0812••••8821",
    "product": "Telkomsel 50.000",
    "productId": "PLS-001",
    "destinationNumberId": "NTJ-001",
    "qty": 2,
    "amount": 100000,
    "costPrice": 97000,
    "margin": 3000,
    "status": "Menunggu",
    "operator": "Nadia",
    "note": "Pembelian voucher bulanan cabang.",
    "rejectionReason": null
  },
  "meta": {
    "idempotentReplay": false
  }
}
```
> Jika `Idempotency-Key` yang sama dikirim ulang, server mengembalikan `200 OK` dengan data transaksi eksisting dan `meta.idempotentReplay: true`.

**Response `422 Unprocessable Entity` (produk `Nonaktif`, contoh `PLS-005`):**
```json
{
  "success": false,
  "message": "Produk yang dipilih sedang berstatus Nonaktif dan tidak dapat ditransaksikan.",
  "data": null,
  "meta": {
    "errorCode": "PRODUCT_INACTIVE",
    "errors": [
      { "field": "productId", "message": "Produk PLS-005 berstatus Nonaktif." }
    ],
    "requestId": "req-trx-422"
  }
}
```

#### `GET /transactions`
**Query Parameters (opsional):**
- `search` — cari ID, pelanggan, nomor, produk, operator
- `status` — `Berhasil` | `Menunggu` | `Gagal`
- `startDate` — format `YYYY-MM-DD`
- `endDate` — format `YYYY-MM-DD`
- `page` (default `1`), `limit` (default `10`, max `100`)

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Riwayat transaksi berhasil dimuat.",
  "data": [
    {
      "id": "TRX-261102-0081",
      "date": "02 Nov 2026, 09:42",
      "dateIso": "2026-11-02",
      "customer": "PT Sinar Abadi",
      "phone": "0812••••8821",
      "product": "Telkomsel 50.000",
      "productId": "PLS-001",
      "destinationNumberId": "NTJ-001",
      "qty": 1,
      "amount": 50000,
      "costPrice": 48500,
      "margin": 1500,
      "status": "Berhasil",
      "operator": "Nadia",
      "note": null,
      "rejectionReason": null
    }
  ],
  "meta": {
    "pagination": {
      "page": 1,
      "limit": 10,
      "totalItems": 5,
      "totalPages": 1
    }
  }
}
```

#### `GET /transactions/:id`
Mengembalikan detail transaksi beserta `validationLog` terbaru yang terkait (atau `null` bila belum divalidasi).

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Detail transaksi berhasil dimuat.",
  "data": {
    "id": "TRX-261102-0081",
    "date": "02 Nov 2026, 09:42",
    "dateIso": "2026-11-02",
    "customer": "PT Sinar Abadi",
    "phone": "0812••••8821",
    "product": "Telkomsel 50.000",
    "productId": "PLS-001",
    "destinationNumberId": "NTJ-001",
    "qty": 1,
    "amount": 50000,
    "costPrice": 48500,
    "margin": 1500,
    "status": "Berhasil",
    "operator": "Nadia",
    "note": null,
    "rejectionReason": null,
    "validationLog": {
      "id": "LOG-001",
      "transaksi_id": "TRX-261102-0081",
      "validator_id": "Nadia (Operator)",
      "status_sebelum": "Menunggu",
      "status_sesudah": "Berhasil",
      "catatan": "Transaksi pulsa telah diverifikasi dan disetujui.",
      "validated_at": "02 Nov 2026, 09:43"
    }
  },
  "meta": null
}
```

#### `GET /transactions/export`
Menerima query filter yang sama dengan `GET /transactions` (`search`, `status`, `startDate`, `endDate`).

**Response `200 OK`:**
- Header `Content-Type: text/csv; charset=utf-8`
- Header `Content-Disposition: attachment; filename="riwayat-transaksi-2026-12-27.csv"`
- Body contoh:
```csv
ID Transaksi,Tanggal,Pelanggan,Nomor Tujuan,Produk,Qty,Nominal,Harga Modal,Margin,Status,Operator,Catatan,Alasan Penolakan
TRX-261102-0081,2026-11-02 09:42:00,PT Sinar Abadi,0812••••8821,Telkomsel 50.000,1,50000,48500,1500,Berhasil,Nadia,,
```

---

### 5.8 Validasi & Audit Logs (`/validations`, `/validation-logs`)

#### `GET /validations/queue`
Menampilkan seluruh transaksi berstatus `Menunggu`. Mendukung `search`, `page`, dan `limit`.

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Antrean validasi berhasil dimuat.",
  "data": [
    {
      "id": "TRX-261102-0080",
      "date": "02 Nov 2026, 09:28",
      "dateIso": "2026-11-02",
      "customer": "CV Maju Jaya",
      "phone": "0857••••1204",
      "product": "XL 25.000",
      "qty": 1,
      "amount": 25000,
      "status": "Menunggu",
      "operator": "Rizky",
      "note": null
    }
  ],
  "meta": {
    "pagination": {
      "page": 1,
      "limit": 10,
      "totalItems": 1,
      "totalPages": 1
    }
  }
}
```

#### `POST /validations/:transactionId/approve`
**Request Body (opsional):**
```json
{
  "note": "Transaksi pulsa telah diverifikasi dan disetujui."
}
```

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Transaksi TRX-261102-0080 berhasil disetujui.",
  "data": {
    "transaction": {
      "id": "TRX-261102-0080",
      "status": "Berhasil",
      "rejectionReason": null
    },
    "validationLog": {
      "id": "LOG-004",
      "transaksi_id": "TRX-261102-0080",
      "validator_id": "Nadia (Operator)",
      "status_sebelum": "Menunggu",
      "status_sesudah": "Berhasil",
      "catatan": "Transaksi pulsa telah diverifikasi dan disetujui.",
      "validated_at": "27 Des 2026, 16:52"
    }
  },
  "meta": null
}
```

#### `POST /validations/:transactionId/reject`
**Request Body:**
```json
{
  "reason": "Nomor tujuan tidak aktif / masa tenggang",
  "note": "Sudah dikonfirmasi ulang ke pelanggan."
}
```

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Transaksi TRX-261102-0080 ditandai Gagal.",
  "data": {
    "transaction": {
      "id": "TRX-261102-0080",
      "status": "Gagal",
      "rejectionReason": "Nomor tujuan tidak aktif / masa tenggang — Sudah dikonfirmasi ulang ke pelanggan."
    },
    "validationLog": {
      "id": "LOG-004",
      "transaksi_id": "TRX-261102-0080",
      "validator_id": "Nadia (Operator)",
      "status_sebelum": "Menunggu",
      "status_sesudah": "Gagal",
      "catatan": "Nomor tujuan tidak aktif / masa tenggang — Sudah dikonfirmasi ulang ke pelanggan.",
      "validated_at": "27 Des 2026, 16:53"
    }
  },
  "meta": null
}
```

**Response `409 Conflict` (bila transaksi sudah bukan `Menunggu`):**
```json
{
  "success": false,
  "message": "Transaksi TRX-261102-0081 sudah berstatus Berhasil dan tidak dapat divalidasi ulang.",
  "data": null,
  "meta": {
    "errorCode": "INVALID_STATUS_TRANSITION",
    "errors": [],
    "requestId": "req-val-409"
  }
}
```

#### `GET /validation-logs`
**Query Parameters (opsional):** `transactionId`, `statusAfter` (`Berhasil` | `Gagal`), `page` (default `1`), `limit` (default `10`, max `100`).

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Log validasi berhasil dimuat.",
  "data": [
    {
      "id": "LOG-001",
      "transaksi_id": "TRX-261102-0081",
      "validator_id": "Nadia (Operator)",
      "status_sebelum": "Menunggu",
      "status_sesudah": "Berhasil",
      "catatan": "Transaksi pulsa telah diverifikasi dan disetujui.",
      "validated_at": "02 Nov 2026, 09:43"
    },
    {
      "id": "LOG-002",
      "transaksi_id": "TRX-261102-0078",
      "validator_id": "Rizky (Operator)",
      "status_sebelum": "Menunggu",
      "status_sesudah": "Gagal",
      "catatan": "Nomor tujuan berada dalam masa tenggang operator.",
      "validated_at": "02 Nov 2026, 08:58"
    },
    {
      "id": "LOG-003",
      "transaksi_id": "TRX-261101-0077",
      "validator_id": "Nadia (Operator)",
      "status_sebelum": "Menunggu",
      "status_sesudah": "Berhasil",
      "catatan": "Verifikasi saldo dan nomor pelanggan valid.",
      "validated_at": "01 Nov 2026, 16:22"
    }
  ],
  "meta": {
    "pagination": {
      "page": 1,
      "limit": 10,
      "totalItems": 3,
      "totalPages": 1
    }
  }
}
```
