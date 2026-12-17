// Règles de sécurité de la base (supabase/schema.sql) testées dans un vrai PostgreSQL (PGlite),
// avec deux comptes : A ne peut ni lire, ni modifier, ni supprimer les données de B, et sans
// compte rien n'est accessible. L'environnement Supabase (schéma auth, rôles anon et authenticated,
// auth.uid() lu dans le jeton) est reproduit à l'identique.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const SCHEMA = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'schema.sql'), 'utf8');
const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const doc = (x) => JSON.stringify({ app: 'btsE4rev', v: 2, at: 1, state: { notes: { ip: x } }, lab: {}, meta: {} });

let db;
async function as(role, uid) {
  await db.exec('reset role;');
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [uid || '']);
  await db.exec('set role ' + role + ';');
}
async function rows(sql, params) { return (await db.query(sql, params)).rows; }
async function fails(sql, params, re) {
  await assert.rejects(() => db.query(sql, params), re || /permission denied|row-level security|violates/i);
}

test.before(async () => {
  const { PGlite } = await import('@electric-sql/pglite');
  db = new PGlite();
  // ---- environnement Supabase minimal ----
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth;
    create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    grant usage on schema public to anon, authenticated;
    insert into auth.users values ('${A}', 'a@exemple.fr'), ('${B}', 'b@exemple.fr');`);
  await db.exec(SCHEMA);
  // chaque compte enregistre sa progression
  await as('authenticated', A); await db.query('insert into public.progress (data) values ($1::jsonb)', [doc('A')]);
  await as('authenticated', B); await db.query('insert into public.progress (data) values ($1::jsonb)', [doc('B')]);
});
test.after(async () => { if (db) await db.close(); });

test('RLS activée et forcée, 4 règles « uniquement ma ligne »', async () => {
  await db.exec('reset role;');
  const t = await rows("select relrowsecurity, relforcerowsecurity from pg_class where relname = 'progress'");
  assert.deepEqual(t[0], { relrowsecurity: true, relforcerowsecurity: true });
  const p = await rows("select policyname, cmd, roles::text from pg_policies where tablename = 'progress' order by cmd");
  assert.deepEqual(p.map((x) => x.cmd).sort(), ['DELETE', 'INSERT', 'SELECT', 'UPDATE']);
  for (const x of p) assert.match(x.roles, /authenticated/);
});

test('A ne lit que sa propre ligne, jamais celle de B', async () => {
  await as('authenticated', A);
  const r = await rows('select user_id, data from public.progress');
  assert.equal(r.length, 1); assert.equal(r[0].user_id, A); assert.equal(r[0].data.state.notes.ip, 'A');
  assert.equal((await rows('select * from public.progress where user_id = $1', [B])).length, 0);
});

test('A ne peut ni modifier ni supprimer la ligne de B', async () => {
  await as('authenticated', A);
  const up = await db.query("update public.progress set data = jsonb_set(data, '{state,notes,ip}', '\"piraté\"') where user_id = $1", [B]);
  assert.equal(up.affectedRows, 0);
  const del = await db.query('delete from public.progress where user_id = $1', [B]);
  assert.equal(del.affectedRows, 0);
  // et ne peut pas « déplacer » sa ligne vers B ni en créer une au nom de B
  await fails('update public.progress set user_id = $1 where user_id = $2', [B, A]);
  await fails('insert into public.progress (user_id, data) values ($1, $2::jsonb)', [B, doc('faux')]);
  await as('authenticated', B);
  const r = await rows('select data from public.progress');
  assert.equal(r[0].data.state.notes.ip, 'B', 'les données de B sont intactes');
});

test('A peut modifier sa ligne ; la date de mise à jour est fixée par la base', async () => {
  await as('authenticated', A);
  await db.query("update public.progress set data = jsonb_set(data, '{state,notes,ip}', '\"A2\"'), updated_at = '2000-01-01'");
  const r = await rows('select data, updated_at from public.progress');
  assert.equal(r[0].data.state.notes.ip, 'A2');
  assert.ok(new Date(r[0].updated_at).getFullYear() > 2020, 'date imposée par le déclencheur');
});

test('sans compte (anon) : rien n’est lisible ni modifiable', async () => {
  await as('anon', '');
  await fails('select * from public.progress');
  await fails('insert into public.progress (user_id, data) values ($1, $2::jsonb)', [A, doc('x')]);
  await fails('update public.progress set data = $1::jsonb', [doc('x')]);
  await fails('delete from public.progress');
  await fails('select public.delete_my_account()');
  // même un jeton « authenticated » sans identifiant ne voit rien
  await as('authenticated', '');
  assert.equal((await rows('select * from public.progress')).length, 0);
});

test('format et taille contrôlés par la base', async () => {
  await as('authenticated', A);
  await fails("update public.progress set data = '{\"app\":\"autre\",\"v\":\"2\",\"state\":{},\"meta\":{}}'::jsonb", [], /progress_data_format/);
  await fails("update public.progress set data = '[1,2]'::jsonb", [], /progress_data_format/);
  const big = JSON.stringify({ app: 'btsE4rev', v: 2, state: { notes: { x: 'a'.repeat(530 * 1024) } }, meta: {} });
  await fails('update public.progress set data = $1::jsonb', [big], /progress_data_size/);
});

test('« Supprimer mon compte » : seulement le compte de la personne connectée', async () => {
  await as('authenticated', B);
  await db.query('select public.delete_my_account()');
  await db.exec('reset role;');
  const users = await rows('select id from auth.users order by id');
  assert.deepEqual(users.map((u) => u.id), [A], 'B supprimé, A intact');
  const prog = await rows('select user_id from public.progress');
  assert.deepEqual(prog.map((p) => p.user_id), [A], 'ligne de B supprimée, celle de A intacte');
  // sans identifiant, la fonction refuse
  await as('authenticated', '');
  await fails('select public.delete_my_account()', [], /non connecté/);
});

test('keepalive() : appelable sans compte, ne renvoie que l’heure, droits de l’appelant, search_path vide', async () => {
  await as('anon', '');
  const r = await rows('select public.keepalive() as t');
  assert.ok(r[0].t instanceof Date && Math.abs(Date.now() - r[0].t.getTime()) < 5 * 60000, 'heure du serveur');
  await fails('select * from public.progress');                         // anon ne voit toujours rien
  await db.exec('reset role;');
  const f = await rows("select prosecdef, proconfig, provolatile, pronargs, pg_get_functiondef(oid) as def from pg_proc where proname = 'keepalive'");
  assert.equal(f.length, 1);
  assert.equal(f[0].prosecdef, false, 'SECURITY INVOKER');
  assert.deepEqual(f[0].proconfig, ['search_path=""']);
  assert.equal(f[0].pronargs, 0);
  assert.doesNotMatch(f[0].def, /progress|auth\.|insert|update|delete/i, 'aucune donnée lue ni écrite');
  const acl = await rows("select has_function_privilege('anon', 'public.keepalive()', 'EXECUTE') as anon");
  assert.equal(acl[0].anon, true);
});
