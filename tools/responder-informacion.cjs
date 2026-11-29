'use strict';
// Responde como solicitante las solicitudes de tools/cambios-revision.cjs que el CCC dejó en
// «Pendiente de información». Cada integrante lo ejecuta con su cuenta; solo responde las suyas.
//
// Uso (PowerShell):
//   $env:APP_URL = 'https://tu-app.up.railway.app'
//   $env:CRF_EMAIL = 'shirley@uta.edu.ec'
//   $env:CRF_PASSWORD = '...'
//   node tools/responder-informacion.cjs --prueba    # muestra la respuesta; no envía nada
//   node tools/responder-informacion.cjs
//
// A-05 y A-06 son casos de práctica: la respuesta declara que se trata de un simulacro controlado del
// procedimiento de hotfix (no de un incidente real en producción) y describe cómo se reproduce y verifica.
const { CAMBIOS } = require('./cambios-revision.cjs');

const RESPUESTAS = {
  'A-05': `Simulacro controlado del procedimiento de emergencia (caso de práctica de la revisión), no un incidente real en producción.
Escenario: en la hoja de ruta publicada de la semana en curso, uno de los buses del grupo se declara averiado y queda una salida próxima sin unidad; la hoja publicada no permite sustituirlo.
Reproducción: en el entorno de pruebas se publica una hoja de ruta, se inactiva uno de sus buses y se intenta reemplazarlo por otro bus activo y libre ese día.
Afectación del escenario: las salidas asignadas a ese bus en la hoja vigente; los boletos ya vendidos para esas salidas deben conservarse.
Verificación: se adjuntará como evidencia la captura del error antes del hotfix y del reemplazo registrado (autor y motivo) después.`,
  'A-06': `Simulacro controlado del procedimiento de emergencia (caso de práctica de la revisión), no un incidente real en producción.
Escenario: el buscador público (GET /api/v1/trips) deja de devolver viajes aunque existan hojas de ruta publicadas, y la compra en línea queda bloqueada.
Reproducción: en el entorno de pruebas se introduce el fallo en la consulta de búsqueda (search-trips.js) y se comprueba que una búsqueda con viajes publicados no muestra resultados.
Afectación del escenario: todas las ventas en línea mientras dure el fallo; la venta en ventanilla no se ve afectada.
Verificación: se adjuntará como evidencia la búsqueda sin resultados antes del hotfix y, después, la búsqueda con resultados y una compra completa.`
};

const dryRun = process.argv.includes('--prueba');
const base = (process.env.APP_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '');
const email = process.env.CRF_EMAIL, password = process.env.CRF_PASSWORD;

async function main() {
  if (dryRun) {
    for (const [id, text] of Object.entries(RESPUESTAS)) console.log(`${id} · responde ${CAMBIOS.find(c => c.id === id).by}\n${text}\n`);
    console.log('Nada se envió (--prueba).'); return;
  }
  if (!email || !password) throw new Error('Define CRF_EMAIL y CRF_PASSWORD con tu cuenta.');
  const login = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
  const session = await login.json().catch(() => ({}));
  if (!login.ok) throw new Error(`No se pudo iniciar sesión en ${base}: ${session.error || session.message || login.status}`);
  const me = session.user;
  const headers = { 'Content-Type': 'application/json', Cookie: login.headers.get('set-cookie').split(';')[0], 'X-CSRF-Token': session.csrf };
  const { requests = [] } = await (await fetch(`${base}/api/requests`, { headers })).json();

  let answered = 0, failed = 0;
  for (const [id, note] of Object.entries(RESPUESTAS)) {
    const r = requests.find(x => x.ownerId === me.id && x.title.startsWith(`${id} ·`));
    if (!r) continue;
    if (r.status !== 'Pendiente de información') { console.log(`= ${id} ${r.id}: está «${r.status}», no hay nada que responder`); continue; }
    const res = await fetch(`${base}/api/requests/${r.id}/clarification`, { method: 'POST', headers, body: JSON.stringify({ note, revision: r.revision }) });
    const body = await res.json().catch(() => ({}));
    if (res.ok) { console.log(`+ ${id} ${r.id}: respondida; vuelve a «${body.request.status}» para el CCC`); answered++; }
    else { console.log(`! ${id} ${r.id} (${res.status}): ${body.error || 'error desconocido'}`); failed++; }
  }
  if (!answered && !failed) console.log(`${me.name} no tiene solicitudes de esta revisión pendientes de información.`);
  console.log(`\n${me.name} · Respondidas: ${answered} · Con error: ${failed}`);
  if (failed) process.exitCode = 1;
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
