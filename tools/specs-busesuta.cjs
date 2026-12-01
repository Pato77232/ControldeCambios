'use strict';
// Especificación técnica resumida de cada solicitud, basada en el código de BusesUTA (rama main, v0.2.1):
// monolito modular Express + PostgreSQL (backend/src/modules/<módulo>) y frontend Bootstrap (frontend/pages).
// `url` es la spec existente de docs/specs en la que se apoya el cambio; `text` va al campo «Especificación técnica».
const REPO = 'https://github.com/Pato77232/ProyectoBusesUTA/blob/main/docs/specs/';

const S = {
  'C-01': ['FLEET-10', `Situación actual: la tabla buses (migración register-buses) no tiene estado; FLEET-04 expone los buses a route-sheets y FLEET-10 lista el inventario.
Cambios:
- Migración: buses.status text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','INACTIVE')).
- fleet: caso de uso para cambiar el estado y PATCH /api/v1/buses/:busId/status (COOPERATIVE_ADMIN, misma cooperativa).
- API pública de fleet usada por route-sheets: devolver solo buses ACTIVE para programar y generar hojas.
- Frontend buses.html: columna Estado y acción Activar/Inactivar con confirmación.
Specs relacionadas: FLEET-04, FLEET-10, FLEET-09.`],
  'C-02': ['FREQ-01', `Situación actual: frequencies (origen, destino, hora, status ACTIVE/INACTIVE) pertenece a la cooperativa pero no a un grupo; route_sheets y route_sheet_assignments sí tienen bus_group_id.
Cambios:
- Migración: frequencies.bus_group_id uuid NOT NULL con FK a bus_groups (asignar el grupo a las frecuencias existentes antes de exigirlo).
- frequencies: crear/editar exige el grupo y GET /api/v1/frequencies acepta ?busGroupId=…&status=ACTIVE.
- route-sheets: al elegir grupo, el editor carga solo las frecuencias activas del grupo.
- Frontend crear-frecuencia.html y frecuencias.html: selector y filtro de grupo.
Specs relacionadas: FREQ-01, FREQ-03, FREQUENCIES-WEB-01, ROUTE-SHEETS-04.`],
  'C-03': ['ROUTE-SHEETS-06', `Situación actual: route-sheets guarda asignaciones (route_sheet_assignments), días de parada (route_sheet_rest_days) y genera ciclos (generate-automatic-cycles) sin validar una cobertura mínima.
Cambios:
- Dominio route-sheets: regla de cobertura con mínimo de cuatro buses activos del grupo (incluidos los de descanso) y al menos dos posiciones de descanso por hoja.
- La generación devuelve una advertencia con el número de buses faltantes (o un 409, según se decida).
- Pruebas unitarias con el ejemplo de 5 buses y 5 frecuencias.
Depende de C-01 (estado del bus) y C-02 (frecuencias por grupo).
Specs relacionadas: ROUTE-SHEETS-01, ROUTE-SHEETS-04, ROUTE-SHEETS-06.`],
  'C-04': ['ROUTE-SHEETS-WEB-02', `Situación actual: existen borradores de hoja (ROUTE-SHEETS-WEB-01), un editor de programación y tarifas (ROUTE-SHEETS-WEB-02, programar-hoja.html) y la publicación (WEB-03). GET /api/v1/route-sheets/:id/programming entrega la programación.
Cambios:
- Caso de uso que genere la hoja desde fecha de inicio y grupo, precargando un bus por frecuencia y día y marcando los descansos.
- Vista de calendario en hojas-ruta.html / programar-hoja.html: filas = frecuencia y hora, columnas = fechas, celdas editables con el bus o «Descanso».
- Guardar con save-route-sheet-programming y registrar los ajustes en route_sheet_modification_logs.
Specs relacionadas: ROUTE-SHEETS-01, ROUTE-SHEETS-06, ROUTE-SHEETS-WEB-01, ROUTE-SHEETS-WEB-02.`],
  'C-05': ['ROUTE-SHEETS-06', `Situación actual: add-assignment-to-route-sheet asigna bus y frecuencia; existe route_sheet_transfers para traslados manuales.
Cambios:
- Dominio: invariante de una frecuencia por bus y fecha de salida; una salida nocturna se ubica por su fecha de salida.
- Caso de uso de intercambio de dos unidades entre celdas que vuelva a validar la invariante y quede en route_sheet_modification_logs.
- Restricción única en BD (route_sheet_id, bus_id, fecha) como respaldo.
- Frontend: acción Intercambiar en el calendario de C-04 con mensaje de error claro.
Specs relacionadas: ROUTE-SHEETS-06, ROUTE-SHEETS-09.`],
  'C-06': ['ROUTE-SHEETS-01', `Situación actual: todas las rutas de route-sheets usan authorize('COOPERATIVE_ADMIN'); el oficinista (CLERK) no accede.
Cambios:
- route-sheet.routes.js: permitir COOPERATIVE_ADMIN y CLERK en consulta, ajuste y validación, siempre de su propia cooperativa (tenant).
- Registrar quién valida la hoja (published_by / published_at) y mostrarlo.
- Frontend: menú de hojas de ruta para ambos roles (operaciones-cooperativa.html).
- Pruebas de integración de acceso por rol: 403 para CUSTOMER y SYSTEM_ADMIN.
Specs relacionadas: ROUTE-SHEETS-01, OPS-WEB-01, ROUTE-SHEETS-WEB-03.`],
  'C-07': ['FLEET-07', `Situación actual: bus_seats.category es texto con CHECK (category IN ('NORMAL','VIP')) (FLEET-07, migración allow-vip-bus-seats); los espacios accesibles van aparte (FLEET-08).
Cambios:
- Nueva tabla seat_categories (cooperative_id, nombre, color, activo) con Normal y VIP creadas para cada cooperativa.
- bus_seats.category_id con FK a seat_categories; migrar NORMAL y VIP a las categorías equivalentes y retirar el CHECK fijo.
- Endpoints CRUD /api/v1/seat-categories (COOPERATIVE_ADMIN).
- Exponer la categoría y su color a bookings para el mapa de asientos.
Specs relacionadas: FLEET-06, FLEET-07, FLEET-08.`],
  'C-08': ['FLEET-03', `Situación actual: las plantillas son tres bases fijas del catálogo (SINGLE_DECK_2_2, DOUBLE_DECK_2_2, DOUBLE_DECK_2_1; FLEET-03) y cada bus guarda una copia versionada (seat_layout_snapshot).
Cambios:
- Tabla seat_layouts por cooperativa con versión y JSON de celdas (asiento, pasillo, hueco, baño, ventana) por piso, hasta cuatro columnas regulares.
- Endpoints /api/v1/seat-layouts para crear, listar, editar y versionar.
- Editor visual en el frontend: cuadrícula, mover, quitar y renumerar asientos y segundo piso.
- Un bus usado en hojas vigentes conserva su snapshot (FLEET-09).
Specs relacionadas: FLEET-03, FLEET-06, FLEET-09.`],
  'C-09': ['FLEET-07', `Situación actual: el oficinista usa el mapa de asientos en la venta (boleteria.html) y la configuración visual de asientos no está en el panel del administrador.
Cambios:
- Mover el editor de plantillas (C-08) y la marcación de categorías (C-07) al panel del administrador de la cooperativa (operaciones-cooperativa.html).
- Rutas de configuración solo con COOPERATIVE_ADMIN; CLERK conserva la lectura del mapa para vender.
- Revisar en frontend/src/counter qué controles quedan para el oficinista.
Specs relacionadas: FLEET-07, OPS-WEB-01, BOOK-CAJA-02.`],
  'C-10': ['SEARCH-01', `Situación actual: GET /api/v1/trips acepta solo origin, destination y date (search-request.js) y no filtra por asientos; SEARCH-02 lista próximas salidas en el inicio.
Cambios:
- search-request.js: parámetro passengers (entero de 1 a 10).
- search-trips: incluir solo viajes con asientos disponibles ≥ pasajeros, consultando la disponibilidad de bookings por su API pública.
- Frontend index.html: buscador con origen, destino, fecha y número de pasajeros que lleva a buscar-viajes.html.
- Prueba: salidas con 4 y 5 asientos libres y búsqueda de 5 pasajeros → solo la segunda.
Specs relacionadas: SEARCH-01, SEARCH-02, BOOK-02, WEB-01.`],
  'C-11': ['AUTH-WEB-03', `Situación actual: hay validaciones parciales (RUC de 13 dígitos en BD, placa en BD) y en esquemas de cada router.
Cambios:
- Inventario de formularios: registro, cooperativa, administrador, oficinista, bus, frecuencia, reserva y pasajeros.
- Reglas compartidas: correo, teléfono ecuatoriano, fechas válidas y en orden, RUC y obligatorios, aplicadas en los esquemas del backend (400 con campo) y en el frontend.
- Frontend: mensaje junto al campo con aria-describedby.
Specs relacionadas: AUTH-WEB-02, AUTH-WEB-03, TENANTS-01, FLEET-05, BOOK-04.`],
  'C-12': ['AUTH-05', `Situación actual: TENANTS-01 registra la cooperativa (POST /api/v1/cooperatives, SYSTEM_ADMIN) y AUTH-05 crea su administrador en otra operación (cooperativeAdminRouter).
Cambios:
- Caso de uso de alta conjunta: cooperativa y administrador en una sola transacción; si falla uno, no se guarda ninguno.
- Endpoint POST /api/v1/cooperatives con cooperativa y administrador, o uno nuevo de alta conjunta.
- Frontend cooperativas.html: asistente de dos pasos (Siguiente/Anterior) que valida cada paso.
Specs relacionadas: TENANTS-01, AUTH-05, AUTH-FK-01, AUTH-WEB-03.`],
  'C-13': ['TENANTS-01', `Situación actual: tenants solo expone GET / y POST / (SYSTEM_ADMIN).
Cambios:
- GET /api/v1/cooperatives/:id, PATCH /api/v1/cooperatives/:id y baja (DELETE o PATCH de estado).
- Definir la baja: lógica (cooperatives.status) para no romper usuarios, buses ni reservas por las FK (AUTH-FK-01).
- Frontend cooperativas.html: listado con buscar, ver, editar y dar de baja con confirmación.
Specs relacionadas: TENANTS-01, AUTH-FK-01.`],
  'C-14': ['TENANTS-01', `Situación actual: cooperatives tiene name, ruc, email, phone y address; no hay descripción, logo ni colores.
Cambios:
- Migración: description, logo_path, primary_color y secondary_color.
- PATCH /api/v1/cooperatives/me (COOPERATIVE_ADMIN) y subida de logo como bus_photos (validación de tipo y tamaño).
- Frontend: formulario de perfil en el panel del administrador y variables CSS con los colores de la cooperativa del usuario.
Specs relacionadas: TENANTS-01, FLEET-02 (fotos), FRONT-01.`],
  'C-15': ['FLEET-02', `Situación actual: los datos de marca y chasis del bus se ingresan como texto al registrarlo (FLEET-02).
Cambios:
- Tablas de catálogo (bus_brands, chassis_options, …) administradas por SYSTEM_ADMIN con activo/inactivo.
- Endpoints CRUD en Administración General.
- buses guarda la referencia al catálogo; los valores inactivos se conservan en los buses existentes.
- Frontend registrar-bus.html: selectores con esos catálogos.
Specs relacionadas: FLEET-02, FLEET-05.`],
  'C-16': ['FLEET-02', `Situación actual: buses.plate exige ^[A-Z]{3}[0-9]{4}$ (sin guion) y es única.
Cambios:
- Entrada y presentación con formato ABC-1234; normalizar a mayúsculas y quitar el guion antes de guardar (o migrar el CHECK si se decide guardarlo).
- Validación en el esquema del backend y en registrar-bus.html con mensaje junto al campo.
- Mensaje claro para placa duplicada (409).
Specs relacionadas: FLEET-02, FLEET-05.`],
  'C-17': ['FREQ-01', `Situación actual: frequencies.origin, destination y frequency_stops son texto libre; search compara textos.
Cambios:
- Tablas provinces y cantons (con province_id) con los datos oficiales del Ecuador, cargadas por migración o seed.
- GET /api/v1/places (provincias y cantones) para los selectores.
- Frecuencias guardan la referencia al cantón; plan de migración de los textos existentes.
- Componente de lista con búsqueda reutilizable en el frontend.
Specs relacionadas: FREQ-01, FREQUENCIES-WEB-01, SEARCH-01.`],
  'C-18': ['FREQUENCIES-WEB-01', `Situación actual: frequency_stops guarda las paradas como texto con su posición.
Cambios:
- frequency_stops referencia el cantón del catálogo (C-17) manteniendo la posición.
- crear-frecuencia.html: agregar, quitar y ordenar paradas con la lista con búsqueda.
- Validar que una parada no repita el origen ni el destino.
Specs relacionadas: FREQ-01, FREQUENCIES-WEB-01.`],
  'C-19': ['FREQUENCIES-WEB-01', `Situación actual: el formulario de frecuencia muestra siempre los campos de paradas.
Cambios:
- crear-frecuencia.html: casilla «Tiene paradas intermedias» que muestra u oculta la sección.
- Al desmarcarla se envían las paradas vacías; el backend acepta frecuencias directas sin paradas.
Specs relacionadas: FREQUENCIES-WEB-01, FREQ-01.`],
  'C-20': ['FLEET-01', `Situación actual: backend/scripts no tiene un script de datos de demostración (solo migraciones, bootstrap del administrador y utilidades).
Cambios:
- Crear un script de datos de demostración: dos buses por grupo (LONG_ROUTE, CANTONAL, URBAN_RURAL) y un grupo con al menos cuatro buses activos y frecuencias para generar una hoja válida.
- El seed es idempotente y solo corre en el entorno de demostración.
Specs relacionadas: FLEET-01, FLEET-02, INFRA-01.`],
  'C-21': ['SEARCH-01', `Situación actual: buscar-viajes.html usa campos de texto para origen y destino.
Cambios:
- Listas con búsqueda basadas en el catálogo de cantones (C-17) o en los orígenes y destinos con viajes publicados.
- Impedir el mismo origen y destino en el frontend (search-request.js ya lo rechaza).
- Diseño de buscador y resultados con ALSA como referencia.
Specs relacionadas: SEARCH-01, SEARCH-02.`],
  'C-22': ['FLEET-07', `Situación actual: GET /api/v1/bookings/seat-map devuelve los asientos del viaje con su marca VIP.
Cambios:
- Incluir la categoría y su color (C-07) en el mapa de asientos.
- frontend/src/bookings y boletería: pintar cada asiento con el color de su categoría, leyenda y la categoría del asiento seleccionado.
Specs relacionadas: FLEET-07, BOOK-02.`],
  'C-23': ['BOOK-04', `Situación actual: BOOK-04 registra los pasajeros por asiento con ingreso manual.
Cambios:
- Frontend reservas.html: opción «Usar mis datos» por asiento que completa con los datos de GET /api/v1/auth/me.
- Los datos siguen siendo editables y se validan como hoy en el backend.
- Si se aprueba, búsqueda por cédula en una spec aparte (privacidad).
Specs relacionadas: BOOK-04, BOOK-03-contactos-pasajeros.`],
  'C-24': ['BOOK-11', `Situación actual: la venta funciona de punta a punta (reserva, comprobante, aprobación y boleto con QR), incluida la compra de invitado (BOOK-11).
Cambios:
- Guion de verificación: venta con cuenta, menor con adulto responsable (BOOK-BENEF-02) y validación de comprobante (PAGOS-02).
- Ejecutar las pruebas de integración de bookings, payments y tickets y registrar la evidencia.
Specs relacionadas: BOOK-11, BOOK-BENEF-02, PAGOS-02, BOLETOS-01.`],
  'C-25': ['FRONT-01', `Situación actual: el frontend tiene una página por función (frontend/pages) y paneles por rol (admin, counter, operaciones).
Cambios:
- Inventario de pantallas y menús por rol (SYSTEM_ADMIN, COOPERATIVE_ADMIN, CLERK, CUSTOMER).
- Navegación común con las tareas frecuentes de cada rol y agrupación del panel de Administración General.
- Revisión de estados de carga, vacío y error.
Specs relacionadas: FRONT-01, FRONT-02, OPS-WEB-01.`],
  'C-26': ['FLEET-10', `Situación actual: buses.html lista la flota (FLEET-10); bus_groups tiene categoría LONG_ROUTE, CANTONAL o URBAN_RURAL.
Cambios:
- GET /api/v1/buses?busGroupId=…&category=… con filtro opcional.
- buses.html: filtro por grupo o tipo con la opción «Todos».
Specs relacionadas: FLEET-10, FLEET-01.`],
  'C-27': ['SEARCH-01', `Situación actual: los resultados de search incluyen datos del viaje y de la cooperativa sin foto ni logo.
Cambios:
- Respuesta de search con el nombre de la cooperativa y la URL de la foto principal del bus o del logo (C-14).
- buscar-viajes.html: mostrarlos en cada resultado con texto alternativo.
Specs relacionadas: SEARCH-01, FLEET-02.`],
  'C-28': ['SEARCH-01', `Cambios solo en el frontend (buscar-viajes.html y estilos): destacar hora de salida y llegada, origen, destino y precio; duración como dato secundario si la respuesta la trae.
Revisar tamaños de pantalla y lectura con teclado.
Specs relacionadas: SEARCH-01, SEARCH-02.`],
  'C-29': ['SEARCH-01', `Cambios:
- Respuesta de search (o endpoint de detalle) con número de unidad y datos públicos del bus.
- buscar-viajes.html: botón «Mostrar más» accesible (aria-expanded) que despliega el detalle.
Specs relacionadas: SEARCH-01, FLEET-06.`],
  'C-30': ['BOLETOS-01', `Situación actual: no existe el rol chofer; los roles son SYSTEM_ADMIN, COOPERATIVE_ADMIN, CLERK y CUSTOMER. tickets emite boletos con QR (BOLETOS-01) y route-sheets tiene viajes comercializables (route_sheet_trips).
Cambios:
- auth: rol DRIVER creado por el administrador de la cooperativa (como AUTH-06) y su asignación a viajes o hojas.
- Estado del viaje (iniciado y finalizado) en route-sheets.
- tickets: validar un boleto por QR una sola vez y registrar abordó/no abordó por pasajero.
- Venta a bordo reutilizando la venta presencial (BOOK-CAJA-02) con la disponibilidad de asientos.
- Reporte del viaje y panel del chofer en el frontend.
Specs relacionadas: AUTH-06, BOLETOS-01, BOOK-CAJA-02, ROUTE-SHEETS-07.`],
  'C-31': ['SEARCH-01', `Situación actual: no hay publicidad ni rutas destacadas; search ordena los viajes sin patrocinio.
Cambios:
- Tablas ad_quotas (cooperativa, mes, cupo) y featured_routes (cooperativa, frecuencia o ruta, mes).
- SYSTEM_ADMIN asigna el cupo mensual; COOPERATIVE_ADMIN destaca rutas sin superarlo (validación en el dominio).
- search marca y ordena primero los resultados patrocinados con la etiqueta «Patrocinado».
- Registro del pago según se decida (manual o en la aplicación).
Specs relacionadas: SEARCH-01, TENANTS-01, PAGOS-01.`],
  'C-32': ['ACADEMICA-01', `Cambios solo de textos en frontend (pages, src) y en los mensajes de error del backend.
- Glosario de términos únicos: boleto, frecuencia, hoja de ruta, oficinista, cooperativa.
- Revisión ortográfica de etiquetas, botones, instrucciones y validaciones, sin cambiar códigos de error ni contratos.
Specs relacionadas: FRONT-01, DOCS-01.`],
  'W-01': ['BOLETOS-03', `Situación actual: implementación local de BOLETOS-03 (T1–T3) en tickets: GET /api/v1/tickets/google-wallet/status y GET /api/v1/tickets/bookings/:bookingId/tickets/:ticketId/google-wallet; firma RS256 con node:crypto y botón en «Mis boletos».
Pendiente:
- T0: cuenta de emisor y clase del pase en la consola de Google.
- T4: prueba en Android con un pase guardado de verdad.
- Decidir passengerNames, logo y botón oficial; separar los commits y abrir el PR.
Variables: GOOGLE_WALLET_ISSUER_ID, GOOGLE_WALLET_CLASS_SUFFIX, GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL, GOOGLE_WALLET_PRIVATE_KEY_FILE, GOOGLE_WALLET_ORIGINS.
Specs relacionadas: BOLETOS-01, BOLETOS-03.`],
  'A-01': ['TENANTS-01', `Procedimiento estándar: subir el nuevo logo con la carga de imágenes de C-14, conservar el archivo anterior y verificar en el panel y en los resultados de búsqueda. Restitución: volver a apuntar logo_path al archivo anterior.
Specs relacionadas: TENANTS-01, C-14.`],
  'A-02': ['INFRA-01', `Procedimiento estándar: ejecutar el script de datos de demostración (el que crea C-20 en backend/scripts) en el entorno de demostración (Docker) y la validación posterior. Nunca contra producción.
Specs relacionadas: INFRA-01, testing-database.`],
  'A-03': ['TENANTS-01', `Cambios: GET /api/v1/cooperatives/export.csv (SYSTEM_ADMIN) con nombre, RUC, correo, teléfono, dirección y fecha de alta; botón Exportar en cooperativas.html; CSV en UTF-8 con BOM y escape de comillas.
Specs relacionadas: TENANTS-01.`],
  'A-04': ['ROUTE-SHEETS-09', `Situación actual: route_sheet_modification_logs registra modificaciones (ROUTE-SHEETS-09) pero no guarda la hoja completa de cada versión.
Cambios: tabla route_sheet_versions (hoja, número, autor, fecha, asignaciones en JSON) creada al guardar o publicar; GET /api/v1/route-sheets/:id/versions con los mismos roles de C-06; vista de historial.
Specs relacionadas: ROUTE-SHEETS-09, ROUTE-SHEETS-08.`],
  'A-05': ['ROUTE-SHEETS-09', `Cambio normal en el entorno de pruebas (rama feature/ desde develop; PR a develop; sin tag).
Hojas de ruta: sustitución del bus de una salida en una hoja publicada con modify-route-sheet-with-audit. Valida misma cooperativa, bus activo y libre ese día y capacidad igual o mayor; registra autor, motivo, bus anterior, bus nuevo y correspondencia de asientos en route_sheet_modification_logs.
Reservas y pasajeros (contrato público ampliado):
- consulta de los asientos comprometidos de la salida (RESERVED o SOLD, incluidos los comprobantes en revisión) por asiento y tramo;
- traslado de esos asientos al bus nuevo según la correspondencia, en una sola transacción. Revalida al confirmar; si algo cambió, revierte todo y no deja duplicados ni cambios parciales.
Compras, boletos y montos se conservan.
Buses y plantillas de asientos (FLEET-09): solo lectura de la plantilla y el tipo de asiento; no se modifica.
Fuera de alcance: lo no definido en esta spec (reembolsos, notificaciones a pasajeros, cambios de precio).
Specs relacionadas: ROUTE-SHEETS-09, FLEET-09.`],
  'A-06': ['SEARCH-01', `Emergencia: diagnosticar GET /api/v1/trips (search-trips.js y su lectura de route-sheets); restablecer la consulta o revertir el commit causante. Verificar con una búsqueda que tenga viajes publicados y una compra completa. Rama hotfix/… y tag de versión.
Specs relacionadas: SEARCH-01, ROUTE-SHEETS-07.`]
};

const specOf = id => S[id] ? { spec: S[id][1], specUrl: REPO + S[id][0] + '.md' } : { spec: '', specUrl: '' };
module.exports = { specOf };
