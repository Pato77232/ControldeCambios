# Guía de uso del Sistema de Control de Cambios

Esta guía es para Edwin, Leslie, Pablo, Shirley y David. Explica cómo usar la aplicación en el día a día: entrar, encontrar tu trabajo, presentar una solicitud y seguirla hasta el cierre. El detalle de la implementación (rama, commits, PR y Git Flow) está en la [guía de implementación](guia-implementacion.md).

## 1. Quién hace qué

| Rol | Personas | Qué hace en el sistema |
|---|---|---|
| Desarrollador | Edwin, Leslie, Pablo, Shirley | Presenta solicitudes técnicas, implementa lo que le asignan, prueba y revisa los cambios de su pareja |
| CCC | David | Recibe, valida, analiza, planifica, autoriza y asigna. Decide las desviaciones de alcance. También puede probar y revisar. No presenta solicitudes ni implementa |
| Usuario final | Cualquier persona, sin cuenta | Presenta una solicitud y consulta su estado con un código y una clave de seguimiento |

Parejas de pruebas y revisión: **Edwin ↔ Pablo** y **Leslie ↔ Shirley**.

## 2. Entrar

1. Abre la dirección de la aplicación en Railway que compartió el equipo.
2. Inicia sesión con tu correo `@uta.edu.ec` y tu contraseña. No compartas la contraseña por chat.
3. La sesión dura 8 horas. Si ves «Sesión de formulario inválida», recarga la página.

Sin sesión también puedes **presentar una solicitud** como usuario final o **consultar el seguimiento** con el código y la clave.

## 3. La pantalla principal

El menú superior tiene:

- **Panel:** tus indicadores y, sobre todo, **Mis tareas**, la lista de solicitudes que esperan algo de ti, con la acción pendiente: «Iniciar implementación», «Ejecutar pruebas», «Revisión postimplementación», «Responder solicitud de información», etc. Empieza siempre por aquí.
- **Solicitudes:** el listado de todo lo que tu perfil puede ver. Tiene estos filtros:
  - búsqueda por texto, estado, tipo ITIL, prioridad y módulo;
  - **Desarrollador:** *Asignadas a mí*, la persona que elijas o *Sin asignar*.

  Pulsa **Filtrar** o Enter para aplicar la búsqueda; los selectores se aplican solos. **Limpiar** quita los filtros.
- **Nueva solicitud:** presentar un CRF técnico. David no la ve, porque el CCC no puede evaluar sus propias solicitudes.
- **Reportes:** métricas, gráficos y exportación a CSV.
- **Auditoría:** el registro inmutable de todo lo que pasó, y el panel de cambios por integrante (ramas, PR, tags y commits).

Un desarrollador ve las solicitudes que presentó, las que tiene asignadas y las aprobadas del equipo, que puede tener que probar o revisar. David ve todas.

## 4. Presentar una solicitud (desarrolladores)

1. **Nueva solicitud** → completa el formulario. Los campos con * son obligatorios.
   - **Módulos afectados:** marca uno o varios. Si no lo sabes, elige «No estoy seguro».
   - **Cambio solicitado:** título, situación actual, descripción, justificación y resultado esperado.
   - **Propuesta técnica:**
     - tipo ITIL propuesto, tipo de modificación, entorno y versiones;
     - **criterios de aceptación**: escribe uno por línea, porque luego cada uno se prueba;
     - especificación técnica.
   - **Adjuntos:** hasta 5 archivos de 2 MB por envío.
2. Al enviar, el sistema asigna el código `CRF-000NNN`, la fecha y tu identidad. No los escribes tú.
3. Mientras la solicitud está «Registrada» y David no la recibió, puedes **editarla** o **eliminarla**. Después queda bloqueada; solo el CCC puede corregirla, indicando el motivo.

## 5. El expediente

Pulsa el código de una solicitud para abrir su **expediente**. A la izquierda están las fases y abajo **Acciones disponibles**, que muestra solo lo que tu rol puede hacer en ese estado. Las fases son:

- **Solicitud del iniciador:** lo que se pidió, con los criterios y la especificación.
- **Ficha del CCC:** clasificación, impacto, riesgos, planes de rollout y backout, fecha límite y **decisión**. Si dice «Aprobado con condiciones», esas condiciones son obligatorias.
- **Implementación:** rama, PR, commits leídos de GitHub, actividades y módulos modificados.
- **Pruebas, revisión y cierre.**
- **Historial y auditoría:** quién hizo qué y cuándo.

La **issue de GitHub** `[CRF-…]` aparece enlazada cuando David aprueba la solicitud. Se actualiza sola en cada paso.

## 6. Recorrido de una solicitud

```text
Registrada → En validación → En análisis → En planificación → Pendiente de aprobación
→ Aprobada (o con condiciones) → Asignada → En implementación → En pruebas → En revisión → Cerrada
```

### Lo que hace David (CCC)

En **Mis tareas** le aparece cada paso pendiente:

1. **Recibir** la solicitud y **validar** que tenga la información necesaria. Si falta algo, pide **más información**: la solicitud queda «Pendiente de información» hasta que el solicitante responda.
2. Completar la **ficha del CCC** (análisis y planificación). Puede guardarla como borrador.
3. **Decidir:** aprobar, aprobar con condiciones, pedir más información o rechazar.
4. **Asignar** un desarrollador. Si hace falta, puede reasignar indicando el motivo.
5. Si después de aprobar detecta un error en el **plan de rollout o de backout** (por ejemplo, la rama hacia la que va el PR), lo corrige en **Ficha del CCC → Corregir la planificación**, indicando el motivo. La decisión, las condiciones y la asignación no cambian. El expediente muestra el aviso de la corrección y la auditoría guarda el texto anterior.

Recuerda la rama base: un cambio normal o estándar va en `feature/` desde `develop` y su PR va a **develop**; solo una emergencia va en `hotfix/` desde `main` y su PR va a **main**.

### Si te piden más información

En **Mis tareas** aparece «Responder solicitud de información». Abre el expediente, completa el formulario **Responder al CCC** y envíalo. La solicitud vuelve a David.

### Lo que hace el desarrollador asignado

Desde **Mis tareas → Iniciar implementación** se abre el **Seguimiento del cambio**:

1. **Iniciar.**
2. **Rama de trabajo:**
   - `feature/` desde `develop`;
   - en emergencias, `hotfix/` desde `main`.
3. **Desarrollo:** programa, sube commits y registra **actividades** y **módulos modificados**. Si registraste una actividad o un módulo por error, pulsa **Eliminar** junto a él. Solo se pueden eliminar los de la ronda en curso, antes de enviar a pruebas; la auditoría conserva lo eliminado. Si el módulo estaba fuera de alcance, su desviación pendiente queda «Retirada» y ya no bloquea el envío a pruebas.
4. **Pull request:** «Crear en GitHub». **No lo fusiones todavía.**
5. **Versión (tag):** solo en emergencias.
6. **Enviar a pruebas.**

El paso a paso con los comandos de Git está en la [guía de implementación](guia-implementacion.md).

### Pruebas (la pareja o David)

Con la solicitud «En pruebas», abre el expediente.

**Apoyo con IA (opcional).** El botón **Descargar resumen**, arriba del expediente, descarga `CRF-000NNN-resumen.md`. El archivo trae:

- la solicitud y la especificación;
- los criterios de aceptación y las condiciones del CCC;
- los módulos autorizados y los planes;
- la rama, el PR y los commits leídos de GitHub;
- las actividades y las pruebas ya registradas;
- al final, instrucciones listas para un asistente de IA.

Para usarlo:

1. Pasa al asistente el resumen junto con el diff de la rama. El comando exacto viene al final del resumen.
2. Pídele que proponga una prueba por criterio y que diga si se cumple cada criterio y cada condición.
3. **Ejecuta tú las pruebas y registra los resultados a mano en el expediente.** La IA ayuda a preparar y revisar; no sustituye la ejecución ni el registro.

El resumen no incluye correos ni datos de contacto. Aun así, no subas a herramientas externas información que el equipo considere privada.

Los pasos en el expediente son:

1. **Registrar ejecución de prueba:** una por cada criterio de aceptación. Registra:
   - el criterio que verifica;
   - el resultado esperado y el obtenido;
   - el estado: Superada, Fallida o Bloqueada;
   - la evidencia.

   Si la registraste como «Pendiente» o «En ejecución», pulsa **Actualizar** en la tabla de ejecuciones cuando termines: el formulario se carga con la prueba y solo cambias el estado y el resultado obtenido. La ejecución anterior queda como «reemplazada». Si registraste una prueba por error, pulsa **Eliminar**: puede hacerlo quien la registró o David, mientras la solicitud está en pruebas, y la auditoría la conserva.
2. **Resultado de las pruebas:**
   - **Todas superadas:** pasa a «En revisión».
   - **Existen fallos:** describe la incidencia. Vuelve al implementador como «Correcciones requeridas».
   - **Pruebas incompletas:** explica el motivo.

### Subir actividades y pruebas en bloque

Para varias solicitudes a la vez, `tools/subir-avance.cjs` sube desde un archivo `avance.json` lo mismo que harías en el expediente. Ese archivo queda fuera de Git. Con tu cuenta en la terminal:

```powershell
$env:APP_URL = 'https://tu-app.up.railway.app'; $env:CRF_EMAIL = 'tu-correo@uta.edu.ec'; $env:CRF_PASSWORD = '...'
node tools/subir-avance.cjs --plantilla A-05,CRF-000050   # una prueba por criterio de aceptación
node tools/subir-avance.cjs --prueba                      # muestra lo que subiría
node tools/subir-avance.cjs                               # sube
```

En cada solicitud del archivo completa:

- las **actividades**;
- los **módulos** modificados;
- `enviarAPruebas` (true o false);
- las **pruebas**: resultado obtenido, estado y evidencia;
- el **resultado** de la ronda.

El script sube solo lo que el estado y tu cuenta permiten. Las actividades, los módulos y el envío a pruebas requieren que seas el implementador y que la solicitud esté «En implementación». Las pruebas y el resultado, que esté «En pruebas».

Si la solicitud volvió a «Correcciones requeridas», agrega `"iniciarCorrecciones": true` y las actividades nuevas de la corrección. El script abre la ronda de correcciones, no repite las actividades ya enviadas y vuelve a registrar las pruebas en la ronda nueva.

Puedes repetirlo sin duplicar nada: si cambias el estado de una prueba, se registra como actualización. El PR, la rama y la revisión siguen haciéndose en el expediente.

### Revisión postimplementación (quien probó)

Marca cada criterio de aceptación y cada condición del CCC como cumplido o no, con su evidencia. Indica si se cumplió el rollout y da tu recomendación.

- **Conforme:** solo se acepta si todo pasó.
- **Requiere correcciones:** devuelve la solicitud al implementador.

### Cierre

- **Con la revisión «Conforme», fusiona el PR en GitHub y la solicitud se cierra sola** como *Exitosa*. La issue se cierra como *completada*. No hace falta pulsar nada.
- Si el resultado es *Fallido* o *Incompleto*, el implementador cierra a mano con **Cerrar solicitud** y una justificación.
- Si un cambio fusionado rompe algo, ejecuta el **plan de backout** y regístralo con **Documentar backout ejecutado**. David puede **reabrir** una solicitud cerrada.

## 7. Reglas que conviene recordar

- **Nada se programa sin una solicitud asignada a ti, y nada se fusiona sin pruebas y revisión «Conforme».** El sistema no impide fusionar en GitHub antes de tiempo, pero la solicitud no se cerrará y el cambio quedaría sin control.
- **No toques módulos que el CCC no autorizó.** Si es necesario, registra la desviación y espera la decisión de David.
- **El expediente es la fuente oficial.** La issue de GitHub es solo el ticket de trabajo.
- **Avisa en el grupo** antes de fusionar un PR, para no fusionar dos cosas a la vez.

## 8. Problemas frecuentes

| Mensaje o situación | Qué hacer |
|---|---|
| «La solicitud cambió. Actualiza el expediente antes de guardar.» | Otra persona guardó algo mientras tenías la pantalla abierta. Recarga y vuelve a guardar |
| «La acción no está disponible mientras la solicitud está …» | La solicitud está en otro estado. Revisa el estado en el expediente |
| No veo una solicitud | Solo ves las tuyas, las asignadas a ti y las aprobadas. Pulsa **Limpiar** para quitar los filtros (el de desarrollador debe quedar en *Todos los desarrolladores*) |
| No me deja enviar a pruebas | Falta una actividad, los módulos modificados, el PR o el tag (en emergencias), o hay una desviación pendiente. El mensaje dice qué falta |
| No me deja declarar «Conforme» | Hay pruebas no superadas, criterios o condiciones sin marcar, o desviaciones sin autorizar |
| «Fusiona el PR #N en GitHub antes de cerrar con éxito» | Fusiona el PR; la solicitud se cerrará sola |
| La solicitud no se cerró después de fusionar | Abre el expediente: al abrirlo, el sistema vuelve a comprobar la fusión. Si sigue abierta, revisa que la revisión sea «Conforme» |
| No veo la issue o no está asignada a mí | Tu usuario de GitHub debe ser colaborador del repositorio de BusesUTA. Avisa a Edwin |
