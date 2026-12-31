// Grafik radar Rapor 8 Area: garis penuh untuk suami, garis putus-putus untuk istri.

import { gambarSvg, h } from '../lib/elemen.js';
import { munculSaatTerlihat } from '../lib/gerak.js';
import { legenda } from './grafik.js';
import { NILAI_SLIDER_TERTINGGI } from '../lib/aturan.js';

const LEBAR = 342;
const TINGGI = 240;
const JARI = 72;
const TENGAH = { x: LEBAR / 2, y: TINGGI / 2 };
const JARAK_LABEL = 7;
const TINGGI_BARIS = 19;
const LINGKARAN = [2, 4, 6, 8, 10];

export function grafikRadar(rapor) {
  const titik = (urutan, nilai) => {
    const sudut = (urutan / rapor.length) * 2 * Math.PI - Math.PI / 2;
    const jarak = (nilai / NILAI_SLIDER_TERTINGGI) * JARI;
    return { x: TENGAH.x + jarak * Math.cos(sudut), y: TENGAH.y + jarak * Math.sin(sudut) };
  };
  const bidang = (ambilNilai, kelas) =>
    gambarSvg('polygon', {
      class: kelas,
      points: rapor.map((area, urutan) => titik(urutan, ambilNilai(area))).map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '),
    });
  const ujungSumbu = rapor.map((_, urutan) => titik(urutan, NILAI_SLIDER_TERTINGGI));

  return munculSaatTerlihat(h(
    'figure',
    { class: 'radar' },
    legenda(),
    gambarSvg(
      'svg',
      { viewBox: `0 0 ${LEBAR} ${TINGGI}`, role: 'img', 'aria-label': 'Grafik radar delapan area. Angkanya ada di daftar di bawah.' },
      LINGKARAN.map((nilai) => bidang(() => nilai, 'jaring')),
      ujungSumbu.map(({ x, y }) => gambarSvg('line', { class: 'jaring', x1: TENGAH.x, y1: TENGAH.y, x2: x, y2: y })),
      bidang(({ suami }) => suami, 'bidang bidang-suami'),
      bidang(({ istri }) => istri, 'bidang bidang-istri'),
      rapor.map(({ area }, urutan) => label(area, ujungSumbu[urutan])),
    ),
  ));
}

function label(area, { x, y }) {
  const kata = area.split(' ');
  const mendatar = Math.sign(Math.round(x - TENGAH.x));
  const menurun = Math.sign(Math.round(y - TENGAH.y));
  const rataan = { '-1': 'end', 0: 'middle', 1: 'start' }[mendatar];
  const posisiX = x + mendatar * JARAK_LABEL;
  // Label di puncak naik, label di bawah turun, supaya tidak menimpa garis.
  const posisiY = y + (mendatar === 0 ? menurun * JARAK_LABEL * 2 : menurun * 4) + 5;
  return gambarSvg(
    'text',
    { 'text-anchor': rataan, y: posisiY },
    kata.map((satu, baris) => gambarSvg('tspan', { x: posisiX, dy: baris === 0 ? 0 : TINGGI_BARIS }, satu)),
  );
}
