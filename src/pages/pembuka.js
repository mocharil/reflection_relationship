// Pembuka tiap bagian: langit malam dengan bintang yang sudah menyala, lalu kalimat yang menenangkan.

import { h } from '../lib/elemen.js';
import { jumlahBagianSelesai, langitKemajuan } from '../components/langit.js';
import { langkahSetelah } from '../lib/langkah.js';
import { barisStatusPasangan } from './tanya.js';
import { BAGIAN } from '../content/pertanyaan.js';
import { isiSebutan } from '../lib/aturan.js';
import { denganEmoji } from '../content/emoji.js';

export function layarPembuka(aplikasi, langkah) {
  const { bagian, urutan } = langkah;
  aplikasi.catatPosisi(langkah.posisi);
  return h(
    'section',
    { class: 'halaman' },
    langitKemajuan({
      peran: aplikasi.peran,
      pasangan: aplikasi.pasangan,
      selesaiSaya: urutan,
      selesaiPasangan: jumlahBagianSelesai(aplikasi.keadaan.pasangan),
      sedangDibuka: urutan,
    }),
    h('p', { class: 'redup' }, `Bagian ${bagian.kode} dari ${BAGIAN.at(-1).kode}, ${bagian.pertanyaan.length} pertanyaan`),
    h('h1', { tabindex: -1 }, denganEmoji(bagian.judul, `bagian-${bagian.kode}`)),
    h('p', {}, isiSebutan(bagian.pembuka, aplikasi.peran)),
    barisStatusPasangan(aplikasi),
    h('div', { class: 'kaki' }, h('button', { class: 'tombol utama', type: 'button', onclick: () => aplikasi.pergi(langkahSetelah(langkah).alamat) }, 'Mulai pelan-pelan')),
  );
}
