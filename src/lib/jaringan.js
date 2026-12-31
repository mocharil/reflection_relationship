// Berbicara dengan server: permintaan biasa, dan antrean jawaban yang tahan koneksi putus.

const JEDA_KETIK_MS = 500;
const JEDA_COBA_LAGI_MS = 4000;

export class GagalMinta extends Error {
  constructor(pesan, { status, pertanyaanId } = {}) {
    super(pesan);
    this.status = status;
    this.pertanyaanId = pertanyaanId;
  }
}

export async function minta(metode, jalur, isi) {
  const pilihan = isi === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(isi) };
  let balasan;
  try {
    balasan = await fetch(jalur, { method: metode, ...pilihan });
  } catch {
    throw new GagalMinta('Belum tersambung ke server. Periksa koneksi, lalu coba lagi.');
  }
  const data = await balasan.json().catch(() => {
    const pesan = balasan.status === 413 ? 'Foto terlalu besar. Pilih foto yang lebih kecil.' : 'Respons server tidak terbaca. Coba lagi.';
    throw new GagalMinta(pesan, { status: balasan.status });
  });
  if (!balasan.ok) throw new GagalMinta(data.pesan, { status: balasan.status, pertanyaanId: data.pertanyaanId });
  return data;
}

// Jawaban dicatat dulu di HP, baru dikirim. Yang belum terkirim tetap ada setelah halaman dimuat ulang.
export function buatAntrean({ peran, saatStatus, saatDitolak }) {
  const kunci = `belum-terkirim-${peran}`;
  const antrean = JSON.parse(localStorage.getItem(kunci)) ?? { jawaban: {} };
  let sedangMengirim = null;
  let pewaktu;

  const kosong = () => antrean.posisi === undefined && Object.keys(antrean.jawaban).length === 0;
  const simpanDiHp = () => (kosong() ? localStorage.removeItem(kunci) : localStorage.setItem(kunci, JSON.stringify(antrean)));

  function jadwalkan(jeda) {
    clearTimeout(pewaktu);
    pewaktu = setTimeout(() => kirim().catch(() => jadwalkan(JEDA_COBA_LAGI_MS)), jeda);
  }

  function lepaskan(terkirim) {
    if (antrean.posisi === terkirim.posisi) delete antrean.posisi;
    for (const [id, nilai] of Object.entries(terkirim.jawaban)) {
      // Kalau jawabannya berubah lagi selama dikirim, versi baru tetap di antrean.
      if (JSON.stringify(antrean.jawaban[id]) === JSON.stringify(nilai)) delete antrean.jawaban[id];
    }
    simpanDiHp();
  }

  async function kirimSekali() {
    const kiriman = structuredClone(antrean);
    try {
      await minta('POST', '/api/simpan', kiriman);
      lepaskan(kiriman);
    } catch (kesalahan) {
      if (kesalahan.status === 400 && kesalahan.pertanyaanId) {
        delete antrean.jawaban[kesalahan.pertanyaanId];
        simpanDiHp();
        saatDitolak(kesalahan);
        return;
      }
      saatStatus('tertunda');
      throw kesalahan;
    }
  }

  async function kirimSampaiHabis() {
    while (!kosong()) await kirimSekali();
    saatStatus('tersimpan');
  }

  function kirim() {
    clearTimeout(pewaktu);
    sedangMengirim ??= kirimSampaiHabis().finally(() => (sedangMengirim = null));
    return sedangMengirim;
  }

  return {
    isi: () => antrean.jawaban,
    posisi: () => antrean.posisi,
    catat({ posisi, jawaban = {} }) {
      if (posisi !== undefined) antrean.posisi = posisi;
      antrean.jawaban = { ...antrean.jawaban, ...jawaban };
      simpanDiHp();
      saatStatus('menyimpan');
      jadwalkan(JEDA_KETIK_MS);
    },
    // Menunggu sampai semua terkirim; gagal bila server tidak terjangkau.
    tuntaskan: () => (kosong() ? Promise.resolve() : kirim()),
  };
}

export function dengarkanKabar({ saatKabar, saatTersambung, periksaBerkala = false }) {
  if (periksaBerkala) {
    // Kedua HP bisa masuk ke instance Vercel berbeda. Periksa versi di database bersama.
    let sedangMemeriksa = false;
    async function periksa() {
      if (document.hidden || !navigator.onLine || sedangMemeriksa) return;
      sedangMemeriksa = true;
      try {
        await saatKabar('status');
      } finally {
        sedangMemeriksa = false;
      }
    }
    saatTersambung();
    setInterval(periksa, 4000);
    document.addEventListener('visibilitychange', periksa);
    return;
  }
  const kabar = new EventSource('/api/kabar');
  kabar.onmessage = ({ data }) => saatKabar(data);
  kabar.onopen = saatTersambung;
  kabar.onerror = () => {
    if (kabar.readyState !== EventSource.CLOSED) return;
    // Browser berhenti mencoba bila server menolak, misalnya sesi berakhir saat HP tidur.
    // "status" memeriksa sesi dan kembali ke halaman masuk bila perlu; selain itu sambungkan lagi.
    saatKabar('status');
    setTimeout(() => dengarkanKabar({ saatKabar, saatTersambung }), JEDA_COBA_LAGI_MS);
  };
}
