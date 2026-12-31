// Satu pertanyaan per layar, dengan kemajuan, status pasangan, dan simpan otomatis.

import { h, ikon } from '../lib/elemen.js';
import { gambarPertanyaan } from '../components/gambar.js';
import { BENTUK_ISIAN } from '../components/isian.js';
import { langkahSebelum, langkahSetelah } from '../lib/langkah.js';
import { bolehDilewati, isiSebutan, SEMUA_PERTANYAAN, sudahTerjawab } from '../lib/aturan.js';

const TEKS_STATUS_SIMPAN = {
  tersimpan: 'Tersimpan',
  menyimpan: 'Menyimpan…',
  tertunda: 'Tersimpan di HP, dikirim saat tersambung lagi',
};

export function layarTanya(aplikasi, langkah) {
  const { pertanyaan, sisi, nomor, bagian } = langkah;
  const { peran, jawaban } = aplikasi;
  const lanjutkan = () => aplikasi.pergi(langkahSetelah(langkah).alamat);
  const lanjut = h('button', { class: 'tombol utama', type: 'submit' }, 'Lanjut');
  const lewati = bolehDilewati(pertanyaan) && h('button', { class: 'tombol teks', type: 'button', onclick: lanjutkan }, 'Lewati dulu');

  function sesuaikanTombol() {
    const terjawab = sisi ? jawaban[pertanyaan.id]?.[sisi] !== undefined : sudahTerjawab(pertanyaan, jawaban[pertanyaan.id]);
    lanjut.disabled = !terjawab;
    if (lewati) lewati.hidden = terjawab;
  }

  const isian = BENTUK_ISIAN[pertanyaan.tipe]({
    pertanyaan,
    sisi,
    nilai: jawaban[pertanyaan.id],
    ubah(nilai) {
      aplikasi.simpanJawaban(pertanyaan.id, nilai);
      sesuaikanTombol();
    },
  });

  aplikasi.catatPosisi(langkah.posisi);
  sesuaikanTombol();

  return h(
    'form',
    {
      class: 'halaman',
      onsubmit(peristiwa) {
        peristiwa.preventDefault();
        lanjutkan();
      },
    },
    kepala({ judul: bagian.judul, nomor, status: barisStatusPasangan(aplikasi), saatKembali: () => aplikasi.pergi(langkahSebelum(langkah).alamat) }),
    sisi && sakelarKuis(sisi),
    gambarPertanyaan(pertanyaan, sisi),
    h('h1', { id: 'judul-pertanyaan', class: 'pertanyaan', tabindex: -1 }, isiSebutan(sisi === 'tebakan' ? pertanyaan.tebakan : pertanyaan.teks, peran)),
    pertanyaan.petunjuk && h('p', { class: 'redup' }, isiSebutan(pertanyaan.petunjuk, peran)),
    isian,
    h('div', { class: 'kaki' }, h('p', { class: 'catatan status-simpan', role: 'status' }), lanjut, lewati),
  );
}

function kepala({ judul, nomor, status, saatKembali }) {
  const jumlah = SEMUA_PERTANYAAN.length;
  return h(
    'header',
    { class: 'kepala' },
    h('button', { class: 'tombol-ikon tombol-kaca', type: 'button', 'aria-label': 'Kembali', onclick: saatKembali }, ikon('kembali')),
    h('div', { class: 'judul-kepala' }, h('p', { class: 'judul-bagian' }, judul), status),
    h('p', { class: 'nomor', 'aria-label': `Pertanyaan ${nomor} dari ${jumlah}` }, `${nomor}/${jumlah}`),
    h('progress', { class: 'kemajuan', max: jumlah, value: nomor, 'aria-label': 'Kemajuanmu' }),
  );
}

function sakelarKuis(sisi) {
  const bagian = (nama, teks) =>
    h('span', { class: `${nama} ${sisi === nama ? 'aktif' : ''}`, 'aria-current': sisi === nama && 'step' }, sisi === 'tebakan' && nama === 'saya' && ikon('centang'), teks);
  return h('div', { class: 'sakelar' }, bagian('saya', 'Jawabanku'), bagian('tebakan', 'Tebakanku'));
}

export function barisStatusPasangan(aplikasi) {
  return h('p', { class: 'status-pasangan', 'aria-live': 'polite' }, teksStatusPasangan(aplikasi));
}

export function teksStatusPasangan({ pasangan, keadaan }) {
  const { status, bagian } = keadaan.pasangan;
  const kelanjutan = { belum: 'belum mulai', mengisi: `mengisi bagian ${bagian}`, selesai: 'sudah selesai' }[status];
  return `${pasangan === 'istri' ? 'Istrimu' : 'Suamimu'} ${kelanjutan}`;
}

export function tampilkanStatusPasangan(aplikasi) {
  document.querySelectorAll('.status-pasangan').forEach((baris) => (baris.textContent = teksStatusPasangan(aplikasi)));
}

export function tampilkanStatusSimpan(status, pesan) {
  const baris = document.querySelector('.status-simpan');
  if (!baris) return;
  baris.dataset.status = status;
  baris.replaceChildren(...(status === 'tersimpan' ? [ikon('centang')] : []), pesan ?? TEKS_STATUS_SIMPAN[status]);
}
