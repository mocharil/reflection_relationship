// Gambar dicari lewat id pertanyaan, jadi id yang berubah di satu berkas saja membuat gambarnya hilang diam-diam.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { SEMUA_PERTANYAAN } from '../bersama/aturan.js';

const isi = readFileSync(new URL('../public/gambar.svg', import.meta.url), 'utf8');
const cari = (pola) => [...isi.matchAll(pola)].map(([, id]) => id);
const idTersedia = cari(/ id="([^"]+)"/g);

test('tiap gambar milik satu pertanyaan dan semua bagiannya ada', () => {
  const milikPertanyaan = SEMUA_PERTANYAAN.map(({ id }) => `gambar-${id}`);
  // Pertanyaan baru boleh belum punya gambar, tetapi gambar tanpa pertanyaan berarti ada id yang berubah.
  assert.deepEqual(idTersedia.filter((id) => id.startsWith('gambar-') && !milikPertanyaan.includes(id)), []);
  assert.deepEqual(cari(/href="#([^"]+)"/g).filter((id) => !idTersedia.includes(id)), []);
  assert.equal(new Set(idTersedia).size, idTersedia.length);
});
