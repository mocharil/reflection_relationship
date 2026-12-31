# Cara kerja

Untuk deployment cloud lihat [Vercel + Supabase](VERCEL.md). Alur berikut berlaku untuk laptop dan Docker.

```mermaid
flowchart LR
  HPS[HP suami] -- jawaban, foto --> S[server.js di laptop]
  HPI[HP istri] -- jawaban, foto --> S
  S -- kabar: ada yang berubah --> HPS
  S -- kabar: ada yang berubah --> HPI
  S --> D[(data/refleksi.db)]
  S --> F[data/foto]
```

Kabar langsung memakai Server-Sent Events, yaitu sambungan yang dibiarkan terbuka supaya laptop bisa memberi tahu HP. Isinya hanya jenis perubahan, misalnya "status". Isi jawaban tidak pernah ikut.

## Alur utama

**Masuk**
1. `src/main.js` mengirim peran dan kode.
2. `server/masuk.js` memeriksa kode, menghitung percobaan yang salah, dan membuat sesi. Satu peran hanya punya satu sesi.
3. `server/rute.js` menentukan alamat apa saja yang ada. Semuanya perlu sesi, kecuali halaman masuk.
4. Setelah itu baru `src/app.js` dan daftar pertanyaan dimuat.

**Menyimpan jawaban**
1. `src/pages/tanya.js` menerima isian.
2. `src/lib/jaringan.js` mencatatnya di HP dulu, lalu mengirimnya setengah detik setelah ketikan berhenti. Kalau koneksi putus, pengiriman dicoba lagi sampai berhasil.
3. `server/ruang.js` memeriksa jawaban dengan aturan di `src/lib/aturan.js`, lalu `server/basisdata.js` menyimpannya.

**Membuka hasil**
1. Tiap "Selesai" dicatat oleh `server/ruang.js`. Selama baru satu orang yang selesai, jawabannya masih bisa diubah.
2. Setelah keduanya selesai, jawaban terkunci permanen dan `server/hasil.js` menghitung keselarasan, skor, sorotan, dan pemantik obrolan.
3. `src/pages/hasil.js` menyusun lima tab. Di layar hanya satu tab yang tampil, tetapi semuanya ikut tercetak ke PDF. Bagian analisisnya ada di `src/components/analisis.js`, grafiknya di `src/components/grafik.js` dan `src/components/radar.js`, dan geraknya di `src/lib/gerak.js`. Surat baru ikut dikirim mulai 31 Desember 2027.

## Istilah di kode

| Istilah | Artinya |
|---|---|
| peran | `suami` atau `istri` |
| tokoh, lawan | di gambar pertanyaan: orang yang dibicarakan, dan orang satunya |
| langkah | satu layar dalam urutan mengisi; satu soal kuis punya dua langkah |
| tebakan | jawaban yang dikira akan dipilih pasangan |
| meleset | tebakan yang tidak sama dengan jawaban pasangan |
| rapor | nilai 1-10 untuk 8 area |
| selaras | seberapa dekat jawaban angka kalian: 100% berarti semua nilainya sama, 0% berarti sejauh mungkin |
| sorotan | area terkuat, terendah, dan paling berbeda di rapor |
| bahan obrolan | area rapor yang selisihnya 2 poin atau lebih |
| pemantik | pertanyaan diskusi dari selisih jawaban terbesar |

## Yang perlu diingat

- Tampilannya mengikuti gaya iPhone. Warna, ukuran, dan sudutnya diatur di bagian atas `src/styles.css`. Huruf Inter hanya dipakai di HP selain iPhone; iPhone memakai hurufnya sendiri.
- Semua animasi mati bila HP memakai pengaturan "kurangi gerakan".
- Warna mengikuti orangnya, bukan pemegang HP: suami selalu jingga, istri selalu toska. Gambar pertanyaan mengikutinya: tokohnya berwarna pemegang HP, lalu bertukar saat menebak jawaban pasangan. Istri selalu berhijab.
- `src/lib/aturan.js` berjalan di laptop dan di HP, jadi jangan memakai fitur khusus Node.js di sana.
- Kunci surat memakai jam laptop. Memajukan jam laptop akan membukanya.
- Foto diperkecil dan data lokasinya dibuang di HP, sebelum dikirim.
