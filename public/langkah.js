// Urutan layar dari awal sampai siap selesai. Kuis memakai dua layar: jawaban sendiri, lalu tebakan.

import { BAGIAN } from '/bersama/pertanyaan.js';
import { SEMUA_PERTANYAAN } from '/bersama/aturan.js';

function layarPertanyaan(pertanyaan, bagian) {
  const nomor = SEMUA_PERTANYAAN.findIndex(({ id }) => id === pertanyaan.id) + 1;
  const dasar = { jenis: 'tanya', alamat: `tanya/${pertanyaan.id}`, pertanyaan, bagian, nomor, posisi: pertanyaan.id };
  if (pertanyaan.tipe !== 'kuis') return [dasar];
  return [
    { ...dasar, sisi: 'saya' },
    { ...dasar, sisi: 'tebakan', alamat: `${dasar.alamat}/tebakan` },
  ];
}

export const LANGKAH = [
  ...BAGIAN.flatMap((bagian, urutan) => [
    { jenis: 'pembuka', alamat: `bagian/${bagian.kode}`, bagian, urutan, posisi: bagian.pertanyaan[0].id },
    ...bagian.pertanyaan.flatMap((pertanyaan) => layarPertanyaan(pertanyaan, bagian)),
  ]),
  { jenis: 'periksa', alamat: 'periksa' },
];

export const cariLangkah = (alamat) => LANGKAH.find((langkah) => langkah.alamat === alamat);
export const langkahSetelah = (langkah) => LANGKAH[LANGKAH.indexOf(langkah) + 1];
export const langkahSebelum = (langkah) => LANGKAH[LANGKAH.indexOf(langkah) - 1];
