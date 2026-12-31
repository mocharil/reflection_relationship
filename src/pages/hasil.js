// Halaman Hasil: lima tab. Apresiasi lebih dulu, lalu analisis bergrafik, cerita berdampingan, pemantik, dan komitmen.

import { h, ikon } from '../lib/elemen.js';
import { petakEmoji } from '../components/petak-emoji.js';
import { minta } from '../lib/jaringan.js';
import { munculSaatTerlihat } from '../lib/gerak.js';
import { bagianKeseharian, bagianKuis, bagianRapor, bagianSekilas } from '../components/analisis.js';
import { bagianKomitmen } from '../components/komitmen.js';
import { lembarReset } from '../components/lembar-reset.js';
import { BAGIAN } from '../content/pertanyaan.js';
import { isiSebutan, pasanganDari, SEMUA_PERTANYAAN, sudahTerjawab } from '../lib/aturan.js';
import { denganEmoji, EMOJI } from '../content/emoji.js';

const KODE_APRESIASI = 'C';
// Kuis, skala, dan rapor punya grafik sendiri; surat punya kuncinya sendiri.
const TIPE_BERDAMPINGAN = ['esai', 'pendek', 'isian', 'sifat', 'pilihan'];
const EMOJI_PEMANTIK = ['💡', '🤔', '🍵', '🌙', '💞'];
const NAMA_PERAN = { suami: 'Suami', istri: 'Istri' };

// Rincian yang masih tertutup tidak ikut tercetak, jadi dibuka dulu.
addEventListener('beforeprint', () => document.querySelectorAll('.hasil details').forEach((rincian) => (rincian.open = true)));

export function layarHasil(aplikasi) {
  const halaman = h('article', { class: 'halaman hasil' }, h('p', { class: 'redup' }, 'Membuka hasil kalian…'));
  minta('GET', '/api/hasil').then(
    (hasil) => halaman.replaceChildren(...isiHasil(aplikasi, hasil)),
    (kesalahan) => halaman.replaceChildren(h('p', { class: 'pesan-salah' }, kesalahan.message)),
  );
  return halaman;
}

function isiHasil(aplikasi, hasil) {
  const { peran } = aplikasi;
  const panel = [
    buatPanel('hati', 'Apresiasi', 'Yang kita hargai', bandingkanBagian(BAGIAN.find(({ kode }) => kode === KODE_APRESIASI), hasil.jawaban, peran)),
    buatPanel('grafik', 'Analisis', 'Kita, sekilas', [bagianSekilas(hasil), bagianRapor(hasil.rapor), bagianKeseharian(hasil.jawaban), bagianKuis(hasil)]),
    buatPanel('buku', 'Cerita', 'Cerita kita', bagianCerita(hasil.jawaban, peran)),
    buatPanel('obrolan', 'Obrolan', 'Pemantik obrolan', bagianPemantik(hasil.pemantik)),
    buatPanel('daftar', 'Komitmen', 'Komitmen 2027', [bagianKomitmen(), bagianSurat(hasil, peran), tindakan(aplikasi)]),
  ];
  return [...panel.map(({ elemen }) => elemen), bilahTab(panel)];
}

function buatPanel(namaIkon, nama, judul, isi) {
  const tombolCetak = h('button', { class: 'tombol-ikon tombol-kaca tidak-dicetak', type: 'button', 'aria-label': 'Simpan sebagai PDF', onclick: () => print() }, ikon('bagikan'));
  return { namaIkon, nama, elemen: h('section', { class: 'panel' }, h('header', { class: 'judul-panel' }, h('h1', { tabindex: -1 }, judul), tombolCetak), isi) };
}

// Satu panel tampil di layar, tetapi semuanya tetap ada supaya PDF-nya lengkap.
function bilahTab(panel) {
  const tombol = panel.map(({ namaIkon, nama }, urutan) => h('button', { type: 'button', onclick: () => buka(urutan) }, ikon(namaIkon), nama));

  function pilih(dibuka) {
    panel.forEach(({ elemen }, urutan) => elemen.classList.toggle('panel-tertutup', urutan !== dibuka));
    tombol.forEach((satu, urutan) => (urutan === dibuka ? satu.setAttribute('aria-current', 'page') : satu.removeAttribute('aria-current')));
  }

  function buka(urutan) {
    pilih(urutan);
    scrollTo(0, 0);
    panel[urutan].elemen.querySelector('h1').focus({ preventScroll: true });
  }

  pilih(0);
  return h('nav', { class: 'bilah-tab', 'aria-label': 'Bagian hasil' }, tombol);
}

function tindakan(aplikasi) {
  const pesan = h('p', { class: 'pesan-salah', role: 'alert' });
  const keluar = () => aplikasi.keluar().catch((kesalahan) => (pesan.textContent = kesalahan.message));
  const baris = (emoji, teks, onclick, kelas = '') => h('button', { class: `baris ${kelas}`, type: 'button', onclick }, petakEmoji(emoji), h('span', {}, teks), !kelas && ikon('panah', 'panah'));
  const reset = lembarReset();
  return h('div', { class: 'tidak-dicetak' }, reset, h('div', { class: 'kelompok' }, baris('📄', 'Simpan sebagai PDF', () => print()), baris('🖼️', 'Buka album', () => aplikasi.pergi('album')), baris('🔄', 'Reset hasil', () => reset.showModal(), 'aksen'), baris('👋', 'Keluar dari HP ini', keluar, 'aksen')), pesan);
}

function bandingkanBagian(bagian, jawaban, peran) {
  return bagian.pertanyaan
    .filter(({ tipe }) => TIPE_BERDAMPINGAN.includes(tipe))
    .map((pertanyaan) => percakapan(isiSebutan(pertanyaan.teks, 'berdua'), pertanyaan, jawaban, peran));
}

// Seperti percakapan di HP: pasangan di kiri, pemegang HP di kanan.
function percakapan(judul, pertanyaan, jawaban, peran) {
  const pesanDari = (penulis) => {
    const letak = penulis === peran ? 'dariku' : '';
    const dilewati = sudahTerjawab(pertanyaan, jawaban[penulis][pertanyaan.id]) ? '' : 'dilewati';
    return [
      h('p', { class: `pengirim milik-${penulis} ${letak}` }, NAMA_PERAN[penulis]),
      h('div', { class: `balon ${letak} ${dilewati}` }, tulisJawaban(pertanyaan, jawaban[penulis][pertanyaan.id])),
    ];
  };
  return munculSaatTerlihat(h('article', { class: 'percakapan' }, h('h3', { class: 'nama-isian' }, petakEmoji(EMOJI[pertanyaan.id]), h('span', {}, judul)), pesanDari(pasanganDari(peran)), pesanDari(peran)));
}

function tulisJawaban(pertanyaan, nilai) {
  if (!sudahTerjawab(pertanyaan, nilai)) return h('p', {}, 'Dilewati');
  if (pertanyaan.tipe === 'sifat') return nilai.map((sifat) => h('p', {}, denganEmoji(sifat)));
  if (pertanyaan.tipe === 'pilihan') return h('p', {}, denganEmoji(nilai));
  if (pertanyaan.tipe !== 'isian') return h('p', { class: 'tulisan' }, nilai);
  return pertanyaan.isian
    .map((nama, urutan) => ({ nama, teks: nilai[urutan] }))
    .filter(({ teks }) => teks.trim() !== '')
    .map(({ nama, teks }) => h('p', { class: 'tulisan' }, h('strong', {}, denganEmoji(nama)), h('br'), teks));
}

function bagianCerita(jawaban, peran) {
  return BAGIAN.filter(({ kode }) => kode !== KODE_APRESIASI)
    .map((bagian) => ({ judul: denganEmoji(bagian.judul, `bagian-${bagian.kode}`), isi: bandingkanBagian(bagian, jawaban, peran) }))
    .filter(({ isi }) => isi.length > 0)
    .flatMap(({ judul, isi }) => [h('h2', {}, judul), ...isi]);
}

function bagianPemantik(pemantik) {
  return h('ol', { class: 'daftar-pemantik' }, pemantik.map((teks, urutan) => munculSaatTerlihat(h('li', {}, petakEmoji(EMOJI_PEMANTIK[urutan]), h('span', {}, teks)))));
}

function bagianSurat({ suratTerbuka, jawaban }, peran) {
  if (!suratTerbuka) {
    const keterangan = h('p', { class: 'isi-sorotan' }, h('strong', {}, 'Surat kapsul waktu'), h('span', { class: 'redup' }, 'Terkunci sampai 31 Desember 2027'));
    return h('div', { class: 'kelompok' }, h('div', { class: 'baris' }, petakEmoji('💌'), keterangan));
  }
  const surat = SEMUA_PERTANYAAN.filter(({ tipe }) => tipe === 'surat');
  return [h('h2', {}, 'Surat kapsul waktu'), surat.map((pertanyaan) => percakapan('Dari setahun yang lalu', pertanyaan, jawaban, peran))];
}
