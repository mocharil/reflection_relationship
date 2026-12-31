// Kabar langsung ke kedua HP (Server-Sent Events). Isinya hanya "apa yang berubah", bukan jawabannya.

const DENYUT_MS = 25_000;

export function buatSiaran() {
  const pendengar = new Set();
  const kirimKeSemua = (teks) => pendengar.forEach((balasan) => balasan.write(teks));

  // Denyut menjaga sambungan tetap hidup di router dan HP yang menutup sambungan diam.
  const denyut = setInterval(() => kirimKeSemua(':\n\n'), DENYUT_MS);
  denyut.unref();

  return {
    sambungkan(balasan) {
      // X-Accel-Buffering: tanpa ini proxy nginx menahan kabar sampai menumpuk.
      balasan.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
      balasan.write('retry: 2000\n\n');
      pendengar.add(balasan);
      balasan.on('close', () => pendengar.delete(balasan));
    },
    kabarkan: (apa) => kirimKeSemua(`data: ${apa}\n\n`),
    tutup() {
      clearInterval(denyut);
      pendengar.forEach((balasan) => balasan.end());
    },
  };
}
