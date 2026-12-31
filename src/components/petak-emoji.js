// Petak warna berisi emoji di depan tiap poin, dan wajah yang mengikuti nilai.

import { h } from '../lib/elemen.js';

const WAJAH = ['😣', '😕', '😐', '😊', '🤩'];

// Hiasan saja: artinya sudah tertulis di sebelahnya, jadi tidak dibacakan.
export const petakEmoji = (emoji) => emoji && h('span', { class: 'petak-emoji', 'aria-hidden': 'true' }, emoji);

export function wajahUntuk(nilai, tertinggi, makinTinggiMakinBerat = false) {
  const urutan = Math.ceil((nilai / tertinggi) * WAJAH.length) - 1;
  return WAJAH[makinTinggiMakinBerat ? WAJAH.length - 1 - urutan : urutan];
}
