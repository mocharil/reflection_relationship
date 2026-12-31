// Pemeriksaan sebelum selesai: tiap bagian bisa dibuka lagi, dan yang masih kosong terlihat.

import { h, ikon } from '../elemen.js';
import { petakEmoji } from '../emoji.js';
import { barisStatusPasangan } from './tanya.js';
import { BAGIAN } from '/bersama/pertanyaan.js';
import { pertanyaanWajibKosong, sudahTerjawab } from '/bersama/aturan.js';
import { EMOJI } from '/bersama/emoji.js';

export function layarPeriksa(aplikasi) {
  const wajibKosong = pertanyaanWajibKosong(aplikasi.jawaban);
  const pesan = h('p', { class: 'pesan-salah', role: 'alert' }, wajibKosong.length > 0 && `Masih ada ${wajibKosong.length} pertanyaan pilihan yang belum dijawab.`);
  const selesai = h('button', { class: 'tombol utama', type: 'button', disabled: wajibKosong.length > 0, onclick: tekanSelesai }, 'Selesai');

  async function tekanSelesai() {
    selesai.disabled = true;
    try {
      await aplikasi.selesai();
    } catch (kesalahan) {
      pesan.textContent = kesalahan.message;
      selesai.disabled = false;
    }
  }

  return h(
    'section',
    { class: 'halaman' },
    h('h1', { tabindex: -1 }, 'Sudah siap?'),
    h('p', {}, 'Ketuk bagian mana pun kalau masih ada yang ingin ditambah. Setelah kamu menekan Selesai, jawabanmu masih bisa diubah sampai pasanganmu juga selesai.'),
    barisStatusPasangan(aplikasi),
    h('div', { class: 'kelompok' }, BAGIAN.map((bagian) => barisBagian(aplikasi, bagian, wajibKosong))),
    h('div', { class: 'kaki' }, pesan, selesai),
  );
}

function barisBagian(aplikasi, bagian, wajibKosong) {
  const terjawab = bagian.pertanyaan.filter((pertanyaan) => sudahTerjawab(pertanyaan, aplikasi.jawaban[pertanyaan.id])).length;
  const pertamaKosong = wajibKosong.find((pertanyaan) => pertanyaan.bagian === bagian.kode);
  const tujuan = pertamaKosong ? `tanya/${pertamaKosong.id}` : `bagian/${bagian.kode}`;
  return h(
    'button',
    { type: 'button', class: `baris ${pertamaKosong ? 'aksen' : ''}`, onclick: () => aplikasi.pergi(tujuan) },
    petakEmoji(EMOJI[`bagian-${bagian.kode}`]),
    h('span', {}, `${bagian.kode}. ${bagian.judul}`),
    h('span', { class: 'redup' }, `${terjawab}/${bagian.pertanyaan.length}`),
    ikon('panah', 'panah'),
  );
}
