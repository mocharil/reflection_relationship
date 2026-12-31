// Merangkai semua bagian menjadi satu server HTTP: membaca permintaan, memeriksa sesi, mengirim balasan.

import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { buatAlbum } from './album.js';
import { bukaBasisData } from './basisdata.js';
import { daftarBerkas, kirimBerkas } from './berkas.js';
import { buatKomitmen } from './komitmen.js';
import { buatPintuMasuk } from './masuk.js';
import { Penolakan } from './penolakan.js';
import { buatRuang } from './ruang.js';
import { buatRute, NAMA_COOKIE } from './rute.js';
import { buatSiaran } from './siaran.js';

const AKAR = join(import.meta.dirname, '..');
const UKURAN_KIRIMAN_MAKSIMAL = 6 * 1024 * 1024;

const STATUS_HTTP = {
  'tidak-sah': 400,
  'belum-masuk': 401,
  dikunci: 403,
  'tidak-ada': 404,
  'terlalu-besar': 413,
  'terlalu-sering': 429,
};

const KEPALA_KEAMANAN = {
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
};

export function buatAplikasi({ folderData, kodeRuang, kataSandiReset, sekarang = Date.now }) {
  const folderFoto = join(folderData, 'foto');
  mkdirSync(folderFoto, { recursive: true });

  const basisData = bukaBasisData(join(folderData, 'refleksi.db'));
  const pintuMasuk = buatPintuMasuk({ basisData, kodeRuang, kataSandiReset, sekarang });
  const ruang = buatRuang({ basisData, folderCadangan: join(folderData, 'cadangan'), sekarang });
  const album = buatAlbum({ basisData, folderFoto });
  const komitmen = buatKomitmen({ basisData, pastikanHasilTerbuka: ruang.pastikanHasilTerbuka });
  const siaran = buatSiaran();
  const rute = buatRute({ pintuMasuk, ruang, album, komitmen, siaran });

  // Pertanyaan memuat nama anak, jadi hanya dikirim kepada yang sudah masuk.
  const berkasPribadi = daftarBerkas(join(AKAR, 'src', 'content'), '/src/content/');
  const berkasUmum = new Map([...daftarBerkas(join(AKAR, 'public'), '/'), ...daftarBerkas(join(AKAR, 'src'), '/src/'), ['/', join(AKAR, 'index.html')]]);
  for (const alamat of berkasPribadi.keys()) berkasUmum.delete(alamat);

  async function layani(permintaan, balasan) {
    const alamat = new URL(permintaan.url, 'http://rumah');
    if (permintaan.method === 'GET' && berkasUmum.has(alamat.pathname)) {
      return kirimBerkas(balasan, berkasUmum.get(alamat.pathname));
    }

    const tujuan = rute[`${permintaan.method} ${alamat.pathname}`];
    const token = bacaCookie(permintaan);
    const peran = pintuMasuk.peranDari(token);
    if (!peran && !tujuan?.umum) throw new Penolakan('belum-masuk', 'Masuk dulu dengan kode ruang kalian.');
    if (permintaan.method === 'GET' && berkasPribadi.has(alamat.pathname)) {
      return kirimBerkas(balasan, berkasPribadi.get(alamat.pathname));
    }
    if (!tujuan) throw new Penolakan('tidak-ada', 'Halaman ini tidak ada.');

    const isi = permintaan.method === 'GET' ? {} : await bacaIsi(permintaan);
    // Proxy di depan aplikasi yang menangani HTTPS, lalu memberi tahu lewat kepala ini.
    const lewatHttps = permintaan.headers['x-forwarded-proto'] === 'https';
    const hasil = await tujuan.jalankan({ isi, peran, token, alamat, balasan, lewatHttps });
    if (!balasan.headersSent) kirimJson(balasan, 200, hasil ?? {});
  }

  const server = createServer((permintaan, balasan) => {
    for (const [nama, nilai] of Object.entries(KEPALA_KEAMANAN)) balasan.setHeader(nama, nilai);
    layani(permintaan, balasan).catch((kesalahan) => kirimKesalahan(balasan, kesalahan));
  });

  return {
    server,
    tutup() {
      siaran.tutup();
      server.close();
      server.closeAllConnections();
      basisData.tutup();
    },
  };
}

function bacaCookie({ headers }) {
  const semua = (headers.cookie ?? '').split(';').map((pasangan) => pasangan.trim().split('='));
  return semua.find(([nama]) => nama === NAMA_COOKIE)?.[1];
}

async function bacaIsi(permintaan) {
  // Halaman dari situs lain tidak bisa mengirim JSON tanpa izin server, jadi ini sekaligus menolak kiriman palsu (CSRF).
  if (!permintaan.headers['content-type']?.startsWith('application/json')) {
    throw new Penolakan('tidak-sah', 'Bentuk kiriman tidak dikenal.');
  }
  const potongan = [];
  let ukuran = 0;
  for await (const bagian of permintaan) {
    ukuran += bagian.length;
    if (ukuran > UKURAN_KIRIMAN_MAKSIMAL) throw new Penolakan('terlalu-besar', 'Kirimannya terlalu besar. Coba foto yang lebih kecil.');
    potongan.push(bagian);
  }
  return uraikanJson(Buffer.concat(potongan).toString('utf8'));
}

function uraikanJson(teks) {
  let isi;
  try {
    isi = JSON.parse(teks);
  } catch {
    throw new Penolakan('tidak-sah', 'Kiriman tidak bisa dibaca.');
  }
  if (typeof isi !== 'object' || isi === null) throw new Penolakan('tidak-sah', 'Kiriman tidak bisa dibaca.');
  return isi;
}

function kirimJson(balasan, status, isi) {
  balasan.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  balasan.end(JSON.stringify(isi));
}

function kirimKesalahan(balasan, kesalahan) {
  if (balasan.headersSent) return balasan.destroy();
  if (kesalahan instanceof Penolakan) {
    return kirimJson(balasan, STATUS_HTTP[kesalahan.jenis], { pesan: kesalahan.message, ...kesalahan.rincian });
  }
  console.error(kesalahan);
  return kirimJson(balasan, 500, { pesan: 'Ada gangguan di server. Jawabanmu masih aman di HP, coba lagi sebentar.' });
}
