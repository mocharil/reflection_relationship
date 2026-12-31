// Pintu masuk: kode ruang, kata sandi reset, sesi tiap HP, dan pembatasan percobaan yang salah.

import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { PERAN } from '../src/lib/aturan.js';
import { Penolakan } from './penolakan.js';

export const UMUR_SESI_DETIK = 7 * 24 * 60 * 60;
const MAKSIMAL_SALAH = 10;
const JENDELA_SALAH_MS = 15 * 60 * 1000;

const sidik = (teks) => createHash('sha256').update(teks).digest();

export function buatPintuMasuk({ basisData, kodeRuang, kataSandiReset, sekarang }) {
  // Dihitung bersama untuk semua perangkat, karena alamat HP mudah diganti sedangkan kode hanya 10.000 kemungkinan.
  // Disimpan di basis data supaya menyalakan ulang server tidak memberi kesempatan menebak lagi.
  function pastikanBolehMencoba() {
    basisData.hapusKodeSalahSebelum(sekarang() - JENDELA_SALAH_MS);
    if (basisData.jumlahKodeSalah() >= MAKSIMAL_SALAH) {
      throw new Penolakan('terlalu-sering', 'Terlalu banyak percobaan yang salah. Tunggu 15 menit, lalu coba lagi.');
    }
  }

  function cocokkan(masukan, rahasia, penolakan) {
    pastikanBolehMencoba();
    if (typeof masukan === 'string' && timingSafeEqual(sidik(masukan), sidik(rahasia))) return;
    basisData.catatKodeSalah(sekarang());
    throw penolakan;
  }

  return {
    // Bukan 401, karena HP menganggap 401 sebagai sesi yang berakhir.
    pastikanBolehReset: (kataSandi) => cocokkan(kataSandi, kataSandiReset, new Penolakan('dikunci', 'Kata sandi reset belum cocok.')),

    masuk(peran, kode) {
      if (!PERAN.includes(peran)) throw new Penolakan('tidak-sah', 'Pilih dulu: Suami atau Istri.');
      cocokkan(kode, kodeRuang, new Penolakan('belum-masuk', 'Kodenya belum cocok. Pakai 4 angka yang sama di kedua HP.'));
      const token = randomBytes(32).toString('base64url');
      basisData.gantiSesi(peran, sidik(token).toString('hex'), sekarang() + UMUR_SESI_DETIK * 1000);
      return token;
    },

    peranDari(token) {
      const sesi = token && basisData.cariSesi(sidik(token).toString('hex'));
      return sesi && sesi.berakhir_pada > sekarang() ? sesi.peran : undefined;
    },

    keluar(token) {
      basisData.hapusSesi(sidik(token).toString('hex'));
    },
  };
}
