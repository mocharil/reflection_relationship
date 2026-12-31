// Berkas tampilan. Daftarnya dibaca sekali saat mulai, jadi alamat di luar daftar tidak pernah menyentuh disk.

import { readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';

const JENIS_ISI = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

export function daftarBerkas(folder, awalanAlamat) {
  const berkas = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((isi) => isi.isFile());
  return new Map(
    berkas.map((isi) => {
      const lokasi = join(isi.parentPath, isi.name);
      return [awalanAlamat + relative(folder, lokasi).split(sep).join('/'), lokasi];
    }),
  );
}

export function kirimBerkas(balasan, lokasi) {
  balasan.writeHead(200, { 'Content-Type': JENIS_ISI[extname(lokasi)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
  balasan.end(readFileSync(lokasi));
}
