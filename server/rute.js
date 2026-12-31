// Daftar alamat yang dikenal server. Semua perlu masuk dulu, kecuali yang ditandai umum.

import { UMUR_SESI_DETIK } from './masuk.js';

export const NAMA_COOKIE = 'sesi';
// "Secure" hanya lewat HTTPS, karena di Wi-Fi rumah aplikasi dibuka lewat http.
const sifatCookie = (lewatHttps) => `HttpOnly; SameSite=Strict; Path=/${lewatHttps ? '; Secure' : ''}`;

export function buatRute({ pintuMasuk, ruang, album, komitmen, siaran }) {
  // Menjalankan perubahan, lalu memberi tahu kedua HP.
  const ubahLaluKabarkan = (apa, ubah) => (permintaan) => {
    ubah(permintaan);
    siaran.kabarkan(apa);
  };

  return {
    'POST /api/masuk': {
      umum: true,
      jalankan({ isi, balasan, lewatHttps }) {
        const token = pintuMasuk.masuk(isi.peran, isi.kode);
        balasan.setHeader('Set-Cookie', `${NAMA_COOKIE}=${token}; Max-Age=${UMUR_SESI_DETIK}; ${sifatCookie(lewatHttps)}`);
        siaran.kabarkan('sesi');
      },
    },
    'POST /api/keluar': {
      jalankan({ token, balasan, lewatHttps }) {
        pintuMasuk.keluar(token);
        balasan.setHeader('Set-Cookie', `${NAMA_COOKIE}=; Max-Age=0; ${sifatCookie(lewatHttps)}`);
      },
    },
    'GET /api/keadaan': { jalankan: ({ peran }) => ruang.keadaan(peran) },
    'GET /api/jawaban': { jalankan: ({ peran }) => ruang.jawabanSaya(peran) },
    'POST /api/simpan': {
      jalankan({ peran, isi }) {
        ruang.simpan(peran, isi);
        if (isi.posisi !== undefined) siaran.kabarkan('status');
      },
    },
    'POST /api/selesai': { jalankan: ubahLaluKabarkan('status', ({ peran }) => ruang.selesai(peran)) },
    'POST /api/ubah-lagi': { jalankan: ubahLaluKabarkan('status', ({ peran }) => ruang.ubahLagi(peran)) },
    'POST /api/reset': {
      jalankan: ubahLaluKabarkan('status', ({ isi }) => {
        pintuMasuk.pastikanBolehReset(isi.kataSandi);
        ruang.reset();
      }),
    },
    'GET /api/hasil': { jalankan: () => ruang.hasil() },

    'GET /api/foto': { jalankan: () => album.semua() },
    'POST /api/foto': { jalankan: ubahLaluKabarkan('foto', ({ peran, isi }) => album.tambah(peran, isi)) },
    'DELETE /api/foto': { jalankan: ubahLaluKabarkan('foto', ({ peran, isi }) => album.hapus(peran, isi.id)) },
    'GET /api/foto/gambar': {
      async jalankan({ alamat, balasan }) {
        const gambar = await album.isi(Number(alamat.searchParams.get('id')));
        balasan.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=3600' });
        balasan.end(gambar);
      },
    },

    'GET /api/komitmen': { jalankan: () => komitmen.semua() },
    'POST /api/komitmen': { jalankan: ubahLaluKabarkan('komitmen', ({ isi }) => komitmen.tambah(isi)) },
    'PUT /api/komitmen': { jalankan: ubahLaluKabarkan('komitmen', ({ isi }) => komitmen.ubah(isi)) },
    'DELETE /api/komitmen': { jalankan: ubahLaluKabarkan('komitmen', ({ isi }) => komitmen.hapus(isi)) },

    'GET /api/kabar': { jalankan: ({ balasan }) => siaran.sambungkan(balasan) },
  };
}
