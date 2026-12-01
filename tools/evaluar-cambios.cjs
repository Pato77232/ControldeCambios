'use strict';
// Lleva como CCC las solicitudes de tools/cambios-revision.cjs por recepción, validación, análisis,
// planificación, decisión y asignación. Cada solicitud avanza desde el estado en que esté.
//
// Uso (PowerShell, con la cuenta del CCC):
//   $env:APP_URL = 'https://tu-app.up.railway.app'
//   $env:CRF_EMAIL = 'david@uta.edu.ec'
//   $env:CRF_PASSWORD = '...'
//   node tools/evaluar-cambios.cjs --prueba          # muestra la decisión y el responsable de cada una; no envía nada
//   node tools/evaluar-cambios.cjs                   # procesa todas
//   node tools/evaluar-cambios.cjs --solo C-01,C-30
//   node tools/evaluar-cambios.cjs --corregir-planes # reescribe rollout y backout de las ya aprobadas (rama base de Git Flow)
//   node tools/evaluar-cambios.cjs --ampliar A-05     # reevalúa una ya aprobada o asignada, corrige la solicitud con los
//                                                    # datos actuales, rehace la ficha, decide y la asigna de nuevo
//
// Criterio del CCC:
// - Con decisiones pendientes del equipo: «Aprobado con condiciones»; la condición es resolverlas antes de implementar.
// - Las que dependen de otra referencia: condicionadas a que esa referencia esté cerrada.
// - A-06 (emergencia hipotética): se pide información para verificar el incidente; no se aprueba sin él.
// - A-05 se amplió el 01/12/2026: cambio normal en el entorno de pruebas con Reservas en el alcance (--ampliar A-05).
// - Responsable: el desarrollador del área (el propuesto en la solicitud, si lo hay). El CCC no se asigna
//   cambios: el sistema solo asigna cuentas de desarrollador y separa a quien autoriza de quien implementa.
// Al aprobar, si GitHub está configurado, el sistema crea la issue de cada solicitud y la asigna al responsable.
const { CAMBIOS, toRequest } = require('./cambios-revision.cjs');

const args = process.argv.slice(2);
const dryRun = args.includes('--prueba');
const fixPlans = args.includes('--corregir-planes');
const soloIdx = args.indexOf('--solo'), widenIdx = args.indexOf('--ampliar');
const widen = widenIdx >= 0;
const ids = i => new Set((args[i + 1] || '').toUpperCase().split(',').filter(Boolean));
const solo = widen ? ids(widenIdx) : soloIdx >= 0 ? ids(soloIdx) : null;
if (widen && !solo.size) { console.error('Indica la referencia: --ampliar A-05'); process.exit(1); }
const base = (process.env.APP_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '');
const email = process.env.CRF_EMAIL, password = process.env.CRF_PASSWORD;

const items = CAMBIOS.filter(c => !solo || solo.has(c.id));
if (solo) for (const id of solo) if (!CAMBIOS.some(c => c.id === id)) { console.error(`No existe la referencia ${id}.`); process.exit(1); }

const PRIORITY = { P1: 'Alta', P2: 'Media', P3: 'Baja' };
const IMPACT = { P1: 'Alto', P2: 'Medio', P3: 'Bajo' };
const DAYS = { P1: 14, P2: 28, P3: 42 };
const HOLD = { // emergencias que solo se activan si el incidente existe
  'A-06': 'Verificar el incidente antes de autorizar el hotfix: adjuntar el error del buscador en producción, desde cuándo ocurre y cuántas ventas en línea bloquea.'
};
const RISKS = {
  'Autenticación y usuarios': 'Un error en los permisos puede dar o quitar acceso a un rol que no corresponde.',
  'Cooperativas': 'Los datos de una cooperativa pueden quedar visibles o editables para otra (aislamiento por tenant).',
  'Frecuencias y precios por tramo': 'Las frecuencias o precios existentes pueden quedar inconsistentes tras la migración.',
  'Buses y plantillas de asientos': 'Las plantillas o buses ya registrados pueden dejar de ser válidos con las nuevas reglas.',
  'Hojas de ruta': 'Una hoja de ruta generada puede quedar sin cobertura o asignar un bus a dos frecuencias el mismo día.',
  'Búsqueda de viajes': 'La búsqueda pública puede dejar de devolver viajes y bloquear la venta en línea.',
  'Reservas y pasajeros': 'Una reserva en curso puede perder datos del pasajero o duplicar un asiento.',
  'Pagos y comprobantes': 'Un pago puede registrarse sin su comprobante o con un monto incorrecto.',
  'Boletos QR e historial': 'Un boleto emitido puede quedar sin QR válido o fuera del historial del pasajero.',
  'Configuración de la aplicación': 'El cambio visual o de configuración puede romper pantallas que hoy funcionan.',
  'Notificaciones': 'Los avisos pueden no enviarse o enviarse a quien no corresponde.'
};

const addDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const dependsOn = c => (/^Depende de (.+)\.$/.exec(c.pending || '') || [])[1]?.split(/\s+y\s+|,\s*/) || [];

// Git Flow: un cambio normal o estándar sale de develop en una rama feature/ y su PR va a develop; llega a main
// con la siguiente versión. Una emergencia sale de main en una rama hotfix/, su PR va a main y se publica con tag.
const REVERT_DRILLS = new Set(['A-06']);
// A-06 es un simulacro del procedimiento de hotfix: el defecto inducido aprobado se reproduce y
// se verifica en el entorno de pruebas, y el hotfix se integra en main con su PR y su tag, como un
// hotfix real de Git Flow. El código de main queda igual: el PR trae el defecto y su revert.
function drillPlan(c, verify) {
  const tag = HOTFIX[c.id] || 'del hotfix';
  return {
    rolloutPlan: `Objetivo (simulacro del procedimiento de hotfix): ${c.result || c.title}\n\nActividades:\n1. Partir de la rama del simulacro (feature/…-simulacro-…), que contiene el defecto inducido aprobado por el CCC; main no lo contiene.\n2. Reproducir el fallo en el entorno de pruebas (QA local con Docker) desde esa rama y registrar la evidencia «antes».\n3. Crear la rama hotfix/ desde la rama del simulacro y revertir el commit del defecto con git revert <hash>.\n4. Verificar en el entorno de pruebas: pruebas del módulo, suite completa y criterios de aceptación (evidencia «después»).\n5. Abrir el pull request de la rama hotfix/ hacia main con la referencia ${c.id}; fusionarlo después de las pruebas y la revisión «Conforme». El código de main no cambia: el PR incluye el defecto y su revert.\n6. Publicar el tag ${tag} sobre el commit de fusión en main e integrar main en develop.\n7. Registrar en el expediente el hash del defecto, el del revert, el PR, el tag y las evidencias de antes y después.\n\nVerificaciones (criterios de aceptación):\n${verify}`,
    backoutPlan: `Activación: el revert no restablece el servicio en el entorno de pruebas, o aparece un fallo en ${c.modules.join(', ')} después de fusionar el hotfix en main.\n\nAcciones:\n1. Antes de fusionar: revertir el commit del revert en la rama hotfix, revisar la causa y repetir la verificación en el entorno de pruebas.\n2. Después de fusionar: revertir el commit de fusión del PR en main con un commit nuevo (sin reescribir el historial) e integrar la reversión en develop.\n3. Si el tag ${tag} ya se publicó, registrar en el expediente que esa versión quedó revertida y publicar la corrección con la siguiente versión de parche.\n\nVerificación: main y develop conservan el comportamiento correcto (el buscador o el servicio afectado funciona) y la suite de pruebas pasa.`
  };
}

function plan(c) {
  const verify = c.criteria.map((x, i) => `${i + 1}. ${x}`).join('\n');
  // A-06 revierte un defecto inducido; A-05 es una corrección nueva y sigue el hotfix normal desde main.
  if (REVERT_DRILLS.has(c.id)) return drillPlan(c, verify);
  const hotfix = c.itil === 'Emergencia', b = hotfix ? 'main' : 'develop';
  const last = hotfix
    ? `Publicar el tag ${HOTFIX[c.id] || 'del hotfix'} sobre main e integrar main en develop.`
    : `Desplegar en ${c.env === 'Producción' ? 'producción cuando develop se integre en main con la siguiente versión' : 'el entorno de pruebas desde develop'}.`;
  return {
    rolloutPlan: `Objetivo: ${c.result || c.title}.\n\nActividades:\n1. Crear la rama \`${hotfix ? 'hotfix' : 'feature'}/\` desde ${b} y, si hay cambios de datos, la migración con su reversión.\n2. Implementar el cambio en ${c.modules.join(', ')} (backend /api/v1 y pantallas de frontend/pages).\n3. Agregar o actualizar las pruebas del módulo y ejecutar la suite completa.\n4. Abrir el pull request hacia ${b} con la referencia ${c.id}; fusionarlo solo después de las pruebas y la revisión «Conforme».\n5. ${last}\n\nVerificaciones (criterios de aceptación):\n${verify}`,
    backoutPlan: `Activación: falla cualquiera de los criterios de aceptación o aparece un error en ${c.modules.join(', ')} después del despliegue.\n\nAcciones:\n1. Revertir el commit de fusión del pull request en ${b}${hotfix ? ' e integrar la reversión en develop' : ' (y en main si ya se publicó una versión con el cambio)'}.\n2. Si hubo migración, ejecutar su reversión y comprobar que los datos existentes quedan como antes.\n3. Volver a desplegar la versión anterior.\n\nVerificación: las funciones del módulo se comportan como antes del cambio y la suite de pruebas pasa.`
  };
}

function evaluation(c) {
  return {
    itilType: c.itil,
    impact: IMPACT[c.p],
    urgency: PRIORITY[c.p],
    priority: PRIORITY[c.p],
    affectedModules: c.modules.map(module => ({ module, operation: c.op })),
    risks: [...c.modules.map(m => RISKS[m]).filter(Boolean), ...(c.rules ? ['Afecta reglas de negocio: validarlas con el equipo antes de fusionar.'] : [])],
    functionalImpact: c.result || c.description.slice(0, 500),
    resources: `Desarrollador responsable del área; entorno de ${c.env || 'Desarrollo'}; repositorio ProyectoBusesUTA.`,
    considerations: [c.pending ? `Pendiente del equipo: ${c.pending}` : '', c.consult?.length ? `Solo se consulta, sin modificar: ${c.consult.join(', ')}.` : ''].filter(Boolean).join('\n'),
    deadline: addDays(c.itil === 'Emergencia' ? 3 : DAYS[c.p]),
    ...(c.itil === 'Emergencia' ? { releaseVersion: HOTFIX[c.id] } : {}),
    ...plan(c)
  };
}

// Versión del hotfix (tag) de cada emergencia, sobre la v0.2.1 actual de BusesUTA.
const HOTFIX = { 'A-06': 'v0.2.2' };
// Una emergencia en espera se aprueba cuando su solicitante ya respondió la petición de información.
const answered = r => Boolean(r?.infoRequests?.length && r.infoRequests.at(-1).response);
function decision(c, r) {
  if (HOLD[c.id] && !answered(r)) return { decision: 'Más información', justification: HOLD[c.id] };
  if (HOLD[c.id]) return { decision: 'Aprobado con condiciones', feasibility: 'Viable con condiciones', justification: 'Simulacro del procedimiento de hotfix con escenario y verificación documentados por el solicitante.', conditions: [{ text: 'Ejecutarlo como simulacro en el entorno de pruebas; no se toca producción.', verification: 'Las evidencias de antes y después del hotfix quedan adjuntas al CRF.' }, { text: `Publicar el hotfix con el tag ${HOTFIX[c.id]}.`, verification: `El tag ${HOTFIX[c.id]} existe en GitHub y apunta al commit de fusión del PR.` }] };
  if (c.conditions) return { decision: 'Aprobado con condiciones', feasibility: 'Viable con condiciones', justification: 'Aprobado sujeto a las condiciones indicadas.', conditions: c.conditions };
  const deps = dependsOn(c);
  const conditions = deps.length
    ? [{ text: `Implementar después de cerrar ${deps.join(' y ')}.`, verification: `El CCC confirma que ${deps.join(' y ')} está cerrada con resultado exitoso antes de iniciar.` }]
    : c.pending ? [{ text: c.pending, verification: 'El desarrollador registra la decisión del equipo como actividad antes de implementar y el CCC la revisa.' }] : [];
  if (c.itil === 'Estándar') conditions.push({ text: 'Documentar el procedimiento en esta primera ejecución para reutilizarlo como cambio estándar.', verification: 'El procedimiento queda adjunto o descrito en el cierre del CRF.' });
  return conditions.length
    ? { decision: 'Aprobado con condiciones', feasibility: 'Viable con condiciones', justification: 'Aprobado sujeto a las condiciones indicadas.', conditions }
    : { decision: 'Aprobado', feasibility: 'Viable', justification: 'Cambio viable y alineado con la revisión del proyecto.' };
}
const responsible = c => c.dev || c.by;
const currentAuthOk = r => ['Aprobada', 'Aprobada con condiciones', 'Asignada'].includes(r.status) && (r.decisions || []).some(d => d.kind === 'Autorización' && !d.superseded && d.decision.startsWith('Aprobado'));
const PLAN_STATES = ['Aprobada', 'Aprobada con condiciones', 'Asignada', 'En implementación', 'Correcciones requeridas', 'En pruebas', 'En revisión'];

async function main() {
  if (dryRun) {
    for (const c of items) {
      const d = decision(c);
      console.log(`${c.id} · ${c.title}\n   ${c.itil} · ${PRIORITY[c.p]} · ${d.decision}${d.decision.startsWith('Aprobado') ? ` → ${responsible(c)} (hasta ${addDays(DAYS[c.p])})` : ''}${d.conditions?.length ? `\n   Condición: ${d.conditions.map(x => x.text).join(' | ')}` : ''}`);
    }
    const count = {}; for (const c of items) if (!HOLD[c.id]) count[responsible(c)] = (count[responsible(c)] || 0) + 1;
    console.log(`\nAsignaciones: ${Object.entries(count).map(([k, v]) => `${k} ${v}`).join(' · ')} · En espera de información: ${items.filter(c => HOLD[c.id]).length}. Nada se envió (--prueba).`);
    return;
  }
  if (!email || !password) throw new Error('Define CRF_EMAIL y CRF_PASSWORD con la cuenta del CCC.');
  const login = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
  const session = await login.json().catch(() => ({}));
  if (!login.ok) throw new Error(`No se pudo iniciar sesión en ${base}: ${session.error || session.message || login.status}`);
  if (session.user.role !== 'ccc') throw new Error(`La cuenta ${email} no es del CCC.`);
  const headers = { 'Content-Type': 'application/json', Cookie: login.headers.get('set-cookie').split(';')[0], 'X-CSRF-Token': session.csrf };
  const users = (await (await fetch(`${base}/api/users`, { headers })).json()).users || [];
  const devId = name => users.find(u => u.role === 'experto' && u.name.toLowerCase() === name.toLowerCase())?.id;
  const { requests = [] } = await (await fetch(`${base}/api/requests`, { headers })).json();

  // Si la solicitud cambió desde que se leyó la lista (revisión distinta), se recarga y se reintenta una vez.
  const post = async (r, action, data, retry = true) => {
    // La corrección del CCC es PATCH sobre la solicitud; el resto de acciones, POST a su ruta.
    const res = await fetch(`${base}/api/requests/${r.id}${action === 'edit' ? '' : `/${action}`}`, { method: action === 'edit' ? 'PATCH' : 'POST', headers, body: JSON.stringify({ ...data, revision: r.revision }) });
    const body = await res.json().catch(() => ({}));
    if (res.status === 409 && retry && /cambió/.test(body.error || '')) {
      const fresh = (await (await fetch(`${base}/api/requests/${r.id}`, { headers })).json()).request;
      if (fresh && fresh.status === r.status) return post(fresh, action, data, false);
      if (fresh) return fresh;
    }
    if (!res.ok) throw new Error(`${action} (${res.status}): ${body.error || 'error desconocido'}`);
    return body.request;
  };

  const tally = {}; let failed = 0;
  for (const c of items) {
    let r = requests.find(x => x.title.startsWith(`${c.id} ·`));
    if (!r) { console.log(`? ${c.id} no está registrada todavía`); tally['Sin registrar'] = (tally['Sin registrar'] || 0) + 1; continue; }
    if (fixPlans) {
      if (!PLAN_STATES.includes(r.status)) { console.log(`= ${c.id} ${r.id}: ${r.status} (no aplica)`); continue; }
      const p = plan(c), e = r.evaluation || {};
      if (e.itilType && e.itilType !== c.itil) { console.log(`= ${c.id} ${r.id}: aprobada como ${e.itilType}; usa --ampliar ${c.id}`); continue; }
      if (e.rolloutPlan === p.rolloutPlan && e.backoutPlan === p.backoutPlan) { console.log(`= ${c.id} ${r.id}: el plan ya está correcto`); tally['Sin cambios'] = (tally['Sin cambios'] || 0) + 1; continue; }
      try {
        await post(r, 'plan-correction', { ...p, correctionReason: REVERT_DRILLS.has(c.id) ? 'Simulacro de hotfix: se reproduce y se verifica en el entorno de pruebas desde la rama con el defecto inducido, y el hotfix se integra en main con su PR y su tag.' : `Rama base según Git Flow: el PR de ${c.itil === 'Emergencia' ? 'un hotfix va a main' : 'una rama feature va a develop, no a main'}.` });
        console.log(`+ ${c.id} ${r.id}: plan corregido (${r.status})`); tally['Plan corregido'] = (tally['Plan corregido'] || 0) + 1;
      } catch (error) { console.log(`! ${c.id} ${r.id}: ${error.message}`); failed++; }
      continue;
    }
    const d = decision(c, r), steps = [];
    try {
      // Ya ampliada (aprobada con el tipo y el entorno nuevos): no se vuelve a reevaluar.
      const widened = r.evaluation?.itilType === c.itil && r.environment === (c.env || 'Desarrollo') && currentAuthOk(r);
      if (widen && !widened) {
        // La autorización vigente se sustituye (se conserva en el historial) y la solicitud vuelve al análisis.
        if (['Aprobada', 'Aprobada con condiciones', 'Asignada'].includes(r.status)) { r = await post(r, 'reevaluate', { reason: `Se amplía ${c.id}: cambio ${c.itil.toLowerCase()} en el entorno de ${c.env || 'Desarrollo'} con ${c.modules.join(' y ')} en el alcance${c.consult?.length ? ` y ${c.consult.join(', ')} solo consultado` : ''}. Deja de ser un simulacro de emergencia.` }); steps.push(r.status); }
        else if (!['En análisis', 'En planificación'].includes(r.status)) throw new Error(`solo se amplía una solicitud aprobada o asignada, antes de iniciar la implementación`);
        const body = toRequest(c);
        for (const k of ['currentBehavior', 'featureMissing', 'desiredDate', 'currentVersion', 'targetVersion', 'components']) if (r[k] !== undefined && r[k] !== null) body[k] = r[k];
        try { r = await post(r, 'edit', { ...body, correctionReason: `Ampliación de ${c.id}: alcance, entorno, criterios de aceptación y spec actualizados.` }); }
        catch (error) { if (!/No hay cambios/.test(error.message)) throw error; } // ya corregida en una ejecución anterior
      }
      for (let guard = 0; guard < 8; guard++) {
        if (r.status === 'Registrada') r = await post(r, 'receive', {});
        else if (r.status === 'En validación') r = await post(r, 'validate', { note: 'Solicitud completa: descripción, justificación, criterios de aceptación y spec técnica.' });
        else if (['En análisis', 'En planificación'].includes(r.status) && d.decision === 'Más información') r = await post(r, 'decision', d);
        else if (['En análisis', 'En planificación'].includes(r.status)) r = await post(r, 'evaluation', { step: 'planning', ...evaluation(c) });
        else if (r.status === 'Pendiente de aprobación') r = await post(r, 'decision', d);
        else if (['Aprobada', 'Aprobada con condiciones'].includes(r.status)) {
          const id = devId(responsible(c));
          if (!id) throw new Error(`no hay una cuenta de desarrollador activa para ${responsible(c)}`);
          r = await post(r, 'assign', { developerId: id, priority: PRIORITY[c.p], ...(widen ? { reason: `Reasignada tras la ampliación de ${c.id}.` } : {}), notes: `Responsable del área. Leer la spec técnica del CRF${d.conditions?.length ? ' y cumplir las condiciones de aprobación' : ''} antes de iniciar.` });
        } else break;
        steps.push(r.status);
      }
      console.log(`${steps.length ? '+' : '='} ${c.id} ${r.id}: ${r.status}${r.status === 'Asignada' ? ` → ${responsible(c)}` : ''}${steps.length ? '' : ' (sin cambios)'}`);
      tally[r.status] = (tally[r.status] || 0) + 1;
    } catch (error) {
      console.log(`! ${c.id} ${r.id} quedó en «${r.status}»: ${error.message}`); failed++;
    }
  }
  console.log(`\n${Object.entries(tally).map(([k, v]) => `${k}: ${v}`).join(' · ')} · Con error: ${failed}`);
  if (failed) process.exitCode = 1;
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
