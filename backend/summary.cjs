'use strict';
// Resumen descargable de una solicitud en Markdown, pensado para entregarlo como contexto a un asistente de IA
// durante las pruebas y la revisión. No incluye correos ni datos de contacto de quien presentó la solicitud.
const { currentAuthorization, currentAssignment, currentRound } = require('./service.cjs');

const day = v => (v ? String(v).slice(0, 10) : '—');
const when = v => (v ? String(v).replace('T', ' ').slice(0, 16) : '—');
// Texto de una celda de tabla: sin saltos de línea ni barras que rompan la tabla.
const cell = v => (v === undefined || v === null || v === '' ? '—' : String(v).replace(/\r?\n+/g, ' ').replace(/\|/g, '\\|'));
const block = v => (v && String(v).trim() ? String(v).trim() : '_Sin información._');
// Los textos en Markdown (planes, spec) bajan sus títulos para no competir con las secciones del resumen.
const nested = v => block(v).replace(/^(#{1,6})\s+/gm, (_, h) => `${'#'.repeat(Math.min(6, h.length + 2))} `);
const list = (items, empty = '_Ninguno._') => (items?.length ? items.map(x => `- ${String(x).replace(/\r?\n+/g, ' ')}`).join('\n') : empty);
const table = (head, rows, empty) => (rows.length ? [`| ${head.join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`, ...rows.map(r => `| ${r.map(cell).join(' | ')} |`)].join('\n') : empty);
function plan(e, kind) {
  if (e[`${kind}Plan`]) return e[`${kind}Plan`];
  const legacy = kind === 'rollout' ? [e.rolloutObjective, ...(e.rolloutSteps || [])] : [e.backoutTrigger, ...(e.backoutSteps || [])];
  return legacy.filter(Boolean).join('\n');
}

function summaryMarkdown(r, { reviewCriteria = [], authorizedModules = [], commits = null, repo = '', appUrl = '', generatedAt = new Date().toISOString() } = {}) {
  const e = r.evaluation || {}, auth = currentAuthorization(r), assignee = currentAssignment(r), round = currentRound(r);
  const conditions = auth?.conditions || [];
  const requester = r.requesterType === 'experto' ? `Desarrollador (${r.name})` : 'Usuario final (datos de contacto omitidos)';
  const out = [];
  out.push(`# ${r.id} · ${r.title}`, '');
  out.push(`> Resumen generado el ${when(generatedAt)} (UTC) desde el Sistema de Control de Cambios de BusesUTA.${appUrl ? ` Expediente: ${appUrl.replace(/\/+$/, '')}/#detalle/${r.id}` : ''}`, '> El expediente es la fuente oficial: los resultados de las pruebas y de la revisión se registran allí.', '');

  out.push('## Datos generales', '', table(['Campo', 'Valor'], [
    ['Estado', r.status], ['Solicitante', requester], ['Fecha de la solicitud', day(r.date)], ['Módulos afectados', (r.modules || []).join(', ')],
    ['Tipo ITIL', e.itilType || r.proposedItilType], ['Prioridad', e.priority || r.priority], ['Desarrollador asignado', assignee?.developerName],
    ['Fecha límite', day(e.deadline || assignee?.targetDate)], ['Versión actual → propuesta', `${r.currentVersion || '—'} → ${r.targetVersion || '—'}`],
    ...(e.releaseVersion ? [['Versión a publicar (tag)', e.releaseVersion]] : []), ['Issue de GitHub', r.github?.issue ? `#${r.github.issue.number} ${r.github.issue.url}` : '—']
  ], ''), '');

  out.push('## 1. Solicitud', '', '### Situación actual', '', block(r.currentBehavior), '', '### Cambio solicitado', '', block(r.description), '', '### Justificación', '', block(r.justification), '', '### Resultado esperado', '', block(r.result), '');
  if (r.requesterType === 'experto') {
    out.push('### Propuesta técnica', '', table(['Campo', 'Valor'], [['Tipo de modificación', r.modificationType], ['Entorno', r.environment], ['Componentes técnicos', r.components], ['Reglas de negocio afectadas', r.businessRules], ['Enlace de la especificación', r.specUrl]], ''), '');
    out.push('### Especificación técnica', '', nested(r.spec), '');
  }
  if (r.infoRequests?.length) out.push('### Información adicional pedida por el CCC', '', ...r.infoRequests.flatMap(i => [`- **${day(i.at)} · ${i.by}:** ${String(i.missing).replace(/\r?\n+/g, ' ')}`, `  - **Respuesta:** ${i.response ? String(i.response).replace(/\r?\n+/g, ' ') : '_pendiente_'}`]), '');

  out.push('## 2. Qué hay que verificar', '', '### Criterios de aceptación', '', reviewCriteria.length ? reviewCriteria.map((c, i) => `${i + 1}. ${String(c).replace(/\r?\n+/g, ' ')}`).join('\n') : '_Sin criterios registrados._', '');
  out.push(`### Condiciones del CCC${auth ? ` (decisión ${auth.n}: ${auth.decision})` : ''}`, '', conditions.length ? table(['ID', 'Condición', 'Cómo se verifica'], conditions.map(c => [c.id, c.text, c.verification]), '') : '_Sin condiciones._', '');
  out.push('### Módulos autorizados', '', list(authorizedModules), '');

  out.push('## 3. Evaluación del CCC', '', table(['Campo', 'Valor'], [['Impacto', e.impact], ['Urgencia', e.urgency], ['Viabilidad', auth?.feasibility || e.feasibility], ['Impacto en los usuarios', e.functionalImpact], ['Consideraciones', e.considerations]], '_El CCC todavía no evaluó la solicitud._'), '');
  out.push('### Riesgos', '', list(Array.isArray(e.risks) ? e.risks : e.risks ? [e.risks] : []), '');
  if (auth?.justification) out.push('### Justificación de la decisión', '', block(auth.justification), '');
  out.push('### Plan de rollout', '', nested(plan(e, 'rollout')), '', '### Plan de backout', '', nested(plan(e, 'backout')), '');

  out.push('## 4. Implementación', '');
  out.push(table(['Elemento', 'Valor'], [
    ['Rama de trabajo', r.workBranch ? `${r.workBranch.name} (desde ${r.workBranch.base})` : null],
    ['Pull request', r.pullRequest ? `#${r.pullRequest.number} ${r.pullRequest.head} → ${r.pullRequest.base} · ${r.pullRequest.state}${r.pullRequest.url ? ` · ${r.pullRequest.url}` : ''}` : null],
    ['Versión publicada (tag)', r.releaseTag?.name], ['Ronda actual', round ? `${round.n}${round.sentToTestsAt ? ` · enviada a pruebas el ${day(round.sentToTestsAt)}` : ''}` : null]
  ], ''), '');
  if (commits) {
    out.push(`### Commits de la rama${repo ? ` en ${repo}` : ''}`, '');
    if (!commits.ok) out.push(`_No se pudieron leer: ${commits.message}_`, '');
    else out.push(table(['Commit', 'Mensaje', 'Autor', 'Fecha'], [...commits.commits].reverse().map(c => [c.short, c.message, c.author, day(c.date)]), '_La rama no tiene commits propios._'), '', ...(commits.url ? [`Comparación completa: ${commits.url}`, ''] : []));
  }
  for (const rd of r.implementation?.rounds || []) out.push(`### Actividades · ronda ${rd.n}`, '', table(['ID', 'Fecha', 'Descripción', 'Horas', 'Estado', 'Evidencia'], rd.activities.map(a => [a.id, day(a.date), a.description, a.hours, a.status, [a.evidence, a.observations].filter(Boolean).join(' · ')]), '_Sin actividades._'), '');
  out.push('### Módulos realmente modificados', '', table(['ID', 'Ronda', 'Módulo', 'Operación', 'Descripción', 'Autorizado'], (r.changes || []).map(c => [c.id, c.round, c.module, c.operation, c.description, c.inScope ? 'Sí' : 'No']), '_Todavía no se registraron._'), '');
  if (r.deviations?.length) out.push('### Desviaciones de alcance', '', table(['ID', 'Descripción', 'Estado', 'Decisión'], r.deviations.map(d => [d.id, d.description, d.status, d.decidedBy ? `${d.decidedBy}: ${d.justification}` : '']), ''), '');

  out.push('## 5. Pruebas y revisiones registradas', '');
  out.push('### Ejecuciones de prueba', '', table(['ID', 'Ronda', 'Prueba', 'Criterio', 'Esperado', 'Obtenido', 'Estado', 'Responsable'], (r.tests || []).map(t => [t.id, t.round, t.name, t.criterion, t.expected, t.obtained, `${t.status}${t.supersededBy ? ` (reemplazada por ${t.supersededBy})` : ''}`, `${t.responsible}${t.independent ? '' : ' (implementador)'}`]), '_Sin pruebas registradas._'), '');
  if (r.testRounds?.length) out.push('### Resultados por ronda', '', table(['Ronda', 'Resultado', 'Incidencia u observaciones', 'Registró'], r.testRounds.map(t => [t.round, t.outcome, [t.incident, t.note].filter(Boolean).join(' · '), t.by]), ''), '');
  for (const v of r.reviews || []) out.push(`### Revisión ${v.n} (ronda ${v.round}): ${v.decision} · ${v.reviewer}`, '', block(v.summary), '', ...v.criteria.map(c => `- [${c.met ? 'x' : ' '}] ${c.text}${c.note ? ` · ${c.note}` : ''}`), ...v.conditions.map(c => `- [${c.met ? 'x' : ' '}] ${c.id}: ${c.text}${c.evidence ? ` · ${c.evidence}` : ''}`), '');
  if (r.backouts?.length) out.push('### Backout ejecutado', '', table(['ID', 'Ronda', 'Motivo', 'Resultado'], r.backouts.map(b => [b.id, b.round, b.trigger, b.result]), ''), '');
  if (r.closure) out.push('### Cierre', '', `**${r.closure.result || r.closure.administrative}** · ${r.closure.by} · ${day(r.closure.at)}`, '', block(r.closure.summary), '');

  out.push('## 6. Instrucciones para el asistente de IA', '',
    'Actúa como revisor de pruebas de este cambio de BusesUTA. Con este resumen y el código o el diff de la rama que te adjunto:', '',
    '1. Para **cada criterio de aceptación** de la sección 2, propone una prueba: nombre, pasos, resultado esperado y qué evidencia guardar.',
    '2. Indica si el código cumple cada criterio y cada **condición del CCC**: *cumple*, *no cumple* o *no se puede verificar con lo que tengo*, citando el archivo o la línea.',
    '3. Comprueba que solo se modificaron los **módulos autorizados** y señala cualquier cambio fuera de alcance.',
    '4. Revisa si se respetó el **plan de rollout** y si el **plan de backout** sigue siendo aplicable.',
    '5. Termina con una tabla lista para copiar en el expediente: prueba, criterio, esperado, obtenido sugerido y estado (Superada, Fallida o Bloqueada).', '',
    'No des por superado nada que no puedas comprobar: márcalo como pendiente de verificación manual.', '',
    r.workBranch ? `Para obtener el diff de la rama: \`git fetch origin && git diff origin/${r.workBranch.base}...origin/${r.workBranch.name}\`` : '', '');
  return out.filter((x, i, a) => !(x === '' && a[i - 1] === '')).join('\n').trim() + '\n';
}
module.exports = { summaryMarkdown };
