// Jawaban lengkap buatan untuk pengujian.

import { SEMUA_PERTANYAAN } from '../src/lib/aturan.js';

const NILAI_CONTOH = {
  esai: () => 'contoh esai',
  pendek: () => 'hangat',
  surat: () => 'isi surat rahasia',
  isian: ({ isian }) => isian.map(() => 'contoh isian'),
  pilihan: ({ pilihan }) => pilihan[0],
  sifat: ({ pilihan }) => pilihan.slice(0, 3),
  kuis: ({ pilihan }) => ({ saya: pilihan[0], tebakan: pilihan[0] }),
  skala: () => 3,
  slider: () => 7,
};

export function jawabanLengkap(perubahan = {}) {
  const dasar = Object.fromEntries(SEMUA_PERTANYAAN.map((pertanyaan) => [pertanyaan.id, NILAI_CONTOH[pertanyaan.tipe](pertanyaan)]));
  return { ...dasar, ...perubahan };
}
