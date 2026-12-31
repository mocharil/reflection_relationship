// Permintaan yang ditolak dengan alasan yang boleh dibaca pengguna. Kesalahan lain hanya dicatat di server.

export class Penolakan extends Error {
  // jenis: 'tidak-sah' | 'belum-masuk' | 'dikunci' | 'terlalu-sering' | 'tidak-ada' | 'terlalu-besar'
  constructor(jenis, pesan, rincian = {}) {
    super(pesan);
    this.jenis = jenis;
    this.rincian = rincian;
  }
}
