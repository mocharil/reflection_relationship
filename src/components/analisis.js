// Bagian analisis di halaman Hasil: ringkasan, rapor, keseharian, dan kuis.

import { h, ikon } from '../lib/elemen.js';
import { petakEmoji } from './petak-emoji.js';
import { hitungNaik, munculSaatTerlihat } from '../lib/gerak.js';
import { garisBanding, grafikCincin, legenda, nilaiBanding } from './grafik.js';
import { grafikRadar } from './radar.js';
import { isiSebutan, NILAI_SKALA_TERTINGGI, NILAI_SLIDER_TERTINGGI, SEMUA_PERTANYAAN } from '../lib/aturan.js';
import { denganEmoji, EMOJI } from '../content/emoji.js';

const PERSEN_SANGAT_SELARAS = 80;
const PERSEN_CUKUP_SELARAS = 60;
const angkaIndonesia = (nilai) => nilai.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const selisih = ({ suami, istri }) => Math.abs(suami - istri);
const dariYangPalingBeda = (a, b) => selisih(b) - selisih(a);

function artiSelaras(persen) {
  if (persen >= PERSEN_SANGAT_SELARAS) return 'Kalian melihat banyak hal dengan cara yang mirip.';
  if (persen >= PERSEN_CUKUP_SELARAS) return 'Kalian cukup sejalan, dengan beberapa sudut pandang yang berbeda.';
  return 'Banyak hal kalian rasakan dengan cara berbeda. Itu bahan obrolan yang baik.';
}

export function bagianSekilas({ selaras, rataRata, rapor, sorotan, kuis: { skor, jumlahSoal } }) {
  const persenKuis = (benar) => (benar / jumlahSoal) * 100;
  return [
    munculSaatTerlihat(
      h(
        'div',
        { class: 'kartu' },
        h(
          'div',
          { class: 'ringkasan-cincin' },
          grafikCincin([
            { kelas: 'selaras', persen: selaras.persen },
            { kelas: 'suami', persen: persenKuis(skor.suami) },
            { kelas: 'istri', persen: persenKuis(skor.istri) },
          ]),
          h(
            'dl',
            { class: 'keterangan-cincin' },
            keteranganCincin('selaras', 'Kedekatan jawaban', selaras.persen, (nilai) => `${Math.round(nilai)}%`),
            keteranganCincin('suami', 'Tebakan suami', skor.suami, (nilai) => `${Math.round(nilai)} dari ${jumlahSoal}`),
            keteranganCincin('istri', 'Tebakan istri', skor.istri, (nilai) => `${Math.round(nilai)} dari ${jumlahSoal}`),
          ),
        ),
        h(
          'div',
          { class: 'arti-cincin' },
          h('h3', {}, artiSelaras(selaras.persen)),
          h('p', { class: 'redup' }, `Kedekatan dihitung dari ${selaras.jumlahPertanyaan} pertanyaan bernilai angka. Ini bukan nilai hubungan kalian.`),
        ),
      ),
    ),
    h(
      'div',
      { class: 'kelompok' },
      barisSorotan('💪', 'Kekuatan kalian', rapor, sorotan.terkuat),
      barisSorotan('🌷', 'Perlu dirawat berdua', rapor, sorotan.perluDirawat),
      barisSorotan('🎭', 'Paling berbeda dirasakan', rapor, sorotan.palingBeda),
      barisNilai('📊', 'Dari 10', 'Rata-rata rapor', { suami: angkaIndonesia(rataRata.suami), istri: angkaIndonesia(rataRata.istri) }),
    ),
  ];
}

function keteranganCincin(kelas, nama, nilai, tulis) {
  return h('div', { class: kelas }, h('dt', {}, nama), hitungNaik(h('dd', {}), nilai, tulis));
}

function barisSorotan(emoji, judul, rapor, id) {
  if (!id) return null;
  const { area, suami, istri } = rapor.find((satu) => satu.id === id);
  return barisNilai(emoji, judul, area, { suami, istri });
}

function barisNilai(emoji, judul, isi, { suami, istri }) {
  return h(
    'div',
    { class: 'baris' },
    petakEmoji(emoji),
    h('p', { class: 'isi-sorotan' }, h('span', { class: 'redup' }, judul), h('strong', {}, isi)),
    nilaiBanding(suami, istri),
  );
}

export function bagianRapor(rapor) {
  const baris = [...rapor].sort(dariYangPalingBeda).map((area) => ({ ...area, nama: area.area, emoji: EMOJI[area.id], tanda: area.bahanObrolan && `beda ${selisih(area)}` }));
  const adaBahan = rapor.some(({ bahanObrolan }) => bahanObrolan);
  return [
    h('h2', {}, 'Rapor 8 area'),
    grafikRadar(rapor),
    h('h2', {}, 'Dari yang paling berbeda'),
    adaBahan && h('p', { class: 'redup' }, 'Tanda "beda" berarti selisihnya 2 poin atau lebih. Bukan masalah, hanya bahan obrolan.'),
    garisBanding(baris, NILAI_SLIDER_TERTINGGI),
  ];
}

export function bagianKeseharian({ suami, istri }) {
  const baris = SEMUA_PERTANYAAN.filter(({ tipe }) => tipe === 'skala')
    .map(({ id, teks, ujung }) => ({ nama: isiSebutan(teks, 'berdua'), emoji: EMOJI[id], ujung, suami: suami[id], istri: istri[id] }))
    .sort(dariYangPalingBeda);
  return [h('h2', {}, 'Yang dirasakan sehari-hari'), legenda(), garisBanding(baris, NILAI_SKALA_TERTINGGI)];
}

export function bagianKuis({ kuis: { meleset }, jawaban }) {
  const soal = SEMUA_PERTANYAAN.filter(({ tipe }) => tipe === 'kuis');
  return [
    h('h2', {}, 'Seberapa kenal'),
    h('p', { class: 'redup' }, meleset.length > 0 ? 'Centang berarti tebakannya tepat. Ketuk satu soal untuk melihat jawabannya.' : 'Semua tebakan tepat. Luar biasa.'),
    h('div', { class: 'kelompok' }, soal.map((satu) => rincianSoal(satu, jawaban))),
  ];
}

function rincianSoal({ id, teks }, { suami, istri }) {
  const tebakan = [
    { penebak: 'suami', ditebak: 'istri', isi: suami[id].tebakan, sebenarnya: istri[id].saya },
    { penebak: 'istri', ditebak: 'suami', isi: istri[id].tebakan, sebenarnya: suami[id].saya },
  ];
  return h(
    'details',
    {},
    h('summary', { class: 'baris' }, petakEmoji(EMOJI[id]), h('span', {}, teks), h('span', { class: 'hasil-tebakan' }, tebakan.map(lencanaTebakan)), ikon('panah', 'panah')),
    h('div', { class: 'isi-soal' }, tebakan.map(({ penebak, ditebak, isi, sebenarnya }) => h('p', {}, h('span', { class: `milik-${penebak}` }, `Tebakan ${penebak}: ${denganEmoji(isi)}`), h('br'), `Jawaban ${ditebak}: ${denganEmoji(sebenarnya)}`))),
  );
}

function lencanaTebakan({ penebak, isi, sebenarnya }) {
  const tepat = isi === sebenarnya;
  return h('span', { class: `milik-${penebak} ${tepat ? 'tepat' : 'meleset'}`, role: 'img', 'aria-label': `Tebakan ${penebak} ${tepat ? 'tepat' : 'meleset'}` }, ikon(tepat ? 'centang' : 'tutup'));
}
