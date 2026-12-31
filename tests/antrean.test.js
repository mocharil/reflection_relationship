// Antrean jawaban di HP: tidak boleh ada jawaban yang hilang saat koneksi putus atau halaman dimuat ulang.

import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { buatAntrean } from '../src/lib/jaringan.js';

let diServer;
let saatDikirim;

beforeEach(() => {
  const isiHp = new Map();
  globalThis.localStorage = {
    getItem: (kunci) => isiHp.get(kunci) ?? null,
    setItem: (kunci, isi) => isiHp.set(kunci, isi),
    removeItem: (kunci) => isiHp.delete(kunci),
  };
  diServer = {};
  saatDikirim = () => {};
  globalThis.fetch = async (_jalur, { body }) => {
    saatDikirim();
    diServer = { ...diServer, ...JSON.parse(body).jawaban };
    return Response.json({});
  };
});

const bukaHalaman = () => buatAntrean({ peran: 'suami', saatStatus() {}, saatDitolak() {} });

test('jawaban saat koneksi putus tetap ada setelah dimuat ulang, lalu terkirim', async () => {
  saatDikirim = () => {
    throw new TypeError('koneksi putus');
  };
  const sebelum = bukaHalaman();
  sebelum.catat({ jawaban: { 'satu-kata': 'Hangat' } });
  await assert.rejects(sebelum.tuntaskan(), /Belum tersambung/);

  saatDikirim = () => {};
  const sesudah = bukaHalaman();
  assert.deepEqual(sesudah.isi(), { 'satu-kata': 'Hangat' });
  await sesudah.tuntaskan();
  assert.deepEqual(diServer, { 'satu-kata': 'Hangat' });
  assert.deepEqual(bukaHalaman().isi(), {});
});

test('jawaban yang diubah selama pengiriman tetap terkirim dalam versi terakhir', async () => {
  const antrean = bukaHalaman();
  saatDikirim = () => {
    saatDikirim = () => {};
    antrean.catat({ jawaban: { 'satu-kata': 'Hangat sekali' } });
  };
  antrean.catat({ jawaban: { 'satu-kata': 'Hangat' } });
  await antrean.tuntaskan();
  assert.equal(diServer['satu-kata'], 'Hangat sekali');
});
