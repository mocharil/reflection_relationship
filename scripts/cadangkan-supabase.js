// Buat salinan lokal di luar deployment. Jalankan dari laptop pribadi.
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buatSupabase, konfigurasi } from '../server/supabase.js';

export async function cadangkan(env, folder, kirim) {
  const db = buatSupabase(konfigurasi(env), kirim);
  const nama = 'refleksi-' + new Date().toISOString().replaceAll(':', '-');
  const akhir = join(folder, nama);
  const sementara = akhir + '.belum-lengkap';
  await mkdir(folder, { recursive: true, mode: 0o700 });
  await mkdir(sementara, { mode: 0o700 });
  await mkdir(join(sementara, 'foto'), { mode: 0o700 });
  await db.jalankan(async (data, foto) => {
    const salinan = structuredClone(data);
    salinan.sesi = {};
    salinan.kodeSalah = [];
    for (const { berkas } of salinan.foto) {
      if (!/^[a-f0-9]{32}\.jpg$/.test(berkas)) throw new Error('Nama foto tidak sah.');
      const isi = await foto.baca(berkas);
      if (isi.length < 3 || isi[0] !== 255 || isi[1] !== 216 || isi[2] !== 255) throw new Error('Foto tidak lengkap.');
      await writeFile(join(sementara, 'foto', berkas), isi, { mode: 0o600, flag: 'wx' });
    }
    await writeFile(join(sementara, 'ruang.json'), JSON.stringify(salinan), { mode: 0o600, flag: 'wx' });
  });
  await rename(sementara, akhir);
  return akhir;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  console.log('Salinan selesai di', await cadangkan(process.env, 'cadangan'));
}
