// Satu dokumen JSONB per pasangan. Hanya ada selama satu percobaan transaksi.
// API ini juga dipakai aturan bisnis untuk SQLite di laptop.
export function ruangKosong() {
  return {
    generasi: 0,
    peserta: { suami: { posisi: null, selesai: 0 }, istri: { posisi: null, selesai: 0 } },
    jawaban: { suami: {}, istri: {} },
    sesi: {},
    kodeSalah: [],
    foto: [],
    komitmen: [],
    nomorFoto: 0,
    nomorKomitmen: 0,
    versi: { foto: 0, komitmen: 0 },
  };
}

export function buatDokumen(data) {
  return {
    gantiSesi(peran, sidikToken, berakhirPada) {
      data.sesi[peran] = { peran, sidik_token: sidikToken, berakhir_pada: berakhirPada };
    },
    cariSesi: (sidik) => Object.values(data.sesi).find((sesi) => sesi.sidik_token === sidik),
    hapusSesi(sidik) {
      const sesi = this.cariSesi(sidik);
      if (sesi) delete data.sesi[sesi.peran];
    },
    catatKodeSalah: (waktu) => data.kodeSalah.push(waktu),
    hapusKodeSalahSebelum(waktu) {
      data.kodeSalah = data.kodeSalah.filter((saat) => saat > waktu);
    },
    jumlahKodeSalah: () => data.kodeSalah.length,
    peserta: (peran) => data.peserta[peran],
    ubahPosisi(peran, posisi) {
      data.peserta[peran].posisi = posisi;
    },
    tandaiSelesai(peran, selesai) {
      data.peserta[peran].selesai = Number(selesai);
    },
    jawaban: (peran) => data.jawaban[peran],
    simpanJawaban(peran, jawaban) {
      Object.assign(data.jawaban[peran], jawaban);
    },
    hapusSemuaJawaban() {
      const awal = ruangKosong();
      data.jawaban = awal.jawaban;
      data.peserta = awal.peserta;
      data.komitmen = [];
      data.versi.komitmen++;
    },
    semuaFoto: () => data.foto.map(({ id, bulan, keterangan, peran }) => ({ id, bulan, keterangan, peran }))
      .sort((a, b) => a.bulan - b.bulan || a.id - b.id),
    cariFoto: (id) => data.foto.find((foto) => foto.id === id),
    tambahFoto(foto) {
      data.foto.push({ id: ++data.nomorFoto, ...foto });
      data.versi.foto++;
    },
    hapusFoto(id) {
      data.foto = data.foto.filter((foto) => foto.id !== id);
      data.versi.foto++;
    },
    semuaKomitmen: () => data.komitmen,
    tambahKomitmen(teks) {
      data.komitmen.push({ id: ++data.nomorKomitmen, teks, tercapai: false });
      data.versi.komitmen++;
    },
    ubahKomitmen(id, teks, tercapai) {
      const baris = data.komitmen.find((item) => item.id === id);
      if (!baris) return 0;
      Object.assign(baris, { teks, tercapai });
      data.versi.komitmen++;
      return 1;
    },
    hapusKomitmen(id) {
      data.komitmen = data.komitmen.filter((item) => item.id !== id);
      data.versi.komitmen++;
    },
  };
}
