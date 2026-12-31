// Gambar kecil di atas tiap pertanyaan. Semua gambarnya ada di gambar.svg.

import { gambarSvg, h } from '../lib/elemen.js';

// Dipasang ke dalam halaman, bukan sebagai <img>, supaya warna tokohnya bisa mengikuti pemegang HP.
export async function muatGambar() {
  if (document.getElementById('semua-gambar')) return;
  const balasan = await fetch('/gambar.svg');
  const { documentElement } = new DOMParser().parseFromString(await balasan.text(), 'image/svg+xml');
  documentElement.setAttribute('id', 'semua-gambar');
  documentElement.setAttribute('class', 'tersembunyi');
  documentElement.setAttribute('aria-hidden', 'true');
  document.body.append(document.importNode(documentElement, true));
}

// Pertanyaan baru yang belum punya gambar tetap tampil, hanya tanpa gambar.
export function gambarPertanyaan({ id, tipe }, sisi) {
  const alamat = `gambar-${id}`;
  const lukisan = document.getElementById(alamat);
  if (!lukisan) return null;
  return h('div', { class: `gambar gambar-${tipe} ${sisi === 'tebakan' ? 'tentang-pasangan' : ''}`, 'data-tempat': lukisan.dataset.tempat, 'aria-hidden': 'true' }, gambarSvg('svg', {}, gambarSvg('use', { href: `#${alamat}` })));
}
