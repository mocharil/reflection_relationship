// Momen saat keduanya selesai: dua rasi bintang menyatu sebelum hasil dibuka.

import { h } from '../elemen.js';
import { hujanHati } from '../gerak.js';
import { langitHati } from '../langit.js';

export function layarPembukaan(aplikasi) {
  function bukaHasil() {
    hujanHati();
    aplikasi.pergi('hasil');
  }

  return h(
    'section',
    { class: 'halaman pembukaan' },
    langitHati(),
    h('h1', { tabindex: -1 }, 'Kalian berdua sudah selesai.'),
    h('p', {}, 'Duduklah berdekatan. Kita buka bersama.'),
    h('div', { class: 'kaki' }, h('button', { class: 'tombol utama', type: 'button', onclick: bukaHasil }, 'Buka hasil kita')),
  );
}
