// Lembar "Reset hasil": menghapus jawaban berdua setelah kata sandi reset cocok.

import { h } from '../lib/elemen.js';
import { minta } from '../lib/jaringan.js';

export function lembarReset() {
  const pesan = h('p', { class: 'pesan-salah', role: 'alert' });
  const hapus = h('button', { type: 'submit' }, 'Hapus');

  async function kirim(peristiwa) {
    peristiwa.preventDefault();
    hapus.disabled = true;
    pesan.textContent = '';
    try {
      await minta('POST', '/api/reset', { kataSandi: new FormData(peristiwa.target).get('kataSandi') });
      location.replace('/');
    } catch (kesalahan) {
      pesan.textContent = kesalahan.message;
      hapus.disabled = false;
    }
  }

  const lembar = h(
    'dialog',
    { class: 'lembar', 'aria-label': 'Reset hasil' },
    h(
      'form',
      { onsubmit: kirim },
      h('header', { class: 'kepala-lembar' }, h('button', { type: 'button', onclick: () => lembar.close() }, 'Batal'), h('h2', {}, 'Reset hasil'), hapus),
      h('p', {}, 'Semua jawaban, surat kapsul waktu, dan komitmen kalian berdua akan dihapus. Foto di album tetap ada.'),
      h('div', { class: 'kelompok' }, h('label', { class: 'satu-isian' }, h('span', {}, 'Kata sandi reset'), h('input', { name: 'kataSandi', class: 'kotak-teks', type: 'password', required: true, autofocus: true, autocomplete: 'off' }))),
      pesan,
    ),
  );
  return lembar;
}
