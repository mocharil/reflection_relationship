import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SEMUA_PERTANYAAN } from '../src/lib/aturan.js';
import { PEMANTIK_CADANGAN } from '../src/content/pertanyaan.js';
import { hitungHasil, pilihPemantik } from '../server/hasil.js';
import { jawabanLengkap } from './contoh.js';

test('skor menghitung tebakan yang cocok dengan jawaban pasangan', () => {
  const suami = jawabanLengkap({ 'bahasa-kasih': { saya: 'Waktu berdua', tebakan: 'Hadiah kecil' } });
  const istri = jawabanLengkap({ 'bahasa-kasih': { saya: 'Bantuan nyata', tebakan: 'Waktu berdua' } });
  const { kuis } = hitungHasil(suami, istri);
  assert.deepEqual(kuis.skor, { suami: 9, istri: 10 });
  assert.deepEqual(kuis.meleset, [{ penebak: 'suami', id: 'bahasa-kasih', tebakan: 'Hadiah kecil', sebenarnya: 'Bantuan nyata' }]);
});

test('selisih 2 poin atau lebih menjadi bahan obrolan, selisih 1 tidak', () => {
  const { rapor } = hitungHasil(jawabanLengkap({ 'rapor-keuangan': 9, 'rapor-ibadah': 8 }), jawabanLengkap());
  assert.deepEqual(rapor.filter(({ bahanObrolan }) => bahanObrolan), [{ id: 'rapor-keuangan', area: 'Keuangan', suami: 9, istri: 7, bahanObrolan: true }]);
  assert.equal(rapor.length, 8);
});

test('pemantik diurutkan dari selisih terbesar dan memuat jawaban keduanya', () => {
  const suami = jawabanLengkap({ 'kualitas-tidur': 5, 'rapor-keuangan': 10 });
  const istri = jawabanLengkap({ 'kualitas-tidur': 1, 'rapor-keuangan': 6 });
  const pemantik = pilihPemantik(suami, istri);
  assert.equal(pemantik.length, 5);
  assert.match(pemantik[0], /tidur.*suami 5, istri 1/);
  assert.match(pemantik[1], /Keuangan dinilai 10 oleh suami dan 6 oleh istri/);
  assert.equal(pemantik[2], PEMANTIK_CADANGAN[0]);
});

test('jawaban yang sama persis tetap menghasilkan lima pemantik', () => {
  assert.deepEqual(pilihPemantik(jawabanLengkap(), jawabanLengkap()), PEMANTIK_CADANGAN);
});

test('keselarasan 100 bila sama persis dan 0 bila sejauh mungkin', () => {
  const semuaBernilai = (skala, slider) =>
    jawabanLengkap(
      Object.fromEntries(
        SEMUA_PERTANYAAN.filter(({ tipe }) => tipe === 'skala' || tipe === 'slider').map(({ id, tipe }) => [id, tipe === 'skala' ? skala : slider]),
      ),
    );
  assert.deepEqual(hitungHasil(jawabanLengkap(), jawabanLengkap()).selaras, { persen: 100, jumlahPertanyaan: 15 });
  assert.equal(hitungHasil(semuaBernilai(1, 1), semuaBernilai(5, 10)).selaras.persen, 0);
});

test('sorotan memilih area terkuat, terendah, dan paling berbeda', () => {
  const suami = jawabanLengkap({ 'rapor-kepercayaan': 10, 'rapor-keuangan': 4, 'rapor-ibadah': 9 });
  const istri = jawabanLengkap({ 'rapor-kepercayaan': 9, 'rapor-keuangan': 5, 'rapor-ibadah': 5 });
  const { sorotan, rataRata } = hitungHasil(suami, istri);
  assert.deepEqual(sorotan, { terkuat: 'rapor-kepercayaan', perluDirawat: 'rapor-keuangan', palingBeda: 'rapor-ibadah' });
  assert.deepEqual(rataRata, { suami: 58 / 8, istri: 54 / 8 });
});

test('nilai yang semuanya sama tidak menunjuk area terendah atau paling berbeda', () => {
  const { sorotan } = hitungHasil(jawabanLengkap(), jawabanLengkap());
  assert.equal(sorotan.perluDirawat, null);
  assert.equal(sorotan.palingBeda, null);
});
