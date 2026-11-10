# Laporan Refactoring Modul 3

## Ringkasan

Refactoring mempertahankan alur autentikasi, validasi transaksi, penyimpanan Supabase, dan tampilan. Perubahan difokuskan pada penggunaan ulang helper yang sudah ada, pemisahan tanggung jawab penyimpanan, dan nama variabel yang lebih jelas.

## Code smell dan perubahan

| # | Lokasi | Code smell | Sebelum | Sesudah |
|---|---|---|---|---|
| 1 | `script.js`, `renderHome()` (baris 600) dan `buildNotifications()` (baris 1627) | Logika pemilihan transaksi bulan yang sama diduplikasi. Perbedaan implementasi berisiko membuat ringkasan dashboard dan notifikasi tidak konsisten. | Kedua fungsi memfilter dengan `state.transactions.filter(...)` dan membandingkan `transaction_date.slice(0, 7)`. | Keduanya menggunakan `filterTransactions(state.transactions, { month })`, helper yang telah tersedia dan telah diuji. |
| 2 | `script.js`, handler submit form (mulai baris 811) | Handler terlalu banyak tanggung jawab: mengoordinasikan validasi, penyimpanan insert/update, pemuatan ulang data, dan pesan hasil. | Cabang Supabase untuk `update` dan `insert` berada di dalam handler submit. | Operasi insert/update dipindahkan ke `saveTransaction(user, transaction, editingId)` (baris 785). Handler submit tetap mengoordinasikan validasi dan UI. |
| 3 | `script.js`, `renderHome()` dan `updateFormHint()` (baris 600 dan 702) | Nama lokal terlalu umum (`all`, `month`, `base`, `others`) dan tidak menjelaskan isi atau tujuan nilainya. | Nama-nama tersebut digunakan untuk total dan daftar transaksi sementara. | Diganti dengan `overallTotals`, `monthTotals`, dan `transactionsWithoutEditedItem`. |

## Perbandingan kode

Pemfilteran transaksi bulanan:

```js
// Sebelum
state.transactions.filter(
  (item) => item.transaction_date.slice(0, 7) === state.month
);

// Sesudah
filterTransactions(state.transactions, { month: state.month });
```

Penyimpanan transaksi:

```js
// Sebelum: cabang update/insert berada di dalam handler submit.
if (editingId) {
  // update transaksi
} else {
  // insert transaksi
}

// Sesudah: handler mendelegasikan penyimpanan.
await saveTransaction(user, result.value, editingId);
```

## Validasi dan tindak lanjut

- Test otomatis proyek: `npm test` (Node.js 18+). Test tidak dapat dijalankan di lingkungan pengerjaan ini karena Node.js dan npm tidak tersedia.
- Pull/merge request dan peer review belum dapat dilakukan: salinan proyek yang diberikan tidak memiliki metadata Git (`.git`), Git CLI tidak tersedia, dan tidak ada remote repository yang dapat dituju. Setelah proyek dibuka pada repository Git, perubahan ini perlu diajukan sebagai PR/MR dan ditinjau anggota kelompok sebelum digabungkan.
