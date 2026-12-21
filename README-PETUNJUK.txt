# AZA – versi GitHub Pages

## Yang dipindahkan
- Antarmuka aplikasi disajikan oleh GitHub Pages, sehingga halaman tidak lagi dibungkus tampilan Web App Google Apps Script.
- Desain dan fitur pada `index.html` dipertahankan. Penghubung kompatibilitas mempertahankan pemanggilan `google.script.run` yang sudah ada.
- Data tetap memakai Google Sheets dan fungsi backend tetap dijalankan oleh Google Apps Script sebagai API. Ini diperlukan agar transaksi, member, laporan, pengeluaran, dan catatan tetap bekerja tanpa membangun ulang database.

## Langkah pemasangan
1. Upload `index.html` ke repository GitHub. (Nama file sudah `index.html` agar menjadi halaman utama.)
2. Buka `Code.gs` pada project Google Apps Script yang saat ini terhubung ke Spreadsheet. Ganti isi file backend lama dengan isi `Code.gs` dari folder ini. Jangan hapus Spreadsheet atau sheet yang sudah ada.
3. Klik **Deploy > Manage deployments**. Edit deployment Web App yang lama, pilih versi **New version**, jalankan sebagai akun pemilik, dan atur akses sesuai kebutuhan aplikasi (umumnya **Anyone**). Deploy.
4. Salin URL Web App yang berakhir `/exec`.
5. Pada `index.html` di GitHub, cari baris `window.AZA_API_URL = ...` lalu ganti teks `TEMPEL_URL_WEB_APP_GOOGLE_APPS_SCRIPT_DI_SINI` dengan URL `/exec` tersebut. Simpan/commit.
6. Di repository GitHub, buka **Settings > Pages**, pilih branch utama dan folder `/ (root)`, lalu Save. Buka alamat GitHub Pages yang diberikan.

## Catatan penting
- GitHub Pages hanya meng-host tampilan. `Code.gs` tetap berjalan di Google Apps Script sebagai API dan Google Sheets tetap menjadi database. Dengan cara ini header Google Apps Script tidak tampil pada halaman aplikasi.
- Jangan menghapus project Apps Script atau Spreadsheet; backend aplikasi masih membutuhkannya.
- Jangan membagikan URL deployment/API atau repository privat kepada orang yang tidak berwenang. Endpoint ini mengikuti akses publik yang dipilih saat deployment.
- Untuk benar-benar menghapus ketergantungan Google Apps Script, backend dan penyimpanan harus dipindahkan ke layanan lain (misalnya Firebase); itu merupakan migrasi lebih besar dan bukan perubahan tampilan saja.

FITUR BARU: HALAMAN CEK JAM MEMBER (PUBLIK, BACA SAJA)
1. Upload file index.html terbaru ke repository GitHub Pages, menggantikan file lama.
2. Buka Apps Script yang menjadi backend AZA. Ganti isi Code.gs dengan Code.gs terbaru dari paket ini.
3. Simpan, lalu buka Deploy > Manage deployments. Edit deployment Web App yang dipakai AZA, pilih versi New version, lalu Deploy. Pastikan akses Web App tetap sesuai pengaturan sebelumnya (Anyone).
4. Setelah GitHub Pages selesai diperbarui, halaman cek member bisa dibuka dengan menambahkan ?member=1 pada alamat GitHub Pages. Contoh: https://USERNAME.github.io/NAMA-REPOSITORY/?member=1
5. Member memasukkan ID member untuk melihat total jam, rincian kategori konsol, filter konsol, dan status bonus.

CATATAN: Halaman cek member tidak menyediakan tombol edit. Karena pencarian memakai ID saja, siapa pun yang mengetahui ID member dapat melihat ringkasan member tersebut. Jangan menganggap ID sebagai password.
