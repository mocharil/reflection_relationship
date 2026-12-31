// Halaman masuk. Bagian lain baru dimuat setelah kode ruang cocok, karena pertanyaannya pribadi.

import { h, ikon } from './lib/elemen.js';
import { gambarPertanyaan, muatGambar } from './components/gambar.js';
import { minta } from './lib/jaringan.js';

const PANJANG_KODE = 4;
const wadah = document.getElementById('layar');

try {
  await bukaAplikasi(await minta('GET', '/api/keadaan'));
} catch (kesalahan) {
  tampilkanMasuk(kesalahan.status === 401 ? '' : kesalahan.message);
}

async function bukaAplikasi(keadaan) {
  const { jalankan } = await import('./app.js');
  await jalankan(wadah, keadaan);
}

function tampilkanMasuk(pesanAwal) {
  const titik = Array.from({ length: PANJANG_KODE }, () => h('span', { class: 'titik-kode' }));
  const deretTitik = h('div', { class: 'deret-titik', 'aria-hidden': 'true', onanimationend: () => deretTitik.classList.remove('salah') }, titik);
  // Papan angkanya ada di layar, jadi papan ketik HP tidak perlu muncul.
  const kode = h('input', { id: 'kode', class: 'masukan-kode', type: 'text', inputmode: 'none', maxlength: PANJANG_KODE, autocomplete: 'off', 'aria-label': 'Kode ruang, 4 angka', oninput: periksaKode });
  const pesan = h('p', { class: 'pesan-salah', role: 'alert' }, pesanAwal);
  const formulir = h(
    'form',
    { class: 'halaman masuk', novalidate: true, onsubmit: kirim },
    h('h1', {}, 'Malam ini, kita ngobrol pelan-pelan.'),
    h('fieldset', { class: 'sakelar', 'aria-label': 'Aku adalah', onchange: periksaKode }, pilihanPeran('suami', 'Suami'), pilihanPeran('istri', 'Istri')),
    h('div', { class: 'kode' }, kode, deretTitik),
    pesan,
    papanAngka(kode),
    h('p', { class: 'catatan' }, ikon('gembok'), 'Hanya bisa dibuka dengan kode kalian.'),
  );
  let sedangMasuk = false;

  function gambarTitik() {
    titik.forEach((elemen, urutan) => elemen.classList.toggle('terisi', urutan < kode.value.length));
  }

  function periksaKode() {
    kode.value = kode.value.replace(/\D/g, '');
    gambarTitik();
    if (kode.value.length === PANJANG_KODE) formulir.requestSubmit();
  }

  function tolak(teks) {
    pesan.textContent = teks;
    kode.value = '';
    gambarTitik();
    deretTitik.classList.add('salah');
  }

  async function kirim(peristiwa) {
    peristiwa.preventDefault();
    const peran = new FormData(formulir).get('peran');
    if (!peran) return (pesan.textContent = 'Pilih dulu: Suami atau Istri.');
    if (sedangMasuk) return undefined;
    sedangMasuk = true;
    try {
      await minta('POST', '/api/masuk', { peran, kode: kode.value });
      await bukaAplikasi(await minta('GET', '/api/keadaan'));
    } catch (kesalahan) {
      tolak(kesalahan.message);
    }
    sedangMasuk = false;
    return undefined;
  }

  wadah.replaceChildren(formulir);
  kode.focus();
  tampilkanPasangan(formulir);
}

function pilihanPeran(peran, nama) {
  return h('label', {}, h('input', { type: 'radio', name: 'peran', value: peran }), nama);
}

function papanAngka(kode) {
  const ubahKode = (isi) => () => {
    kode.value = isi().slice(0, PANJANG_KODE);
    kode.dispatchEvent(new Event('input'));
  };
  const tombol = (atribut, isi) => h('button', { type: 'button', ...atribut }, isi);
  const angka = (satu) => tombol({ class: satu === '0' ? 'nol' : '', onclick: ubahKode(() => kode.value + satu) }, satu);
  return h(
    'div',
    // Menahan fokus di isian kode supaya papan ketik laptop tetap bisa dipakai.
    { class: 'papan-angka', onpointerdown: (peristiwa) => peristiwa.preventDefault() },
    [...'123456789', '0'].map(angka),
    tombol({ class: 'hapus-angka', 'aria-label': 'Hapus satu angka', onclick: ubahKode(() => kode.value.slice(0, -1)) }, ikon('mundur')),
  );
}

// Gambarnya hanya hiasan; tanpa gambar pun tetap bisa masuk.
async function tampilkanPasangan(formulir) {
  try {
    await muatGambar();
    formulir.prepend(gambarPertanyaan({ id: 'puas-waktu-berdua', tipe: 'skala' }));
  } catch (kesalahan) {
    console.warn('Gambar tidak termuat:', kesalahan);
  }
}
