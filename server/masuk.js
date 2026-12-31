// Pintu masuk: kode ruang, sesi tiap HP, dan pembatasan percobaan kode yang salah.

import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { PERAN } from '../bersama/aturan.js';
import { Penolakan } from './penolakan.js';

export const UMUR_SESI_DETIK = 7 * 24 * 60 * 60;
const MAKSIMAL_SALAH = 10;
const JENDELA_SALAH_MS = 15 * 60 * 1000;

const sidik = (teks) => createHash('sha256').update(teks).digest();

export function buatPintuMasuk({ basisData, kodeRuang, sekarang }) {
  // Dihitung bersama untuk semua perangkat, karena alamat HP mudah diganti sedangkan kode hanya 10.000 kemungkinan.
  // shortcut: hitungan hilang saat server dinyalakan ulang, simpan di basis data bila server dibuka di luar rumah.
  let waktuSalah = [];

  function pastikanBolehMencoba() {
    waktuSalah = waktuSalah.filter((waktu) => sekarang() - waktu < JENDELA_SALAH_MS);
    if (waktuSalah.length >= MAKSIMAL_SALAH) {
      throw new Penolakan('terlalu-sering', 'Terlalu banyak kode yang salah. Tunggu 15 menit, lalu coba lagi.');
    }
  }

  return {
    masuk(peran, kode) {
      if (!PERAN.includes(peran)) throw new Penolakan('tidak-sah', 'Pilih dulu: Suami atau Istri.');
      pastikanBolehMencoba();
      if (typeof kode !== 'string' || !timingSafeEqual(sidik(kode), sidik(kodeRuang))) {
        waktuSalah.push(sekarang());
        throw new Penolakan('belum-masuk', 'Kodenya belum cocok. Pakai 4 angka yang sama di kedua HP.');
      }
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
