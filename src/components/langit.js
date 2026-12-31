// Rasi bintang di atas gambar langit malam: satu bintang untuk tiap bagian yang selesai.

import { gambarSvg, h } from '../lib/elemen.js';
import { BAGIAN } from '../content/pertanyaan.js';

const TITIK_RASI = [
  [38, 202],
  [84, 166],
  [138, 184],
  [188, 147],
  [238, 176],
  [286, 152],
  [332, 188],
  [302, 236],
  [248, 226],
];

// Sudut (radian) sembilan bintang di tiap sisi hati, dari lekuk atas ke ujung bawah.
const SUDUT_HATI = [0.55, 0.85, 1.1, 1.35, 1.6, 1.85, 2.1, 2.4, 2.75];
const TENGAH_HATI = { x: 195, y: 165, skala: 7 };

function bintang([x, y], jari, kelas) {
  const d = `M${x} ${y - jari}Q${x} ${y} ${x + jari} ${y}Q${x} ${y} ${x} ${y + jari}Q${x} ${y} ${x - jari} ${y}Q${x} ${y} ${x} ${y - jari}Z`;
  return gambarSvg('path', { d, class: `bintang ${kelas}` });
}

function garis(titik, kelas) {
  return gambarSvg('polyline', { points: titik.map((pasangan) => pasangan.join(',')).join(' '), class: `garis-rasi ${kelas}` });
}

function langit(keterangan, ...isi) {
  return h(
    'div',
    { class: 'langit', role: 'img', 'aria-label': keterangan },
    gambarSvg('svg', { viewBox: '0 0 390 460', preserveAspectRatio: 'xMidYMax slice', 'aria-hidden': 'true' }, isi),
  );
}

export function jumlahBagianSelesai({ status, bagian }) {
  if (status === 'selesai') return BAGIAN.length;
  return Math.max(0, BAGIAN.findIndex(({ kode }) => kode === bagian));
}

// sedangDibuka: urutan bagian yang bintangnya berdenyut, atau -1 bila tidak ada.
export function langitKemajuan({ peran, pasangan, selesaiSaya, selesaiPasangan, sedangDibuka = -1 }) {
  const kelasSaya = (urutan) => {
    if (urutan === sedangDibuka) return `${peran} berdenyut`;
    return urutan < selesaiSaya ? `${peran} menyala` : 'padam';
  };
  const terang = Math.max(selesaiSaya, sedangDibuka + 1);
  return langit(
    `Kamu menyelesaikan ${selesaiSaya} dari ${BAGIAN.length} bagian, pasanganmu ${selesaiPasangan}.`,
    gambarSvg('path', { d: 'M344 42a24 24 0 1 0 12 40 20 20 0 1 1-12-40Z', class: 'bulan-sabit' }),
    garis(TITIK_RASI, 'redup-sekali'),
    garis(TITIK_RASI.slice(0, terang), peran),
    TITIK_RASI.map((titik, urutan) => bintang(titik, urutan === sedangDibuka ? 17 : 12, kelasSaya(urutan))),
    TITIK_RASI.slice(0, selesaiPasangan).map(([x, y]) => bintang([x + 15, y - 11], 7, `${pasangan} menyala`)),
    jendela(181, 28, 'suami'),
  );
}

export function langitHati() {
  const titikHati = (sudut, arah) => [
    TENGAH_HATI.x + arah * 16 * Math.sin(sudut) ** 3 * TENGAH_HATI.skala,
    TENGAH_HATI.y - (13 * Math.cos(sudut) - 5 * Math.cos(2 * sudut) - 2 * Math.cos(3 * sudut) - Math.cos(4 * sudut)) * TENGAH_HATI.skala,
  ];
  const kiri = SUDUT_HATI.map((sudut) => titikHati(sudut, -1));
  const kanan = SUDUT_HATI.map((sudut) => titikHati(sudut, 1));
  const lekuk = titikHati(0, 1);
  const ujung = titikHati(Math.PI, 1);
  return langit(
    'Dua rasi bintang bertemu membentuk hati.',
    garis([lekuk, ...kiri, ujung], 'suami'),
    garis([lekuk, ...kanan, ujung], 'istri'),
    kiri.map((titik) => bintang(titik, 9, 'suami menyala')),
    kanan.map((titik) => bintang(titik, 9, 'istri menyala')),
    bintang(lekuk, 8, 'putih'),
    bintang(ujung, 17, 'putih berdenyut'),
    jendela(177, 14, 'suami'),
    jendela(199, 14, 'istri'),
  );
}

function jendela(x, lebar, kelas) {
  return gambarSvg('rect', { x, y: 364, width: lebar, height: 16, rx: 2, class: `jendela ${kelas}` });
}
