AZA BILLING - VERSI INSTALLABLE ANDROID / TABLET (PWA)

FILE YANG HARUS DIUNGGAH KE ROOT REPOSITORY GITHUB:
- index.html
- manifest.webmanifest
- sw.js
- folder icons/ (icon-192.png dan icon-512.png)

JANGAN mengunggah hanya index.html. Semua file di atas harus berada sejajar di root repository, sedangkan kedua PNG berada di folder icons.

CARA MEMASANG:
1. Ganti/unggah file-file di atas ke repository GitHub Pages yang sama.
2. Pastikan GitHub Pages menggunakan branch dan folder yang benar (umumnya main / root).
3. Tunggu deployment selesai.
4. Di Android atau tablet, buka alamat GitHub Pages AZA melalui Chrome.
5. Buka menu titik tiga Chrome, pilih "Install app" atau "Tambahkan ke layar utama" (nama menu dapat berbeda).
6. Konfirmasi pemasangan. Ikon AZA akan muncul di layar utama dan dapat dibuka seperti aplikasi.

CATATAN:
- Ini adalah PWA, bukan APK native dari Play Store.
- Aplikasi tetap menggunakan GitHub Pages sebagai tampilan dan Google Apps Script/Sheets sebagai backend.
- Internet tetap diperlukan untuk login/akses data, transaksi, sinkronisasi, dan fungsi server. Cache hanya menyimpan kerangka halaman agar aplikasi dapat dibuka lebih cepat; bukan membuat transaksi berjalan offline.
- Notifikasi suara ketika aplikasi ditutup/berada di latar belakang tidak dijamin oleh PWA. Untuk alarm Android yang andal saat aplikasi benar-benar tertutup, dibutuhkan pengembangan aplikasi native terpisah.
- Tidak ada perubahan pada Code.gs atau spreadsheet.
