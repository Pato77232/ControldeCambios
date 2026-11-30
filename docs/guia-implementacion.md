# Guía del equipo: de la asignación al cierre

Esta guía es para Edwin, Leslie, Pablo y Shirley. Explica qué hacer cuando el CCC (David) te asigna una solicitud de cambio, hasta cerrarla. Cada paso indica qué haces en **BusesUTA** (el código) y qué registras en el **Sistema de Control de Cambios** (el expediente).

Regla general: **nada se programa sin una solicitud asignada a ti, y nada se fusiona sin pasar por pruebas y revisión.** El expediente es la fuente oficial; la issue de GitHub es el ticket de trabajo.

## 1. Encuentra tus solicitudes

1. Entra al sistema con tu cuenta y abre el **Panel principal**.
2. En **Mis tareas** aparecen tus solicitudes con la acción pendiente, por ejemplo «Iniciar implementación».
3. Abre el expediente y lee, en este orden:
   - **Solicitud del iniciador:** descripción, criterios de aceptación y la **especificación técnica**, con el enlace a la spec de `docs/specs` en BusesUTA.
   - **Ficha del CCC → D. Decisiones:** si dice «Aprobado con condiciones», las condiciones son obligatorias.
   - **C. Planificación:** plan de rollout, plan de backout y la fecha límite.
4. En GitHub tienes una issue `[CRF-…]` asignada a ti, con los criterios como lista de tareas.

## 2. Antes de empezar: condiciones y dependencias

Varias solicitudes están aprobadas con condiciones. No empieces a programar sin cumplirlas.

**Decisiones que el equipo debe tomar primero.** Acuérdalas con el equipo o con el docente y regístralas como **actividad** en el paso «Desarrollo»; el CCC las revisa en la revisión final.

| Ref. | Responsable | Qué hay que decidir |
|---|---|---|
| C-03 | Leslie | Si menos de cuatro buses activos solo advierte o impide generar; cuántas unidades cubren servicio y descanso; si los descansos rotan. |
| C-07 | Pablo | Si un mismo asiento puede tener varias categorías. |
| C-08 | Pablo | Cómo representar una última fila especial y el límite de columnas. |
| C-09 | Pablo | Qué controles operativos conserva el oficinista durante la venta. |
| C-13 | Shirley | Qué sucede al dar de baja una cooperativa con usuarios o registros asociados. |
| C-15 | Pablo | Qué identificadores se ingresan por unidad. |
| C-16 | Pablo | Si las placas de tres dígitos se completan con un cero a la izquierda. |
| C-20 | Pablo | Si el docente espera una regla permanente o solo datos de prueba. |
| C-23 | Edwin | Si también se busca al pasajero por cédula. |
| C-30 | Edwin | Fecha de entrega, permisos del rol chofer y cuándo se registra que un pasajero no abordó. |
| C-31 | Shirley | Si el pago se registra a mano o en la aplicación, cómo se consume el cupo, cuándo vence un anuncio y dónde se muestran las rutas destacadas. |
| W-01 | Edwin | Cuenta de emisor y clase del pase en Google; si el pase incluye el nombre del pasajero. Apple Wallet queda fuera. |
| A-04 | Leslie | Impacto en la persistencia y en los permisos. |

**Orden obligatorio.** Estas solicitudes no se inician hasta que la otra esté **cerrada con éxito**:

| Ref. | Responsable | Espera a |
|---|---|---|
| C-18 | Leslie | C-17 (Leslie) |
| C-21 | Shirley | C-10 (Shirley) y C-17 (Leslie) |
| C-22 | Edwin | C-07 (Pablo) |

**Cambios estándar (A-01, A-02):** como es su primera ejecución, documenta el procedimiento paso a paso en el cierre para que la próxima vez se apruebe como estándar.

**Emergencias (A-05 de Leslie, A-06 de Shirley):** son simulacros del procedimiento de hotfix. Se hacen solo en el entorno de pruebas, con evidencias de antes y después, y se publican con el tag que fijó el CCC (v0.2.3 y v0.2.2).

## 3. Seguimiento paso a paso

Desde **Mis tareas → Iniciar implementación**, o el botón del expediente, se abre **Seguimiento del cambio**. Sus pasos son:

### Paso 1 · Iniciar

Revisa los planes aprobados, marca que leíste las condiciones del CCC (si las hay) y pulsa **Iniciar implementación**. La solicitud pasa a «En implementación» y la issue recibe un comentario.

### Paso 2 · Rama de trabajo

Escribe una descripción corta, por ejemplo `estado-buses`, y marca **Crear la rama en GitHub**. El sistema sigue Git Flow:

- Normal y estándar: `feature/CRF-000001-estado-buses`, creada desde **`develop`**; su PR va hacia `develop`.
- Emergencia: `hotfix/CRF-000049-reemplazo-bus`, creada desde **`main`**; su PR va hacia `main`.

Si una rama se creó antes desde `main` por error y todavía no tiene commits, vuelve a registrarla con el mismo nombre en este paso: el sistema la mueve a `develop`.

Luego, en tu copia de BusesUTA:

```powershell
cd C:\ruta\ProyectoBusesUTA
git fetch origin
git switch feature/CRF-000001-estado-buses
```

### Paso 3 · Desarrollo

Programa en esa rama siguiendo la especificación técnica del expediente:

- Backend en `backend/src/modules/<módulo>` (rutas bajo `/api/v1`).
- Pantallas en `frontend/pages`.
- Si cambias la base de datos, agrega una migración nueva; no edites las anteriores.
- Agrega o actualiza las pruebas del módulo y ejecuta la suite antes de subir.

Escribe commits que citen el código del CRF:

```powershell
git add .
git commit -m "CRF-000001: agrega el estado activo o inactivo de los buses"
git push
```

Los commits **no se registran a mano**: el sistema los lee de la rama en GitHub. En el expediente sí registras:

- **Actividades:** qué hiciste, cuánto tiempo y la evidencia. También van aquí las decisiones del equipo pendientes de la sección 2.
- **Módulos modificados:** cada módulo que realmente tocaste y la operación (adición, modificación o eliminación).
- **Desviación de alcance:** si tienes que tocar un módulo que el CCC no autorizó, el sistema la registra y David debe decidir antes de que puedas enviar a pruebas. No la evites cambiando el código a escondidas.

### Paso 4 · Pull request

Con los commits ya subidos, pulsa **Crear en GitHub**. El sistema abre el PR de tu rama hacia su base (`develop` en una feature, `main` en un hotfix), con `Refs #N` a la issue. También puedes registrar uno que ya hayas creado; el sistema verifica que vaya de tu rama a esa base.

**No fusiones el PR todavía.** Se fusiona después de que las pruebas pasen y la revisión sea «Conforme» (sección 5). Al fusionarlo, la solicitud se cierra sola.

### Paso 5 · Versión (tag) — solo emergencias

En un hotfix pulsa **Publicar versión**. El sistema crea en GitHub el tag que fijó el CCC, desde la punta de la rama si el PR aún no se fusionó. Sin el tag no se puede enviar a pruebas.

### Paso 6 · Enviar a pruebas

El sistema solo lo permite si ya registraste:

- al menos una actividad;
- los módulos modificados;
- la rama y el PR;
- el tag, si es una emergencia;
- y no queda ninguna desviación pendiente.

La solicitud pasa a «En pruebas».

## 4. Pruebas y revisión: las hace otro integrante

Puedes registrar las pruebas de tu propio cambio, pero el sistema lo marca como «registrada por el implementador». Para que sean independientes, nos cruzamos:

| Implementa | Prueba y revisa |
|---|---|
| Edwin | Pablo |
| Pablo | Edwin |
| Leslie | Shirley |
| Shirley | Leslie |

David (CCC) también puede registrar pruebas, el resultado de la ronda y la revisión postimplementación de cualquier solicitud, como verificación independiente. Si lo hace, avisa a la pareja para no duplicar el trabajo.

**Quien prueba:**

0. Opcional: pulsa **Descargar resumen** en el expediente y úsalo con la IA para preparar las pruebas. Detalles en la [guía de uso](guia-uso.md).
1. Descarga la rama del PR y prueba en local o en el entorno de pruebas:
   ```powershell
   git fetch origin
   git switch feature/CRF-000001-estado-buses
   ```
2. Abre el expediente → **Pruebas** y registra una prueba por cada criterio de aceptación, con el resultado esperado, el obtenido, el estado (Superada, Fallida o Bloqueada) y la evidencia (captura o enlace).
3. Registra el **resultado de pruebas** de la ronda:
   - **Todas superadas:** pasa a «En revisión».
   - **Existen fallos:** describe la incidencia; vuelve al implementador como «Correcciones requeridas».
   - **Pruebas incompletas:** explica por qué; pasa a revisión.

**Revisión postimplementación (la misma persona que probó):**

- Marca cada criterio de aceptación y cada **condición del CCC** como cumplido o no, con su evidencia.
- Indica si el rollout se cumplió, las desviaciones encontradas y tu recomendación.
- **Conforme** solo se acepta si todas las pruebas de la ronda pasaron, todos los criterios y condiciones se cumplieron, no hay desviaciones sin autorizar ni incidencias pendientes.
- **Requiere correcciones** devuelve la solicitud al implementador.

**Si hay correcciones:** el implementador vuelve a **Iniciar** (empieza una ronda nueva), corrige en la misma rama, hace `git push` (el PR se actualiza solo) y vuelve a enviar a pruebas.

## 5. Fusionar y cerrar

Con la revisión «Conforme»:

1. **Fusiona el PR en GitHub** (*Merge pull request*). Puede hacerlo el implementador o quien revisó; avisen en el grupo para no fusionar dos cosas a la vez.
2. **La solicitud se cierra sola** como *Exitosa*. No hace falta pulsar nada. Lo hace en cuanto GitHub avisa de la fusión, si está configurado el webhook. Si no, lo hace en la siguiente comprobación (cada pocos minutos) o al abrir el expediente. El cierre lo registra «Sistema (fusión del PR #N)», con la versión del tag en las emergencias. La issue de GitHub se cierra como *completada*.
3. **Cerrar solicitud a mano** solo hace falta si el resultado es *Fallido* o *Incompleto*; los dos piden justificación. Un cierre *Exitoso* manual exige que el PR ya esté fusionado; si no, el sistema lo rechaza y te pide fusionarlo.
4. **Solo en un hotfix:** después de fusionarlo en `main`, lleva ese cambio también a `develop` (un PR de `main` hacia `develop`) para que las features siguientes lo incluyan.

Las features llegan a `main` cuando el equipo prepara una versión (`release/x.y.z` desde `develop`), como ya se hace en BusesUTA.

Si el cambio rompe algo después de fusionar, ejecuta el **plan de backout** de la ficha (revertir el commit de fusión con `git revert -m 1 <sha>`, revertir la migración si la hubo y volver a desplegar). Después regístralo con **Registrar backout**. El sistema solo documenta la reversión; no restaura código ni datos.

## 6. Qué hace David (CCC) durante la implementación

- Decide las **desviaciones de alcance** (autoriza o no tocar un módulo extra).
- Puede **ejecutar y registrar pruebas** y la **revisión postimplementación**, en lugar de la pareja o además de ella.
- Puede **reasignar** una solicitud, indicando el motivo.
- Puede **reabrir** una solicitud cerrada si aparece un problema.
- No se asigna cambios: quien autoriza no implementa (sí puede verificar lo implementado).

## 7. Resumen rápido

```text
Asignada → Iniciar → Rama (feature desde develop / hotfix desde main) → commits + actividades + módulos → PR (sin fusionar)
→ [tag si es emergencia] → Enviar a pruebas → pruebas (compañero) → revisión (compañero)
→ fusionar PR → cierre automático (Exitoso)
```

## Problemas frecuentes

- **«La rama no tiene commits nuevos» al crear el PR:** sube al menos un commit a la rama antes de crearlo.
- **No me deja enviar a pruebas:** falta la actividad, los módulos modificados, el PR o el tag, o hay una desviación pendiente. El mensaje dice cuál.
- **No me deja declarar Conforme:** el mensaje dice qué falta (pruebas no superadas, un criterio o condición sin marcar, una desviación sin autorizar).
- **La solicitud cambió, actualiza el expediente:** otra persona guardó algo mientras tenías la pantalla abierta. Recarga la página y vuelve a guardar.
- **No veo la issue o no está asignada a mí:** tu usuario de GitHub debe ser colaborador del repositorio de BusesUTA; avisa a Edwin para revisarlo en `backend/team.cjs`.
