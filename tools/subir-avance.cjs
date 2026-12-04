'use strict';
// Sube en bloque el avance de varias solicitudes desde un archivo JSON: actividades, módulos modificados,
// envío a pruebas, ejecuciones de prueba y resultado de las pruebas.
//
// Uso (PowerShell):
//   $env:APP_URL = 'https://tu-app.up.railway.app'
//   $env:CRF_EMAIL = 'tu-correo@uta.edu.ec'
//   $env:CRF_PASSWORD = '...'            # el script no la muestra ni la guarda
//   node tools/subir-avance.cjs --plantilla A-05,CRF-000050    # crea o completa avance.json con una prueba por criterio
//   node tools/subir-avance.cjs --prueba                       # muestra lo que haría; no envía nada
//   node tools/subir-avance.cjs                                # sube todo lo que la cuenta puede subir
//   node tools/subir-avance.cjs --solo A-05 --archivo otro.json
//
// Cada solicitud del archivo se identifica por su código (CRF-000049) o por su referencia (A-05).
// Lo que se sube depende del estado de la solicitud y de la cuenta:
// - «En implementación» y eres el implementador asignado: actividades, módulos modificados y, si
//   "enviarAPruebas" es true, el envío a pruebas (exige rama, PR, sin desviaciones pendientes, etc.).
// - «Correcciones requeridas», eres el implementador y "iniciarCorrecciones" es true: abre la ronda de
//   correcciones y sigue como «En implementación». Agrega al archivo las actividades nuevas de la corrección;
//   las ya enviadas no se repiten. Las pruebas se vuelven a registrar en la nueva ronda.
// - «En pruebas»: las pruebas y, si hay "resultado", el cierre de la ronda de pruebas.
// Es seguro repetirlo: omite las actividades y módulos ya registrados en la ronda en curso (misma
// descripción) y las pruebas cuyo último registro ya tiene el mismo estado y resultado obtenido.
// Si cambias el estado de una prueba (p. ej. de «Pendiente» a «Superada»), se registra como actualización.
const fs = require('node:fs');

const args = process.argv.slice(2);
const opt = name => { const i = args.indexOf(name); return i >= 0 ? (args[i + 1] || '') : null; };
const dryRun = args.includes('--prueba');
const template = opt('--plantilla');
const solo = opt('--solo') ? new Set(opt('--solo').toUpperCase().split(',').filter(Boolean)) : null;
const file = opt('--archivo') || 'avance.json';
const base = (process.env.APP_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '');
const email = process.env.CRF_EMAIL, password = process.env.CRF_PASSWORD;

const ACTIVITY_STATES = ['Pendiente', 'En curso', 'Completada'];
const OPERATIONS = ['Adición', 'Modificación', 'Eliminación'];
const TEST_STATES = ['Pendiente', 'En ejecución', 'Superada', 'Fallida', 'Bloqueada'];
const OUTCOMES = ['Todas superadas', 'Existen fallos', 'Pruebas incompletas'];
const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

async function connect() {
  if (!email || !password) throw new Error('Define CRF_EMAIL y CRF_PASSWORD con tu cuenta.');
  const login = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
  const session = await login.json().catch(() => ({}));
  if (!login.ok) throw new Error(`No se pudo iniciar sesión en ${base}: ${session.error || session.message || login.status}`);
  const headers = { 'Content-Type': 'application/json', Cookie: login.headers.get('set-cookie').split(';')[0], 'X-CSRF-Token': session.csrf };
  const get = async path => { const res = await fetch(`${base}/api${path}`, { headers }); const body = await res.json().catch(() => ({})); if (!res.ok) throw new Error(`${path} (${res.status}): ${body.error || 'error'}`); return body; };
  // Cada acción relee la solicitud para enviar su revisión vigente.
  const act = async (id, action, data) => {
    const { request } = await get(`/requests/${id}`);
    const res = await fetch(`${base}/api/requests/${id}/${action}`, { method: 'POST', headers, body: JSON.stringify({ ...data, revision: request.revision }) });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`${action} (${res.status}): ${body.error || 'error desconocido'}`);
    return body.request;
  };
  return { user: session.user, get, act };
}

// Busca la solicitud por código o por referencia del título («A-05 · …»).
function find(requests, key) {
  const k = key.toUpperCase();
  return requests.find(r => r.id === k) || requests.find(r => r.title.toUpperCase().startsWith(`${k} ·`));
}

function readFile() {
  if (!fs.existsSync(file)) return {};
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { throw new Error(`${file} no es un JSON válido: ${e.message}`); }
}

async function makeTemplate(api) {
  const keys = template.toUpperCase().split(',').filter(Boolean);
  if (!keys.length) throw new Error('Indica las solicitudes: --plantilla A-05,CRF-000050');
  const { requests = [] } = await api.get('/requests'), data = readFile();
  for (const key of keys) {
    if (data[key]) { console.log(`= ${key}: ya está en ${file}; no se sobrescribe`); continue; }
    const found = find(requests, key);
    if (!found) { console.log(`? ${key}: no existe o tu cuenta no la ve`); continue; }
    const { request: r, reviewCriteria = [], authorizedModules = [] } = await api.get(`/requests/${found.id}`);
    const ops = Object.fromEntries((r.evaluation?.affectedModules || []).map(m => [m.module, m.operation]));
    data[key] = {
      _solicitud: `${r.id} · ${r.title} (${r.status})`,
      actividades: [{ descripcion: '', horas: 1, estado: 'Completada', evidencia: '' }],
      modulos: authorizedModules.map(m => ({ modulo: m, operacion: ops[m] || 'Modificación', descripcion: '', evidencia: '' })),
      enviarAPruebas: false,
      pruebas: reviewCriteria.map((c, i) => ({ nombre: `C${i + 1}: ${c.length > 90 ? `${c.slice(0, 87)}…` : c}`, criterio: c, esperado: c, obtenido: '', estado: 'Superada', evidencia: '', observaciones: '' })),
      resultado: { estado: 'Todas superadas', nota: '' }
    };
    console.log(`+ ${key}: ${r.id} con ${reviewCriteria.length} pruebas (una por criterio)`);
  }
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  console.log(`\nCompleta ${file}: descripciones, resultado obtenido y evidencia. Borra lo que no quieras subir.`);
}

// Comprueba los campos obligatorios de la parte que se va a subir ('impl': actividades y módulos;
// 'tests': pruebas y resultado), antes de enviar nada de esa parte. Lo que no aplica no se valida.
function problems(entry, part) {
  const p = [];
  if (part === 'impl') {
  (entry.actividades || []).forEach((a, i) => {
    if (String(a.descripcion || '').trim().length < 5) p.push(`actividad ${i + 1}: descripción (mínimo 5 caracteres)`);
    if (a.estado && !ACTIVITY_STATES.includes(a.estado)) p.push(`actividad ${i + 1}: estado debe ser ${ACTIVITY_STATES.join(', ')}`);
  });
  (entry.modulos || []).forEach((m, i) => {
    if (!m.modulo) p.push(`módulo ${i + 1}: nombre del módulo`);
    if (!OPERATIONS.includes(m.operacion)) p.push(`módulo ${i + 1}: operación debe ser ${OPERATIONS.join(', ')}`);
    if (String(m.descripcion || '').trim().length < 5) p.push(`módulo ${i + 1}: descripción (mínimo 5 caracteres)`);
  });
  return p;
  }
  (entry.pruebas || []).forEach((t, i) => {
    if (!String(t.nombre || '').trim()) p.push(`prueba ${i + 1}: nombre`);
    if (!String(t.esperado || '').trim()) p.push(`prueba ${i + 1}: resultado esperado`);
    if (!TEST_STATES.includes(t.estado)) p.push(`prueba ${i + 1}: estado debe ser ${TEST_STATES.join(', ')}`);
    if (['Superada', 'Fallida', 'Bloqueada'].includes(t.estado) && !String(t.obtenido || '').trim()) p.push(`prueba ${i + 1}: resultado obtenido`);
  });
  if (entry.resultado?.estado && !OUTCOMES.includes(entry.resultado.estado)) p.push(`resultado: debe ser ${OUTCOMES.join(', ')}`);
  return p;
}

async function upload(api) {
  const data = readFile();
  const keys = Object.keys(data).filter(k => !k.startsWith('_') && (!solo || solo.has(k.toUpperCase())));
  if (!keys.length) throw new Error(`No hay solicitudes en ${file}. Crea la plantilla con --plantilla A-05,CRF-000050.`);
  const { requests = [] } = await api.get('/requests');
  let failed = 0;
  for (const key of keys) {
    const entry = data[key], found = find(requests, key);
    if (!found) { console.log(`? ${key}: no existe o tu cuenta no la ve`); failed++; continue; }
    const log = [];
    const check = part => { const missing = problems(entry, part); if (missing.length) throw new Error(`completa ${missing.join('; ')}`); };
    try {
      let { request: r } = await api.get(`/requests/${found.id}`);
      const assignee = [...(r.assignments || [])].reverse().find(a => !a.releasedAt);
      const round = () => r.implementation?.rounds?.at(-1);

      // Tras «Correcciones requeridas», el implementador abre una ronda nueva (como «Iniciar correcciones»).
      if (r.status === 'Correcciones requeridas') {
        if (!entry.iniciarCorrecciones) log.push('omitida: está en «Correcciones requeridas»; pon "iniciarCorrecciones": true para abrir la ronda de correcciones');
        else if (assignee?.developerId !== api.user.id) log.push(`omitida: las correcciones las inicia ${assignee?.developerName || 'el implementador'}`);
        else {
          log.push('inicio de correcciones (nueva ronda)');
          if (!dryRun) r = await api.act(r.id, 'start', { note: entry.notaCorrecciones || '', conditionsAcknowledged: true });
          else r = { ...r, status: 'En implementación', implementation: { ...r.implementation, rounds: [...r.implementation.rounds, { n: r.implementation.rounds.length + 1, activities: [] }] } };
        }
      }

      if (r.status === 'En implementación') {
        if (assignee?.developerId !== api.user.id) log.push(`actividades omitidas: la implementa ${assignee?.developerName || 'otra persona'}`);
        else {
          check('impl');
          for (const a of entry.actividades || []) {
            // Se compara con todas las rondas: una actividad ya enviada no se repite en la ronda de correcciones.
            if ((r.implementation?.rounds || []).some(x => x.activities.some(y => same(y.description, a.descripcion)))) continue;
            log.push(`actividad «${a.descripcion.slice(0, 50)}»`);
            if (!dryRun) r = await api.act(r.id, 'activity', { description: a.descripcion, hours: a.horas ?? '', date: a.fecha || '', status: a.estado || 'Completada', evidence: a.evidencia || '', observations: a.observaciones || '' });
          }
          for (const m of entry.modulos || []) {
            if ((r.changes || []).some(x => x.module === m.modulo && same(x.description, m.descripcion))) continue;
            log.push(`módulo ${m.modulo} · ${m.operacion}`);
            if (!dryRun) r = await api.act(r.id, 'module-change', { module: m.modulo, operation: m.operacion, description: m.descripcion, evidence: m.evidencia || '' });
          }
          if (entry.enviarAPruebas) {
            log.push('envío a pruebas');
            if (!dryRun) r = await api.act(r.id, 'send-to-tests', { note: entry.notaEnvio || '' });
            else r = { ...r, status: 'En pruebas' }; // en --prueba se simula para mostrar también las pruebas
          }
        }
      }

      if (r.status === 'En pruebas') {
        check('tests');
        const n = round()?.n;
        for (const t of entry.pruebas || []) {
          const last = [...(r.tests || [])].reverse().find(x => x.round === n && !x.supersededBy && same(x.name, t.nombre));
          if (last && last.status === t.estado && same(last.obtained, t.obtenido)) continue;
          log.push(`prueba «${t.nombre.slice(0, 50)}»: ${last ? `${last.status} → ` : ''}${t.estado}`);
          if (!dryRun) r = await api.act(r.id, 'test', { ...(last ? { replaces: last.id } : { name: t.nombre }), criterion: t.criterio || '', description: t.descripcion || '', expected: t.esperado, obtained: t.obtenido || '', status: t.estado, evidence: t.evidencia || '', observations: t.observaciones || '' });
        }
        const res = entry.resultado;
        if (res?.estado) {
          log.push(`resultado de pruebas: ${res.estado}`);
          if (!dryRun) r = await api.act(r.id, 'finish-tests', { outcome: res.estado, note: res.nota || '', incident: res.incidencia || '', ...(res.siguiente ? { next: res.siguiente } : {}) });
        }
      } else if ((entry.pruebas || []).length && !log.some(x => x.startsWith('envío') || x.startsWith('omitida'))) log.push(`pruebas omitidas: la solicitud está «${r.status}», no «En pruebas»`);

      console.log(`${log.some(x => !/omitida/.test(x)) ? '+' : '='} ${key} ${r.id} (${r.status})${log.length ? `\n   ${log.join('\n   ')}` : ': nada nuevo que subir'}`);
    } catch (error) {
      // Lo ya enviado queda registrado; al repetir, se omite y se continúa desde el punto del error.
      // Si falló la validación, todo lo anotado ya se envió; si falló una acción, la última anotada es la fallida.
      const sent = (/^completa/.test(error.message) ? log : log.slice(0, -1)).filter(x => !/omitida/.test(x));
      console.log(`! ${key} ${found.id}: ${error.message}${!dryRun && sent.length ? `\n   Enviado antes del error: ${sent.join('; ')}` : ''}`);
      failed++;
    }
  }
  console.log(dryRun ? '\nNada se envió (--prueba).' : `\nCon error: ${failed}`);
  if (failed) process.exitCode = 1;
}

(async () => {
  const api = await connect();
  console.log(`Sesión: ${api.user.name} (${api.user.role})${dryRun ? ' · modo prueba' : ''}\n`);
  if (template !== null) await makeTemplate(api); else await upload(api);
})().catch(error => { console.error(error.message); process.exitCode = 1; });
