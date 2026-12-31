import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BATAS_HURUF,
  cariPertanyaan,
  isiSebutan,
  nilaiSah,
  periksaDaftarPertanyaan,
  SEMUA_PERTANYAAN,
  sudahTerjawab,
} from '../src/lib/aturan.js';
import { BAGIAN } from '../src/content/pertanyaan.js';

test('daftar pertanyaan utuh dan jumlahnya sesuai kesepakatan', () => {
  periksaDaftarPertanyaan();
  assert.equal(SEMUA_PERTANYAAN.length, 50);
  assert.throws(() => periksaDaftarPertanyaan([{ id: 'a', tipe: 'esai', teks: 'x' }, { id: 'a', tipe: 'esai', teks: 'y' }]), /dua kali/);
  assert.throws(() => periksaDaftarPertanyaan([{ id: 'a', tipe: 'essai', teks: 'x' }]), /tidak dikenal/);
});

test('area bertumbuh dimulai dari diri sendiri dan memakai bahasa lembut', () => {
  const bertumbuh = BAGIAN.find(({ kode }) => kode === 'D');
  assert.equal(bertumbuh.pertanyaan[0].id, 'perbaiki-diri');
  assert.doesNotMatch(JSON.stringify(BAGIAN), /\bselalu\b|\btidak pernah\b/i);
});

test('sebutan pasangan mengikuti pembaca', () => {
  assert.equal(isiSebutan('{pasanganmu} sebagai {orangTua}', 'suami'), 'istrimu sebagai ibu');
  assert.equal(isiSebutan('{pasanganmu} sebagai {orangTua}', 'istri'), 'suamimu sebagai ayah');
  for (const { teks, tebakan = '' } of SEMUA_PERTANYAAN) assert.doesNotMatch(isiSebutan(teks + tebakan, 'suami'), /[{}]/);
});

test('nilai di luar batas ditolak', () => {
  const skala = cariPertanyaan('kualitas-tidur');
  for (const buruk of [0, 6, -1, 2.5, '3', null, 1e9]) assert.equal(nilaiSah(skala, buruk), false, String(buruk));
  assert.equal(nilaiSah(skala, 5), true);

  const slider = cariPertanyaan('rapor-keuangan');
  assert.equal(nilaiSah(slider, 10), true);
  assert.equal(nilaiSah(slider, 11), false);

  const esai = cariPertanyaan('momen-berat');
  assert.equal(nilaiSah(esai, ''), true);
  assert.equal(nilaiSah(esai, 'a'.repeat(BATAS_HURUF.esai + 1)), false);

  const sifat = cariPertanyaan('tiga-sifat');
  assert.equal(nilaiSah(sifat, ['Sabar', 'Sabar']), false);
  assert.equal(nilaiSah(sifat, ['Sabar', 'Galak']), false);
  assert.equal(nilaiSah(sifat, ['Sabar', 'Lucu', 'Jujur', 'Berani']), false);

  const kuis = cariPertanyaan('bahasa-kasih');
  assert.equal(nilaiSah(kuis, { saya: 'Waktu berdua' }), true);
  assert.equal(nilaiSah(kuis, { saya: 'Lainnya' }), false);
  assert.equal(nilaiSah(kuis, { saya: 'Waktu berdua', catatan: 'x' }), false);
  assert.equal(nilaiSah(kuis, null), false);
});

test('kuis baru terjawab setelah kedua sisinya diisi, isian cukup satu kolom', () => {
  const kuis = cariPertanyaan('bahasa-kasih');
  assert.equal(sudahTerjawab(kuis, { saya: 'Waktu berdua' }), false);
  assert.equal(sudahTerjawab(kuis, { saya: 'Waktu berdua', tebakan: 'Hadiah kecil' }), true);
  assert.equal(sudahTerjawab(cariPertanyaan('aku-merasa'), ['', ' ', '']), false);
  assert.equal(sudahTerjawab(cariPertanyaan('aku-merasa'), ['', 'x', '']), true);
  assert.equal(sudahTerjawab(kuis, undefined), false);
});
