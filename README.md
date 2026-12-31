# Refleksi Kita 2026

Aplikasi web untuk refleksi akhir tahun suami dan istri. Kalian mengisi 50 pertanyaan bersamaan dari HP masing-masing. Jawaban pasangan terkunci sampai kalian berdua menekan **Selesai**, lalu halaman Hasil terbuka di kedua HP.

Untuk akses dari dua HP lewat internet, gunakan **[Vercel + Supabase](docs/VERCEL.md)**. Jawaban dan foto bertahan saat aplikasi di-deploy ulang selama proyek Supabase yang sama tetap terhubung.

Mode laptop dan Docker memakai SQLite lokal. Datanya terpisah dari Supabase.

## Daftar isi

- [Vercel + Supabase](docs/VERCEL.md)
- [Fitur](#fitur)
- [Menjalankan di laptop](#menjalankan-di-laptop)
- [Menjalankan dengan Docker](#menjalankan-dengan-docker)
- [Pengaturan](#pengaturan)
- [Mengubah pertanyaan](#mengubah-pertanyaan)
- [Mencadangkan data](#mencadangkan-data)
- [Mereset hasil](#mereset-hasil)
- [Keamanan](#keamanan)
- [Struktur folder](#struktur-folder)
- [Pengembangan](#pengembangan)

## Fitur

- **Mengisi bersamaan:** status pasangan terlihat langsung, dan jawaban tersimpan otomatis meski koneksi terputus.
- **Kuis "Seberapa kenal pasangan":** jawab untuk diri sendiri, lalu tebak jawaban pasangan.
- **Album kenangan:** foto bisa ditambahkan dari kedua HP.
- **Hasil:** grafik perbandingan, jawaban berdampingan, dan lima pemantik obrolan.
- **Komitmen 2027:** daftar yang bisa disunting berdua.
- **Surat kapsul waktu:** terkunci sampai 31 Desember 2027.

## Menjalankan di laptop

**Yang diperlukan:** [Node.js](https://nodejs.org) versi 24 atau lebih baru. Tidak ada paket lain yang perlu dipasang.

1. Nyalakan aplikasi dari folder ini:

   ```sh
   npm start
   ```

2. Buka alamat yang muncul di kedua HP. Alamat Wi-Fi rumah biasanya diawali `http://192.168.`.

3. Pilih peran, lalu masukkan kode bawaan `1234`.

Untuk mengganti kode atau kata sandi reset, lihat [Pengaturan](#pengaturan).

Matikan dengan `Ctrl+C`. Jawaban tetap tersimpan dan bisa dilanjutkan setelah aplikasi dinyalakan lagi.

> **Penting:** pakai laptop pribadi di Wi-Fi rumah. Di jaringan kantor atau Wi-Fi umum, orang lain bisa membuka halaman masuknya. Kalau Windows bertanya soal firewall, izinkan hanya untuk jaringan **pribadi (private)**.

## Menjalankan dengan Docker

**Yang diperlukan:** Docker dengan Compose.

1. Salin folder ini ke server, tanpa folder `data`.

2. Salin `.env.example` menjadi `.env`, lalu ganti `KODE_RUANG` dan `KATA_SANDI_RESET`.

3. Nyalakan aplikasi:

   ```sh
   docker compose up -d --build
   ```

4. Periksa statusnya. Setelah sekitar 30 detik harus tertulis `healthy`:

   ```sh
   docker compose ps
   ```

> **Peringatan:** jangan jalankan `docker compose down -v`. Perintah itu menghapus semua jawaban, foto, dan surat kapsul.

### Perintah sehari-hari

| Keperluan | Perintah |
| --- | --- |
| Melihat log | `docker compose logs --tail 50` |
| Memperbarui setelah kode berubah | `docker compose up -d --build` |
| Mematikan, data tetap ada | `docker compose down` |

Alamat yang tertulis di log adalah alamat di dalam kontainer, jadi abaikan saja. Jalankan **satu kontainer saja**, karena basis datanya satu berkas.

### Proxy HTTPS

Bawaannya aplikasi hanya bisa dibuka dari server itu sendiri, di `http://127.0.0.1:2026`. HP membukanya lewat proxy HTTPS, yaitu program yang menerima alamat `https://` lalu meneruskannya ke aplikasi.

| Yang perlu diatur di proxy | Alasannya |
| --- | --- |
| Teruskan ke `127.0.0.1:2026` | Alamat aplikasi di server |
| Kirim kepala `X-Forwarded-Proto: https` | Cookie masuk hanya dikirim lewat HTTPS |
| Terima kiriman sampai 6 MB | Bawaan sebagian proxy hanya 1 MB, sehingga foto ditolak |
| Biarkan sambungan diam sedikitnya 60 detik | Dipakai untuk kabar langsung antar-HP |

## Pengaturan

Di laptop dan Docker semua pengaturan punya nilai bawaan. Untuk menggantinya, salin `.env.example` menjadi `.env`, ubah nilainya, lalu nyalakan ulang aplikasi.

| Nama | Dipakai di | Gunanya | Bawaan | Contoh |
| --- | --- | --- | --- | --- |
| `KODE_RUANG` | Laptop, Docker | Kode 4 angka untuk masuk | `1234` | `0000` |
| `KATA_SANDI_RESET` | Laptop, Docker | Kata sandi untuk menghapus hasil | `admin123` | `sandi-lain` |
| `PORT` | Laptop | Nomor di ujung alamat | `2026` | `2027` |
| `ALAMAT` | Laptop | Isi `127.0.0.1` kalau hanya ingin mencoba dari laptop ini | `0.0.0.0` | `127.0.0.1` |
| `FOLDER_DATA` | Laptop | Tempat jawaban dan foto | folder `data` | `D:\refleksi` |
| `ALAMAT_SERVER` | Docker | Alamat server yang menerima sambungan | `127.0.0.1` | `127.0.0.1` |
| `PORT_SERVER` | Docker | Port di server | `2026` | `8080` |

## Mengubah pertanyaan

> **Penting:** ubah **sebelum** kalian mulai mengisi. Jawaban yang sudah ada terikat pada `id` dan teks pilihannya.

| Yang diubah | Berkas |
| --- | --- |
| Pertanyaan, pilihan, dan nama panggilan anak | [src/content/pertanyaan.js](src/content/pertanyaan.js) |
| Ikon tiap pilihan, dicari lewat teks pilihannya | [src/content/emoji.js](src/content/emoji.js) |
| Gambar tiap pertanyaan, dicari lewat `id`-nya | [public/gambar.svg](public/gambar.svg) |

Nyalakan ulang aplikasi setelah mengubahnya. Salah ketik yang umum, seperti `id` ganda, diberi tahu saat aplikasi dinyalakan. Pertanyaan atau pilihan baru yang belum punya gambar atau ikon tetap tampil.

## Mencadangkan data

> **Penting:** surat kapsul waktu hanya ada di data ini, jadi cadangannya harus bertahan sampai 31 Desember 2027. Simpan juga folder aplikasinya, karena surat dibuka lewat halaman Hasil.

**Di Vercel:** ikuti [panduan mencadangkan data dan foto](docs/VERCEL.md#cadangan).

**Di laptop:** matikan aplikasi, lalu salin seluruh folder `data` ke tempat lain, misalnya flashdisk.

**Di Docker:** salin data ke folder `cadangan`, lalu pindahkan ke luar server.

```sh
mkdir cadangan
docker compose stop
docker compose cp refleksi:/data ./cadangan
docker compose start
```

**Mengulang dari awal di laptop:** matikan aplikasi, lalu pindahkan folder `data` ke tempat lain.

## Mereset hasil

Setelah hasil terbuka, buka tab **Komitmen**, ketuk **Reset hasil**, lalu masukkan kata sandi reset.

- **Dihapus:** jawaban, surat kapsul waktu, dan komitmen kalian berdua.
- **Tetap ada:** foto di album.

Di laptop dan Docker, sebelum menghapus, aplikasi menyimpan salinannya di `data/cadangan/sebelum-reset-<waktu>.db`. Untuk mengembalikannya, matikan aplikasi lalu ganti `data/refleksi.db` dengan salinan itu. Kalau isinya memang ingin dihilangkan sepenuhnya, hapus juga salinannya.

## Keamanan

### Batas yang perlu diketahui

- **Kode dan kata sandi bawaan tertulis di kode aplikasi.** Siapa pun yang bisa membuka repositorinya bisa membacanya. Ganti keduanya lewat `.env` kalau aplikasi bisa dibuka di luar Wi-Fi rumah.
- **Aplikasi mengenali kode, bukan orangnya.** Siapa pun yang bisa membuka alamatnya dan tahu kodenya dapat memilih salah satu peran dan membaca jawaban peran itu. HP yang lama langsung keluar, jadi kejadian ini terlihat.
- **Kode 4 angka lemah untuk alamat di internet.** Dengan batas 10 kode salah per 15 menit, semua kemungkinan bisa dicoba dalam sekitar 10 hari. Orang luar juga bisa membuat kalian ikut terkunci dengan terus memasukkan kode salah.
- **Tanpa proxy HTTPS, sambungannya tidak dienkripsi.** Pakai cara itu hanya di Wi-Fi rumah yang kalian percaya.
- **Data yang tersimpan tidak dienkripsi.** Orang yang bisa membuka folder datanya dapat membaca semua isinya, termasuk surat yang masih terkunci di aplikasi.

### Menguji bahwa hanya kalian yang bisa masuk

Lakukan dengan data percobaan, sebelum mengisi sungguhan.

| Percobaan | Hasil yang benar |
| --- | --- |
| Buka alamatnya di HP ketiga atau jendela samaran | Hanya halaman masuk yang terlihat |
| Tanpa masuk, tambahkan `/api/foto` di belakang alamat | Muncul "Masuk dulu dengan kode ruang kalian." |
| Masukkan kode salah 10 kali | Percobaan berikutnya ditolak selama 15 menit, termasuk dengan kode yang benar |
| Masuk sebagai Istri di HP ketiga | HP istri kembali ke halaman masuk |
| Di Wi-Fi rumah: matikan Wi-Fi HP dan pakai data seluler | Alamatnya tidak terbuka |

## Struktur folder

```text
.
├── src/
│   ├── content/     Pertanyaan dan ikonnya
│   ├── lib/         Aturan jawaban, urutan layar, pengiriman data, dan animasi
│   ├── components/  Bentuk isian, grafik, gambar, dan bagian halaman Hasil
│   ├── pages/       Satu berkas untuk tiap layar
│   ├── app.js       Memilih layar dan menyimpan keadaan
│   ├── main.js      Titik mulai dan halaman masuk
│   └── styles.css   Seluruh gaya tampilan
├── public/          Gambar dan huruf
├── server/          Penyimpanan, sesi masuk, dan perhitungan hasil
├── tests/           Tes otomatis
├── docs/            Penjelasan cara kerja
├── data/            Jawaban dan foto, dibuat otomatis
├── index.html       Halaman yang dibuka browser
├── server.js        Menyalakan aplikasi
├── compose.yaml     Pengaturan Docker Compose
└── Dockerfile       Cara membuat image Docker
```

`src/lib/aturan.js` dan isi `src/content/` dipakai bersama oleh server dan HP.

## Pengembangan

Jalankan semua tes:

```sh
npm test
```

Alur data dan istilah di kode dijelaskan di [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md).
