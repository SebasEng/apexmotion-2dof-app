// Corre las migraciones, el seed y las pruebas de la fase 2 en PGlite, imitando Supabase.
// Uso: npm run test:db  (no necesita Supabase ni Docker; PGlite es PostgreSQL 18.6 en WASM)
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const carpeta = process.argv[2] ?? 'supabase';

const IMITACION_SUPABASE = `
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth.users (
  id uuid primary key,
  email text,
  raw_user_meta_data jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);
-- Misma definición que usa Supabase para auth.uid()
create function auth.uid() returns uuid language sql stable as $$
  select nullif(coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
  ), '')::uuid
$$;
grant usage on schema public, auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated;
-- Privilegios por defecto de Supabase en public: TODO para anon y authenticated.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
`;

const db = new PGlite({ extensions: { btree_gist } });
const avisos = [];
const opciones = { onNotice: (n) => avisos.push(n.message) };

await db.exec(IMITACION_SUPABASE);
const migraciones = readdirSync(join(carpeta, 'migrations')).filter((f) => f.endsWith('.sql')).sort();
for (const archivo of migraciones) {
  await db.exec(readFileSync(join(carpeta, 'migrations', archivo), 'utf8'), opciones);
  console.log('migración ok:', archivo);
}
await db.exec(readFileSync(join(carpeta, 'seed.sql'), 'utf8'));
await db.exec(readFileSync(join(carpeta, 'seed.sql'), 'utf8'));
console.log('seed ok (2 veces, idempotente)');

// Cada archivo de pruebas corre en su propia transacción y termina en ROLLBACK.
const archivosPrueba = readdirSync(join(carpeta, 'tests')).filter((f) => f.endsWith('.sql')).sort();
for (const archivo of archivosPrueba) {
  avisos.length = 0;
  console.log(`\n== ${archivo}`);
  try {
    const res = await db.exec(readFileSync(join(carpeta, 'tests', archivo), 'utf8'), opciones);
    avisos.forEach((a) => console.log('  ', a));
    const final = res.flatMap((r) => r.rows).find((r) => r.resultado);
    console.log(final ? final.resultado : 'sin resultado final');
    if (!final) process.exitCode = 1;
  } catch (e) {
    avisos.forEach((a) => console.log('  ', a));
    console.error('ERROR:', e.message, e.code ? `(${e.code})` : '');
    process.exitCode = 1;
    await db.exec('rollback');
  }
}

const quedan = await db.query('select count(*)::int as n from public.reservas');
console.log('reservas tras el rollback:', quedan.rows[0].n);
