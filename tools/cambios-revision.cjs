'use strict';
// Solicitudes de cambio de BusesUTA surgidas de la revisión del 17 de noviembre de 2026
// (documento «Clasificación y prioridad de cambios», versión 0.2).
// Cada entrada se registra como CRF técnico (desarrollador) con tools/registrar-cambios.cjs.
// El tipo ITIL y la prioridad son propuestas: el CCC los confirma en su ficha.

const { specOf } = require('./specs-busesuta.cjs');
const REVISION = 'revisión del ingeniero del 17/11/2026';
const P = { P1: 'Alta', P2: 'Media', P3: 'Baja' };

// [id, prioridad, tipo ITIL propuesto, subtipo, título, módulos, operación, entorno, descripción, justificación, resultado, criterios, reglas de negocio, fuente, pendientes]
const CAMBIOS = [
  {
    id: 'C-01', p: 'P1', itil: 'Normal', sub: 'mayor', title: 'Estado activo o inactivo de los buses',
    modules: ['Buses y plantillas de asientos', 'Hojas de ruta'], op: 'Adición',
    description: 'Agregar a cada bus un estado activo o inactivo que el administrador de la cooperativa pueda cambiar desde la flota. La programación de viajes y la generación de la hoja de ruta solo deben considerar las unidades activas.',
    justification: 'Hoy no hay forma de retirar temporalmente una unidad (mantenimiento, avería o baja) sin eliminarla. Sin ese estado, la hoja de ruta podría programar buses que no están disponibles.',
    result: 'Cada bus muestra su estado, se puede activar o inactivar y las unidades inactivas no aparecen al programar ni al generar la hoja de ruta.',
    criteria: ['El administrador de la cooperativa puede activar e inactivar un bus desde la flota.', 'El listado de la flota muestra el estado de cada unidad.', 'Un bus inactivo no aparece como opción al programar viajes ni en la generación de la hoja de ruta.', 'Inactivar un bus no borra su historial de viajes ni sus boletos vendidos.'],
    rules: 'Solo los buses activos pueden programarse.',
    source: '23:44–24:03'
  },
  {
    id: 'C-02', p: 'P1', itil: 'Normal', sub: 'mayor', title: 'Frecuencias vinculadas al grupo de buses',
    modules: ['Frecuencias y precios por tramo', 'Hojas de ruta'], op: 'Modificación',
    description: 'Relacionar cada frecuencia con un grupo de buses. Al elegir un grupo en la hoja de ruta, el sistema carga únicamente las frecuencias activas de ese grupo.',
    justification: 'La hoja de ruta se arma por grupo. Si las frecuencias no están vinculadas al grupo, el oficinista debe filtrarlas a mano y puede asignar salidas a buses que no las cubren.',
    result: 'Las frecuencias pertenecen a un grupo y la hoja de ruta muestra solo las frecuencias activas del grupo elegido.',
    criteria: ['Al crear o editar una frecuencia se elige el grupo de buses al que pertenece.', 'Al seleccionar un grupo en la hoja de ruta se cargan solo sus frecuencias activas.', 'Las frecuencias inactivas no aparecen en la hoja de ruta.'],
    rules: 'Una frecuencia pertenece a un grupo de buses.',
    source: '24:16–26:07'
  },
  {
    id: 'C-03', p: 'P1', itil: 'Normal', sub: 'mayor', title: 'Reglas de cobertura de la hoja de ruta',
    modules: ['Hojas de ruta'], op: 'Adición',
    description: 'Antes de generar la hoja de ruta, validar que el grupo tenga al menos cuatro buses activos, contando los asignados a descanso. Si faltan, advertir cuántos buses faltan. La hoja debe incluir al menos dos posiciones de descanso y revisar la correspondencia entre buses y frecuencias según el ejemplo de 5 buses y 5 frecuencias.',
    justification: 'Sin estas reglas se pueden generar hojas imposibles de cumplir: salidas sin unidad o buses sin descanso. El ingeniero las indicó como condición para una hoja válida.',
    result: 'La generación valida la cobertura mínima, informa cuántos buses faltan y reserva las posiciones de descanso.',
    criteria: ['Con menos de cuatro buses activos en el grupo se muestra una advertencia que indica cuántos faltan.', 'La hoja generada incluye al menos dos posiciones de descanso.', 'Con el ejemplo de 5 buses y 5 frecuencias la hoja se genera sin salidas sin unidad.'],
    rules: 'Mínimo cuatro buses activos por grupo, incluidos los de descanso. Al menos dos posiciones de descanso por hoja.',
    source: '33:02–38:29',
    pending: 'Confirmar si tener menos de cuatro buses activos solo advierte o impide generar, cuántas unidades cubren servicio y descanso a la vez, y si los descansos rotan.'
  },
  {
    id: 'C-04', p: 'P1', itil: 'Normal', sub: 'mayor', title: 'Generación de la hoja de ruta como calendario editable',
    modules: ['Hojas de ruta'], op: 'Adición',
    description: 'Generar la hoja de ruta a partir de una fecha de inicio y un grupo de buses. Se muestra como un calendario editable: frecuencias y horas en las filas, fechas en las columnas, buses precargados en cada celda y descansos visibles.',
    justification: 'Es uno de los cambios de mayor alcance señalados por el ingeniero. Armar la hoja a mano es lento y propenso a errores; el calendario permite ver y ajustar toda la programación de una vez.',
    result: 'El personal genera la hoja desde una fecha y un grupo, la ve como calendario con buses y descansos, y puede editarla antes de validarla.',
    criteria: ['Se puede generar la hoja eligiendo la fecha de inicio y el grupo.', 'Las filas muestran frecuencias y horas, y las columnas, fechas.', 'Cada celda trae un bus precargado y los descansos se distinguen visualmente.', 'Las celdas se pueden editar antes de validar la hoja.'],
    rules: 'La hoja se genera por grupo y desde una fecha de inicio.',
    source: '31:25–36:52'
  },
  {
    id: 'C-05', p: 'P1', itil: 'Normal', sub: 'mayor', title: 'Asignación de una frecuencia por bus y día',
    modules: ['Hojas de ruta'], op: 'Adición',
    description: 'Permitir como máximo una frecuencia por bus y día. En las salidas nocturnas, la fecha de referencia en la hoja es la fecha de salida. Antes de validar, el personal puede intercambiar unidades manualmente entre celdas.',
    justification: 'Un bus no puede cubrir dos salidas el mismo día, y las salidas nocturnas que llegan al día siguiente generaban dudas sobre a qué fecha pertenecen. El intercambio manual cubre los ajustes de última hora.',
    result: 'La hoja impide asignar dos frecuencias al mismo bus en un día, ubica las nocturnas por su fecha de salida y permite intercambiar unidades.',
    criteria: ['El sistema no permite asignar dos frecuencias al mismo bus el mismo día y muestra el motivo.', 'Una salida nocturna aparece en la columna de su fecha de salida.', 'Se pueden intercambiar dos unidades entre celdas antes de validar.', 'Al intercambiar se vuelve a comprobar la regla de una frecuencia por bus y día.'],
    rules: 'Máximo una frecuencia por bus y día. La fecha de referencia de una salida nocturna es la de salida.',
    source: '35:03–37:21 y 39:03–40:32'
  },
  {
    id: 'C-06', p: 'P1', itil: 'Normal', sub: 'mayor', title: 'Permisos de la hoja de ruta por rol',
    modules: ['Hojas de ruta', 'Autenticación y usuarios'], op: 'Adición',
    description: 'Dar acceso a la hoja de ruta al administrador de la cooperativa y al oficinista. El personal revisa la hoja generada, la ajusta cuando corresponda y la valida.',
    justification: 'La hoja de ruta la preparan y validan personas distintas según el rol. Sin permisos definidos cualquier usuario podría modificar una hoja ya validada.',
    result: 'Solo el administrador de la cooperativa y el oficinista acceden a la hoja de ruta, y queda registrado quién la validó.',
    criteria: ['El administrador de la cooperativa y el oficinista ven la opción de hoja de ruta; los demás roles no.', 'Ambos roles pueden revisar y ajustar la hoja antes de validarla.', 'La hoja validada registra quién la validó y cuándo.', 'Un usuario sin permiso que intenta acceder recibe un error de acceso.'],
    rules: 'Acceso a la hoja de ruta: administrador de la cooperativa y oficinista.',
    source: '35:50–37:07'
  },
  {
    id: 'C-07', p: 'P1', itil: 'Normal', sub: 'mayor', title: 'Tipos de asiento configurables por cooperativa',
    modules: ['Buses y plantillas de asientos', 'Cooperativas'], op: 'Adición',
    description: 'Permitir que cada cooperativa configure categorías de asiento, con opciones iniciales como Normal y VIP. Cada categoría tiene un color para distinguirla en las plantillas y en la venta.',
    justification: 'Las cooperativas ofrecen asientos con distinto servicio y precio. Sin categorías configurables no se puede diferenciar un asiento VIP ni mostrarlo al pasajero.',
    result: 'Cada cooperativa administra sus tipos de asiento con su color y los usa en las plantillas.',
    criteria: ['La cooperativa puede crear, editar y desactivar tipos de asiento.', 'Las categorías Normal y VIP existen al crear la cooperativa.', 'Cada tipo tiene un color que se ve en el editor de plantillas.'],
    rules: 'Los tipos de asiento son propios de cada cooperativa.',
    source: '12:23–13:14 y 16:03–16:37',
    pending: 'Confirmar si un mismo asiento puede tener varias categorías.'
  },
  {
    id: 'C-08', p: 'P1', itil: 'Normal', sub: 'mayor', title: 'Editor visual de plantillas de asientos',
    modules: ['Buses y plantillas de asientos'], op: 'Adición',
    description: 'Crear un editor visual común para diseñar plantillas de asientos y guardar varias por cooperativa. Debe representar ventana, pasillo, huecos y baño, con hasta cuatro columnas regulares, y permitir mover, quitar o renumerar asientos. También debe permitir unidades de dos pisos.',
    justification: 'Es uno de los cambios de mayor alcance según el ingeniero. Cada unidad tiene una distribución distinta y hoy no se puede representar con fidelidad, lo que afecta la venta de asientos.',
    result: 'La cooperativa diseña y guarda plantillas que reflejan la distribución real de sus buses, incluidos los de dos pisos.',
    criteria: ['El editor permite colocar asientos, pasillo, huecos y baño en una cuadrícula de hasta cuatro columnas regulares.', 'Se pueden mover, quitar y renumerar asientos.', 'Se pueden guardar varias plantillas y asignarlas a los buses.', 'Una plantilla puede tener dos pisos.'],
    rules: 'Hasta cuatro columnas regulares por fila.',
    source: '13:14–16:03',
    pending: 'Confirmar cómo representar una última fila especial y el límite de columnas.'
  },
  {
    id: 'C-09', p: 'P1', itil: 'Normal', sub: 'mayor', title: 'Editor de plantillas en el panel del administrador de la cooperativa',
    modules: ['Buses y plantillas de asientos', 'Autenticación y usuarios'], op: 'Modificación',
    description: 'Llevar el modelo visual de asientos, que hoy está en el panel del oficinista, al panel del administrador de la cooperativa para configurar las plantillas. El oficinista conserva solo los controles que necesita durante la venta.',
    justification: 'Configurar plantillas es una tarea de administración, no de venta. Mantenerla en el oficinista permite cambios de configuración sin la autorización adecuada.',
    result: 'El administrador de la cooperativa configura las plantillas y el oficinista solo usa el mapa de asientos para vender.',
    criteria: ['El editor de plantillas está en el panel del administrador de la cooperativa.', 'El oficinista ya no puede crear ni modificar plantillas.', 'El oficinista sigue viendo el mapa de asientos al vender.'],
    rules: 'Configurar plantillas corresponde al administrador de la cooperativa.',
    source: '42:23–42:41',
    pending: 'Confirmar qué controles operativos conserva el oficinista durante la venta.'
  },
  {
    id: 'C-10', p: 'P1', itil: 'Normal', sub: 'mayor', title: 'Buscador de viajes en la página de inicio',
    modules: ['Búsqueda de viajes'], op: 'Adición',
    description: 'Agregar en la página de inicio un buscador por origen, destino, fecha y número de pasajeros. Los resultados incluyen solo las salidas que tienen al menos tantos asientos disponibles como pasajeros indicados.',
    justification: 'El pasajero debe encontrar un viaje desde el inicio sin recorrer cada cooperativa. Mostrar salidas sin asientos suficientes genera ventas que no se pueden completar.',
    result: 'Desde el inicio el pasajero busca viajes y solo ve las salidas con asientos suficientes.',
    criteria: ['El inicio muestra un buscador con origen, destino, fecha y número de pasajeros.', 'Con dos salidas de cuatro y cinco asientos libres, una búsqueda de cinco pasajeros muestra solo la segunda.', 'Si no hay resultados se muestra un mensaje claro.'],
    rules: 'Una salida aparece solo si tiene al menos tantos asientos libres como pasajeros buscados.',
    source: '44:59–46:18'
  },
  {
    id: 'C-11', p: 'P1', itil: 'Normal', sub: 'mayor', title: 'Validaciones de los formularios en la interfaz y el servidor',
    modules: ['Autenticación y usuarios', 'Cooperativas', 'Buses y plantillas de asientos', 'Reservas y pasajeros'], op: 'Modificación',
    description: 'Revisar las validaciones de todos los formularios y aplicarlas tanto en la interfaz como en el servidor: formato de correo y teléfono, fechas válidas y coherentes con el flujo, identificador tributario (RUC) y campos obligatorios. Los mensajes de error se muestran junto al campo correspondiente.',
    justification: 'Hoy se pueden guardar datos inválidos, y validar solo en la interfaz no protege la información. Los mensajes junto al campo evitan que el usuario adivine qué corregir.',
    result: 'Ningún formulario acepta datos inválidos y cada error se explica junto a su campo.',
    criteria: ['Un correo o teléfono con formato inválido se rechaza en la interfaz y en el servidor.', 'No se aceptan fechas inexistentes ni fuera del orden del flujo.', 'Se valida el RUC de la cooperativa.', 'Los campos obligatorios vacíos impiden guardar.', 'El mensaje de error aparece junto al campo con el problema.'],
    rules: 'Toda validación de la interfaz se repite en el servidor.',
    source: '00:31–00:33 y notas adicionales (3)'
  },
  {
    id: 'C-12', p: 'P1', itil: 'Normal', sub: 'mayor', title: 'Alta conjunta de cooperativa y administrador en dos pasos',
    modules: ['Cooperativas', 'Autenticación y usuarios'], op: 'Modificación',
    description: 'Organizar el registro de una cooperativa en un único flujo de dos pantallas: primero los datos de la cooperativa y, al pulsar Siguiente, la cuenta del administrador con su contraseña. Ambos se guardan juntos al finalizar.',
    justification: 'Hoy la cooperativa y su administrador se crean por separado, lo que deja cooperativas sin administrador o cuentas sin cooperativa.',
    result: 'Una cooperativa siempre se crea junto con su administrador, en un solo flujo.',
    criteria: ['El formulario tiene dos pantallas: datos de la cooperativa y cuenta del administrador.', 'El botón Siguiente pasa a la segunda pantalla solo si la primera es válida.', 'Al finalizar se guardan la cooperativa y el administrador juntos.', 'Si falla el guardado no queda ninguno de los dos registrado.'],
    rules: 'Toda cooperativa tiene al menos un administrador.',
    source: '01:35 y 02:30–03:39'
  },
  {
    id: 'C-13', p: 'P2', itil: 'Normal', sub: 'mayor', title: 'Gestión completa de cooperativas (CRUD)',
    modules: ['Cooperativas'], op: 'Adición',
    description: 'Completar el alta, la consulta, la edición y la baja de cooperativas desde Administración General, con un listado de cooperativas.',
    justification: 'El administrador general no puede consultar ni mantener las cooperativas registradas. Es un requisito del alcance original.',
    result: 'Administración General lista las cooperativas y permite crearlas, consultarlas, editarlas y darlas de baja.',
    criteria: ['Administración General muestra el listado de cooperativas.', 'Se puede consultar y editar cada cooperativa.', 'La baja pide confirmación e informa qué ocurre con sus usuarios y registros.'],
    source: '04:44–05:10',
    pending: 'Confirmar qué sucede al dar de baja una cooperativa con usuarios o registros asociados.'
  },
  {
    id: 'C-14', p: 'P2', itil: 'Normal', sub: 'mayor', title: 'Perfil e identidad visual de la cooperativa',
    modules: ['Cooperativas', 'Configuración de la aplicación'], op: 'Adición',
    description: 'Permitir que el administrador de la cooperativa edite desde su panel el nombre, teléfono, dirección, descripción, logo y colores. La aplicación aplica esa identidad visual al personal de la cooperativa.',
    justification: 'Cada cooperativa necesita mantener sus datos de contacto y presentarse con su propia marca ante su personal y sus pasajeros.',
    result: 'La cooperativa mantiene su perfil y su personal ve la aplicación con su logo y colores.',
    criteria: ['El administrador de la cooperativa puede editar nombre, teléfono, dirección, descripción, logo y colores.', 'El personal de la cooperativa ve su logo y colores al iniciar sesión.', 'Los datos editados se validan antes de guardarse.'],
    source: '06:23–08:12'
  },
  {
    id: 'C-15', p: 'P2', itil: 'Normal', sub: 'mayor', title: 'Catálogos de marcas y datos de buses',
    modules: ['Buses y plantillas de asientos', 'Configuración de la aplicación'], op: 'Adición',
    description: 'Gestionar desde Administración General las marcas, las opciones de chasis y los demás datos catalogables de los buses. El formulario de buses de la cooperativa usa selectores con esos catálogos.',
    justification: 'Escribir marcas y chasis a mano produce datos inconsistentes (mismas marcas escritas de formas distintas) que impiden filtrar y reportar.',
    result: 'Los datos catalogables de los buses se eligen de listas mantenidas por Administración General.',
    criteria: ['Administración General puede crear, editar y desactivar marcas y opciones de chasis.', 'El formulario de buses usa selectores con esos catálogos.', 'Un valor desactivado no aparece para nuevos buses, pero se conserva en los existentes.'],
    source: '09:50–10:57',
    pending: 'Confirmar qué identificadores se ingresan por unidad.'
  },
  {
    id: 'C-16', p: 'P2', itil: 'Normal', sub: 'menor', title: 'Validación de la placa y los datos del bus',
    modules: ['Buses y plantillas de asientos'], op: 'Modificación',
    description: 'Validar los datos de cada bus y exigir para la placa el formato de tres letras, guion y cuatro dígitos (por ejemplo, ABC-1234).',
    justification: 'Hoy se aceptan placas con cualquier formato, lo que permite duplicados y errores de digitación.',
    result: 'Solo se guardan buses con placa en formato válido y datos completos.',
    criteria: ['La placa ABC-1234 se acepta.', 'Placas como AB-123 o ABC1234 se rechazan con un mensaje claro.', 'No se pueden registrar dos buses con la misma placa.'],
    rules: 'Formato de placa: tres letras, guion y cuatro dígitos.',
    source: '09:17–09:44',
    pending: 'Confirmar si las placas de tres dígitos se completan con un cero a la izquierda.'
  },
  {
    id: 'C-17', p: 'P2', itil: 'Normal', sub: 'mayor', title: 'Catálogo de provincias y cantones',
    modules: ['Configuración de la aplicación', 'Frecuencias y precios por tramo'], op: 'Adición',
    description: 'Cargar todas las provincias del Ecuador y sus cantones en Administración General. El origen y el destino se seleccionan con listas con búsqueda que respetan la relación provincia–cantón.',
    justification: 'Escribir origen y destino a mano produce nombres inconsistentes que impiden encontrar los viajes. El catálogo también lo usan las paradas y el buscador.',
    result: 'Origen y destino se eligen de un catálogo geográfico completo.',
    criteria: ['El catálogo contiene todas las provincias y sus cantones.', 'Al elegir una provincia, la lista de cantones muestra solo los suyos.', 'Las listas permiten buscar escribiendo.'],
    source: '20:00–21:03'
  },
  {
    id: 'C-18', p: 'P2', itil: 'Normal', sub: 'menor', title: 'Selección de paradas intermedias desde el catálogo',
    modules: ['Frecuencias y precios por tramo'], op: 'Modificación',
    description: 'Usar el catálogo geográfico para seleccionar las paradas intermedias de un itinerario mediante listas con búsqueda.',
    justification: 'Las paradas escritas a mano no coinciden con los nombres del catálogo y los tramos no se pueden buscar.',
    result: 'Las paradas de un itinerario se eligen del catálogo geográfico.',
    criteria: ['Las paradas intermedias se eligen con listas con búsqueda del catálogo.', 'Se pueden agregar, quitar y ordenar las paradas.'],
    source: '21:22–21:42',
    pending: 'Depende de C-17.'
  },
  {
    id: 'C-19', p: 'P2', itil: 'Normal', sub: 'menor', title: 'Casilla para viajes con paradas intermedias',
    modules: ['Frecuencias y precios por tramo'], op: 'Modificación',
    description: 'Añadir una casilla que muestre los campos de paradas intermedias cuando el itinerario las incluye y los oculte en los viajes directos.',
    justification: 'En los viajes directos los campos de paradas confunden y alargan el formulario.',
    result: 'El formulario del itinerario muestra las paradas solo cuando se necesitan.',
    criteria: ['Con la casilla desmarcada no se muestran los campos de paradas.', 'Al marcarla aparecen los campos de paradas intermedias.', 'Un viaje directo se guarda sin paradas.'],
    source: '23:04–23:24'
  },
  {
    id: 'C-20', p: 'P2', itil: 'Normal', sub: 'menor', title: 'Dos buses por grupo en los datos de demostración',
    modules: ['Buses y plantillas de asientos'], op: 'Adición',
    description: 'Preparar en los datos de demostración dos buses por cada grupo solicitado y una flota adicional suficiente para probar una hoja de ruta válida con cuatro o más unidades activas.',
    justification: 'El docente necesita ver los grupos con datos reales durante la revisión, y la hoja de ruta exige al menos cuatro buses activos.',
    result: 'Los datos de demostración permiten mostrar cada grupo y generar una hoja de ruta válida.',
    criteria: ['Cada grupo de la demostración tiene dos buses.', 'Existe al menos un grupo con cuatro o más buses activos para generar una hoja válida.'],
    source: '16:46–17:21',
    pending: 'Confirmar si el docente espera una regla permanente o solo datos de prueba.'
  },
  {
    id: 'C-21', p: 'P2', itil: 'Normal', sub: 'menor', title: 'Selectores con búsqueda en el buscador público',
    modules: ['Búsqueda de viajes'], op: 'Modificación',
    description: 'Usar listas desplegables con búsqueda para el origen y el destino del buscador público. Tomar ALSA como referencia de navegación y presentación del buscador y de los resultados.',
    justification: 'Escribir el origen y el destino a mano produce búsquedas sin resultados por diferencias de escritura.',
    result: 'El pasajero elige origen y destino de listas con búsqueda.',
    criteria: ['Origen y destino se eligen de listas con búsqueda basadas en el catálogo.', 'No se puede buscar con el mismo origen y destino.'],
    source: '45:52–48:11',
    pending: 'Depende de C-10 y C-17.'
  },
  {
    id: 'C-22', p: 'P2', itil: 'Normal', sub: 'menor', title: 'Asientos VIP diferenciados al vender',
    modules: ['Reservas y pasajeros', 'Buses y plantillas de asientos'], op: 'Modificación',
    description: 'Diferenciar los asientos VIP al elegir puestos durante la venta, usando los tipos de asiento y colores configurados por la cooperativa.',
    justification: 'El pasajero debe saber qué asiento compra y su categoría antes de pagar.',
    result: 'El mapa de asientos de la venta distingue las categorías con su color y leyenda.',
    criteria: ['Los asientos VIP se ven con el color de su categoría.', 'El mapa incluye una leyenda con las categorías.', 'Al seleccionar un asiento se muestra su categoría.'],
    source: '49:34–49:55',
    pending: 'Depende de C-07.'
  },
  {
    id: 'C-23', p: 'P2', itil: 'Normal', sub: 'menor', title: 'Autocompletar los datos del pasajero',
    modules: ['Reservas y pasajeros'], op: 'Adición',
    description: 'Ofrecer en cada asiento una opción para copiar los datos de la cuenta del comprador. El ingreso manual sigue disponible.',
    justification: 'Cuando el comprador viaja, volver a escribir sus datos es innecesario y genera errores.',
    result: 'El comprador puede usar sus propios datos para un asiento con un clic.',
    criteria: ['Cada asiento tiene la opción «Usar mis datos».', 'Al usarla se completan los datos del pasajero con los de la cuenta.', 'Los datos se pueden editar después y el ingreso manual sigue disponible.'],
    source: '50:04–51:16',
    pending: 'Confirmar si se aprueba también buscar al pasajero por cédula.'
  },
  {
    id: 'C-24', p: 'P2', itil: 'Normal', sub: 'menor', title: 'Verificación de la venta de boletos para la demostración',
    modules: ['Reservas y pasajeros', 'Pagos y comprobantes', 'Boletos QR e historial'], op: 'Modificación',
    description: 'Verificar el flujo de venta existente y preparar su demostración: venta de un boleto, acceso con cuenta para completar la compra, menor de edad con adulto responsable y validación del comprobante.',
    justification: 'El ingeniero indicó que la venta ya funciona en lo esencial; hay que comprobar que siga funcionando tras los demás cambios y mostrarlo en la revisión.',
    result: 'El flujo de venta está verificado y listo para mostrarse en la demostración.',
    criteria: ['Se completa la venta de un boleto de principio a fin.', 'La compra exige iniciar sesión.', 'Un menor solo viaja con un adulto responsable registrado.', 'Se valida el comprobante de pago.'],
    source: '43:14–44:29 y 54:07–55:23'
  },
  {
    id: 'C-25', p: 'P3', itil: 'Normal', sub: 'menor', title: 'Organización del contenido, la interfaz y la experiencia de usuario',
    modules: ['Configuración de la aplicación'], op: 'Modificación',
    description: 'Revisar la navegación y la jerarquía del contenido en toda la aplicación. Organizar menús y acciones por rol, simplificar pantallas y hacer que los formularios y flujos frecuentes sean fáciles de encontrar. Incluye la organización del panel de Administración General.',
    justification: 'Con las nuevas funciones los menús crecen; sin una organización por rol los usuarios no encuentran las tareas frecuentes.',
    result: 'Cada rol ve un menú ordenado con sus tareas frecuentes a mano.',
    criteria: ['Cada rol ve solo las opciones que le corresponden.', 'Las tareas frecuentes de cada rol están a un clic desde su panel.', 'El panel de Administración General agrupa sus opciones por tema.'],
    source: '02:30–03:55 y notas adicionales (1)'
  },
  {
    id: 'C-26', p: 'P3', itil: 'Normal', sub: 'menor', title: 'Listado y filtros de la flota',
    modules: ['Buses y plantillas de asientos'], op: 'Modificación',
    description: 'Mostrar claramente el listado de buses en Flota y añadir un filtro por grupo o tipo, como Interprovincial, con una opción para ver todos.',
    justification: 'Con muchas unidades es difícil encontrar un bus sin filtrar por grupo.',
    result: 'La flota se puede filtrar por grupo o tipo.',
    criteria: ['Flota muestra el listado de buses.', 'Se puede filtrar por grupo o tipo.', 'La opción «Todos» quita el filtro.'],
    source: '18:38–19:44'
  },
  {
    id: 'C-27', p: 'P3', itil: 'Normal', sub: 'menor', title: 'Identidad de la cooperativa en los resultados de búsqueda',
    modules: ['Búsqueda de viajes'], op: 'Modificación',
    description: 'Mostrar en cada opción de viaje el nombre de la cooperativa y la foto del bus o el logo de la cooperativa.',
    justification: 'El pasajero elige también por la cooperativa; sin su nombre y logo los resultados se ven iguales.',
    result: 'Cada resultado identifica la cooperativa que ofrece el viaje.',
    criteria: ['Cada resultado muestra el nombre de la cooperativa.', 'Se muestra la foto del bus o, si no hay, el logo.'],
    source: '48:00–48:31'
  },
  {
    id: 'C-28', p: 'P3', itil: 'Normal', sub: 'menor', title: 'Jerarquía visual de los resultados de búsqueda',
    modules: ['Búsqueda de viajes'], op: 'Modificación',
    description: 'Destacar en cada resultado la hora de salida y llegada, el origen, el destino y el precio. Mostrar la duración como dato complementario cuando esté disponible.',
    justification: 'Son los datos con los que el pasajero decide; hoy compiten visualmente con información secundaria.',
    result: 'Los resultados resaltan horarios, trayecto y precio.',
    criteria: ['Horas, origen, destino y precio son lo más visible del resultado.', 'La duración aparece cuando se conoce.'],
    source: '48:31–48:57 y notas'
  },
  {
    id: 'C-29', p: 'P3', itil: 'Normal', sub: 'menor', title: 'Detalle desplegable del bus en los resultados',
    modules: ['Búsqueda de viajes'], op: 'Adición',
    description: 'Agregar un botón «Mostrar más» en cada resultado para consultar el número de unidad y los demás datos disponibles del bus.',
    justification: 'Algunos pasajeros quieren conocer la unidad antes de comprar sin recargar la lista de resultados.',
    result: 'Cada resultado permite desplegar los datos del bus.',
    criteria: ['Cada resultado tiene «Mostrar más».', 'Al desplegarlo se ven el número de unidad y los demás datos del bus.', 'Se puede volver a contraer.'],
    source: '48:57–49:26'
  },
  {
    id: 'C-30', p: 'P2', itil: 'Normal', sub: 'mayor', title: 'Módulo y usuario chofer',
    modules: ['Autenticación y usuarios', 'Hojas de ruta', 'Boletos QR e historial', 'Reservas y pasajeros'], op: 'Adición',
    description: 'Habilitar el rol chofer con un panel que muestre sus viajes y hojas de ruta asignados. El chofer puede iniciar y finalizar el viaje, consultar y validar boletos por QR, vender a bordo y generar un reporte del viaje. La hoja de pasajeros registra quién abordó y quién no.',
    justification: 'Las notas adicionales confirman que este módulo debe implementarse. Hoy no hay forma de controlar el abordaje ni las ventas a bordo.',
    result: 'El chofer gestiona sus viajes desde su panel y queda registrado el abordaje de cada pasajero.',
    criteria: ['Existe el rol chofer y ve solo sus viajes y hojas de ruta asignados.', 'Puede iniciar y finalizar un viaje.', 'Puede validar un boleto escaneando su QR; un boleto ya usado se rechaza.', 'Puede vender un boleto a bordo si hay asientos libres.', 'La hoja de pasajeros marca quién abordó y quién no.', 'Al finalizar puede generar el reporte del viaje.'],
    rules: 'Un boleto se valida una sola vez. Las ventas a bordo respetan la disponibilidad de asientos.',
    source: '57:31–58:26 y notas adicionales (4)',
    dev: 'Edwin',
    pending: 'Confirmar la fecha de entrega, los permisos del rol y en qué momento se registra que un pasajero no abordó.'
  },
  {
    id: 'C-31', p: 'P2', itil: 'Normal', sub: 'mayor', title: 'Publicidad pagada de rutas destacadas',
    modules: ['Cooperativas', 'Búsqueda de viajes', 'Pagos y comprobantes'], op: 'Adición',
    description: 'Permitir que una cooperativa contrate publicidad al propietario de la aplicación para destacar rutas ante el pasajero. El administrador general controla el cupo mensual de anuncios de cada cooperativa; el sistema verifica ese cupo y muestra las rutas patrocinadas identificadas como tales. Ejemplo: si la cooperativa Baños contrata tres anuncios, puede destacar hasta tres rutas ese mes.',
    justification: 'Es una fuente de ingresos para el propietario de la aplicación y una forma de que las cooperativas promocionen sus rutas.',
    result: 'Las cooperativas destacan rutas dentro de su cupo mensual y el pasajero las ve marcadas como patrocinadas.',
    criteria: ['El administrador general asigna el cupo mensual de anuncios a cada cooperativa.', 'Una cooperativa no puede destacar más rutas que su cupo del mes.', 'Las rutas destacadas aparecen en la búsqueda identificadas como patrocinadas.', 'Al terminar el mes el cupo se renueva según lo contratado.'],
    rules: 'Las rutas destacadas no pueden superar el cupo mensual autorizado.',
    source: 'Notas adicionales (5)',
    pending: 'Confirmar si el pago se registra manualmente o se procesa en la aplicación, cómo se consume el cupo, cuándo vence un anuncio y dónde se muestran las rutas destacadas.'
  },
  {
    id: 'C-32', p: 'P3', itil: 'Normal', sub: 'menor', title: 'Redacción y ortografía de la aplicación',
    modules: ['Configuración de la aplicación'], op: 'Modificación',
    description: 'Corregir los errores ortográficos y mejorar la redacción de etiquetas, botones, instrucciones, mensajes de validación y avisos. Unificar términos como boleto, frecuencia y hoja de ruta.',
    justification: 'Los errores de redacción y los términos distintos para lo mismo confunden al usuario y restan seriedad a la aplicación.',
    result: 'Los textos visibles están bien escritos y usan una terminología única.',
    criteria: ['No hay errores ortográficos en las pantallas revisadas.', 'Se usa un solo término para boleto, frecuencia y hoja de ruta en toda la aplicación.', 'Los mensajes de validación explican qué corregir.'],
    source: 'Notas adicionales (2)'
  },
  {
    id: 'W-01', p: 'P2', itil: 'Normal', sub: 'mayor', title: 'Agregar el boleto a Google Wallet',
    modules: ['Boletos QR e historial'], op: 'Adición',
    description: 'Permitir que el cliente agregue cada boleto pagado a Google Wallet desde «Mis boletos» y presente al abordar el mismo QR del boleto. El servidor comprueba que el usuario es dueño de la reserva, arma el pase de transporte (transitObject) y lo firma (JWT RS256); la función se configura por variables de entorno y, sin configuración, el botón no aparece. Pendiente: configurar el emisor y la clase del pase en Google, probar en Android, decidir si se incluye el nombre del pasajero y usar el logo y el botón oficiales.',
    justification: 'El pasajero lleva su boleto en el teléfono sin depender de la aplicación ni de una captura de pantalla. El aplazamiento de Wallet (RN-55) terminaba con la primera entrega del 4 de noviembre de 2026; la spec BOLETOS-03 ya está aprobada y tiene una implementación local sin publicar.',
    result: 'Cada boleto pagado puede guardarse en Google Wallet con su QR válido para el abordaje.',
    criteria: ['Con Google Wallet configurado, cada boleto pagado de «Mis boletos» muestra el botón «Agregar a Google Wallet».', 'Sin configuración el botón no aparece y no se muestra una integración ficticia.', 'Solo el cliente dueño de la reserva puede generar el pase; otro usuario recibe un error de acceso.', 'El pase guardado muestra el mismo QR del boleto, y ese QR se valida al abordar.', 'La cédula del pasajero nunca se envía a Google.', 'El pase se guarda correctamente en un teléfono Android con la cuenta de emisor real.'],
    rules: 'RN-54: solo se emite pase de un boleto de una compra aprobada. RN-55: Wallet después de la primera entrega; solo Google Wallet.',
    source: 'spec BOLETOS-03 de BusesUTA',
    dev: 'Edwin',
    pending: 'Obtener la cuenta de emisor y la clase del pase en Google, y decidir si el pase incluye el nombre del pasajero. Apple Wallet queda fuera del alcance.'
  },
  // Casos adicionales por tipo para la práctica (56:38–56:49).
  {
    id: 'A-01', p: 'P3', itil: 'Estándar', title: 'Actualizar el logo de una cooperativa',
    modules: ['Cooperativas'], op: 'Modificación',
    description: 'Reemplazar el logo existente de una cooperativa siguiendo el procedimiento documentado de carga de imágenes, con verificación visual y posibilidad de restituir el archivo anterior.',
    justification: 'Es un cambio rutinario y de bajo impacto que se repite cada vez que una cooperativa renueva su imagen.',
    result: 'El nuevo logo se ve en la aplicación y el anterior queda disponible para restituirlo.',
    criteria: ['El nuevo logo se muestra en el panel y en los resultados de búsqueda.', 'El logo anterior se puede restituir.'],
    source: 'Caso adicional para la práctica',
    pending: 'Se trata como estándar una vez aprobado y documentado el procedimiento; la primera ejecución requiere autorización.'
  },
  {
    id: 'A-02', p: 'P3', itil: 'Estándar', title: 'Cargar datos de prueba en el entorno de demostración',
    modules: ['Configuración de la aplicación'], op: 'Adición',
    description: 'Cargar datos de prueba en el entorno de demostración ejecutando el script conocido y su validación.',
    justification: 'Es una tarea repetitiva necesaria antes de cada demostración y no afecta a producción.',
    result: 'El entorno de demostración queda con los datos de prueba esperados.',
    criteria: ['El script se ejecuta solo en el entorno de demostración.', 'La validación posterior confirma que los datos cargados son los esperados.'],
    env: 'Pruebas',
    source: 'Caso adicional para la práctica · 59:48–01:01:09',
    pending: 'Aplica como estándar después de preautorizar el script y su validación.'
  },
  {
    id: 'A-03', p: 'P2', itil: 'Normal', sub: 'menor', title: 'Exportar el listado de cooperativas a CSV',
    modules: ['Cooperativas'], op: 'Adición',
    description: 'Permitir exportar el listado de cooperativas a un archivo CSV desde Administración General, definiendo los campos incluidos y quién puede exportar.',
    justification: 'El administrador general necesita compartir y analizar el listado fuera de la aplicación.',
    result: 'Administración General descarga el listado de cooperativas en CSV.',
    criteria: ['Hay un botón para exportar el listado a CSV.', 'El archivo incluye los campos definidos y se abre correctamente en una hoja de cálculo.', 'Solo el administrador general puede exportar.'],
    source: 'Caso adicional para la práctica'
  },
  {
    id: 'A-04', p: 'P2', itil: 'Normal', sub: 'mayor', title: 'Historial de versiones de la hoja de ruta',
    modules: ['Hojas de ruta'], op: 'Adición',
    description: 'Guardar un historial de versiones de cada hoja de ruta con la fecha, el autor y las asignaciones de cada versión.',
    justification: 'Las hojas se ajustan varias veces; sin historial no se sabe quién cambió una asignación ni cómo estaba antes.',
    result: 'Cada hoja de ruta conserva sus versiones anteriores y se pueden consultar.',
    criteria: ['Cada vez que se guarda una hoja se crea una versión con fecha y autor.', 'Se pueden consultar las asignaciones de cualquier versión anterior.', 'Solo los roles con acceso a la hoja ven su historial.'],
    source: 'Caso adicional para la práctica',
    pending: 'Evaluar el impacto en la persistencia y en los permisos.'
  },
  {
    // Ampliada el 01/12/2026: deja de ser un simulacro de emergencia. Es un cambio normal que se despliega y
    // verifica en el entorno de pruebas, con Reservas y pasajeros en el alcance y la flota solo consultada.
    id: 'A-05', p: 'P1', itil: 'Normal', sub: 'mayor', title: 'Sustituir un bus averiado en la hoja de ruta vigente',
    modules: ['Hojas de ruta', 'Reservas y pasajeros'], op: 'Modificación', env: 'Pruebas', dev: 'Edwin',
    consult: ['Buses y plantillas de asientos'],
    description: 'Permitir sustituir un bus averiado en una hoja de ruta vigente conservando las compras, los boletos y los montos ya registrados. El bus de reemplazo debe ser de la misma cooperativa, estar disponible ese día, tener capacidad igual o mayor y asientos compatibles del mismo tipo para cada asiento comprometido; si no los tiene, la sustitución se bloquea. Se amplía el contrato público de Reservas para consultar los asientos comprometidos (RESERVED o SOLD, incluidos los comprobantes en revisión) por asiento y tramo y para trasladarlos al bus nuevo. La flota solo se consulta.',
    justification: 'Hoy la hoja vigente no permite reemplazar un bus averiado y las salidas próximas quedan sin unidad, con pasajeros que ya compraron. Cambiar el bus sin trasladar las reservas dejaría boletos apuntando a asientos que no existen o duplicados.',
    result: 'El personal sustituye el bus averiado por uno compatible; cada pasajero conserva su compra, su boleto, su monto y un asiento equivalente en el bus nuevo, y la sustitución queda registrada.',
    criteria: [
      'Solo se ofrecen como reemplazo buses de la misma cooperativa, activos y disponibles en la fecha de la salida.',
      'El bus de reemplazo debe tener capacidad igual o mayor que los asientos comprometidos de la salida.',
      'Cada asiento comprometido (RESERVED o SOLD, incluidos los comprobantes en revisión) se asigna a un asiento compatible del mismo tipo en el bus nuevo, por asiento y tramo; si no existe correspondencia completa, la sustitución se bloquea y se informa el motivo.',
      'Las compras, los boletos y los montos se conservan; ningún pasajero pierde su reserva ni se cobra de nuevo.',
      'Al confirmar se vuelve a validar todo; si algo cambió, no se aplica nada: no quedan asientos duplicados ni cambios parciales.',
      'La sustitución registra autor, motivo, bus anterior, bus nuevo y la correspondencia de asientos.',
      'Buses y plantillas de asientos solo se consulta: la sustitución no modifica buses ni plantillas.'
    ],
    rules: 'Misma cooperativa; bus disponible; capacidad igual o mayor; asiento compatible del mismo tipo para cada asiento comprometido o bloqueo; sin cambios parciales.',
    source: 'Caso adicional para la práctica · inspirado en 57:06 · ampliado el 01/12/2026',
    conditions: [
      { text: 'Desplegar y verificar solo en el entorno de pruebas, con datos de prueba aislados y respaldo previo; no es un simulacro ni se toca producción.', verification: 'Las evidencias de las pruebas en el entorno de pruebas quedan adjuntas al CRF, con el respaldo previo identificado.' },
      { text: 'El contrato público de Reservas se amplía solo con lo especificado (consulta de asientos comprometidos y traslado al bus nuevo), sin cambiar las operaciones existentes.', verification: 'El revisor compara el diff con la spec y confirma que las operaciones existentes de Reservas no cambian.' },
      { text: 'Buses y plantillas de asientos solo se consulta; no se modifican sus datos ni su código.', verification: 'El PR no modifica archivos del módulo de flota y los buses y plantillas quedan iguales tras la sustitución.' }
    ]
  },
  {
    id: 'A-06', p: 'P1', itil: 'Emergencia', title: 'Restablecer el buscador de viajes que bloquea la venta en línea',
    modules: ['Búsqueda de viajes'], op: 'Modificación', env: 'Producción',
    description: 'En operación, el buscador deja de mostrar viajes disponibles y bloquea la venta en línea. Restablecer la búsqueda o revertir el cambio que la causó.',
    justification: 'Sin buscador no hay venta en línea: el impacto es alto y afecta a todas las cooperativas.',
    result: 'El buscador vuelve a mostrar los viajes disponibles y la venta en línea se reanuda.',
    criteria: ['Una búsqueda con viajes disponibles vuelve a mostrar resultados.', 'Se puede completar una compra en línea.', 'Si se revirtió un cambio, queda identificado y registrado.'],
    source: 'Caso adicional para la práctica · inspirado en 56:48–57:06',
    pending: 'Se activa como emergencia solo si se verifica el incidente descrito.'
  }
];

// Convierte cada cambio en el cuerpo que espera POST /api/requests para un CRF técnico.
function toRequest(c) {
  const tipo = c.itil === 'Normal' ? `Normal ${c.sub}` : c.itil === 'Emergencia' ? 'De emergencia' : c.itil;
  const obs = [`Referencia ${c.id} · Prioridad ${c.p} (${P[c.p]}) · Tipo propuesto: ${tipo}.`, c.id.startsWith('W-') ? `Fuente: ${c.source}.` : `Fuente: ${REVISION}, ${c.source}.`];
  if (c.dev) obs.push(`Desarrollador propuesto para la asignación: ${c.dev}.`);
  if (c.pending) obs.push(`Pendiente: ${c.pending}`);
  return {
    requesterType: 'experto',
    title: `${c.id} · ${c.title}`,
    modules: c.modules,
    description: c.description,
    justification: c.justification,
    result: c.result,
    observations: obs.join('\n'),
    modificationType: c.op,
    environment: c.env || 'Desarrollo',
    proposedItilType: c.itil,
    proposedPriority: P[c.p],
    businessRulesAffected: Boolean(c.rules),
    businessRules: c.rules || '',
    acceptanceCriteria: c.criteria,
    ...specOf(c.id)
  };
}

// Quién presenta cada solicitud con su cuenta de desarrollador, repartidas por área.
// Es el solicitante, no el desarrollador asignado: la asignación la decide el CCC al aprobar.
const SOLICITANTES = {
  // C-01 queda con Edwin porque el CCC ya la recibió con su cuenta.
  Edwin: ['C-01', 'C-30', 'W-01', 'C-22', 'C-23', 'C-24', 'C-11', 'C-12', 'C-25', 'C-32'],   // chofer, Wallet, reservas y boletos, transversales
  Leslie: ['C-02', 'C-03', 'C-04', 'C-05', 'C-06', 'C-17', 'C-18', 'C-19', 'A-04', 'A-05'],  // hojas de ruta y frecuencias
  Pablo: ['C-07', 'C-08', 'C-09', 'C-15', 'C-16', 'C-20', 'C-26', 'A-02'],           // buses y plantillas de asientos
  Shirley: ['C-10', 'C-13', 'C-14', 'C-21', 'C-27', 'C-28', 'C-29', 'C-31', 'A-01', 'A-03', 'A-06'] // cooperativas y búsqueda
};
for (const [name, ids] of Object.entries(SOLICITANTES)) for (const id of ids) {
  const c = CAMBIOS.find(x => x.id === id);
  if (!c || c.by) throw new Error(`Reparto de solicitantes inválido: ${id}`);
  c.by = name;
}
const sinSolicitante = CAMBIOS.filter(c => !c.by).map(c => c.id);
if (sinSolicitante.length) throw new Error(`Sin solicitante: ${sinSolicitante.join(', ')}`);

module.exports = { CAMBIOS, toRequest, SOLICITANTES };
