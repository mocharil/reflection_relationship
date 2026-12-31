// Bentuk isian untuk tiap tipe pertanyaan. Semuanya menerima { pertanyaan, nilai, ubah, namaPembaca }.

import { h, ikon } from '../lib/elemen.js';
import { petakEmoji, wajahUntuk } from './petak-emoji.js';
import { BATAS_HURUF, NILAI_SKALA_TERTINGGI, NILAI_SLIDER_TERTINGGI } from '../lib/aturan.js';
import { EMOJI } from '../content/emoji.js';

const NILAI_AWAL_SLIDER = 5;

function kotakTeks({ nilai = '', ubah, batas, baris, nama }) {
  return h('textarea', { class: 'kotak-teks', rows: baris, maxlength: batas, 'aria-label': nama, value: nilai, oninput: ({ target }) => ubah(target.value) });
}

const teksPanjang = (batas, baris) => (isian) => kotakTeks({ ...isian, batas, baris, nama: 'Jawabanmu' });

function teksPendek({ nilai = '', ubah }) {
  return h('input', {
    class: 'kotak-teks',
    type: 'text',
    maxlength: BATAS_HURUF.pendek,
    'aria-label': 'Jawabanmu',
    autocomplete: 'off',
    value: nilai,
    oninput: ({ target }) => ubah(target.value),
  });
}

function beberapaIsian({ pertanyaan, nilai, ubah }) {
  const isi = nilai ? [...nilai] : pertanyaan.isian.map(() => '');
  return h(
    'div',
    { class: 'kelompok' },
    pertanyaan.isian.map((nama, urutan) =>
      h(
        'label',
        { class: 'satu-isian' },
        h('span', { class: 'nama-isian' }, petakEmoji(EMOJI[nama]), nama),
        kotakTeks({
          nilai: isi[urutan],
          batas: BATAS_HURUF.isian,
          baris: 2,
          ubah(teks) {
            isi[urutan] = teks;
            ubah([...isi]);
          },
        }),
      ),
    ),
  );
}

function pilihSatu({ pertanyaan, nilai, ubah }) {
  return h(
    'div',
    { class: 'kelompok', role: 'radiogroup', 'aria-labelledby': 'judul-pertanyaan' },
    pertanyaan.pilihan.map((pilihan) =>
      h(
        'label',
        { class: 'pilihan' },
        h('input', { type: 'radio', name: 'jawaban', checked: pilihan === nilai, onchange: () => ubah(pilihan) }),
        petakEmoji(EMOJI[pilihan]),
        h('span', { class: 'teks-pilihan' }, pilihan),
        ikon('centang'),
      ),
    ),
  );
}

function kuis({ nilai = {}, ubah, sisi, ...lainnya }) {
  return pilihSatu({ ...lainnya, nilai: nilai[sisi], ubah: (pilihan) => ubah({ ...nilai, [sisi]: pilihan }) });
}

function pilihSifat({ pertanyaan, nilai = [], ubah }) {
  const terpilih = new Set(nilai);
  const kotak = pertanyaan.pilihan.map((sifat) =>
    h('input', {
      type: 'checkbox',
      value: sifat,
      checked: terpilih.has(sifat),
      onchange({ target }) {
        if (target.checked) terpilih.add(sifat);
        else terpilih.delete(sifat);
        batasi();
        ubah([...terpilih]);
      },
    }),
  );
  const hitungan = h('p', { class: 'redup', role: 'status' });

  function batasi() {
    const penuh = terpilih.size === pertanyaan.jumlah;
    kotak.forEach((elemen) => (elemen.disabled = penuh && !elemen.checked));
    hitungan.textContent = `${terpilih.size} dari ${pertanyaan.jumlah} dipilih`;
  }

  batasi();
  return h('div', {}, h('div', { class: 'daftar-sifat' }, kotak.map((elemen) => h('label', { class: 'sifat' }, elemen, petakEmoji(EMOJI[elemen.value]), h('span', {}, elemen.value)))), hitungan);
}

function skala({ pertanyaan, nilai, ubah }) {
  const angka = Array.from({ length: NILAI_SKALA_TERTINGGI }, (_, urutan) => urutan + 1);
  return h(
    'div',
    { class: 'kartu' },
    h(
      'div',
      { class: 'deret-skala', role: 'radiogroup', 'aria-labelledby': 'judul-pertanyaan' },
      angka.map((satu) =>
        h('label', {}, h('input', { type: 'radio', name: 'jawaban', checked: satu === nilai, onchange: () => ubah(satu) }), petakEmoji(wajahUntuk(satu, NILAI_SKALA_TERTINGGI, pertanyaan.makinTinggiMakinBerat)), h('span', {}, String(satu))),
      ),
    ),
    ujung(pertanyaan.ujung),
  );
}

function slider({ nilai, ubah }) {
  let sekarang = nilai;
  const angka = h('output', { class: 'angka-besar' });
  const wajah = h('span', { class: 'wajah-nilai' });
  const geser = h('input', {
    type: 'range',
    class: 'geser',
    min: 1,
    max: NILAI_SLIDER_TERTINGGI,
    'aria-labelledby': 'judul-pertanyaan',
    oninput: ({ target }) => pilih(Number(target.value)),
    // Mengetuk tepat di posisi awal tidak memicu "input", padahal itu juga jawaban.
    onpointerup: ({ target }) => pilih(Number(target.value)),
  });

  function tampilkan() {
    angka.textContent = sekarang ?? '–';
    geser.value = sekarang ?? NILAI_AWAL_SLIDER;
    // Sebelum dijawab garisnya kosong, supaya tidak terlihat seperti sudah diberi nilai.
    geser.style.setProperty('--isi-geser', `${sekarang === undefined ? 0 : ((sekarang - 1) / (NILAI_SLIDER_TERTINGGI - 1)) * 100}%`);
    angka.classList.toggle('belum-diisi', sekarang === undefined);
    const emoji = sekarang === undefined ? '🤔' : wajahUntuk(sekarang, NILAI_SLIDER_TERTINGGI);
    // Elemen baru hanya saat ekspresinya berganti, supaya gerakannya terulang.
    if (wajah.textContent !== emoji) wajah.replaceChildren(petakEmoji(emoji));
  }

  function pilih(baru) {
    const terbatas = Math.min(NILAI_SLIDER_TERTINGGI, Math.max(1, baru));
    if (terbatas === sekarang) return;
    sekarang = terbatas;
    tampilkan();
    ubah(sekarang);
  }

  const geserSatu = (arah) => () => pilih(sekarang === undefined ? NILAI_AWAL_SLIDER : sekarang + arah);
  tampilkan();
  return h(
    'div',
    { class: 'kartu' },
    h(
      'div',
      { class: 'angka-dan-penghitung' },
      h('div', { class: 'nilai-berwajah' }, wajah, angka),
      h(
        'div',
        { class: 'penghitung' },
        h('button', { type: 'button', 'aria-label': 'Kurangi satu', onclick: geserSatu(-1) }, ikon('kurang')),
        h('button', { type: 'button', 'aria-label': 'Tambah satu', onclick: geserSatu(1) }, ikon('tambah')),
      ),
    ),
    geser,
    ujung(['Butuh banyak perhatian', 'Sangat kuat']),
  );
}

const ujung = ([kiri, kanan]) => h('div', { class: 'ujung redup' }, h('span', {}, kiri), h('span', {}, kanan));

export const BENTUK_ISIAN = {
  esai: teksPanjang(BATAS_HURUF.esai, 7),
  surat: teksPanjang(BATAS_HURUF.surat, 12),
  pendek: teksPendek,
  isian: beberapaIsian,
  pilihan: pilihSatu,
  sifat: pilihSifat,
  kuis,
  skala,
  slider,
};
