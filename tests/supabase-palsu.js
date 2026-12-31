// Tiruan kontrak HTTP PostgREST dan Storage. Tidak menyentuh proyek sungguhan.
import assert from 'node:assert/strict';

export function buatTiruan() {
  const env = {
    SUPABASE_URL: 'https://uji.supabase.co', SUPABASE_SECRET_KEY: 'sb_secret_' + 'uji',
    KODE_RUANG: '6482', KATA_SANDI_RESET: 'kata-sandi-untuk-tes',
  };
  const db = {
    env, kirim, baris: { revisi: 0, data: {} }, foto: new Map(), cadangan: [], benturan: 0,
  };
  async function kirim(url, { method, body, headers }) {
    const { pathname, searchParams } = new URL(url);
    assert.equal(headers.apikey, env.SUPABASE_SECRET_KEY);
    assert.equal(headers.Authorization, undefined);
    if (pathname === '/rest/v1/refleksi_ruang') {
      assert.equal(searchParams.get('id'), 'eq.1');
      if (method === 'GET') return Response.json([db.baris]);
      assert.equal(method, 'PATCH');
      assert.equal(headers.Prefer, 'return=representation');
      if (db.gagalTulis) return new Response('gangguan', { status: 500 });
      if (searchParams.get('revisi') !== 'eq.' + db.baris.revisi) {
        db.benturan++;
        return Response.json([]);
      }
      const baru = JSON.parse(body);
      assert.equal(baru.revisi, db.baris.revisi + 1);
      if (db.baris.revisi > 0 && db.baris.data.generasi !== baru.data.generasi) {
        if (db.gagalCadangan) return new Response(null, { status: 503 });
        db.cadangan.push(db.baris.data);
      }
      db.baris = baru;
      return Response.json([{ revisi: baru.revisi }]);
    }
    const objek = '/storage/v1/object';
    if (method === 'POST') {
      assert.match(pathname, /^\/storage\/v1\/object\/refleksi-foto\/[a-f0-9]{32}\.jpg$/);
      assert.equal(headers['Content-Type'], 'image/jpeg');
      if (db.gagalUnggah) return new Response(null, { status: 503 });
      db.foto.set(pathname.split('/').at(-1), body);
      return Response.json({});
    }
    if (method === 'GET') {
      assert.ok(pathname.startsWith(objek + '/authenticated/refleksi-foto/'));
      return new Response(db.foto.get(pathname.split('/').at(-1)));
    }
    assert.equal(pathname, objek + '/refleksi-foto');
    assert.equal(method, 'DELETE');
    for (const nama of JSON.parse(body).prefixes) db.foto.delete(nama);
    return Response.json([]);
  }
  return db;
}
