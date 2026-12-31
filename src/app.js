// Pusat aplikasi setelah masuk: menyimpan keadaan, memilih layar, dan mendengarkan kabar dari HP pasangan.

import { muatGambar } from './components/gambar.js';
import { buatAntrean, dengarkanKabar, minta } from './lib/jaringan.js';
import { layarAlbum } from './pages/album.js';
import { layarCerita } from './pages/cerita.js';
import { layarHasil } from './pages/hasil.js';
import { layarMenunggu } from './pages/menunggu.js';
import { layarPembuka } from './pages/pembuka.js';
import { layarPembukaan } from './pages/pembukaan.js';
import { layarPeriksa } from './pages/periksa.js';
import { layarTanya, tampilkanStatusPasangan, tampilkanStatusSimpan } from './pages/tanya.js';
import { cariLangkah, LANGKAH } from './lib/langkah.js';
import { pasanganDari } from './lib/aturan.js';

const LAYAR = {
  album: layarAlbum,
  cerita: layarCerita,
  pembuka: layarPembuka,
  tanya: layarTanya,
  periksa: layarPeriksa,
  menunggu: layarMenunggu,
  pembukaan: layarPembukaan,
  hasil: layarHasil,
};

export async function jalankan(wadah, keadaanAwal) {
  const { peran } = keadaanAwal;
  document.documentElement.dataset.peran = peran;
  // Tanpa gambar pun pertanyaannya tetap bisa dijawab.
  await muatGambar().catch((kesalahan) => console.warn('Gambar pertanyaan tidak termuat:', kesalahan));

  const antrean = buatAntrean({
    peran,
    saatStatus: tampilkanStatusSimpan,
    saatDitolak: (kesalahan) => tampilkanStatusSimpan('ditolak', kesalahan.message),
  });

  const aplikasi = {
    peran,
    pasangan: pasanganDari(peran),
    keadaan: keadaanAwal,
    jawaban: { ...(await minta('GET', '/api/jawaban')), ...antrean.isi() },
    pergi: (alamat) => (location.hash = alamat),
    simpanJawaban(id, nilai) {
      aplikasi.jawaban[id] = nilai;
      antrean.catat({ jawaban: { [id]: nilai } });
    },
    catatPosisi(posisi) {
      if (posisi === aplikasi.keadaan.saya.posisi) return;
      Object.assign(aplikasi.keadaan.saya, { posisi, status: 'mengisi' });
      antrean.catat({ posisi });
    },
    async selesai() {
      await antrean.tuntaskan();
      await minta('POST', '/api/selesai', {});
      await segarkanKeadaan();
    },
    async ubahLagi() {
      await minta('POST', '/api/ubah-lagi', {});
      aplikasi.jawaban = await minta('GET', '/api/jawaban');
      await segarkanKeadaan();
      aplikasi.pergi('periksa');
    },
    async keluar() {
      await antrean.tuntaskan();
      await minta('POST', '/api/keluar', {});
      location.replace('/');
    },
  };

  let alamatTampil;
  let urutanTampil = -1;

  function tampilkan() {
    const { nama, langkah } = tentukanLayar(aplikasi, location.hash.slice(1));
    const alamat = langkah?.alamat ?? nama;
    if (location.hash.slice(1) !== alamat) history.replaceState(null, '', `#${alamat}`);
    const berpindah = alamat !== alamatTampil;
    alamatTampil = alamat;
    wadah.replaceChildren(LAYAR[nama](aplikasi, langkah));
    if (!berpindah) return;
    const urutan = LANGKAH.indexOf(langkah);
    wadah.firstElementChild.classList.add(arahMasuk(urutanTampil, urutan));
    urutanTampil = urutan;
    scrollTo(0, 0);
    wadah.querySelector('h1')?.focus({ preventScroll: true });
  }

  let permintaanTerakhir = 0;
  async function segarkanKeadaan() {
    const urutan = ++permintaanTerakhir;
    const terbaru = await minta('GET', '/api/keadaan');
    if (urutan !== permintaanTerakhir) return;
    const versiLama = aplikasi.keadaan.versi;
    const pasanganBerubah = JSON.stringify(aplikasi.keadaan.pasangan) !== JSON.stringify(terbaru.pasangan);
    const sebelumnya = aplikasi.keadaan.saya.status;
    aplikasi.keadaan = terbaru;
    if (versiLama && terbaru.versi) {
      for (const jenis of ['foto', 'komitmen']) {
        if (versiLama[jenis] !== terbaru.versi[jenis]) dispatchEvent(new CustomEvent('kabar-' + jenis));
      }
    }
    // Jawaban direset dari HP lain: muat ulang supaya jawaban lama di layar ini ikut hilang.
    if (sebelumnya === 'selesai' && aplikasi.keadaan.saya.status === 'belum') return location.replace('/');
    // Posisi yang belum terkirim lebih baru daripada catatan server.
    if (antrean.posisi()) aplikasi.keadaan.saya.posisi = antrean.posisi();
    const { nama, langkah } = tentukanLayar(aplikasi, location.hash.slice(1));
    if ((langkah?.alamat ?? nama) !== alamatTampil || (nama === 'menunggu' && pasanganBerubah)) tampilkan();
    else tampilkanStatusPasangan(aplikasi);
    return undefined;
  }

  async function saatKabar(apa) {
    try {
      if (apa === 'status' || apa === 'sesi') await segarkanKeadaan();
      else dispatchEvent(new CustomEvent(`kabar-${apa}`));
    } catch (kesalahan) {
      // Sesi berakhir, biasanya karena peran ini dibuka di HP lain: kembali ke halaman masuk.
      if (kesalahan.status === 401) location.replace('/');
      else tampilkanStatusSimpan('tertunda');
    }
  }

  addEventListener('hashchange', tampilkan);
  addEventListener('online', () => saatKabar('status'));
  tampilkan();
  dengarkanKabar({
    saatKabar,
    periksaBerkala: Boolean(keadaanAwal.versi),
    saatTersambung() {
      saatKabar('status');
      antrean.tuntaskan().catch(() => tampilkanStatusSimpan('tertunda'));
    },
  });
}

// Maju masuk dari kanan, mundur dari kiri; layar di luar urutan mengisi hanya memudar.
function arahMasuk(sebelumnya, sekarang) {
  if (sebelumnya === -1 || sekarang === -1) return 'memudar';
  return sekarang < sebelumnya ? 'dari-kiri' : 'dari-kanan';
}

// Layar yang diminta hanya dibuka bila sesuai tahapnya; selain itu diarahkan ke tahap yang benar.
export function tentukanLayar({ keadaan }, alamat) {
  if (alamat === 'album') return { nama: 'album' };
  if (keadaan.hasilTerbuka) return { nama: alamat === 'hasil' ? 'hasil' : 'pembukaan' };
  if (keadaan.saya.status === 'selesai') return { nama: 'menunggu' };
  if (alamat === 'cerita') return { nama: 'cerita' };
  const langkah = cariLangkah(alamat) ?? cariLangkah(`tanya/${keadaan.saya.posisi}`);
  return langkah ? { nama: langkah.jenis, langkah } : { nama: 'album' };
}
