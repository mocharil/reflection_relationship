# Refleksi Kita di Vercel dan Supabase

Satu pasangan memakai satu proyek Supabase. Aplikasi ini dimulai kosong. Deployment baru memakai data yang sama selama URL proyek dan kuncinya tetap benar. `npm start` dan Docker tetap memakai SQLite terpisah. Tidak ada impor otomatis dari laptop.

## 1. Siapkan proyek khusus

1. Di [Supabase](https://supabase.com/dashboard/new), buat proyek **Refleksi Kita**. Pilih wilayah terdekat yang tersedia dan simpan password database di pengelola kata sandi.
2. Buka **SQL Editor**, buat kueri baru, lalu jalankan seluruh isi [migrasi SQL](../supabase/migrations/202612310001_refleksi.sql). Skrip ini dapat dijalankan ulang. Data ruang yang ada tetap dipertahankan.
3. Pastikan ada satu baris dengan `id = 1` di `public.refleksi_ruang`, tabel `public.refleksi_cadangan`, serta bucket **privat** `refleksi-foto`. Biarkan RLS aktif, tanpa kebijakan baca publik. Pastikan Data API aktif untuk skema public.
4. Ambil **Project URL** dari menu Connect dan buat secret key di **Settings → API Keys**. Kunci ini memberi akses penuh ke proyek. Simpan hanya di server.

## 2. Hubungkan Vercel

Gunakan direktori root repo dan preset **Other**. Biarkan pengaturan build mengikuti [vercel.json](../vercel.json). Pastikan Node.js 24 atau lebih baru. Pada **Settings → Environment Variables**, isi empat variabel untuk **Production**.

| Nama | Isi |
| --- | --- |
| `SUPABASE_URL` | Project URL berbentuk `https://<project-ref>.supabase.co` |
| `SUPABASE_SECRET_KEY` | Secret key berawalan `sb_secret_` dari proyek yang sama |
| `KODE_RUANG` | Pilih empat angka sendiri, selain `1234`. Pertahankan nol di depan jika ada. |
| `KATA_SANDI_RESET` | Kata sandi unik sepanjang minimal 12 karakter. Hanya diperlukan untuk reset. |

Tandai rahasia sebagai **Sensitive**. Jangan menambahkan awalan `NEXT_PUBLIC_` atau `VITE_`. Jangan menaruh kunci di kode, log, GitHub, maupun percakapan. Jika integrasi lama hanya menyediakan `SUPABASE_SERVICE_ROLE_KEY`, server juga menerima variabel ini sebagai pengganti secret key. Gunakan proyek terpisah jika ingin menguji Preview dengan data contoh. Jangan berikan rahasia Production ke branch yang belum diperiksa.

Deploy commit yang memuat perubahan ini setelah variabel diisi. Perubahan variabel memerlukan deployment baru. Abaikan `FOLDER_DATA` di Vercel. Jika konfigurasi login belum lengkap, halaman masuk menyebut nama variabel yang perlu diperiksa. Isi nilainya saja tanpa tanda kutip atau awalan `NAMA=`. Kode ruang dan kunci tidak ditampilkan. Bila sandi reset tidak diisi atau terlalu pendek, hanya reset yang ditolak. Jangan memasukkan jawaban sebelum pengujian berikut berhasil.

## 3. Periksa sebelum dipakai

1. Buka halaman dari dua browser terpisah dan masuk dengan peran berbeda. Tanpa masuk, `/api/keadaan` harus mengembalikan 401.
2. Isi satu jawaban percobaan, tunggu status tersimpan, lalu tambahkan satu foto. Periksa bahwa kolom `revisi` bertambah dan objek muncul di bucket privat.
3. Muat ulang kedua HP dan coba redeploy commit yang sama. Pastikan jawaban tetap terbaca hanya oleh pemiliknya dan foto tampil di kedua HP. Hapus foto percobaan dan ubah jawaban sebelum lanjut.
4. Jika login gagal, periksa Runtime Logs. Kode 401/403 **dari Supabase** biasanya terkait kunci atau hak akses. Kode 404 dari PostgREST dapat menunjukkan tabel belum tersedia. Jangan membuat bucket publik untuk mengatasi kegagalan akses.

## Cara kerja

- CDN hanya menyajikan hasil build di `dist/`. API dan dua modul konten pribadi dilayani oleh `api/refleksi.js`. Repositori publik tetap memperlihatkan kode sumber, termasuk teks pertanyaan. Jangan simpan identitas sensitif di sana.
- PostgreSQL menyimpan satu dokumen JSONB untuk dua peserta, jawaban, status, sidik sesi, pembatasan login, komitmen, dan metadata foto. Setiap perubahan harus cocok dengan nomor revisi saat dibaca. Jika dua HP menulis bersamaan, server memeriksa ulang data dan aturan sebelum mencoba lagi.
- Browser memeriksa status tiap empat detik selama halaman aktif dan terhubung. Hanya perubahan versi foto dan komitmen yang memicu pemuatan ulang bagian terkait. Tidak ada kunci Supabase di browser.
- Foto JPEG diunggah ke Storage sebelum metadata disimpan. Foto hanya dapat dibaca lewat sesi aplikasi. Hanya pengunggah yang bisa menghapusnya. Bila penghapusan fisik gagal, periksa log dan cocokkan nama objek dengan daftar foto sebelum membersihkan objek privat yang tersisa.
- Kode empat angka memberi akses ke kedua peran. Gunakan pembatasan akses tambahan bila situs tersedia di internet. Pemilik proyek Supabase dapat membaca data mentah, termasuk surat yang terkunci di aplikasi.

## Cadangan

Reset membuat salinan jawaban dan komitmen di `refleksi_cadangan` dalam transaksi yang sama. Foto tidak dihapus saat reset. Salinan ini berada dalam proyek yang sama dan tidak melindungi dari penghapusan proyek. Simpan juga salinan terpisah, terutama untuk surat akhir tahun.

Di laptop pribadi dengan Node.js 24 atau lebih baru, salin keempat variabel di atas ke berkas `.env` di root repo. Jalankan saat tidak ada yang mengedit.

```sh
npm run backup:supabase
```

Nama folder hasil ditampilkan setelah selesai. Isinya `ruang.json` untuk data saat ini, tanpa sesi dan kode salah, serta `foto/` untuk JPEG. Ekspor ini tidak mencakup riwayat reset. Folder berakhiran `.belum-lengkap` menandakan proses terputus. Simpan salinan dalam penyimpanan terenkripsi. Jangan unggah ke Git. Hapus `.env` lokal jika sudah tidak diperlukan.

Untuk pemulihan, gunakan proyek kosong yang sudah menerima migrasi. Unggah foto ke bucket privat dengan nama asli. Salin isi `ruang.json` ke kolom `data` pada baris awal dan naikkan `revisi` dari 0 ke 1 **dalam satu perubahan** lewat SQL Editor. Periksa hasilnya sebelum menghubungkan aplikasi ke proyek tersebut. Jangan menimpa proyek aktif.

Baca juga [panduan pencadangan Supabase](https://supabase.com/docs/guides/platform/backups) dan [kebijakan proyek Free yang tidak aktif](https://supabase.com/docs/guides/platform/free-project-pausing).
