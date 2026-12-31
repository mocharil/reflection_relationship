// Album "Kenangan kita 2026": foto per bulan, ditambahkan dari kedua HP.

import { alamatFoto, h, ikon, NAMA_BULAN } from '../lib/elemen.js';
import { gambarPertanyaan } from '../components/gambar.js';
import { minta } from '../lib/jaringan.js';
import { barisStatusPasangan } from './tanya.js';

const SISI_TERPANJANG = 1600;
const MUTU_JPEG = 0.85;

export function layarAlbum(aplikasi) {
  const lini = h('div', { class: 'lini-masa' }, h('p', { class: 'redup' }, 'Membuka album…'));
  const pilihBerkas = h('input', { type: 'file', accept: 'image/*', class: 'tersembunyi', id: 'pilih-foto', onchange: bukaFormulir });
  const formulir = h('dialog', { class: 'lembar', 'aria-label': 'Tambah foto' });
  const pesan = h('p', { class: 'pesan-salah', role: 'alert' });

  async function muat() {
    try {
      const foto = await minta('GET', '/api/foto');
      lini.replaceChildren(...isiLini(foto));
    } catch (kesalahan) {
      lini.replaceChildren(h('p', { class: 'pesan-salah' }, kesalahan.message));
    }
  }

  function isiLini(foto) {
    if (foto.length === 0) return [gambarPertanyaan({ id: 'momen-bahagia', tipe: 'esai' }), h('p', { class: 'album-kosong' }, 'Belum ada foto. Mulai dari satu momen yang ingin kalian ingat.')];
    const perBulan = NAMA_BULAN.map((nama, urutan) => ({ nama, daftar: foto.filter(({ bulan }) => bulan === urutan + 1) }));
    return perBulan
      .filter(({ daftar }) => daftar.length > 0)
      .map(({ nama, daftar }) => h('section', { class: 'bulan' }, h('h2', {}, nama), h('div', { class: 'foto-sebulan' }, daftar.map(satuFoto))));
  }

  function satuFoto(foto) {
    const milikSaya = foto.peran === aplikasi.peran;
    return h(
      'figure',
      {},
      h('img', { src: alamatFoto(foto), alt: foto.keterangan || `Foto bulan ${NAMA_BULAN[foto.bulan - 1]}`, loading: 'lazy' }),
      h('figcaption', {}, foto.keterangan, milikSaya && tombolHapus(foto.id)),
    );
  }

  function tombolHapus(id) {
    let yakin = false;
    return h(
      'button',
      {
        type: 'button',
        class: 'tombol-hapus',
        async onclick({ currentTarget }) {
          if (!yakin) {
            yakin = true;
            currentTarget.textContent = 'Ketuk lagi untuk menghapus';
            return;
          }
          await minta('DELETE', '/api/foto', { id }).then(muat).catch((kesalahan) => (pesan.textContent = kesalahan.message));
        },
      },
      'Hapus',
    );
  }

  async function bukaFormulir() {
    const [berkas] = pilihBerkas.files;
    pilihBerkas.value = '';
    if (!berkas) return;
    pesan.textContent = '';
    try {
      formulir.replaceChildren(isiFormulir({ gambar: await perkecil(berkas), bulan: new Date(berkas.lastModified).getMonth() + 1 }));
      formulir.showModal();
    } catch (kesalahan) {
      pesan.textContent = kesalahan.message;
    }
  }

  function isiFormulir({ gambar, bulan }) {
    const pesanFormulir = h('p', { class: 'pesan-salah', role: 'alert' });
    const simpan = h('button', { type: 'submit' }, 'Simpan');

    async function kirim(peristiwa) {
      peristiwa.preventDefault();
      const isian = new FormData(peristiwa.target);
      simpan.disabled = true;
      try {
        await minta('POST', '/api/foto', { gambar, bulan: Number(isian.get('bulan')), keterangan: isian.get('keterangan') });
        formulir.close();
        await muat();
      } catch (kesalahan) {
        pesanFormulir.textContent = kesalahan.message;
        simpan.disabled = false;
      }
    }

    return h(
      'form',
      { onsubmit: kirim },
      h('header', { class: 'kepala-lembar' }, h('button', { type: 'button', onclick: () => formulir.close() }, 'Batal'), h('h2', {}, 'Foto baru'), simpan),
      h('div', { class: 'kelompok' }, h('label', { class: 'satu-isian' }, h('span', {}, 'Bulan'), h('select', { name: 'bulan', class: 'kotak-teks', value: bulan }, NAMA_BULAN.map((nama, urutan) => h('option', { value: urutan + 1 }, nama)))),
      h('label', { class: 'satu-isian' }, h('span', {}, 'Keterangan singkat'), h('input', { name: 'keterangan', class: 'kotak-teks', type: 'text', maxlength: 80, autocomplete: 'off' }))),
      pesanFormulir,
    );
  }

  const saatFotoBerubah = () => (lini.isConnected ? muat() : removeEventListener('kabar-foto', saatFotoBerubah));
  addEventListener('kabar-foto', saatFotoBerubah);
  muat();

  return h(
    'section',
    { class: 'halaman' },
    h('h1', { tabindex: -1 }, 'Kenangan kita 2026'),
    h('p', {}, 'Tambahkan foto dari HP masing-masing. Hanya kalian berdua yang bisa melihatnya.'),
    barisStatusPasangan(aplikasi),
    lini,
    formulir,
    h(
      'div',
      { class: 'kaki' },
      pesan,
      pilihBerkas,
      h('label', { class: 'tombol utama', for: 'pilih-foto' }, ikon('tambah'), 'Tambah foto'),
      tombolLanjut(aplikasi),
    ),
  );
}

function tombolLanjut(aplikasi) {
  const sedangMengisi = aplikasi.keadaan.saya.status !== 'selesai';
  // Setelah selesai, alamat "kembali" diarahkan sendiri ke layar menunggu atau hasil.
  const tujuan = sedangMengisi ? 'cerita' : 'hasil';
  return h('button', { class: 'tombol teks', type: 'button', onclick: () => aplikasi.pergi(tujuan) }, sedangMengisi ? 'Lanjut ke refleksi' : 'Kembali');
}

// Menggambar ulang foto membuatnya ringan sekaligus membuang data lokasi yang disisipkan kamera.
async function perkecil(berkas) {
  const alamat = URL.createObjectURL(berkas);
  try {
    const foto = new Image();
    foto.src = alamat;
    await foto.decode();
    const skala = Math.min(1, SISI_TERPANJANG / Math.max(foto.naturalWidth, foto.naturalHeight));
    const kanvas = h('canvas', { width: Math.round(foto.naturalWidth * skala), height: Math.round(foto.naturalHeight * skala) });
    kanvas.getContext('2d').drawImage(foto, 0, 0, kanvas.width, kanvas.height);
    // JSON dengan gambar base64 harus muat dalam satu permintaan ke Vercel.
    for (const mutu of [MUTU_JPEG, 0.72, 0.55, 0.4]) {
      const gambar = kanvas.toDataURL('image/jpeg', mutu).split(',')[1];
      if (gambar.length <= 4 * 1024 * 1024) return gambar;
    }
    throw new Error('Foto terlalu besar.');
  } catch {
    throw new Error('Foto ini tidak bisa dibaca. Coba foto lain, atau simpan ulang sebagai JPG.');
  } finally {
    URL.revokeObjectURL(alamat);
  }
}
