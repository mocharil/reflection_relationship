// Album kenangan: memeriksa foto, menyimpannya secara privat, dan hanya mengizinkan penghapusan foto sendiri.

import { randomBytes } from 'node:crypto';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Penolakan } from './penolakan.js';

const AWALAN_JPEG = Buffer.from([0xff, 0xd8, 0xff]);
const PANJANG_KETERANGAN = 80;

export function buatAlbum({ basisData, folderFoto, penyimpanan }) {
  const berkasFoto = penyimpanan ?? {
    baca: (nama) => readFileSync(join(folderFoto, nama)),
    tulis: (nama, isi) => writeFileSync(join(folderFoto, nama), isi),
    hapus: (nama) => rmSync(join(folderFoto, nama), { force: true }),
  };
  function cari(id) {
    const foto = Number.isInteger(id) && basisData.cariFoto(id);
    if (!foto) throw new Penolakan('tidak-ada', 'Fotonya tidak ditemukan. Mungkin sudah dihapus.');
    return foto;
  }

  return {
    semua: () => basisData.semuaFoto(),
    isi: (id) => berkasFoto.baca(cari(id).berkas),

    tambah(peran, { bulan, keterangan, gambar }) {
      if (!Number.isInteger(bulan) || bulan < 1 || bulan > 12) throw new Penolakan('tidak-sah', 'Pilih bulan fotonya.');
      if (typeof keterangan !== 'string' || keterangan.length > PANJANG_KETERANGAN) {
        throw new Penolakan('tidak-sah', `Keterangan foto paling panjang ${PANJANG_KETERANGAN} huruf.`);
      }
      const isiBerkas = Buffer.from(String(gambar), 'base64');
      if (!isiBerkas.subarray(0, AWALAN_JPEG.length).equals(AWALAN_JPEG)) {
        throw new Penolakan('tidak-sah', 'Berkas ini bukan foto yang bisa dibaca. Coba foto lain.');
      }
      // Nama dibuat sendiri supaya nama berkas dari luar tidak bisa menunjuk ke folder lain.
      const berkas = `${randomBytes(16).toString('hex')}.jpg`;
      berkasFoto.tulis(berkas, isiBerkas);
      basisData.tambahFoto({ berkas, bulan, keterangan: keterangan.trim(), peran });
    },

    hapus(peran, id) {
      const foto = cari(id);
      if (foto.peran !== peran) throw new Penolakan('dikunci', 'Foto ini ditambahkan pasanganmu, jadi hanya pasanganmu yang bisa menghapusnya.');
      basisData.hapusFoto(id);
      berkasFoto.hapus(foto.berkas);
    },
  };
}
