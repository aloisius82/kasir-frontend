# Dokumentasi REST API

Dokumentasi ini mencatat endpoint yang dipanggil oleh frontend. Repository ini
tidak menyertakan implementasi backend, sehingga kontrak request ditulis dari
penggunaan di UI; bentuk respons dan aturan validasi yang tidak diperiksa
frontend perlu dikonfirmasi ke backend.

## Konvensi

- **Base URL:** endpoint di bawah ini adalah path relatif. Untuk hostname lokal,
  frontend memakai `VITE_API_URL` jika tersedia; jika tidak, frontend memakai
  origin halaman. Untuk hostname selain lokal, frontend memakai origin halaman.
- **Autentikasi:** request memakai autentikasi secara default. Client frontend
  menyertakan token sesi pada header `Authorization` jika tersedia. Login secara
  eksplisit tidak memakai autentikasi.
- **Format:** request mengirim `Content-Type: application/json`; parameter GET
  dikirim sebagai query string.
- `{id}` adalah ID resource.
- Respons sukses di bawah hanya dicantumkan bila frontend memeriksa bentuk atau
  statusnya. Status dan format lainnya mengikuti implementasi backend.

## Barang

| Method | Path | Keterangan |
|---|---|---|
| GET | `/barang` | Mengambil daftar barang. Frontend mengharapkan array pada `data`. |
| GET | `/barang/search` | Mencari dan memuat halaman barang. Query: `key`, `num`, `page`. Frontend membaca `data.data` (daftar) dan `data.total`. |
| GET | `/barang/{id}` | Mengambil satu barang untuk pengisian form. |
| POST | `/barang` | Membuat barang. |
| PUT | `/barang/{id}` | Memperbarui barang. |
| DELETE | `/barang/{id}` | Menghapus barang. Frontend menganggap status `200` sebagai berhasil. |

Body barang yang tampak pada form:

```json
{
  "nama": "Nama barang",
  "deskripsi": "",
  "hargaJual": 0,
  "hargaBeli": 0,
  "barcode": ""
}
```

### Stock opname

| Method | Path | Keterangan |
|---|---|---|
| GET | `/barang/stock-opname` | Mengambil daftar stock opname. Frontend mengharapkan array pada `data`. |
| GET | `/barang/stock-opname/{id}` | Mengambil stock opname tertentu. Frontend juga meminta `/barang/stock-opname/open` untuk opname yang masih terbuka. |
| POST | `/barang/stock-opname` | Memulai stock opname. Body: `tanggal`, `remark`. Respons dipakai sebagai objek dengan `id` dan `status`. |
| POST | `/barang/stock-opname-add-detail` | Menambahkan detail opname. Body terlihat: `stockOpnameId`, `barangId`, `countQty`, `remark`. |
| PUT | `/barang/stock-opname-edit-detail/{id}` | Mengubah detail opname. Body: `id`, `barangId`, `stockOpnameId`, `countQty`, `remark`. |
| PUT | `/barang/stock-opname-close/{id}` | Menutup opname. Body: `tanggal`, `remark`, `items`. Respons dipakai sebagai objek dengan `status`. |

Contoh body untuk memulai opname:

```json
{
  "tanggal": "2026-11-07",
  "remark": "Opname bulanan"
}
```

Contoh item pada `items` ketika opname ditutup:

```json
{
  "namaBarang": "Nama barang",
  "countQty": 12,
  "dbQty": 10,
  "selisih": 2,
  "remark": ""
}
```

### Penerimaan barang

| Method | Path | Keterangan |
|---|---|---|
| GET | `/penerimaan-barang` | Mengambil daftar penerimaan. Frontend mengharapkan array pada `data`. |
| GET | `/penerimaan-barang/{id}` | Mengambil penerimaan beserta detail untuk form edit. |
| POST | `/penerimaan-barang` | Membuat penerimaan. Frontend menganggap status `201` sebagai berhasil. |
| PATCH | `/penerimaan-barang/{id}` | Memperbarui penerimaan. Frontend menganggap status `200` sebagai berhasil; body berisi field yang berubah saja. |

Body penerimaan yang dibentuk frontend:

```json
{
  "tanggal": "2026-11-07",
  "noReferensi": "REF-001",
  "orderId": null,
  "pengirim": "Nama pengirim",
  "supplierId": null,
  "remark": "",
  "metodePembayaran": "Cash",
  "termin": 0,
  "tanggalJatuhTempo": null,
  "refPembayaran": null,
  "pembayaran": 0,
  "tanggalPembayaran": null,
  "statusPembayaran": null,
  "remarkPembayaran": null,
  "status": "close",
  "total": 0,
  "details": [
    {
      "penerimaanId": 1,
      "namaBarang": "Nama barang",
      "barcode": "",
      "barangId": 1,
      "jumlah": 1,
      "hargaBeli": 0,
      "subtotal": 0,
      "batch": "",
      "expired": ""
    }
  ]
}
```

Frontend mengirim `status: "close"` jika `pembayaran` lebih besar atau sama dengan `total`; selain itu statusnya `"open"`.

`metodePembayaran` yang dipakai UI: `Cash`, `Transfer`, dan `QRIS`. Field `termin`
menyimpan pilihan `0` (COD), `7` (termin 7 hari), atau `30` (termin 30 hari).
Saat membuat penerimaan, `pembayaran` diisi sesuai `total` untuk COD (`termin: 0`)
dan `0` untuk termin selain COD.
Nilai field dan kebutuhan backend dapat berbeda; contoh di atas menunjukkan
bentuk yang dikirim frontend, bukan aturan validasi server.

## Supplier

| Method | Path | Keterangan |
|---|---|---|
| GET | `/supplier` | Mengambil daftar supplier untuk autocomplete penerimaan barang. Frontend menampilkan `nama` dan menyimpan ID supplier; field ini boleh `null`. |
| GET | `/supplier/list` | Mengambil halaman supplier. Query: `num`, `page`, `key`. Frontend membaca `data.data` dan `data.total`. |
| GET | `/supplier/{id}` | Mengambil satu supplier. |
| POST | `/supplier` | Membuat supplier. |
| PUT | `/supplier/{id}` | Memperbarui supplier. |

Body supplier: `nama`, `alamat`, `telepon`, `pic`, `picPhone`.

## Penjualan dan laporan

| Method | Path | Keterangan |
|---|---|---|
| POST | `/penjualan` | Menyimpan transaksi penjualan. |
| GET | `/penjualan/last7days` | Mengambil ringkasan penjualan 7 hari terakhir. Frontend mengharapkan array langsung pada `data`, berisi objek seperti `{ "date": "...", "total": 0 }`. |
| GET | `/penjualan/report/daily-sales` | Ringkasan penjualan harian. Query: `date` (`YYYY-MM-DD`). |
| GET | `/penjualan/report/daily-items` | Rincian barang terjual harian. Query: `date`, `num`, `page`. |
| GET | `/penjualan/report/monthly-items` | Rincian barang terjual bulanan. Query: `month`, `num`, `page`. |
| GET | `/penjualan/transaksi-harian` | Daftar transaksi pada tanggal tertentu. Query: `tanggal` (`YYYY-MM-DD`). Frontend mengharapkan array pada `data`. |

Body transaksi penjualan yang dibentuk frontend:

```json
{
  "status": "paid",
  "paymentType": "cash",
  "paymentRef": null,
  "paid": 0,
  "total": 0,
  "items": [
    {
      "hargaSatuan": 0,
      "quantity": 1,
      "subtotal": 0
    }
  ],
  "bayar": 0,
  "kembalian": 0
}
```

Objek transaksi item juga menyertakan field barang yang berasal dari keranjang
POS. Jenis pembayaran pada UI: `cash`, `debit`, `credit`, dan `transfer`.

## Pengguna dan autentikasi

| Method | Path | Keterangan |
|---|---|---|
| POST | `/user/login` | Login tanpa token. Body: `username`, `password`. UI membaca `access_token` dan `username` dari `data`; respons sukses yang diperiksa adalah `201`. |
| GET | `/user/user/list` | Mengambil daftar pengguna. |
| POST | `/user/create` | Membuat pengguna. Body: `username`, `role`, `password`. UI menerima status `200` atau `201`. |
| POST | `/user/user/reset-password` | Reset password pengguna. Body: `userId`. |
| PATCH | `/user/{id}/role` | Mengubah role. Body: `role`. |
| POST | `/user/change-password` | Mengubah password. Body: `oldPassword`, `newPassword`, `confrimNewPassword` (ejaan field sesuai request frontend saat ini). |

Role yang tersedia di UI: `admin`, `kasir`, `owner`, `finance`, `user`.

## Contoh penggunaan

```bash
curl -X GET "$VITE_API_URL/barang/search?key=obat&num=10&page=1"
```

Gunakan base URL API yang sesuai dengan environment. Untuk login, hilangkan
header `Authorization`.
