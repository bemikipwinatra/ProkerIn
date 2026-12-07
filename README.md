<<<<<<< HEAD
# ProkerIn: Monitoring Program Kerja Ormawa

HTML5, CSS3, JavaScript, Bootstrap 5.3 dan Bootstrap Icons (CDN). Tanpa build tool, siap untuk GitHub Pages/Netlify.
Backend (Google Apps Script) dan database **tidak diubah**. Semua pengguna, sheet, dan alur persetujuan tetap sama.

## Struktur
- `index.html` : halaman masuk (langsung login). Jika sudah login, otomatis ke dasbor sesuai peran.
- `admin.html` / `ormawa.html` / `kemahasiswaan.html` : dasbor per peran (tidak bisa dibuka lintas peran).
- `css/style.css` : palet dan komponen pixel (tidak berubah gayanya).
- `js/config.js` : URL Web App Apps Script (`window.PROKERIN_API`).
- `js/app.js` : seluruh logika. `js/demo-data.js` : data contoh untuk Mode demo.

## Peran dan menu
- **Ormawa**: Monitoring (kartu progres per proker, termasuk status LPJ), Proposal Kegiatan, LPJ.
- **Super Admin**: Ringkasan (rekap per ormawa, antrean tinjauan, "Belum LPJ"), Tinjau Proposal, Tinjau LPJ,
  Proposal Admin, LPJ Admin (CRUD penuh), Pengguna (tambah, ubah, hapus akun).
- **Kemahasiswaan**: daftar proposal dan LPJ yang sudah diterima Super Admin, beri putusan + nominal ACC, cetak daftar.

## Alur
Ormawa kirim proposal/LPJ -> Super Admin: Diterima / Revisi / Ditolak + catatan -> hanya yang Diterima masuk ke
Kemahasiswaan: Disetujui / Revisi / Ditolak + keterangan. Mengubah dokumen = kirim ulang dari awal.
Kritik dan saran LPJ hanya terlihat oleh Super Admin dan ormawa pemilik.

## Pemasangan
1. Pasang `Code.gs` yang sudah ada di Apps Script seperti biasa (tidak perlu diubah).
2. Pastikan `js/config.js` berisi URL `/exec` Web App.
3. Unggah semua berkas di folder ini ke hosting. JANGAN mengunggah `Code.gs` atau daftar akun (USER.docx).

## Mode demo
Jika `PROKERIN_API` masih `GANTI_DENGAN_URL_WEB_APP`, situs memakai data contoh (disimpan di sesi browser).
Akun demo: `admin`/`admin123`, `kemahasiswaan`/`kem123`, `ormawa`/`ormawa123` (bukan akun asli).
=======
# ProkerIn
>>>>>>> 0258e697b90e2032c15556351ca5f51b4ca81159
