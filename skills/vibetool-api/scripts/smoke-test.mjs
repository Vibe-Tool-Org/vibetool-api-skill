#!/usr/bin/env node
// Checks a VibeTool API key: reads the schema, optionally writes and deletes one test row.
//   VIBETOOL_API_KEY=vt_... node smoke-test.mjs                 # read only
//   VIBETOOL_API_KEY=vt_... node smoke-test.mjs --table items --write '{"title":"smoke test"}'
// Never prints the key. Needs Node.js 18 or newer.
const BASE = process.env.VIBETOOL_API_BASE || 'https://api.vibetool.org/api/v1';
const key = process.env.VIBETOOL_API_KEY;
if (!key) {
  console.error('Set VIBETOOL_API_KEY first (Console > your app > API Keys).');
  process.exit(2);
}
const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };

async function call(path, init = {}) {
  const res = await fetch(BASE + path, { ...init, headers: { 'X-API-Key': key, 'Content-Type': 'application/json', ...(init.headers || {}) } });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

const schema = await call('/db');
if (schema.status === 401) { console.error('401: the key is missing, wrong or revoked.'); process.exit(1); }
if (schema.status !== 200) { console.error(`Unexpected ${schema.status}:`, schema.body.error || schema.body); process.exit(1); }
const tables = Object.keys(schema.body.data || {});
console.log(`Key works. ${tables.length} table(s): ${tables.join(', ') || '(none yet: apply a migration in the console)'}`);

const table = opt('--table');
const write = opt('--write');
if (table && write) {
  if (!tables.includes(table)) { console.error(`No table "${table}".`); process.exit(1); }
  const ins = await call(`/db/${table}`, { method: 'POST', body: write });
  if (ins.status === 402) { console.error(`402 ${ins.body.code}: ${ins.body.error} Reads work, writes do not.`); process.exit(1); }
  if (ins.status !== 201) { console.error(`Insert failed (${ins.status}):`, ins.body.error || ins.body); process.exit(1); }
  const id = ins.body.id;
  console.log(`Inserted row ${id} into ${table}.`);
  const del = await call(`/db/${table}/${id}`, { method: 'DELETE' });
  console.log(del.status === 200 ? `Deleted row ${id} again.` : `Could not delete row ${id} (${del.status}). Remove it by hand.`);
}
