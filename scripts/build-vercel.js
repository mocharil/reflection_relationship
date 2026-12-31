// Hanya berkas tampilan yang boleh masuk CDN. Modul pertanyaan dikirim setelah masuk.
import { copyFileSync, cpSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { periksaDaftarPertanyaan } from '../src/lib/aturan.js';

periksaDaftarPertanyaan();
const akar = join(import.meta.dirname, '..');
const tujuan = join(akar, 'dist');
rmSync(tujuan, { recursive: true, force: true });
mkdirSync(join(tujuan, 'src'), { recursive: true });
copyFileSync(join(akar, 'index.html'), join(tujuan, 'index.html'));
cpSync(join(akar, 'public'), tujuan, { recursive: true });
for (const nama of ['app.js', 'main.js', 'styles.css', 'components', 'lib', 'pages']) {
  cpSync(join(akar, 'src', nama), join(tujuan, 'src', nama), { recursive: true });
}
