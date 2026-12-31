// Hitungan halaman Hasil: keselarasan, skor kuis, rapor, sorotan, dan pemantik obrolan. Tidak membaca atau menyimpan apa pun.

import { cariPertanyaan, gantiKata, NILAI_SKALA_TERTINGGI, NILAI_SLIDER_TERTINGGI, SEMUA_PERTANYAAN } from '../src/lib/aturan.js';
import { PEMANTIK_CADANGAN } from '../src/content/pertanyaan.js';

const JUMLAH_PEMANTIK = 5;
const SELISIH_BAHAN_OBROLAN = 2;
// Pilihan yang berbeda tidak punya jarak angka, jadi dianggap setara dengan setengah rentang skala.
const JARAK_PILIHAN_BERBEDA = 0.5;

const rataRata = (nilai) => nilai.reduce((jumlah, satu) => jumlah + satu, 0) / nilai.length;
const bertipe = (tipe) => SEMUA_PERTANYAAN.filter((pertanyaan) => pertanyaan.tipe === tipe);

export function hitungHasil(suami, istri) {
  const meleset = [...tebakanMeleset('suami', suami, istri), ...tebakanMeleset('istri', istri, suami)];
  const jumlahSoal = bertipe('kuis').length;
  const skor = (penebak) => jumlahSoal - meleset.filter((tebakan) => tebakan.penebak === penebak).length;

  const rapor = hitungRapor(suami, istri);

  return {
    selaras: hitungSelaras(suami, istri),
    kuis: { jumlahSoal, skor: { suami: skor('suami'), istri: skor('istri') }, meleset },
    rapor,
    rataRata: { suami: rataRata(rapor.map((area) => area.suami)), istri: rataRata(rapor.map((area) => area.istri)) },
    sorotan: pilihSorotan(rapor),
    pemantik: pilihPemantik(suami, istri),
  };
}

function tebakanMeleset(penebak, jawabanPenebak, jawabanPasangan) {
  return bertipe('kuis')
    .map(({ id }) => ({ penebak, id, tebakan: jawabanPenebak[id].tebakan, sebenarnya: jawabanPasangan[id].saya }))
    .filter(({ tebakan, sebenarnya }) => tebakan !== sebenarnya);
}

function hitungRapor(suami, istri) {
  return bertipe('slider').map(({ id, area }) => ({
    id,
    area,
    suami: suami[id],
    istri: istri[id],
    bahanObrolan: Math.abs(suami[id] - istri[id]) >= SELISIH_BAHAN_OBROLAN,
  }));
}

// Seberapa dekat jawaban angka kalian: 100 berarti semua nilainya sama persis.
function hitungSelaras(suami, istri) {
  const berangka = [...bertipe('skala'), ...bertipe('slider')];
  const jarak = berangka.map(({ id }) => jarakJawaban(id, suami[id], istri[id]));
  return { persen: Math.round((1 - rataRata(jarak)) * 100), jumlahPertanyaan: berangka.length };
}

function pilihSorotan(rapor) {
  const nilaiBerdua = ({ suami, istri }) => rataRata([suami, istri]);
  const selisih = ({ suami, istri }) => Math.abs(suami - istri);
  const menurutNilai = [...rapor].sort((a, b) => nilaiBerdua(b) - nilaiBerdua(a));
  const terkuat = menurutNilai[0];
  const terendah = menurutNilai.at(-1);
  const palingBeda = [...rapor].sort((a, b) => selisih(b) - selisih(a))[0];
  // Kalau semua area sama nilainya, tidak ada yang pantas disebut terendah atau paling berbeda.
  return {
    terkuat: terkuat.id,
    perluDirawat: nilaiBerdua(terendah) < nilaiBerdua(terkuat) ? terendah.id : null,
    palingBeda: palingBeda.bahanObrolan ? palingBeda.id : null,
  };
}

export function pilihPemantik(suami, istri) {
  const dariSelisih = SEMUA_PERTANYAAN.filter(({ pemantik }) => pemantik)
    .map(({ id, pemantik }) => ({
      jarak: jarakJawaban(id, suami[id], istri[id]),
      teks: gantiKata(pemantik, { suami: suami[id], istri: istri[id] }),
    }))
    .filter(({ jarak }) => jarak > 0)
    .sort((a, b) => b.jarak - a.jarak)
    .map(({ teks }) => teks);

  return [...dariSelisih, ...PEMANTIK_CADANGAN].slice(0, JUMLAH_PEMANTIK);
}

// 0 berarti sama persis, 1 berarti sejauh mungkin.
function jarakJawaban(id, suami, istri) {
  const { tipe } = cariPertanyaan(id);
  if (tipe === 'skala') return Math.abs(suami - istri) / (NILAI_SKALA_TERTINGGI - 1);
  if (tipe === 'slider') return Math.abs(suami - istri) / (NILAI_SLIDER_TERTINGGI - 1);
  return suami === istri ? 0 : JARAK_PILIHAN_BERBEDA;
}
