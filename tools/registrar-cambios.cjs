'use strict';
// Registra como CRF técnicos las solicitudes de tools/cambios-revision.cjs en una instancia del sistema.
//
// Uso (PowerShell):
//   $env:APP_URL = 'https://tu-app.up.railway.app'
//   $env:CRF_EMAIL = 'edwin@uta.edu.ec'
//   $env:CRF_PASSWORD = '...'            # tu contraseña; el script no la muestra ni la guarda
//   node tools/registrar-cambios.cjs                 # registra las que te tocan como solicitante
//   node tools/registrar-cambios.cjs --solo C-30,W-01
//   node tools/registrar-cambios.cjs --prueba        # solo muestra el reparto completo; no envía nada
//   node tools/registrar-cambios.cjs --actualizar    # además actualiza las tuyas ya registradas (spec y textos)
//   node tools/registrar-cambios.cjs --liberar       # elimina las que registraste tú pero le tocan a otro
//
// La cuenta debe ser de un desarrollador (el CCC no puede presentar solicitudes). Cada integrante
// registra con su cuenta solo las referencias que SOLICITANTES (cambios-revision.cjs) le reparte.
// Es seguro repetirlo: omite las referencias que ya tienen un CRF tuyo con el mismo prefijo en el título.
// --actualizar y --liberar solo funcionan mientras el CCC no haya recibido la solicitud (estado Registrada).
const { CAMBIOS, toRequest } = require('./cambios-revision.cjs');

const args = process.argv.slice(2);
const dryRun = args.includes('--prueba'), update = args.includes('--actualizar'), release = args.includes('--liberar');
const soloIdx = args.indexOf('--solo');
const solo = soloIdx >= 0 ? new Set((args[soloIdx + 1] || '').toUpperCase().split(',').filter(Boolean)) : null;
const base = (process.env.APP_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '');
const email = process.env.CRF_EMAIL, password = process.env.CRF_PASSWORD;

const items = CAMBIOS.filter(c => !solo || solo.has(c.id));
if (solo) for (const id of solo) if (!CAMBIOS.some(c => c.id === id)) { console.error(`No existe la referencia ${id}.`); process.exit(1); }

async function main() {
  if (dryRun) {
    const names = [...new Set(items.map(c => c.by))];
    for (const name of names) {
      const mine = items.filter(c => c.by === name);
      console.log(`\n${name} (${mine.length})`);
      for (const c of mine) { const r = toRequest(c); console.log(`  ${r.title}  [${r.proposedItilType} · ${r.proposedPriority}]${c.dev ? `  → desarrollador propuesto: ${c.dev}` : ''}`); }
    }
    console.log(`\n${items.length} solicitudes. Nada se envió (--prueba).`); return;
  }
  if (!email || !password) throw new Error('Define CRF_EMAIL y CRF_PASSWORD con la cuenta de un desarrollador.');
  const login = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
  const session = await login.json().catch(() => ({}));
  if (!login.ok) throw new Error(`No se pudo iniciar sesión en ${base}: ${session.error || session.message || login.status}`);
  if (session.user.role !== 'experto') throw new Error(`La cuenta ${email} no es de desarrollador; el CCC no puede presentar solicitudes.`);
  const headers = { 'Content-Type': 'application/json', Cookie: login.headers.get('set-cookie').split(';')[0], 'X-CSRF-Token': session.csrf };

  const me = session.user;
  const existing = await (await fetch(`${base}/api/requests`, { headers })).json();
  const mineOf = c => (existing.requests || []).find(r => r.ownerId === me.id && r.title.startsWith(`${c.id} ·`));
  const isMine = c => c.by.toLowerCase() === String(me.name).toLowerCase();
  let created = 0, skipped = 0, updated = 0, released = 0, failed = 0;

  if (release) {
    for (const c of items.filter(c => !isMine(c))) {
      const prev = mineOf(c);
      if (!prev) continue;
      const res = await fetch(`${base}/api/requests/${prev.id}`, { method: 'DELETE', headers, body: JSON.stringify({ revision: prev.revision }) });
      const body = await res.json().catch(() => ({}));
      if (res.ok) { console.log(`- ${c.id} (${prev.id}) eliminado; lo registra ${c.by}`); released++; }
      else { console.log(`! ${c.id} (${prev.id}) no se pudo eliminar (${res.status}): ${body.error || 'error desconocido'}`); failed++; }
    }
  }

  const own = items.filter(isMine);
  if (!own.length) console.log(`No hay referencias repartidas a ${me.name}.`);
  for (const c of own) {
    const prev = mineOf(c);
    if (prev && update) {
      const res = await fetch(`${base}/api/requests/${prev.id}`, { method: 'PATCH', headers, body: JSON.stringify({ ...toRequest(c), revision: prev.revision }) });
      const body = await res.json().catch(() => ({}));
      if (res.ok) { console.log(`~ ${c.id} actualizado en ${prev.id}`); updated++; }
      else { console.log(`! ${c.id} (${prev.id}) no se actualizó (${res.status}): ${body.error || 'error desconocido'}`); failed++; }
      continue;
    }
    if (prev) { console.log(`= ${c.id} ya registrado como ${prev.id}`); skipped++; continue; }
    const res = await fetch(`${base}/api/requests`, { method: 'POST', headers, body: JSON.stringify(toRequest(c)) });
    const body = await res.json().catch(() => ({}));
    if (res.ok) { console.log(`+ ${c.id} → ${body.request.id} · ${c.title}`); created++; }
    else { console.log(`! ${c.id} falló (${res.status}): ${body.error || body.message || 'error desconocido'}`); failed++; }
  }
  console.log(`\n${me.name} · Registradas: ${created} · Actualizadas: ${updated} · Sin cambios: ${skipped}${release ? ` · Eliminadas para otro solicitante: ${released}` : ''} · Con error: ${failed}`);
  if (failed) process.exitCode = 1;
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
