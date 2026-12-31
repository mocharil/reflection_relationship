// "Komitmen bersama 2027": daftar yang bisa disunting berdua dan langsung muncul di kedua HP.

import { h, ikon } from '../lib/elemen.js';
import { minta } from '../lib/jaringan.js';

const PANJANG_KOMITMEN = 200;

export function bagianKomitmen() {
  const daftar = h('ul', { class: 'kelompok daftar-komitmen' });
  const pesan = h('p', { class: 'pesan-salah', role: 'alert' });

  async function muat() {
    try {
      const semua = await minta('GET', '/api/komitmen');
      daftar.replaceChildren(...semua.map(baris));
    } catch (kesalahan) {
      pesan.textContent = kesalahan.message;
    }
  }

  async function ubah(metode, isi) {
    pesan.textContent = '';
    try {
      await minta(metode, '/api/komitmen', isi);
      saatBerubah();
      return true;
    } catch (kesalahan) {
      pesan.textContent = kesalahan.message;
      muat();
      return false;
    }
  }

  function baris({ id, teks, tercapai }) {
    const centang = h('input', { type: 'checkbox', checked: tercapai, 'aria-label': `Tercapai: ${teks}`, onchange: simpan });
    const tulisan = h('textarea', { rows: 1, value: teks, maxlength: PANJANG_KOMITMEN, 'aria-label': 'Ubah komitmen', onchange: simpan });
    function simpan() {
      ubah('PUT', { id, teks: tulisan.value, tercapai: centang.checked });
    }
    return h('li', {}, centang, tulisan, h('button', { type: 'button', class: 'tombol-ikon', 'aria-label': `Hapus: ${teks}`, onclick: () => ubah('DELETE', { id }) }, ikon('hapus')));
  }

  async function tambah(peristiwa) {
    peristiwa.preventDefault();
    const formulir = peristiwa.target;
    if (await ubah('POST', { teks: new FormData(formulir).get('teks') })) formulir.reset();
  }

  function saatBerubah() {
    if (!daftar.isConnected) return removeEventListener('kabar-komitmen', saatBerubah);
    // Jangan mengganti baris yang sedang diketik; dimuat ulang begitu selesai.
    if (daftar.contains(document.activeElement) && document.activeElement.matches('textarea')) {
      return document.activeElement.addEventListener('blur', () => setTimeout(muat, 300), { once: true });
    }
    return muat();
  }

  addEventListener('kabar-komitmen', saatBerubah);
  muat();

  return [
    h('p', { class: 'redup' }, 'Bisa ditambah, diubah, dan dicentang dari kedua HP.'),
    daftar,
    h(
      'form',
      { class: 'kelompok tambah-komitmen', onsubmit: tambah },
      h('input', { name: 'teks', class: 'kotak-teks', type: 'text', required: true, maxlength: PANJANG_KOMITMEN, placeholder: 'Tulis komitmen baru', 'aria-label': 'Komitmen baru', autocomplete: 'off' }),
      h('button', { type: 'submit' }, 'Tambah'),
    ),
    pesan,
  ];
}
