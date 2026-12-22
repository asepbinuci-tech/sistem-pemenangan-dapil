#!/usr/bin/env node
// =====================================================
// Setup DB untuk Sistem Pemenangan Dapil (jalur alternatif
// bila SQL Editor dashboard tidak dipakai).
//
// Pemakaian:
//   1) Set connection string (Supabase Dashboard:
//      Settings → Database → Connection string → URI):
//      PowerShell:  $env:DATABASE_URL = "postgres://..."
//   2) Jalankan:
//      node scripts/setup-db.mjs migrate   # schema.sql + seed.sql
//      node scripts/setup-db.mjs verify    # hitung baris tiap tabel
//      node scripts/setup-db.mjs env "<publishable-key>"  # tulis .env.local
// =====================================================

import { Client } from 'pg';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const projectRef = 'zkkzdujonznyncmsnssa';
const projectUrl = `https://${projectRef}.supabase.co`;

async function getClient() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('ERR: set env DATABASE_URL dulu (Dashboard → Settings → Database → Connection string).');
    process.exit(1);
  }
  const client = new Client({ connectionString: url, ssl: { rejectUnauthorized: true } });
  await client.connect();
  console.log(`Terhubung ke ${client.host}:${client.port}/${client.database}`);
  return client;
}

async function runFile(client, file) {
  const sql = fs.readFileSync(path.join(root, 'supabase', file), 'utf8');
  console.log(`\n=== Menjalankan ${file} (${sql.length.toLocaleString()} karakter) ===`);
  try {
    const res = await client.query(sql);
    const n = Array.isArray(res) ? res.length : 1;
    console.log(`OK ${file} — ${n} statement berhasil.`);
    return true;
  } catch (e) {
    console.error(`GAGAL ${file}: ${e.message}`);
    if (e.message && /already exists/.test(e.message)) {
      console.error('Catatan: sebagian objek mungkin sudah pernah dibuat. Bisa lanjut ke seed; tabel lama tidak ditimpa.');
    }
    return false;
  }
}

async function verify(client) {
  console.log('\n=== Verifikasi jumlah data ===');
  const tables = [
    'wilayah_tps', 'suara_historis', 'calon_pemilih',
    'kegiatan_lapangan', 'suara_2029', 'pengaturan', 'profiles',
  ];
  for (const t of tables) {
    try {
      const r = await client.query(`SELECT COUNT(*)::int AS n FROM public.${t}`);
      console.log(`${t.padEnd(20)}: ${r.rows[0].n} baris`);
    } catch (e) {
      console.log(`${t.padEnd(20)}: (tabel belum ada) ${e.code || ''}`);
    }
  }
}

const cmd = process.argv[2];

if (cmd === 'env') {
  const key = process.argv[3];
  if (!key) {
    console.error('Pemakaian: node scripts/setup-db.mjs env "<publishable-key>"');
    process.exit(1);
  }
  const content = `NEXT_PUBLIC_SUPABASE_URL=${projectUrl}\nNEXT_PUBLIC_SUPABASE_ANON_KEY=${key}\n`;
  fs.writeFileSync(path.join(root, '.env.local'), content, 'utf8');
  console.log('.env.local ditulis dengan Project URL + publishable key.');
} else if (cmd === 'migrate') {
  const client = await getClient();
  try {
    const okSchema = await runFile(client, 'schema.sql');
    await runFile(client, 'seed.sql');
    await verify(client);
    if (!okSchema) process.exit(2);
  } finally {
    await client.end();
  }
} else if (cmd === 'verify') {
  const client = await getClient();
  try {
    await verify(client);
  } finally {
    await client.end();
  }
} else {
  console.log('Perintah tersedia: migrate | verify | env <publishable-key>');
}
