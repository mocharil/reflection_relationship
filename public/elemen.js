// Pembuat elemen halaman. Semua teks masuk sebagai teks biasa, jadi jawaban tidak pernah dibaca sebagai HTML.

const RUANG_SVG = 'http://www.w3.org/2000/svg';

export const h = (tag, atribut, ...anak) => rakit(document.createElement(tag), atribut, anak);
export const gambarSvg = (tag, atribut, ...anak) => rakit(document.createElementNS(RUANG_SVG, tag), atribut, anak);

function rakit(elemen, atribut, anak) {
  elemen.append(...anak.flat(2).filter((isi) => isi !== null && isi !== undefined && isi !== false));
  for (const [nama, nilai] of Object.entries(atribut ?? {})) pasang(elemen, nama, nilai);
  return elemen;
}

function pasang(elemen, nama, nilai) {
  if (nilai === false || nilai === null || nilai === undefined) return;
  if (nama.startsWith('on')) elemen.addEventListener(nama.slice(2), nilai);
  else if (nama === 'value' || nama === 'checked') elemen[nama] = nilai;
  else if (nama === 'ukuran') Object.entries(nilai).forEach(([variabel, isi]) => elemen.style.setProperty(variabel, isi));
  else elemen.setAttribute(nama, nilai === true ? '' : nilai);
}

const GARIS_IKON = {
  kembali: 'M15 5l-7 7 7 7',
  centang: 'M5 12.5 10 17 19 7',
  tutup: 'M6 6l12 12M18 6 6 18',
  tambah: 'M12 5v14M5 12h14',
  kurang: 'M5 12h14',
  gembok: 'M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6Z',
  hati: 'M12 20C3 14 3 5 8 5c2.5 0 4 2 4 3.5C12 7 13.5 5 16 5c5 0 5 9-4 15Z',
  panah: 'M9 5l7 7-7 7',
  mundur: 'M9 5h11v14H9l-6-7Zm3 4 5 6m0-6-5 6',
  bagikan: 'M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2',
  grafik: 'M5 20v-7M12 20V5M19 20V10',
  buku: 'M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14',
  obrolan: 'M4 5h16v11h-9l-5 4v-4H4Z',
  daftar: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  hapus: 'M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12',
};

export function ikon(nama, kelas = '') {
  return gambarSvg('svg', { viewBox: '0 0 24 24', class: `ikon ${kelas}`, 'aria-hidden': 'true' }, gambarSvg('path', { d: GARIS_IKON[nama] }));
}

export const NAMA_BULAN = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const alamatFoto = ({ id }) => `/api/foto/gambar?id=${id}`;
