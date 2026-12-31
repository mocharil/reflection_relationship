// Emoji dicari lewat teks pilihan atau id, jadi teks yang diubah membuat emojinya hilang diam-diam.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SEMUA_PERTANYAAN } from '../src/lib/aturan.js';
import { denganEmoji, EMOJI } from '../src/content/emoji.js';
import { BAGIAN } from '../src/content/pertanyaan.js';

test('tiap emoji milik satu poin yang masih ada', () => {
  const poin = [...BAGIAN.map(({ kode }) => `bagian-${kode}`), ...SEMUA_PERTANYAAN.flatMap(({ id, pilihan = [], isian = [] }) => [id, ...pilihan, ...isian])];
  assert.deepEqual(Object.keys(EMOJI).filter((kunci) => !poin.includes(kunci)), []);
});

test('poin tanpa emoji tetap memakai teksnya saja', () => {
  assert.equal(denganEmoji('Sabar'), '🐢 Sabar');
  assert.equal(denganEmoji('Pilihan baru'), 'Pilihan baru');
});
