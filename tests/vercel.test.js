import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buatHandler } from '../api/refleksi.js';
import { konfigurasi } from '../server/supabase.js';
import { buatTiruan } from './supabase-palsu.js';
import { jawabanLengkap } from './contoh.js';

const jpeg = Buffer.from([255, 216, 255, 224, 24, 31, 78]);
const foto = { bulan: 4, keterangan: 'Bersama', gambar: jpeg.toString('base64') };
function uji() {
  const db = buatTiruan();
  async function minta(jalur, cookie, isi, metode = isi ? 'POST' : 'GET') {
    // Buat instance baru setiap request, tanpa memori atau filesystem bersama.
    const tangani = buatHandler(db.env, db.kirim, () => Date.parse('2026-12-31T09:00:00Z'));
    const headers = { 'Content-Type': 'application/json' };
    if (cookie) headers.Cookie = cookie;
    return tangani(new Request('https://uji.example' + jalur, {
      method: metode, headers, body: JSON.stringify(isi),
    }));
  }
  async function masuk(peran) {
    const hasil = await minta('/api/masuk', null, { peran, kode: db.env.KODE_RUANG });
    assert.equal(hasil.status, 200);
    const cookie = hasil.headers.get('Set-Cookie');
    assert.match(cookie, /HttpOnly; SameSite=Strict; Path=\/; Secure/);
    return cookie.split(';')[0];
  }
  return { db, minta, masuk };
}

test('Vercel menolak konfigurasi kosong dan tidak menulis ke SQLite', async () => {
  const { db, minta } = uji();
  delete db.env.SUPABASE_SECRET_KEY;
  const hasil = await minta('/api/keadaan');
  assert.equal(hasil.status, 503);
  assert.doesNotMatch(await hasil.text(), /sb_secret|6482/);
  assert.equal(db.baris.revisi, 0);
});

test('pesan konfigurasi menyebut variabel yang bermasalah tanpa membocorkan nilainya', async () => {
  const { db, minta } = uji();
  db.env.SUPABASE_URL = 'https://contoh.invalid';
  db.env.SUPABASE_SECRET_KEY = 'sb_publishable_contoh';
  db.env.KODE_RUANG = '1234';
  const hasil = await minta('/api/masuk', null, { peran: 'istri', kode: '1234' });
  assert.equal(hasil.status, 503);
  const teks = await hasil.text();
  for (const nama of ['SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'KODE_RUANG']) {
    assert.ok(teks.includes(nama));
  }
  for (const nilai of Object.values(db.env)) assert.ok(!teks.includes(nilai));
  assert.equal(db.baris.revisi, 0);
});

test('spasi di sekeliling pengaturan Vercel tidak mengubah kode dengan nol di depan', async () => {
  const { db, minta } = uji();
  const { url, kunci } = konfigurasi({
    ...db.env,
    SUPABASE_SECRET_KEY: ' ' + db.env.SUPABASE_SECRET_KEY + '\n',
    SUPABASE_URL: db.env.SUPABASE_URL + '/  ',
  });
  assert.equal(kunci, db.env.SUPABASE_SECRET_KEY);
  assert.equal(url, db.env.SUPABASE_URL);
  db.env.KODE_RUANG = ' 0482\n';
  const hasil = await minta('/api/masuk', null, { peran: 'suami', kode: '0482' });
  assert.equal(hasil.status, 200);
});

test('tanpa sandi reset yang aman, kedua HP tetap bisa menyimpan tetapi reset ditolak', async () => {
  for (const sandi of [undefined, 'pendek', '            ']) {
    const { db, masuk, minta } = uji();
    db.env.KATA_SANDI_RESET = sandi;
    const suami = await masuk('suami');
    const istri = await masuk('istri');
    for (const cookie of [suami, istri]) {
      assert.equal((await minta('/api/simpan', cookie, { jawaban: jawabanLengkap() })).status, 200);
      assert.equal((await minta('/api/selesai', cookie, {})).status, 200);
    }
    const revisi = db.baris.revisi;
    const hasil = await minta('/api/refleksi?apiPath=reset', suami, { kataSandi: sandi });
    assert.equal(hasil.status, 503);
    assert.match(await hasil.text(), /KATA_SANDI_RESET/);
    assert.equal(db.baris.revisi, revisi);
    assert.equal((await minta('/api/hasil', istri)).status, 200);
  }
});

test('modul pribadi dan data hanya tersedia setelah masuk termasuk lewat rewrite', async () => {
  const { minta, masuk } = uji();
  for (const jalur of ['/api/foto', '/api/hasil', '/src/content/pertanyaan.js', '/api/refleksi?contentFile=emoji.js']) {
    assert.equal((await minta(jalur)).status, 401);
  }
  const cookie = await masuk('suami');
  const modul = await minta('/api/refleksi?contentFile=emoji.js', cookie);
  assert.equal(modul.status, 200);
  assert.match(modul.headers.get('cache-control'), /no-store/);
  assert.equal((await minta('/api/refleksi?contentFile=..%2Fserver.js', cookie)).status, 404);
  const keadaan = await (await minta('/api/refleksi?apiPath=keadaan', cookie)).json();
  assert.equal(keadaan.peran, 'suami');
  assert.deepEqual(keadaan.versi, { foto: 0, komitmen: 0 });
  await masuk('suami');
  assert.equal((await minta('/api/keadaan', cookie)).status, 401);
});

test('percobaan kode salah tetap dibatasi di seluruh instance', async () => {
  const { minta, db } = uji();
  for (let i = 0; i < 10; i++) {
    assert.equal((await minta('/api/masuk', null, { peran: 'istri', kode: '0000' })).status, 401);
  }
  assert.equal((await minta('/api/masuk', null, { peran: 'suami', kode: db.env.KODE_RUANG })).status, 429);
});

test('dua HP menulis bersamaan, kedua jawaban bertahan dan tetap terpisah', async () => {
  const { db, masuk, minta } = uji();
  const suami = await masuk('suami');
  const istri = await masuk('istri');
  const simpan = (cookie, isi) => minta('/api/simpan', cookie, { jawaban: { 'momen-berat': isi } });
  const hasil = await Promise.all([simpan(suami, 'satu'), simpan(istri, 'dua')]);
  assert.deepEqual(hasil.map((item) => item.status), [200, 200]);
  assert.ok(db.benturan > 0);
  assert.deepEqual(await (await minta('/api/jawaban', suami)).json(), { 'momen-berat': 'satu' });
  assert.deepEqual(await (await minta('/api/jawaban', istri)).json(), { 'momen-berat': 'dua' });
  assert.equal((await minta('/api/hasil', suami)).status, 403);
  db.gagalTulis = true;
  assert.equal((await simpan(suami, 'hilang')).status, 503);
  assert.deepEqual(await (await minta('/api/jawaban', suami)).json(), { 'momen-berat': 'satu' });
});

test('unggahan gagal tidak membuat foto kosong, foto privat hanya dihapus pemilik', async () => {
  const { db, masuk, minta } = uji();
  const a = await masuk('suami');
  const b = await masuk('istri');
  db.gagalUnggah = true;
  assert.equal((await minta('/api/foto', a, foto)).status, 503);
  assert.deepEqual(await (await minta('/api/foto', b)).json(), []);
  db.gagalUnggah = false;
  assert.equal((await minta('/api/foto', a, foto)).status, 200);
  const [item] = await (await minta('/api/foto', b)).json();
  assert.equal(item.berkas, undefined);
  assert.equal(db.foto.size, 1);
  const gambar = await minta('/api/refleksi?apiPath=foto%2Fgambar&id=' + item.id, b);
  assert.equal(gambar.headers.get('Content-Type'), 'image/jpeg');
  assert.deepEqual(Buffer.from(await gambar.arrayBuffer()), jpeg);
  assert.equal((await minta('/api/foto', b, { id: item.id }, 'DELETE')).status, 403);
  assert.equal((await minta('/api/foto', a, { id: item.id }, 'DELETE')).status, 200);
  assert.equal(db.foto.size, 0);
});

test('hasil, kapsul, komitmen dan cadangan reset tetap berfungsi melalui API cloud', async () => {
  const { db, masuk, minta } = uji();
  const a = await masuk('suami');
  const b = await masuk('istri');
  for (const cookie of [a, b]) {
    assert.equal((await minta('/api/simpan', cookie, { jawaban: jawabanLengkap() })).status, 200);
    assert.equal((await minta('/api/selesai', cookie, {})).status, 200);
    assert.equal((await minta('/api/simpan', cookie, { posisi: 'momen-berat' })).status, 403);
  }
  const hasil = await minta('/api/hasil', a);
  assert.equal(hasil.status, 200);
  assert.doesNotMatch(await hasil.text(), /isi surat rahasia/);
  await minta('/api/komitmen', b, { teks: 'Liburan' });
  assert.equal((await (await minta('/api/komitmen', a)).json())[0].teks, 'Liburan');
  await minta('/api/foto', b, foto);
  const reset = () => minta('/api/reset', a, { kataSandi: db.env.KATA_SANDI_RESET });
  db.gagalCadangan = true;
  assert.equal((await reset()).status, 503);
  assert.equal((await minta('/api/hasil', a)).status, 200);
  db.gagalCadangan = false;
  assert.equal((await reset()).status, 200);
  assert.equal(db.cadangan.length, 1);
  assert.equal(db.cadangan[0].jawaban.suami['surat-kapsul-waktu'], 'isi surat rahasia');
  assert.deepEqual(await (await minta('/api/jawaban', b)).json(), {});
  assert.equal((await (await minta('/api/foto', a)).json()).length, 1);
});

test('salinan lokal memuat foto dan jawaban tanpa sesi serta kunci server', async (t) => {
  const { mkdtemp, readFile, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { cadangkan } = await import('../scripts/cadangkan-supabase.js');
  const folder = await mkdtemp(join(tmpdir(), 'uji-salinan-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const { db, masuk, minta } = uji();
  const cookie = await masuk('suami');
  await minta('/api/simpan', cookie, { jawaban: { 'momen-berat': 'contoh' } });
  await minta('/api/foto', cookie, foto);
  const revisi = db.baris.revisi;
  const lokasi = await cadangkan(db.env, folder, db.kirim);
  const teks = await readFile(join(lokasi, 'ruang.json'), 'utf8');
  const isi = JSON.parse(teks);
  assert.doesNotMatch(teks, /sb_secret|sidik_token/);
  assert.equal(isi.jawaban.suami['momen-berat'], 'contoh');
  assert.deepEqual(await readFile(join(lokasi, 'foto', isi.foto[0].berkas)), jpeg);
  assert.equal(db.baris.revisi, revisi);
});
