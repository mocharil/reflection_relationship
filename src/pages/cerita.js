// Cerita kenangan: foto diputar layar penuh sebelum pertanyaan pertama.

import { alamatFoto, h, ikon, NAMA_BULAN } from '../lib/elemen.js';
import { minta } from '../lib/jaringan.js';
import { LANGKAH } from '../lib/langkah.js';

export function layarCerita(aplikasi) {
  const halaman = h('section', { class: 'cerita' });
  const mulai = () => aplikasi.pergi(aplikasi.keadaan.saya.posisi ? `tanya/${aplikasi.keadaan.saya.posisi}` : LANGKAH[0].alamat);

  minta('GET', '/api/foto').then(
    (foto) => (foto.length === 0 ? mulai() : putar(foto)),
    // Foto hanya pembuka; kalau gagal dimuat, refleksinya tetap bisa dimulai.
    () => mulai(),
  );

  function putar(foto) {
    let urutan = 0;
    const segmen = foto.map(() => h('span', {}));
    const gambar = h('img', { alt: '' });
    const bulan = h('p', { class: 'bulan-cerita' });
    const keterangan = h('h1', { tabindex: -1 });
    const penambah = h('p', { class: 'penambah' });

    function buka(baru) {
      urutan = Math.min(foto.length - 1, Math.max(0, baru));
      const sekarang = foto[urutan];
      gambar.src = alamatFoto(sekarang);
      bulan.textContent = `${NAMA_BULAN[sekarang.bulan - 1]} 2026`;
      keterangan.textContent = sekarang.keterangan;
      penambah.textContent = sekarang.peran === aplikasi.peran ? 'Kamu yang menambahkan' : `Ditambahkan ${aplikasi.pasangan === 'istri' ? 'istrimu' : 'suamimu'}`;
      penambah.className = `penambah milik-${sekarang.peran}`;
      segmen.forEach((garis, posisi) => {
        garis.classList.toggle('lewat', posisi < urutan);
        garis.classList.toggle('berjalan', posisi === urutan);
      });
    }

    halaman.replaceChildren(
      gambar,
      h('div', { class: 'segmen', onanimationend: () => buka(urutan + 1) }, segmen),
      h('button', { class: 'ketuk kiri', type: 'button', 'aria-label': 'Foto sebelumnya', onclick: () => buka(urutan - 1) }),
      h('button', { class: 'ketuk kanan', type: 'button', 'aria-label': 'Foto berikutnya', onclick: () => buka(urutan + 1) }),
      h('button', { class: 'tombol-ikon tutup-cerita', type: 'button', 'aria-label': 'Kembali ke album', onclick: () => aplikasi.pergi('album') }, ikon('tutup')),
      h('div', { class: 'teks-cerita' }, bulan, keterangan, penambah, h('button', { class: 'tombol utama', type: 'button', onclick: mulai }, 'Mulai refleksi')),
    );
    buka(0);
  }

  return halaman;
}
