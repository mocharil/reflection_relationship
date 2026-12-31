// Menyalakan aplikasi di laptop atau server, dan menampilkan alamat yang dibuka dari kedua HP.

import { existsSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { join } from 'node:path';
import { periksaDaftarPertanyaan } from './src/lib/aturan.js';
import { buatAplikasi } from './server/aplikasi.js';

const BERKAS_ENV = join(import.meta.dirname, '.env');
if (existsSync(BERKAS_ENV)) process.loadEnvFile(BERKAS_ENV);

// ALAMAT=127.0.0.1 membuat aplikasi hanya bisa dibuka dari laptop ini, misalnya untuk mencoba.
// Bawaan untuk pemakaian berdua di rumah; .env selalu menang.
const { KODE_RUANG = '1234', KATA_SANDI_RESET = 'admin123', PORT = '2026', ALAMAT = '0.0.0.0', FOLDER_DATA = join(import.meta.dirname, 'data') } = process.env;

if (!/^\d{4}$/.test(KODE_RUANG)) {
  console.error('KODE_RUANG di .env harus 4 angka. Perbaiki, atau hapus barisnya untuk memakai kode bawaan.');
  process.exit(1);
}
periksaDaftarPertanyaan();

const { server, tutup } = buatAplikasi({ folderData: FOLDER_DATA, kodeRuang: KODE_RUANG, kataSandiReset: KATA_SANDI_RESET });

server.on('error', (kesalahan) => {
  const sebab = kesalahan.code === 'EADDRINUSE' ? `Port ${PORT} sedang dipakai. Tutup aplikasi yang lama, atau isi PORT lain di .env.` : kesalahan.message;
  console.error(`Aplikasi tidak bisa dinyalakan. ${sebab}`);
  process.exit(1);
});

server.listen(Number(PORT), ALAMAT, () => {
  const alamatHp = ALAMAT === '0.0.0.0' ? alamatWifi() : [ALAMAT];
  console.log('Refleksi Kita sudah menyala. Buka alamat ini di kedua HP:');
  for (const alamat of alamatHp) console.log(`  http://${alamat}:${PORT}`);
  console.log('Tekan Ctrl+C untuk mematikan.');
});

// Docker menghentikan aplikasi dengan SIGTERM; tanpa ini ia menunggu 10 detik lalu mematikan paksa.
for (const sinyal of ['SIGINT', 'SIGTERM']) {
  process.once(sinyal, () => {
    tutup();
    process.exit(0);
  });
}

function alamatWifi() {
  return Object.values(networkInterfaces())
    .flat()
    .filter(({ family, internal }) => family === 'IPv4' && !internal)
    .map(({ address }) => address);
}
