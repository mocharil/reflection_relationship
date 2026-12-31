// Menunggu pasangan selesai, ditemani foto kenangan atau langit malam bila belum ada foto.

import { alamatFoto, h, ikon, NAMA_BULAN } from '../lib/elemen.js';
import { minta } from '../lib/jaringan.js';
import { jumlahBagianSelesai, langitKemajuan } from '../components/langit.js';
import { teksStatusPasangan } from './tanya.js';
import { BAGIAN } from '../content/pertanyaan.js';

const LAMA_SATU_FOTO_MS = 6000;

export function layarMenunggu(aplikasi) {
  const { pasangan } = aplikasi.keadaan;
  const sebutan = aplikasi.pasangan === 'istri' ? 'istrimu' : 'suamimu';
  const kenangan = h('div', { class: 'kenangan' });
  const pesan = h('p', { class: 'pesan-salah', role: 'alert' });
  const jalankan = (tindakan) => () => tindakan().catch((kesalahan) => (pesan.textContent = kesalahan.message));

  minta('GET', '/api/foto').then(
    (foto) => (foto.length > 0 ? putarFoto(kenangan, foto) : tampilkanLangit()),
    () => tampilkanLangit(),
  );

  function tampilkanLangit() {
    kenangan.replaceChildren(
      langitKemajuan({ peran: aplikasi.peran, pasangan: aplikasi.pasangan, selesaiSaya: BAGIAN.length, selesaiPasangan: jumlahBagianSelesai(pasangan) }),
    );
  }

  return h(
    'section',
    { class: 'halaman' },
    h('h1', { tabindex: -1 }, 'Bagianmu sudah selesai.'),
    h('p', {}, `Terima kasih sudah jujur. Jawaban kalian terbuka bersama setelah ${sebutan} juga selesai.`),
    kenangan,
    h(
      'div',
      { class: 'kelompok' },
      h('p', { class: 'baris' }, h('span', {}, 'Kamu'), h('span', { class: 'selesai-saya' }, ikon('centang'), 'Selesai')),
      h(
        'div',
        { class: 'status-dan-kemajuan' },
        h('p', { class: 'status-pasangan', 'aria-live': 'polite' }, teksStatusPasangan(aplikasi)),
        h('progress', { class: 'kemajuan milik-pasangan', max: 100, value: pasangan.persen, 'aria-label': `Kemajuan ${sebutan}` }),
      ),
    ),
    h('p', { class: 'catatan' }, ikon('gembok'), `Jawaban ${sebutan} masih terkunci.`),
    h(
      'div',
      { class: 'kaki' },
      pesan,
      h('button', { class: 'tombol garis', type: 'button', onclick: jalankan(aplikasi.ubahLagi) }, 'Ubah jawabanku'),
      h('button', { class: 'tombol teks', type: 'button', onclick: () => aplikasi.pergi('album') }, 'Buka album'),
    ),
  );
}

let urutanFoto = 0;

function putarFoto(wadah, foto) {
  const gambar = h('img', { alt: '' });
  const keterangan = h('figcaption', {});
  wadah.replaceChildren(h('figure', { class: 'foto-cetak' }, gambar, keterangan));

  function tampilkan() {
    const { bulan, keterangan: teks, ...sekarang } = foto[urutanFoto % foto.length];
    gambar.src = alamatFoto(sekarang);
    keterangan.textContent = [teks, NAMA_BULAN[bulan - 1]].filter(Boolean).join(', ');
  }

  tampilkan();
  const pewaktu = setInterval(() => {
    if (!wadah.isConnected) return clearInterval(pewaktu);
    urutanFoto += 1;
    tampilkan();
  }, LAMA_SATU_FOTO_MS);
}
