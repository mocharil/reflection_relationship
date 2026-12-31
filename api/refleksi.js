// Satu fungsi untuk seluruh API. Hanya aset nonpribadi yang dilayani langsung oleh CDN.
import { readFile } from 'node:fs/promises';
import { buatAlbum } from '../server/album.js';
import { buatDokumen } from '../server/dokumen.js';
import { buatKomitmen } from '../server/komitmen.js';
import { buatPintuMasuk } from '../server/masuk.js';
import { Penolakan } from '../server/penolakan.js';
import { buatRuang } from '../server/ruang.js';
import { buatRute, NAMA_COOKIE } from '../server/rute.js';
import { buatSupabase, konfigurasi } from '../server/supabase.js';

const STATUS = {
  'tidak-sah': 400, 'belum-masuk': 401, dikunci: 403, 'tidak-ada': 404,
  'terlalu-besar': 413, 'terlalu-sering': 429, konfigurasi: 503,
};
const PRIVAT = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
const MODUL = new Map([
  ['/src/content/pertanyaan.js', new URL('../src/content/pertanyaan.js', import.meta.url)],
  ['/src/content/emoji.js', new URL('../src/content/emoji.js', import.meta.url)],
]);

function jalurAsli(alamat) {
  // Beberapa runtime mempertahankan URL asli setelah rewrite, lainnya memakai URL tujuan.
  if (alamat.pathname !== '/api/refleksi') return alamat.pathname;
  if (alamat.searchParams.has('contentFile')) return '/src/content/' + alamat.searchParams.get('contentFile');
  return '/api/' + alamat.searchParams.get('apiPath');
}

async function bacaIsi(permintaan) {
  if (permintaan.method === 'GET') return {};
  if (permintaan.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
    throw new Penolakan('tidak-sah', 'Bentuk kiriman tidak dikenal.');
  }
  const isi = await permintaan.json().catch(() => null);
  if (!isi || typeof isi !== 'object' || Array.isArray(isi)) throw new Penolakan('tidak-sah', 'Kiriman tidak sah.');
  return isi;
}

export function buatHandler(env, kirim, sekarang = Date.now) {
  return async function tangani(permintaan) {
    try {
      const pengaturan = konfigurasi(env);
      const alamat = new URL(permintaan.url);
      const jalur = jalurAsli(alamat);
      const metode = permintaan.method;
      const token = (permintaan.headers.get('cookie') ?? '').split(';')
        .map((nilai) => nilai.trim().split('=')).find(([nama]) => nama === NAMA_COOKIE)?.[1];
      if (!token && !(metode === 'POST' && jalur === '/api/masuk')) {
        throw new Penolakan('belum-masuk', 'Masuk dulu dengan kode ruang kalian.');
      }
      const isi = await bacaIsi(permintaan);
      return await buatSupabase(pengaturan, kirim).jalankan(async (data, penyimpanan) => {
        const basisData = buatDokumen(data);
        const pintuMasuk = buatPintuMasuk({ basisData, ...pengaturan, sekarang });
        const peran = pintuMasuk.peranDari(token);
        const ruang = buatRuang({
          basisData, sekarang,
          cadangkan() { data.generasi++; }, // Trigger PostgreSQL membuat salinan dalam transaksi reset.
        });
        const album = buatAlbum({ basisData, penyimpanan });
        const komitmen = buatKomitmen({ basisData, pastikanHasilTerbuka: ruang.pastikanHasilTerbuka });
        const rute = buatRute({ pintuMasuk, ruang, album, komitmen, siaran: { kabarkan() {} } });
        const tujuan = rute[metode + ' ' + jalur];
        if (!peran && !tujuan?.umum) throw new Penolakan('belum-masuk', 'Masuk dulu dengan kode ruang kalian.');
        if (metode === 'POST' && jalur === '/api/reset' && !pengaturan.kataSandiReset) {
          throw new Penolakan('konfigurasi', 'Reset dinonaktifkan. Atur KATA_SANDI_RESET minimal 12 karakter di Vercel.');
        }
        if (metode === 'GET' && MODUL.has(jalur)) {
          return new Response(await readFile(MODUL.get(jalur)), {
            headers: { ...PRIVAT, 'Content-Type': 'text/javascript; charset=utf-8' },
          });
        }
        if (!tujuan || jalur === '/api/kabar') throw new Penolakan('tidak-ada', 'Halaman ini tidak ada.');

        // Cookie dan respons hanya diteruskan setelah perubahan berhasil disimpan.
        const headers = new Headers(PRIVAT);
        let gambar;
        const balasan = {
          setHeader: (nama, nilai) => headers.set(nama, nilai),
          writeHead: (_status, nilai) => headers.set('Content-Type', nilai['Content-Type']),
          end(isiGambar) { gambar = isiGambar; },
        };
        const hasil = await tujuan.jalankan({ isi, peran, token, alamat, balasan, lewatHttps: true });
        if (gambar) return new Response(gambar, { headers });
        if (jalur === '/api/keadaan') hasil.versi = data.versi;
        return Response.json(hasil ?? {}, { headers });
      });
    } catch (kesalahan) {
      if (kesalahan instanceof Penolakan) {
        return Response.json({ pesan: kesalahan.message, ...kesalahan.rincian },
          { status: STATUS[kesalahan.jenis], headers: PRIVAT });
      }
      // Jangan mencatat isi jawaban, cookie, kunci, atau respons mentah Supabase.
      console.error('Layanan Refleksi:', kesalahan.message?.startsWith('Supabase ') ? kesalahan.message : kesalahan.name);
      return Response.json({ pesan: 'Penyimpanan belum bisa dihubungi. Coba lagi sebentar.' },
        { status: 503, headers: PRIVAT });
    }
  };
}

export default { fetch: buatHandler(process.env) };
