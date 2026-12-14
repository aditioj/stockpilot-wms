# StockPilot-WMS (prototipe demo)

Prototipe klik-able untuk presentasi RFQ Warehouse & Inventory Management. Vue 3 + Vite.
Semua data dummy di memori (`src/store.js`), transaksi benar-benar mengubah stok dan ledger.
Reload halaman = data kembali ke awal.

## Menjalankan

```bash
npm install
npm run dev        # http://localhost:5180
```

Build statis (bisa dibuka dari server mana pun): `npm run build` lalu upload folder `dist/`.

Halaman awal (`/#/start`) adalah landing: fitur, papan pergerakan stok (data demo asli), alur satu lot, dan cakupan MVP.
Tombol "Coba demo" membuka `/#/coba`: dua mockup, laptop (WMS web) dan PDA, untuk dipilih pengunjung.

Deploy ke Cloudflare Pages: `npx wrangler login` (sekali), lalu `npm run deploy:cf`.
Foto arsip di `public/img/` (CC0, Library of Congress / rawpixel); kreditnya ada di footer landing.

Link cepat (auto-login):
- `/#/?as=2` Kepala Gudang
- `/#/?as=1` Administrator (menu User & Akses)
- `/#/?as=5` Produksi (hanya bisa buat Material Request)
- `/#/pda?as=3` PDA, Staff Gudang

## Skenario demo per requirement

| # | Requirement | Layar | Yang ditunjukkan |
|---|---|---|---|
| 1 | Inventory real-time | Inventory | Per item / per lokasi & lot, on hand vs dialokasikan vs in transit, kartu stok (klik item) |
| 2 | Warehouse management | Warehouse | 3 gudang, denah rak per zona, isi tiap lokasi, tambah lokasi |
| 3 | Stock in & out | Stock In / Out | Ledger semua pergerakan, filter tipe/gudang/tanggal |
| 4 | Goods receiving & issuing | Goods Receiving, Goods Issue | Terima dari PO (lot, expired, lokasi), keluar dengan alokasi FIFO otomatis |
| 5 | Stock transfer | Stock Transfer | Antar lokasi langsung, antar gudang lewat status In Transit lalu Terima |
| 6 | Stock opname | Stock Opname | Buat sesi → isi hitungan (atau via PDA) → akurasi & nilai selisih → posting adjustment |
| 7 | Barcode/QR | Label Barcode/QR, PDA | Label item per lot & label rak (QR/Code128), cetak; PDA scan |
| 8 | Material request | Material Request | Buat (role Produksi) → approve (Manajemen/Kagud) → keluarkan FIFO |
| 9 | Reporting & dashboard | Dashboard, Laporan | Antrian kerja hari ini, stok kritis; laporan posisi, mutasi, aging, slow moving, akurasi opname, audit; export CSV |
| 10 | User access | User & Akses | User, role × izin (matrix bisa diubah langsung), akses per gudang, audit log; ganti user di kanan atas |

Alur demo yang enak (±10 menit):
1. Login sebagai Produksi → buat MR.
2. Ganti ke Kepala Gudang → dashboard menampilkan MR baru → approve.
3. Buka PDA (menu PDA Scanner) → Ambil → pilih MR → simulasi scan lot FIFO (coba juga lot non-FIFO, minta alasan) → posting.
4. Kembali ke web → Inventory → klik item → kartu stok sudah berkurang.
5. Goods Receiving → terima PO → Cetak label.
6. Stock Opname → sesi baru → "Isi contoh hasil hitung" → posting selisih.

## Struktur

- `src/store.js` data dummy + semua logika transaksi (satu pintu `move()` untuk ubah saldo)
- `src/views/*.vue` satu file per layar, `Pda.vue` untuk tampilan PDA
- `src/nav.js` menu & izin per menu

Backend nanti: ganti fungsi di `store.js` dengan panggilan API Laravel.
