// Gerakan halaman: muncul saat digulir, angka yang menghitung naik, dan hujan hati saat hasil dibuka.

const tanpaGerak = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function saatTerlihat(elemen, jalankan) {
  const pengamat = new IntersectionObserver(
    ([{ isIntersecting }]) => {
      if (!isIntersecting) return;
      pengamat.disconnect();
      jalankan();
    },
    { rootMargin: '0px 0px -10% 0px' },
  );
  pengamat.observe(elemen);
}

export function munculSaatTerlihat(elemen) {
  elemen.classList.add('menunggu-terlihat');
  saatTerlihat(elemen, () => elemen.classList.replace('menunggu-terlihat', 'sudah-terlihat'));
  return elemen;
}

const LAMA_HITUNG_MS = 1200;

// Elemen sudah berisi angka akhirnya, jadi tetap benar bila dicetak sebelum sempat terlihat.
export function hitungNaik(elemen, tujuan, tulis = String) {
  elemen.textContent = tulis(tujuan);
  if (tanpaGerak()) return elemen;
  saatTerlihat(elemen, () => {
    const mulai = performance.now();
    requestAnimationFrame(function langkah(sekarang) {
      const bagian = Math.min(1, Math.max(0, sekarang - mulai) / LAMA_HITUNG_MS);
      const melambat = 1 - (1 - bagian) ** 4;
      elemen.textContent = tulis(bagian === 1 ? tujuan : tujuan * melambat);
      if (bagian < 1) requestAnimationFrame(langkah);
    });
  });
  return elemen;
}

const JUMLAH_KEPING = 90;
const LAMA_HUJAN_DETIK = 4.5;
const GRAVITASI = 620;
const HAMBATAN_UDARA = 1.5;
const WARNA_KEPING = ['#f4516c', '#ff9db5', '#ffb45e', '#5cc0b3', '#7fc0f0', '#ffd66b'];
// Digambar dalam ukuran 16 x 16, lalu diperbesar sesuai ukuran kepingnya.
const HATI = 'M0 8C-10.5 1-10-8-5-8-2-8 0-5.5 0-3.5 0-5.5 2-8 5-8 10-8 10.5 1 0 8z';
const KELOPAK = 'M0-8Q8 0 0 8-8 0 0-8z';
const acak = (dari, sampai) => dari + Math.random() * (sampai - dari);

function kepingBaru(lebar, tinggi, urutan) {
  const dariKiri = urutan % 2 === 0;
  const sudut = acak(0.95, 1.4);
  const laju = acak(0.9, 1.7) * tinggi;
  return {
    x: dariKiri ? 0 : lebar,
    y: tinggi * 0.85,
    lajuX: Math.cos(sudut) * laju * (dariKiri ? 1 : -1),
    lajuY: -Math.sin(sudut) * laju,
    skala: acak(0.8, 1.7),
    putaran: acak(0, 6),
    lajuPutar: acak(-4, 4),
    ayunan: acak(0, 6),
    warna: WARNA_KEPING[urutan % WARNA_KEPING.length],
    bentuk: new Path2D(urutan % 3 === 0 ? KELOPAK : HATI),
  };
}

// Kelopak dan hati melambat oleh udara, lalu melayang turun sambil berayun.
function gerakkan(keping, detik) {
  const sisaLaju = Math.exp(-HAMBATAN_UDARA * detik);
  keping.lajuX *= sisaLaju;
  keping.lajuY = keping.lajuY * sisaLaju + GRAVITASI * detik;
  keping.ayunan += detik * 3;
  keping.putaran += keping.lajuPutar * detik;
  keping.x += (keping.lajuX + Math.sin(keping.ayunan) * 45) * detik;
  keping.y += keping.lajuY * detik;
}

function gambarKeping(kuas, { x, y, skala, putaran, ayunan, warna, bentuk }) {
  kuas.save();
  kuas.translate(x, y);
  kuas.rotate(putaran);
  // Memipih bergantian, seolah kepingnya berputar di udara.
  kuas.scale(skala * (0.35 + 0.65 * Math.abs(Math.cos(ayunan))), skala);
  kuas.fillStyle = warna;
  kuas.fill(bentuk);
  kuas.restore();
}

export function hujanHati() {
  if (tanpaGerak()) return;
  const kanvas = document.createElement('canvas');
  const { innerWidth: lebar, innerHeight: tinggi } = window;
  kanvas.className = 'hujan-hati';
  kanvas.width = lebar * devicePixelRatio;
  kanvas.height = tinggi * devicePixelRatio;
  document.body.append(kanvas);
  const kuas = kanvas.getContext('2d');
  kuas.scale(devicePixelRatio, devicePixelRatio);
  const semuaKeping = Array.from({ length: JUMLAH_KEPING }, (_, urutan) => kepingBaru(lebar, tinggi, urutan));
  const mulai = performance.now();
  let sebelumnya = mulai;

  requestAnimationFrame(function langkah(sekarang) {
    const berjalan = (sekarang - mulai) / 1000;
    if (berjalan > LAMA_HUJAN_DETIK) return kanvas.remove();
    // Dibatasi supaya kepingnya tidak meloncat setelah tab sempat ditinggal.
    const detik = Math.min(0.05, Math.max(0, sekarang - sebelumnya) / 1000);
    sebelumnya = sekarang;
    kuas.clearRect(0, 0, lebar, tinggi);
    kuas.globalAlpha = Math.min(1, LAMA_HUJAN_DETIK - berjalan);
    for (const keping of semuaKeping) {
      gerakkan(keping, detik);
      gambarKeping(kuas, keping);
    }
    return requestAnimationFrame(langkah);
  });
}
