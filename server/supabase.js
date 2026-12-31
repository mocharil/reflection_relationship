// Akses Supabase hanya dari server. Tidak ada salinan data pengguna di disk Vercel.
import { ruangKosong } from './dokumen.js';
import { Penolakan } from './penolakan.js';

const RUANG = '/rest/v1/refleksi_ruang?id=eq.1';
const BUCKET = 'refleksi-foto';
const OBJEK = '/storage/v1/object';
const MAKS_PERCOBAAN = 6;

export function konfigurasi(env) {
  const kunci = env.SUPABASE_SECRET_KEY?.trim() || env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const url = env.SUPABASE_URL?.trim().replace(/\/$/, '');
  const kodeRuang = env.KODE_RUANG?.trim();
  // Hanya tampilkan nama pengaturan dan syaratnya. Nilai rahasia tetap di server.
  const masalah = [];
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)) {
    masalah.push('SUPABASE_URL harus berisi Project URL Supabase.');
  }
  if (!kunci || !/^(sb_secret_|eyJ)\S+$/.test(kunci)) {
    masalah.push('SUPABASE_SECRET_KEY harus berisi secret key server.');
  }
  if (!/^\d{4}$/.test(kodeRuang) || kodeRuang === '1234') {
    masalah.push('KODE_RUANG harus 4 angka selain kode bawaan.');
  }
  if (masalah.length) {
    throw new Penolakan('konfigurasi', 'Periksa pengaturan Vercel. ' + masalah.join(' '));
  }
  // Reset dinonaktifkan bila sandi belum aman. Masuk dan menyimpan tetap tersedia.
  const kataSandiReset = env.KATA_SANDI_RESET?.trim().length >= 12 ? env.KATA_SANDI_RESET : undefined;
  return { url, kunci, kodeRuang, kataSandiReset };
}

export function buatSupabase({ url, kunci }, kirim = fetch) {
  async function minta(jalur, metode = 'GET', isi, headers = {}) {
    const kepala = { apikey: kunci, ...headers };
    if (kunci.startsWith('eyJ')) kepala.Authorization = 'Bearer ' + kunci;
    if (isi && !Buffer.isBuffer(isi)) {
      kepala['Content-Type'] = 'application/json';
      isi = JSON.stringify(isi);
    }
    const hasil = await kirim(url + jalur, {
      method: metode, headers: kepala, body: isi, signal: AbortSignal.timeout(12000),
      cache: 'no-store', redirect: 'error',
    });
    if (!hasil.ok) {
      const layanan = jalur.startsWith(OBJEK) ? 'Storage' : 'PostgREST';
      throw new Error(`Supabase ${layanan} ${metode}: HTTP ${hasil.status}`);
    }
    return hasil;
  }

  async function baca() {
    const baris = await (await minta(RUANG + '&select=revisi,data')).json();
    if (baris.length !== 1 || !Number.isSafeInteger(baris[0].revisi)) {
      throw new Error('Baris ruang tidak ditemukan. Periksa migrasi Supabase.');
    }
    const { revisi, data } = baris[0];
    if (revisi === 0 && Object.keys(data).length === 0) return { revisi, data: ruangKosong() };
    if (!data.peserta || !data.jawaban || !Number.isSafeInteger(data.generasi)) {
      throw new Error('Format ruang tidak dikenal. Penulisan dibatalkan.');
    }
    return { revisi, data };
  }

  async function simpan(revisi, data) {
    const hasil = await minta(RUANG + '&revisi=eq.' + revisi + '&select=revisi',
      'PATCH', { revisi: revisi + 1, data }, { Prefer: 'return=representation' });
    const diubah = await hasil.json();
    if (Array.isArray(diubah) && diubah.length === 0) return false;
    if (diubah?.[0]?.revisi !== revisi + 1) throw new Error('Revisi penyimpanan tidak terkonfirmasi.');
    return true;
  }

  async function hapusObjek(nama) {
    try {
      await minta(OBJEK + '/' + BUCKET, 'DELETE', { prefixes: [nama] });
    } catch {
      // Metadata sudah dihapus. Objek tetap privat dan tidak dapat diakses lewat aplikasi.
      console.error('Perlu pembersihan objek privat di Supabase Storage:', nama);
    }
  }

  async function jalankan(operasi) {
    for (let upaya = 0; upaya < MAKS_PERCOBAAN; upaya++) {
      const { revisi, data } = await baca();
      const awal = JSON.stringify(data);
      let unggahan;
      let dihapus;
      const foto = {
        async baca(nama) {
          const hasil = await minta(`${OBJEK}/authenticated/${BUCKET}/${nama}`);
          return Buffer.from(await hasil.arrayBuffer());
        },
        tulis(nama, isi) {
          if (isi.length > 3 * 1024 * 1024) throw new Penolakan('terlalu-besar', 'Pilih foto yang lebih kecil.');
          unggahan = { nama, isi };
        },
        hapus(nama) { dihapus = nama; },
      };
      let hasil;
      let ditolak;
      try {
        hasil = await operasi(data, foto);
      } catch (kesalahan) {
        // Percobaan kode salah harus tetap tercatat walau responsnya 401 atau 403.
        if (!(kesalahan instanceof Penolakan)) throw kesalahan;
        ditolak = kesalahan;
      }
      if (awal !== JSON.stringify(data)) {
        if (unggahan) {
          await minta(`${OBJEK}/${BUCKET}/${unggahan.nama}`, 'POST', unggahan.isi,
            { 'Content-Type': 'image/jpeg', 'x-upsert': 'false' });
        }
        // Jika balasan PATCH hilang, jangan hapus foto: metadata mungkin sudah tersimpan.
        if (!await simpan(revisi, data)) {
          if (unggahan) await hapusObjek(unggahan.nama);
          continue; // HP lain menulis lebih dulu. Baca ulang dan periksa semua aturan lagi.
        }
        if (dihapus) await hapusObjek(dihapus);
      }
      if (ditolak) throw ditolak;
      return hasil;
    }
    throw new Error('Ruang sedang sibuk. Ulangi penyimpanan.');
  }

  return { jalankan };
}
