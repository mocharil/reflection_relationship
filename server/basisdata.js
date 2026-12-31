// Satu-satunya tempat yang berbicara dengan SQLite.

import { DatabaseSync } from 'node:sqlite';
import { PERAN } from '../src/lib/aturan.js';

const SKEMA = `
  CREATE TABLE IF NOT EXISTS peserta (
    peran TEXT PRIMARY KEY,
    posisi TEXT,
    selesai INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS jawaban (
    peran TEXT NOT NULL,
    pertanyaan_id TEXT NOT NULL,
    nilai TEXT NOT NULL,
    PRIMARY KEY (peran, pertanyaan_id)
  );
  CREATE TABLE IF NOT EXISTS sesi (
    peran TEXT PRIMARY KEY,
    sidik_token TEXT NOT NULL UNIQUE,
    berakhir_pada INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS kode_salah (
    waktu INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS foto (
    id INTEGER PRIMARY KEY,
    berkas TEXT NOT NULL,
    bulan INTEGER NOT NULL,
    keterangan TEXT NOT NULL,
    peran TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS komitmen (
    id INTEGER PRIMARY KEY,
    teks TEXT NOT NULL,
    tercapai INTEGER NOT NULL DEFAULT 0
  );
`;

export function bukaBasisData(berkas) {
  const db = new DatabaseSync(berkas);
  db.exec(SKEMA);
  for (const peran of PERAN) db.prepare('INSERT OR IGNORE INTO peserta (peran) VALUES (?)').run(peran);

  return {
    ...perintahSesi(db),
    ...perintahJawaban(db),
    ...perintahFoto(db),
    ...perintahKomitmen(db),
    tutup: () => db.close(),
  };
}

// Semua berhasil, atau tidak ada yang berubah.
function sekaligus(db, ubah) {
  db.exec('BEGIN');
  try {
    ubah();
    db.exec('COMMIT');
  } catch (kesalahan) {
    db.exec('ROLLBACK');
    throw kesalahan;
  }
}

function perintahSesi(db) {
  return {
    // Satu peran hanya punya satu sesi: masuk di HP lain mengeluarkan HP sebelumnya.
    gantiSesi: (peran, sidikToken, berakhirPada) =>
      db.prepare('INSERT OR REPLACE INTO sesi (peran, sidik_token, berakhir_pada) VALUES (?, ?, ?)').run(peran, sidikToken, berakhirPada),
    cariSesi: (sidikToken) => db.prepare('SELECT peran, berakhir_pada FROM sesi WHERE sidik_token = ?').get(sidikToken),
    hapusSesi: (sidikToken) => db.prepare('DELETE FROM sesi WHERE sidik_token = ?').run(sidikToken),
    catatKodeSalah: (waktu) => db.prepare('INSERT INTO kode_salah (waktu) VALUES (?)').run(waktu),
    hapusKodeSalahSebelum: (waktu) => db.prepare('DELETE FROM kode_salah WHERE waktu <= ?').run(waktu),
    jumlahKodeSalah: () => db.prepare('SELECT COUNT(*) AS jumlah FROM kode_salah').get().jumlah,
  };
}

function perintahJawaban(db) {
  const simpanSatu = db.prepare('INSERT OR REPLACE INTO jawaban (peran, pertanyaan_id, nilai) VALUES (?, ?, ?)');

  return {
    peserta: (peran) => db.prepare('SELECT posisi, selesai FROM peserta WHERE peran = ?').get(peran),
    ubahPosisi: (peran, posisi) => db.prepare('UPDATE peserta SET posisi = ? WHERE peran = ?').run(posisi, peran),
    tandaiSelesai: (peran, selesai) => db.prepare('UPDATE peserta SET selesai = ? WHERE peran = ?').run(selesai ? 1 : 0, peran),
    jawaban: (peran) => {
      const baris = db.prepare('SELECT pertanyaan_id, nilai FROM jawaban WHERE peran = ?').all(peran);
      return Object.fromEntries(baris.map(({ pertanyaan_id, nilai }) => [pertanyaan_id, JSON.parse(nilai)]));
    },
    simpanJawaban: (peran, jawaban) =>
      sekaligus(db, () => {
        for (const [id, nilai] of Object.entries(jawaban)) simpanSatu.run(peran, id, JSON.stringify(nilai));
      }),
    salinKe: (berkas) => db.prepare('VACUUM INTO ?').run(berkas),
    // Foto dan sesi sengaja dibiarkan.
    hapusSemuaJawaban: () => sekaligus(db, () => db.exec('DELETE FROM jawaban; DELETE FROM komitmen; UPDATE peserta SET posisi = NULL, selesai = 0;')),
  };
}

function perintahFoto(db) {
  return {
    semuaFoto: () => db.prepare('SELECT id, bulan, keterangan, peran FROM foto ORDER BY bulan, id').all(),
    cariFoto: (id) => db.prepare('SELECT berkas, peran FROM foto WHERE id = ?').get(id),
    tambahFoto: ({ berkas, bulan, keterangan, peran }) =>
      db.prepare('INSERT INTO foto (berkas, bulan, keterangan, peran) VALUES (?, ?, ?, ?)').run(berkas, bulan, keterangan, peran),
    hapusFoto: (id) => db.prepare('DELETE FROM foto WHERE id = ?').run(id),
  };
}

function perintahKomitmen(db) {
  return {
    semuaKomitmen: () =>
      db
        .prepare('SELECT id, teks, tercapai FROM komitmen ORDER BY id')
        .all()
        .map((baris) => ({ ...baris, tercapai: baris.tercapai === 1 })),
    tambahKomitmen: (teks) => db.prepare('INSERT INTO komitmen (teks) VALUES (?)').run(teks),
    ubahKomitmen: (id, teks, tercapai) =>
      db.prepare('UPDATE komitmen SET teks = ?, tercapai = ? WHERE id = ?').run(teks, tercapai ? 1 : 0, id).changes,
    hapusKomitmen: (id) => db.prepare('DELETE FROM komitmen WHERE id = ?').run(id),
  };
}
