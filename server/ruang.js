// Aturan mengisi berdua: menyimpan jawaban, status pasangan, dan kapan jawaban serta surat boleh dibuka.

import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  cariPertanyaan,
  nilaiSah,
  pasanganDari,
  pertanyaanWajibKosong,
  SEMUA_PERTANYAAN,
} from '../src/lib/aturan.js';
import { SURAT_DIBUKA_PADA } from '../src/content/pertanyaan.js';
import { hitungHasil } from './hasil.js';
import { Penolakan } from './penolakan.js';

const ID_SURAT = SEMUA_PERTANYAAN.filter(({ tipe }) => tipe === 'surat').map(({ id }) => id);

export function buatRuang({ basisData, folderCadangan, sekarang, cadangkan }) {
  const sudahSelesai = (peran) => basisData.peserta(peran).selesai === 1;
  const hasilTerbuka = () => sudahSelesai('suami') && sudahSelesai('istri');
  const suratTerbuka = () => sekarang() >= Date.parse(SURAT_DIBUKA_PADA);

  function pastikanHasilTerbuka() {
    if (!hasilTerbuka()) throw new Penolakan('dikunci', 'Hasil terbuka setelah kalian berdua menekan Selesai.');
  }

  function pastikanBelumSelesai(peran) {
    if (sudahSelesai(peran)) throw new Penolakan('dikunci', 'Bagianmu sudah selesai, jadi jawabannya terkunci.');
  }

  return {
    pastikanHasilTerbuka,

    keadaan(peran) {
      return {
        peran,
        saya: ringkasan(basisData.peserta(peran)),
        pasangan: ringkasan(basisData.peserta(pasanganDari(peran))),
        hasilTerbuka: hasilTerbuka(),
      };
    },

    jawabanSaya(peran) {
      const jawaban = basisData.jawaban(peran);
      return sudahSelesai(peran) && !suratTerbuka() ? tanpaSurat(jawaban) : jawaban;
    },

    simpan(peran, { posisi, jawaban = {} }) {
      pastikanBelumSelesai(peran);
      periksaKiriman(posisi, jawaban);
      basisData.simpanJawaban(peran, jawaban);
      if (posisi !== undefined) basisData.ubahPosisi(peran, posisi);
    },

    selesai(peran) {
      const kosong = pertanyaanWajibKosong(basisData.jawaban(peran));
      if (kosong.length > 0) {
        throw new Penolakan('tidak-sah', `Masih ada ${kosong.length} pertanyaan pilihan yang belum dijawab.`);
      }
      basisData.tandaiSelesai(peran, true);
    },

    ubahLagi(peran) {
      // Setelah hasil terbuka, jawaban pasangan sudah terbaca, jadi jawaban sendiri tidak boleh berubah lagi.
      if (hasilTerbuka()) throw new Penolakan('dikunci', 'Hasil sudah terbuka, jadi jawaban tidak bisa diubah lagi.');
      basisData.tandaiSelesai(peran, false);
    },

    reset() {
      pastikanHasilTerbuka();
      // Disalin dulu: surat kapsul waktu tidak bisa ditulis ulang bila resetnya ternyata keliru.
      if (cadangkan) cadangkan();
      else {
        mkdirSync(folderCadangan, { recursive: true });
        basisData.salinKe(join(folderCadangan, `sebelum-reset-${sekarang()}.db`));
      }
      basisData.hapusSemuaJawaban();
    },

    hasil() {
      pastikanHasilTerbuka();
      const suami = basisData.jawaban('suami');
      const istri = basisData.jawaban('istri');
      const saring = suratTerbuka() ? (jawaban) => jawaban : tanpaSurat;
      return {
        ...hitungHasil(suami, istri),
        suratTerbuka: suratTerbuka(),
        jawaban: { suami: saring(suami), istri: saring(istri) },
      };
    },
  };
}

function ringkasan({ posisi, selesai }) {
  if (selesai === 1) return { status: 'selesai', persen: 100 };
  const urutan = SEMUA_PERTANYAAN.findIndex(({ id }) => id === posisi);
  if (urutan === -1) return { status: 'belum', persen: 0 };
  return {
    status: 'mengisi',
    posisi,
    bagian: SEMUA_PERTANYAAN[urutan].bagian,
    persen: Math.round((urutan / SEMUA_PERTANYAAN.length) * 100),
  };
}

function periksaKiriman(posisi, jawaban) {
  if (posisi !== undefined && !cariPertanyaan(posisi)) throw new Penolakan('tidak-sah', 'Posisi pertanyaan tidak dikenal.');
  if (typeof jawaban !== 'object' || jawaban === null) throw new Penolakan('tidak-sah', 'Bentuk jawaban tidak dikenal.');
  for (const [id, nilai] of Object.entries(jawaban)) {
    const pertanyaan = cariPertanyaan(id);
    if (!pertanyaan || !nilaiSah(pertanyaan, nilai)) {
      throw new Penolakan('tidak-sah', 'Satu jawaban tidak bisa disimpan. Coba isi ulang jawabannya.', { pertanyaanId: id });
    }
  }
}

function tanpaSurat(jawaban) {
  return Object.fromEntries(Object.entries(jawaban).filter(([id]) => !ID_SURAT.includes(id)));
}
