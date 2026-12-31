// Grafik kecil di halaman Hasil: tiga cincin ringkasan dan garis banding dua nilai.

import { gambarSvg, h } from '../lib/elemen.js';
import { petakEmoji } from './petak-emoji.js';
import { munculSaatTerlihat } from '../lib/gerak.js';

const UKURAN_CINCIN = 148;
const JARI_TERLUAR = 63;
const JARAK_CINCIN = 21;

// cincin: [{ kelas, persen }], dari yang terluar. Angkanya ditulis di sampingnya, jadi gambarnya tidak dibacakan.
export function grafikCincin(cincin) {
  const lingkaran = (urutan, atribut) => gambarSvg('circle', { cx: UKURAN_CINCIN / 2, cy: UKURAN_CINCIN / 2, r: JARI_TERLUAR - urutan * JARAK_CINCIN, ...atribut });
  return gambarSvg(
    'svg',
    { viewBox: `0 0 ${UKURAN_CINCIN} ${UKURAN_CINCIN}`, class: 'cincin', 'aria-hidden': 'true' },
    cincin.map(({ kelas, persen }, urutan) => [
      lingkaran(urutan, { class: `lintasan ${kelas}` }),
      lingkaran(urutan, { class: `terisi ${kelas}`, pathLength: 100, ukuran: { '--panjang': persen, '--urutan': urutan } }),
    ]),
  );
}

// baris: [{ nama, emoji, suami, istri, ujung?, tanda? }]. Tiap nilai tertulis, jadi grafiknya tidak perlu tabel terpisah.
export function garisBanding(baris, tertinggi) {
  const letak = (nilai) => (nilai - 1) / (tertinggi - 1);
  return h(
    'ul',
    { class: 'kelompok garis-banding' },
    baris.map(({ nama, emoji, suami, istri, ujung, tanda }) =>
      munculSaatTerlihat(
        h(
          'li',
          { class: suami === istri ? 'sama' : '', ukuran: { '--letak-suami': letak(suami), '--letak-istri': letak(istri), '--kiri': letak(Math.min(suami, istri)), '--kanan': letak(Math.max(suami, istri)) } },
          h('p', { class: 'nama-isian' }, petakEmoji(emoji), h('span', {}, nama, tanda && h('span', { class: 'tanda' }, tanda))),
          nilaiBanding(suami, istri),
          h('div', { class: 'jalur', 'aria-hidden': 'true' }, h('span', { class: 'rentang' }), h('span', { class: 'titik titik-suami' }), h('span', { class: 'titik titik-istri' })),
          ujung && h('p', { class: 'ujung redup' }, h('span', {}, ujung[0]), h('span', {}, ujung[1])),
        ),
      ),
    ),
  );
}

export function nilaiBanding(suami, istri) {
  const nilai = (peran, isi) => h('span', { class: `milik-${peran}`, 'aria-label': `${peran} ${isi}`, role: 'img' }, String(isi));
  return h('p', { class: 'nilai-banding' }, nilai('suami', suami), nilai('istri', istri));
}

export const legenda = () => h('p', { class: 'legenda' }, h('span', { class: 'milik-suami' }, 'Suami'), h('span', { class: 'milik-istri' }, 'Istri'));
