// "Komitmen bersama 2027": daftar yang boleh disunting berdua setelah hasil terbuka.

import { Penolakan } from './penolakan.js';

const PANJANG_KOMITMEN = 200;

export function buatKomitmen({ basisData, pastikanHasilTerbuka }) {
  function periksaTeks(teks) {
    const rapi = typeof teks === 'string' ? teks.trim() : '';
    if (rapi === '' || rapi.length > PANJANG_KOMITMEN) {
      throw new Penolakan('tidak-sah', `Tulis komitmennya, paling panjang ${PANJANG_KOMITMEN} huruf.`);
    }
    return rapi;
  }

  function periksaId(id) {
    if (!Number.isInteger(id)) throw new Penolakan('tidak-sah', 'Komitmen tidak dikenal.');
    return id;
  }

  return {
    semua() {
      pastikanHasilTerbuka();
      return basisData.semuaKomitmen();
    },
    tambah({ teks }) {
      pastikanHasilTerbuka();
      basisData.tambahKomitmen(periksaTeks(teks));
    },
    ubah({ id, teks, tercapai }) {
      pastikanHasilTerbuka();
      const jumlahBerubah = basisData.ubahKomitmen(periksaId(id), periksaTeks(teks), tercapai === true);
      if (jumlahBerubah === 0) throw new Penolakan('tidak-ada', 'Komitmen ini sudah dihapus pasanganmu.');
    },
    hapus({ id }) {
      pastikanHasilTerbuka();
      basisData.hapusKomitmen(periksaId(id));
    },
  };
}
