// Aturan jawaban yang harus sama persis di server dan di HP: apa yang sah, dan kapan dianggap terjawab.

import { ANAK, BAGIAN } from '../content/pertanyaan.js';

export const PERAN = ['suami', 'istri'];
const SISI_KUIS = ['saya', 'tebakan'];
export const NILAI_SKALA_TERTINGGI = 5;
export const NILAI_SLIDER_TERTINGGI = 10;
export const BATAS_HURUF = { pendek: 60, isian: 500, esai: 5000, surat: 20000 };

const SEBUTAN = {
  suami: { pasanganmu: 'istrimu', orangTua: 'ibu' },
  istri: { pasanganmu: 'suamimu', orangTua: 'ayah' },
  berdua: { pasanganmu: 'pasanganmu', orangTua: 'ibu/ayah' },
};

export const SEMUA_PERTANYAAN = BAGIAN.flatMap((bagian) =>
  bagian.pertanyaan.map((pertanyaan) => ({ ...pertanyaan, bagian: bagian.kode })),
);

const PERTANYAAN_MENURUT_ID = new Map(SEMUA_PERTANYAAN.map((pertanyaan) => [pertanyaan.id, pertanyaan]));

export function cariPertanyaan(id) {
  return PERTANYAAN_MENURUT_ID.get(id);
}

export function pasanganDari(peran) {
  return peran === 'suami' ? 'istri' : 'suami';
}

// pembaca: 'suami', 'istri', atau 'berdua' untuk halaman hasil.
export function isiSebutan(teks, pembaca) {
  return gantiKata(teks, { ...ANAK, ...SEBUTAN[pembaca] });
}

export function gantiKata(teks, pengganti) {
  return teks.replace(/\{(\w+)\}/g, (utuh, kata) => pengganti[kata] ?? utuh);
}

const teksMaksimal = (batas) => (nilai) => typeof nilai === 'string' && nilai.length <= batas;
const bilanganSampai = (tertinggi) => (nilai) => Number.isInteger(nilai) && nilai >= 1 && nilai <= tertinggi;
const adaIsinya = (teks) => teks.trim() !== '';
const sudahDipilih = () => true;

const ATURAN_TIPE = {
  esai: { bolehDilewati: true, sah: teksMaksimal(BATAS_HURUF.esai), terjawab: adaIsinya },
  pendek: { bolehDilewati: true, sah: teksMaksimal(BATAS_HURUF.pendek), terjawab: adaIsinya },
  surat: { bolehDilewati: true, sah: teksMaksimal(BATAS_HURUF.surat), terjawab: adaIsinya },
  isian: {
    bolehDilewati: true,
    sah: (nilai, { isian }) =>
      Array.isArray(nilai) && nilai.length === isian.length && nilai.every(teksMaksimal(BATAS_HURUF.isian)),
    terjawab: (nilai) => nilai.some(adaIsinya),
  },
  pilihan: { sah: (nilai, { pilihan }) => pilihan.includes(nilai), terjawab: sudahDipilih },
  skala: { sah: bilanganSampai(NILAI_SKALA_TERTINGGI), terjawab: sudahDipilih },
  slider: { sah: bilanganSampai(NILAI_SLIDER_TERTINGGI), terjawab: sudahDipilih },
  sifat: {
    sah: (nilai, { pilihan, jumlah }) =>
      Array.isArray(nilai) &&
      nilai.length <= jumlah &&
      new Set(nilai).size === nilai.length &&
      nilai.every((sifat) => pilihan.includes(sifat)),
    terjawab: (nilai, { jumlah }) => nilai.length === jumlah,
  },
  kuis: {
    sah: (nilai, { pilihan }) =>
      typeof nilai === 'object' &&
      nilai !== null &&
      Object.entries(nilai).every(([sisi, jawaban]) => SISI_KUIS.includes(sisi) && pilihan.includes(jawaban)),
    terjawab: (nilai) => nilai.saya !== undefined && nilai.tebakan !== undefined,
  },
};

export function nilaiSah(pertanyaan, nilai) {
  return ATURAN_TIPE[pertanyaan.tipe].sah(nilai, pertanyaan);
}

export function sudahTerjawab(pertanyaan, nilai) {
  return nilai !== undefined && ATURAN_TIPE[pertanyaan.tipe].terjawab(nilai, pertanyaan);
}

export function bolehDilewati(pertanyaan) {
  return ATURAN_TIPE[pertanyaan.tipe].bolehDilewati === true;
}

export function pertanyaanWajibKosong(jawaban) {
  return SEMUA_PERTANYAAN.filter(
    (pertanyaan) => !bolehDilewati(pertanyaan) && !sudahTerjawab(pertanyaan, jawaban[pertanyaan.id]),
  );
}

// Salah ketik di pertanyaan.js harus ketahuan saat server dinyalakan, bukan saat kalian sedang mengisi.
export function periksaDaftarPertanyaan(daftar = SEMUA_PERTANYAAN) {
  const idTerpakai = new Set();
  for (const { id, tipe, teks } of daftar) {
    if (!id || !teks) throw new Error(`Ada pertanyaan tanpa "id" atau "teks" di src/content/pertanyaan.js: ${id ?? teks}`);
    if (!ATURAN_TIPE[tipe]) throw new Error(`Tipe "${tipe}" pada pertanyaan "${id}" tidak dikenal. Periksa src/content/pertanyaan.js.`);
    if (idTerpakai.has(id)) throw new Error(`Id "${id}" dipakai dua kali. Beri id berbeda di src/content/pertanyaan.js.`);
    idTerpakai.add(id);
  }
}
