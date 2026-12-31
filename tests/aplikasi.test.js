// Menguji server lewat HTTP seperti dua HP sungguhan, termasuk percobaan curang yang harus gagal.

import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, test } from 'node:test';
import { buatAplikasi } from '../server/aplikasi.js';
import { jawabanLengkap } from './contoh.js';

const KODE = '4821';
const KATA_SANDI = 'sandi-uji';
const FOTO_JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]).toString('base64');

let aplikasi;
let folderData;
let alamat;
let waktu;

async function nyalakan() {
  aplikasi = buatAplikasi({ folderData, kodeRuang: KODE, kataSandiReset: KATA_SANDI, sekarang: () => waktu });
  await new Promise((siap) => aplikasi.server.listen(0, '127.0.0.1', siap));
  alamat = `http://127.0.0.1:${aplikasi.server.address().port}`;
}

beforeEach(async () => {
  waktu = Date.parse('2026-12-31T20:00:00+07:00');
  folderData = mkdtempSync(join(tmpdir(), 'refleksi-'));
  await nyalakan();
});

afterEach(() => {
  aplikasi.tutup();
  rmSync(folderData, { recursive: true });
});

async function minta(metode, jalur, { isi, cookie, jenis = 'application/json' } = {}) {
  const balasan = await fetch(alamat + jalur, {
    method: metode,
    headers: { ...(cookie && { cookie }), ...(isi !== undefined && { 'content-type': jenis }) },
    body: isi === undefined ? undefined : JSON.stringify(isi),
  });
  const teks = await balasan.text();
  return { status: balasan.status, teks, balasan, data: balasan.headers.get('content-type')?.includes('json') ? JSON.parse(teks) : null };
}

async function masuk(peran, kode = KODE) {
  const { balasan, status } = await minta('POST', '/api/masuk', { isi: { peran, kode } });
  return { status, cookie: balasan.headers.get('set-cookie')?.split(';')[0], lengkap: balasan.headers.get('set-cookie') };
}

async function isiDanSelesai(peran, jawaban = jawabanLengkap()) {
  const { cookie } = await masuk(peran);
  await minta('POST', '/api/simpan', { cookie, isi: { jawaban } });
  assert.equal((await minta('POST', '/api/selesai', { cookie, isi: {} })).status, 200);
  return cookie;
}

test('tanpa kode yang benar tidak ada yang bisa dibuka', async () => {
  assert.equal((await masuk('suami', '0000')).status, 401);
  assert.equal((await masuk('tetangga')).status, 400);
  const jalurPribadi = ['/api/keadaan', '/api/jawaban', '/api/hasil', '/api/foto', '/api/foto/gambar?id=1', '/api/komitmen', '/api/kabar', '/src/content/pertanyaan.js', '/src/content/emoji.js'];
  for (const jalur of jalurPribadi) {
    const { status, teks } = await minta('GET', jalur);
    assert.equal(status, 401, jalur);
    assert.doesNotMatch(teks, /Shaquel|Arsa/);
  }
  assert.equal((await minta('GET', '/api/keadaan', { cookie: 'sesi=palsu' })).status, 401);
});

test('cookie sesi tidak terbaca skrip dan tidak ikut ke situs lain', async () => {
  const { lengkap } = await masuk('suami');
  assert.match(lengkap, /HttpOnly/);
  assert.match(lengkap, /SameSite=Strict/);
});

test('menebak kode berkali-kali dihentikan, lalu boleh lagi setelah 15 menit', async () => {
  for (let i = 0; i < 10; i += 1) assert.equal((await masuk('istri', '1111')).status, 401);
  assert.equal((await masuk('istri')).status, 429);
  waktu += 15 * 60 * 1000;
  assert.equal((await masuk('istri')).status, 200);
});

test('menyalakan ulang server tidak menghapus hitungan kode salah', async () => {
  for (let i = 0; i < 10; i++) await masuk('istri', '0000');
  aplikasi.tutup();
  await nyalakan();
  assert.equal((await masuk('istri')).status, 429);
});

test('cookie hanya dikirim lewat HTTPS bila aplikasi dibuka lewat proxy HTTPS', async () => {
  const balasan = await fetch(`${alamat}/api/masuk`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-proto': 'https' },
    body: JSON.stringify({ peran: 'istri', kode: KODE }),
  });
  assert.match(balasan.headers.get('set-cookie'), /; Secure/);
  assert.doesNotMatch((await masuk('suami')).lengkap, /Secure/);
});

test('masuk di HP lain mengeluarkan HP sebelumnya untuk peran yang sama', async () => {
  const lama = await masuk('istri');
  const baru = await masuk('istri');
  assert.equal((await minta('GET', '/api/keadaan', { cookie: lama.cookie })).status, 401);
  assert.equal((await minta('GET', '/api/keadaan', { cookie: baru.cookie })).status, 200);
});

test('sesi berakhir setelah 7 hari dan setelah keluar', async () => {
  const { cookie } = await masuk('suami');
  waktu += 7 * 24 * 60 * 60 * 1000;
  assert.equal((await minta('GET', '/api/keadaan', { cookie })).status, 401);
  const lagi = await masuk('suami');
  await minta('POST', '/api/keluar', { cookie: lagi.cookie, isi: {} });
  assert.equal((await minta('GET', '/api/keadaan', { cookie: lagi.cookie })).status, 401);
});

test('jawaban tersimpan, bertahan setelah server mati, dan pasangan hanya melihat statusnya', async () => {
  const suami = await masuk('suami');
  const istri = await masuk('istri');
  assert.equal((await minta('GET', '/api/keadaan', { cookie: istri.cookie })).data.pasangan.status, 'belum');

  await minta('POST', '/api/simpan', { cookie: suami.cookie, isi: { posisi: 'bahasa-kasih', jawaban: { 'momen-berat': 'rahasia suami' } } });
  const keadaanIstri = await minta('GET', '/api/keadaan', { cookie: istri.cookie });
  assert.equal(keadaanIstri.data.pasangan.status, 'mengisi');
  assert.equal(keadaanIstri.data.pasangan.bagian, 'B');
  assert.doesNotMatch(keadaanIstri.teks, /rahasia/);
  assert.deepEqual((await minta('GET', '/api/jawaban', { cookie: istri.cookie })).data, {});

  aplikasi.tutup();
  await nyalakan();
  assert.deepEqual((await minta('GET', '/api/jawaban', { cookie: suami.cookie })).data, { 'momen-berat': 'rahasia suami' });
});

test('jawaban tidak sah ditolak utuh dan menyebut pertanyaannya', async () => {
  const { cookie } = await masuk('suami');
  const { status, data } = await minta('POST', '/api/simpan', { cookie, isi: { jawaban: { 'momen-berat': 'sah', 'kualitas-tidur': 99 } } });
  assert.equal(status, 400);
  assert.equal(data.pertanyaanId, 'kualitas-tidur');
  assert.deepEqual((await minta('GET', '/api/jawaban', { cookie })).data, {});
  for (const jawaban of [{ __proto__x: 1 }, null, { toString: 'x' }]) {
    assert.equal((await minta('POST', '/api/simpan', { cookie, isi: { jawaban } })).status, 400);
  }
  assert.equal((await minta('POST', '/api/simpan', { cookie, isi: { posisi: 'tidak-ada' } })).status, 400);
});

test('hasil terkunci sampai keduanya selesai', async () => {
  const suami = await isiDanSelesai('suami');
  assert.equal((await minta('GET', '/api/hasil', { cookie: suami })).status, 403);
  assert.equal((await minta('GET', '/api/komitmen', { cookie: suami })).status, 403);
  const istri = await isiDanSelesai('istri');
  for (const cookie of [suami, istri]) {
    const { status, data } = await minta('GET', '/api/hasil', { cookie });
    assert.equal(status, 200);
    assert.equal(data.jawaban.istri['momen-berat'], 'contoh esai');
  }
});

test('belum lengkap tidak bisa selesai, tetapi esai boleh kosong', async () => {
  const { cookie } = await masuk('suami');
  const { status, data } = await minta('POST', '/api/selesai', { cookie, isi: {} });
  assert.equal(status, 400);
  assert.match(data.pesan, /30 pertanyaan/);
  await minta('POST', '/api/simpan', { cookie, isi: { jawaban: jawabanLengkap({ 'momen-berat': '', 'aku-merasa': ['', '', ''] }) } });
  assert.equal((await minta('POST', '/api/selesai', { cookie, isi: {} })).status, 200);
});

test('jawaban bisa diubah selama pasangan belum selesai, lalu terkunci', async () => {
  const suami = await isiDanSelesai('suami');
  assert.equal((await minta('POST', '/api/simpan', { cookie: suami, isi: { jawaban: { 'momen-berat': 'baru' } } })).status, 403);
  assert.equal((await minta('POST', '/api/ubah-lagi', { cookie: suami, isi: {} })).status, 200);
  assert.equal((await minta('POST', '/api/simpan', { cookie: suami, isi: { jawaban: { 'momen-berat': 'baru' } } })).status, 200);
  await minta('POST', '/api/selesai', { cookie: suami, isi: {} });
  await isiDanSelesai('istri');
  assert.equal((await minta('POST', '/api/ubah-lagi', { cookie: suami, isi: {} })).status, 403);
});

test('reset menghapus jawaban berdua, menyimpan salinan, dan membiarkan foto', async () => {
  const suami = await isiDanSelesai('suami');
  await minta('POST', '/api/foto', { cookie: suami, isi: { bulan: 3, keterangan: 'Piknik', gambar: FOTO_JPEG } });
  await isiDanSelesai('istri');
  await minta('POST', '/api/komitmen', { cookie: suami, isi: { teks: 'Kencan Jumat' } });

  assert.equal((await minta('POST', '/api/reset', { cookie: suami, isi: { kataSandi: KATA_SANDI } })).status, 200);
  assert.deepEqual((await minta('GET', '/api/jawaban', { cookie: suami })).data, {});
  assert.equal((await minta('GET', '/api/keadaan', { cookie: suami })).data.saya.status, 'belum');
  assert.deepEqual((await minta('GET', '/api/foto', { cookie: suami })).data.length, 1);
  assert.equal((await minta('GET', '/api/hasil', { cookie: suami })).status, 403);

  const [salinan] = readdirSync(join(folderData, 'cadangan'));
  const cadangan = new DatabaseSync(join(folderData, 'cadangan', salinan));
  assert.equal(cadangan.prepare("SELECT COUNT(*) AS jumlah FROM jawaban WHERE pertanyaan_id = 'surat-kapsul-waktu'").get().jumlah, 2);
  assert.equal(cadangan.prepare('SELECT COUNT(*) AS jumlah FROM komitmen').get().jumlah, 1);
  cadangan.close();
});

test('reset ditolak tanpa masuk, dengan kata sandi salah, dan sebelum hasil terbuka', async () => {
  const reset = (cookie, kataSandi) => minta('POST', '/api/reset', { cookie, isi: { kataSandi } });
  const suami = await isiDanSelesai('suami');
  assert.equal((await reset(suami, KATA_SANDI)).status, 403);
  await isiDanSelesai('istri');
  assert.equal((await reset(undefined, KATA_SANDI)).status, 401);
  for (const salah of ['', undefined, 123, KODE]) assert.equal((await reset(suami, salah)).status, 403);
  assert.equal((await minta('GET', '/api/hasil', { cookie: suami })).status, 200);
  for (let i = 0; i < 6; i += 1) await reset(suami, 'salah');
  assert.equal((await reset(suami, KATA_SANDI)).status, 429);
});

test('surat kapsul waktu tidak bocor sebelum 31 Desember 2027', async () => {
  const suami = await isiDanSelesai('suami');
  const istri = await isiDanSelesai('istri');
  waktu = Date.parse('2027-12-30T23:59:59+07:00');
  const { cookie } = await masuk('suami');
  for (const jalur of ['/api/hasil', '/api/jawaban', '/api/keadaan']) {
    assert.doesNotMatch((await minta('GET', jalur, { cookie })).teks, /isi surat rahasia/, jalur);
  }
  waktu = Date.parse('2027-12-31T00:00:00+07:00');
  const { data } = await minta('GET', '/api/hasil', { cookie });
  assert.equal(data.suratTerbuka, true);
  assert.equal(data.jawaban.istri['surat-kapsul-waktu'], 'isi surat rahasia');
  assert.ok(suami && istri);
});

test('foto: hanya JPEG, nama berkas dibuat server, dan hanya pemilik yang bisa menghapus', async () => {
  const suami = await masuk('suami');
  const istri = await masuk('istri');
  const tambah = (cookie, isi) => minta('POST', '/api/foto', { cookie, isi: { bulan: 3, keterangan: 'Piknik', gambar: FOTO_JPEG, ...isi } });

  assert.equal((await tambah(suami.cookie, { gambar: Buffer.from('<script>').toString('base64') })).status, 400);
  assert.equal((await tambah(suami.cookie, { gambar: undefined })).status, 400);
  assert.equal((await tambah(suami.cookie, { bulan: 13 })).status, 400);
  assert.equal((await tambah(suami.cookie, { keterangan: 'a'.repeat(81) })).status, 400);
  assert.equal((await tambah(suami.cookie, { berkas: '../../server.js' })).status, 200);
  assert.match(readdirSync(join(folderData, 'foto'))[0], /^[0-9a-f]{32}\.jpg$/);

  const [foto] = (await minta('GET', '/api/foto', { cookie: istri.cookie })).data;
  assert.deepEqual({ keterangan: foto.keterangan, peran: foto.peran, berkas: foto.berkas }, { keterangan: 'Piknik', peran: 'suami', berkas: undefined });
  const gambar = await minta('GET', `/api/foto/gambar?id=${foto.id}`, { cookie: istri.cookie });
  assert.equal(gambar.balasan.headers.get('content-type'), 'image/jpeg');
  assert.equal((await minta('GET', '/api/foto/gambar?id=../refleksi.db', { cookie: istri.cookie })).status, 404);

  assert.equal((await minta('DELETE', '/api/foto', { cookie: istri.cookie, isi: { id: foto.id } })).status, 403);
  assert.equal((await minta('DELETE', '/api/foto', { cookie: suami.cookie, isi: { id: foto.id } })).status, 200);
  assert.deepEqual(readdirSync(join(folderData, 'foto')), []);
});

test('komitmen bisa disunting berdua', async () => {
  const suami = await isiDanSelesai('suami');
  const istri = await isiDanSelesai('istri');
  assert.equal((await minta('POST', '/api/komitmen', { cookie: suami, isi: { teks: '   ' } })).status, 400);
  await minta('POST', '/api/komitmen', { cookie: suami, isi: { teks: 'Kencan di rumah' } });
  const [komitmen] = (await minta('GET', '/api/komitmen', { cookie: istri })).data;
  await minta('PUT', '/api/komitmen', { cookie: istri, isi: { id: komitmen.id, teks: 'Kencan tiap Jumat', tercapai: true } });
  assert.deepEqual((await minta('GET', '/api/komitmen', { cookie: suami })).data, [{ id: komitmen.id, teks: 'Kencan tiap Jumat', tercapai: true }]);
  await minta('DELETE', '/api/komitmen', { cookie: istri, isi: { id: komitmen.id } });
  assert.equal((await minta('PUT', '/api/komitmen', { cookie: suami, isi: { id: komitmen.id, teks: 'x', tercapai: false } })).status, 404);
});

test('kiriman palsu, rusak, dan terlalu besar ditolak', async () => {
  const { cookie } = await masuk('suami');
  assert.equal((await minta('POST', '/api/selesai', { cookie, isi: {}, jenis: 'text/plain' })).status, 400);
  const rusak = await fetch(`${alamat}/api/simpan`, { method: 'POST', headers: { cookie, 'content-type': 'application/json' }, body: '{rusak' });
  assert.equal(rusak.status, 400);
  const besar = await minta('POST', '/api/foto', { cookie, isi: { gambar: 'a'.repeat(7 * 1024 * 1024) } }).catch(() => ({ status: 413 }));
  assert.equal(besar.status, 413);
});

test('berkas di luar folder tampilan tidak bisa diambil', async () => {
  const { cookie } = await masuk('suami');
  for (const jalur of ['/../.env', '/..%2f.env', '/server.js', '/data/refleksi.db', '/src/..%2fserver.js', '/src/content/..%2f..%2fserver.js']) {
    assert.equal((await minta('GET', jalur, { cookie })).status, 404, jalur);
  }
});

test('perubahan status dikabarkan langsung tanpa membawa isi jawaban', async () => {
  const suami = await masuk('suami');
  const istri = await masuk('istri');
  const kabar = await fetch(`${alamat}/api/kabar`, { headers: { cookie: istri.cookie } });
  const pembaca = kabar.body.pipeThrough(new TextDecoderStream()).getReader();
  await pembaca.read();
  await minta('POST', '/api/simpan', { cookie: suami.cookie, isi: { posisi: 'momen-berat', jawaban: { 'momen-berat': 'rahasia' } } });
  const { value } = await pembaca.read();
  assert.equal(value, 'data: status\n\n');
  await pembaca.cancel();
});
