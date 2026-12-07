export interface ManualTableData {
  caption?: string;
  headers: string[];
  rows: string[][];
}

export interface ManualStepItem {
  step: string;
  title: string;
  detail: string;
}

export interface ManualSubSection {
  id: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
  steps?: ManualStepItem[];
  table?: ManualTableData;
  note?: {
    title: string;
    body: string;
  };
}

export interface ManualChapter {
  id: string;
  number: string;
  shortTitle: string;
  title: string;
  subtitle: string;
  summary: string;
  subsections: ManualSubSection[];
}

export interface ManualFaqItem {
  question: string;
  answer: string;
  category: string;
}

export const MANUAL_META = {
  brand: 'Aroma Flower',
  tagline: 'Invernadero Florícola',
  documentTitle: 'Manual del Usuario y Guía Técnica',
  edition: 'Edición 2026',
  version: 'Versión 2.6',
  scope: 'Unidades Santa Cruz · Saúl · Tlapizaco',
  modulesCount: 16,
  rolesCount: 4,
  varietiesCount: 23,
  cloudTablesCount: 29,
};

export const MANUAL_CHAPTERS: ManualChapter[] = [
  {
    id: 'introduccion',
    number: '01',
    shortTitle: 'Introducción',
    title: 'Presentación e Introducción',
    subtitle: 'Propósito operativo, alcance y beneficios del sistema Aroma Flower',
    summary:
      'Conozca los objetivos del sistema integral Aroma Flower, su estructura modular y cómo centraliza la operación diaria desde el invernadero hasta el cobro en punto de venta.',
    subsections: [
      {
        id: 'proposito',
        title: '1.1 Propósito del sistema',
        paragraphs: [
          'Aroma Flower es una plataforma integral diseñada específicamente para la administración, control agronómico, cosecha, comercialización y gestión financiera de invernaderos florícolas. Unifica en una sola herramienta las actividades de campo, almacén, punto de venta, nómina y administración general.',
          'El sistema cubre de manera nativa la operación de las unidades productivas Santa Cruz (Módulos 1 y 2), Saúl (Módulos 1 y 2) y Tlapizaco (Módulos 1, 2 y 3), así como la distribución comercial hacia mercados y puntos de venta como la Central de Abastos y rutas regionales.',
        ],
        bullets: [
          'Centralización de 16 módulos operativos y administrativos en una interfaz unificada.',
          'Trazabilidad completa desde el corte de rosa por variedad y calibre (LAR, MED, CHI) hasta la venta, cobranza y cálculo de utilidad.',
          'Control agronómico diario: bitácora de labores, aplicaciones foliares generales y por parchoneo, riego y monitoreo fitosanitario sobre croquis interactivo.',
          'Operación continua incluso en invernaderos con señal intermitente mediante almacenamiento local y sincronización en la nube.',
        ],
      },
      {
        id: 'navegacion',
        title: '1.2 Estructura de la interfaz y navegación',
        paragraphs: [
          'La interfaz mantiene una arquitectura limpia y sin accesos duplicados, de modo que cada área tiene un único punto de entrada claro y predecible:',
        ],
        table: {
          caption: 'Elementos principales de navegación según el dispositivo',
          headers: ['Elemento', 'Ubicación', 'Función principal'],
          rows: [
            [
              'Barra superior',
              'Parte superior en todos los dispositivos',
              'Identidad Aroma Flower, cambio rápido de rol (solo Admin), indicador de estado de conexión, panel Datos & DB, botón Instalar App, acceso a Mi Perfil y cierre de sesión.',
            ],
            [
              'Menú lateral izquierdo',
              'Computadora de escritorio y pantallas anchas',
              'Acceso directo a los módulos autorizados para el rol activo. Puede colapsarse para ampliar el espacio de trabajo.',
            ],
            [
              'Menú deslizable (☰)',
              'Teléfonos móviles y tablets',
              'Concentra todos los módulos disponibles del rol y, para administradores, el cambio entre Admin, Ventas y Bitácora.',
            ],
            [
              'Barra táctil inferior',
              'Teléfonos móviles y tablets',
              'Atajos de un toque a los módulos operativos de mayor frecuencia (POS, Producción, Bitácora, Ventas y Nómina).',
            ],
          ],
        },
      },
    ],
  },
  {
    id: 'caracteristicas',
    number: '02',
    shortTitle: 'Características Generales',
    title: 'Características Generales del Programa',
    subtitle: 'Capacidades clave, experiencia multiplataforma y productividad diaria',
    summary:
      'Resumen de las capacidades transversales del sistema: diseño responsivo, instalación como aplicación (PWA), operación sin conexión y exportación profesional.',
    subsections: [
      {
        id: 'capacidades-clave',
        title: '2.1 Capacidades principales',
        paragraphs: [
          'Aroma Flower ha sido construido para adaptarse al ritmo real del invernadero y de los puntos de venta, reduciendo tiempos de captura y eliminando hojas de cálculo dispersas.',
        ],
        table: {
          caption: 'Resumen de características funcionales del sistema',
          headers: ['Capacidad', 'Descripción operativa'],
          rows: [
            [
              'Diseño 100% responsivo',
              'Se adapta automáticamente a computadoras de escritorio, tablets en campo y teléfonos celulares, con controles táctiles amplios.',
            ],
            [
              'Aplicación instalable (PWA)',
              'Puede instalarse directamente en Android, iOS, Windows y macOS como una aplicación nativa con icono propio y apertura a pantalla completa.',
            ],
            [
              'Modo Híbrido (Online / Offline)',
              'Los registros se guardan primero en el dispositivo y se sincronizan en la nube al contar con conexión, evitando pérdida de trabajo en campo.',
            ],
            [
              'Control de acceso por roles (RBAC)',
              'Permite crear cuentas con acceso total (Admin), perfiles operativos (Ventas, Bitácora, Solo POS) o combinaciones personalizadas por módulo.',
            ],
            [
              'Exportación Excel y PDF',
              'Genera libros Excel (.xlsx), reportes ejecutivos en PDF, listas de precios importables/exportables y tickets térmicos de 80 mm en el POS.',
            ],
            [
              'Catálogo estandarizado de 23 variedades',
              'Incluye las 23 variedades comerciales de rosa con precios diferenciados por calibre (Largo, Mediano y Chico) y fotografía individual.',
            ],
          ],
        },
      },
      {
        id: 'mapa-modulos',
        title: '2.2 Directorio de los 16 módulos activos',
        paragraphs: [
          'El sistema organiza sus funciones en dos grandes grupos: Operación (campo y ventas) y Administración (finanzas, personal y catálogos).',
        ],
        table: {
          caption: 'Catálogo oficial de módulos del sistema Aroma Flower',
          headers: ['Módulo', 'Grupo', 'Alcance principal'],
          rows: [
            ['POS (Punto de Venta)', 'Operación', 'Venta ágil a pantalla completa con fotos, calculadora permanente, billetes rápidos, corte de caja y ticket térmico 80 mm.'],
            ['Ventas, Remisiones y Cobranza', 'Operación', 'Puntos de venta, directorio de clientes, cargas de camioneta con gastos de viaje, remisiones y registro de abonos.'],
            ['Producción e Inventario', 'Operación', 'Captura diaria de corte/empaque por variedad y calibre (LAR, MED, CHI) y consulta de inventario disponible.'],
            ['Bitácora', 'Operación', 'Labores culturales diarias, aplicaciones foliares, riego/fertirrigación, croquis interactivo de monitoreo y Control de Producción en sacos por módulo y variedad.'],
            ['Aplicaciones Foliares', 'Operación', 'Registro de aplicaciones generales por unidad (1000L / 400L) y parchoneos localizados con cálculo automático de dosis y costo.'],
            ['Panel Admin y Usuarios', 'Administración', 'Indicadores generales, creación y edición de usuarios, contraseñas y asignación granular de módulos permitidos.'],
            ['Insumos y Aplicaciones', 'Administración', 'Almacén separado por área (Invernadero, Empaque, Comida, Otros), ficha técnica "¿Para qué sirve?", compras y descuento automático.'],
            ['Despensa y Comedor', 'Administración', 'Planeador semanal automático por número de trabajadores basado en el menú rotativo de 4 semanas, descuento de existencia en cocina, exportación WhatsApp/Excel/PDF y sincronización automática con compras y costos.'],
            ['Lista de Precios (Insumos)', 'Administración', 'Importación/exportación Excel y CSV de cotizaciones de proveedores, comparador de mejor precio y control de ingredientes activos.'],
            ['Control de Costos y Utilidad', 'Administración', 'Consolidado financiero de ingresos, egresos por categoría, Costo de Producción por Tallo (base 24 tallos/paquete y promedio general histórico), presupuesto mensual editable (con Herramienta anual ÷ 12) y utilidad neta.'],
            ['Nómina y Pagos', 'Administración', 'Cálculo semanal automático (base 6 días, bono asistencia/puntualidad, fumigadas, cargadas, horas extra, destajos y préstamos).'],
            ['Préstamos, Desc. y Comis.', 'Administración', 'Control de préstamos a empleados, abonos, descuentos por falta, comisiones y bonos sincronizados con la nómina.'],
            ['Proveedores y Ctas. x Pagar', 'Administración', 'Directorio de proveedores, registro de compras a crédito, abonos parciales y seguimiento de saldos pendientes.'],
            ['Empleados', 'Administración', 'Expediente completo del personal, cuadrilla asignada, salario semanal, fecha de ingreso/baja y estado activo.'],
            ['Catálogo de Productos', 'Administración', 'Alta, edición, precios por calibre (LAR/MED/CHI), fotografías y orden de las variedades de flor.'],
            ['Resumen Diario (Histórico)', 'Administración', 'Consulta histórica de ventas diarias por fecha, canal y variedad para auditoría comercial.'],
          ],
        },
      },
    ],
  },
  {
    id: 'roles-seguridad',
    number: '03',
    shortTitle: 'Acceso y Roles',
    title: 'Acceso al Sistema, Roles y Seguridad',
    subtitle: 'Inicio de sesión, administración de cuentas y perfiles operativos',
    summary:
      'Aprenda a iniciar sesión, configurar cuentas de usuario con permisos exactos y gestionar el perfil personal de cada integrante del equipo.',
    subsections: [
      {
        id: 'inicio-sesion',
        title: '3.1 Inicio de sesión y perfil de usuario',
        paragraphs: [
          'Al abrir Aroma Flower se muestra la pantalla de acceso institucional. Cada integrante debe ingresar su nombre de usuario y contraseña asignados por el Administrador.',
          'Una vez autenticado, cada usuario puede acceder a "Mi Perfil" desde el botón con su nombre en la barra superior o desde el menú lateral para actualizar su fotografía, teléfono, correo electrónico y contraseña personal.',
        ],
        steps: [
          {
            step: 'Paso 1',
            title: 'Ingrese sus credenciales',
            detail: 'Escriba su usuario y contraseña respetando mayúsculas y minúsculas, luego presione "Iniciar Sesión".',
          },
          {
            step: 'Paso 2',
            title: 'Selección automática de entorno',
            detail: 'Si su cuenta es de tipo Ventas o Bitácora, entrará directamente a su módulo asignado. Si cuenta con acceso Admin total, podrá elegir el rol de trabajo desde el selector inicial o desde la barra superior.',
          },
          {
            step: 'Paso 3',
            title: 'Cierre de sesión seguro',
            detail: 'Al finalizar su turno en equipos compartidos (como tablets de campo o cajas POS), utilice siempre el botón "Salir" o "Cerrar Sesión".',
          },
        ],
      },
      {
        id: 'matriz-roles',
        title: '3.2 Matriz de roles y permisos granulares',
        paragraphs: [
          'El administrador controla exactamente qué módulos puede visualizar y operar cada usuario desde "Panel Admin & Usuarios". Además de los tres perfiles preconfigurados, es posible activar o desactivar módulos individuales.',
        ],
        table: {
          caption: 'Alcance predeterminado por rol operativo',
          headers: ['Rol / Perfil', 'Módulos habilitados', 'Uso recomendado'],
          rows: [
            [
              'Admin (Acceso Total)',
              'Los 15 módulos + Datos & DB + Cambio instantáneo entre vistas Admin, Ventas, POS y Bitácora',
              'Dirección general, propietarios y administradores principales.',
            ],
            [
              'Rol Ventas',
              'Ventas/Remisiones/Cobranza, Resumen Diario Histórico, Producción e Inventario y Mi Perfil',
              'Encargados de rutas, cargas de camioneta, remisiones de mayoreo y cobranza.',
            ],
            [
              'Rol POS (Independiente)',
              'Exclusivamente POS (Punto de Venta) a pantalla completa como programa independiente vinculado en tiempo real al sistema general',
              'Cajeros y encargados de mostrador que cobran y emiten tickets de 80 mm sin navegar otros módulos.',
            ],
            [
              'Rol Bitácora',
              'Bitácora (Labores, Riego y Croquis de Monitoreo), Aplicaciones Foliares y Mi Perfil',
              'Ingenieros agrónomos, supervisores de invernadero y aplicadores en campo.',
            ],
            [
              'Acceso Personalizado',
              'Combinación libre seleccionada por el Administrador mediante casillas',
              'Auxiliares administrativos, encargados de almacén o nómina.',
            ],
          ],
        },
        note: {
          title: 'Recomendación de seguridad',
          body: 'Asigne una cuenta individual a cada colaborador en lugar de compartir la contraseña de Administrador. Así cada registro de producción, venta, aplicación o bitácora conservará el nombre exacto del responsable.',
        },
      },
    ],
  },
  {
    id: 'pos',
    number: '04',
    shortTitle: 'Punto de Venta (POS)',
    title: 'Módulo POS — Punto de Venta a Pantalla Completa',
    subtitle: 'Operación rápida de mostrador con catálogo fotográfico y calculadora permanente',
    summary:
      'Guía paso a paso para cobrar con agilidad en computadora, tablet o celular, organizar el catálogo visual, imprimir tickets de 80 mm y realizar el corte de caja.',
    subsections: [
      {
        id: 'pos-flujo',
        title: '4.1 Cómo realizar una venta en el POS',
        paragraphs: [
          'El módulo POS ocupa el 100% de la pantalla para maximizar la velocidad de cobro. En escritorio y tablet divide el área en dos zonas simultáneas: a la izquierda el catálogo visual de rosas con fotografía y precio por calibre, y a la derecha el Ticket de Venta con la calculadora permanente.',
        ],
        steps: [
          {
            step: 'Paso 1',
            title: 'Seleccione punto de venta y calibre',
            detail: 'En la barra superior elija el punto de venta activo (ej. Central de Abastos CDMX) y toque el calibre deseado: Largo (LAR), Mediano (MED) o Chico (CHI). También puede filtrar por color o buscar por nombre.',
          },
          {
            step: 'Paso 2',
            title: 'Agregue variedades al ticket',
            detail: 'Toque cualquier fotografía para sumar 1 paquete de inmediato. Use el botón "+Opciones" sobre la tarjeta para capturar una cantidad exacta, cambiar calibre o ajustar un precio especial para esa venta.',
          },
          {
            step: 'Paso 3',
            title: 'Elija cliente y método de pago',
            detail: 'Puede vender a "Público General" o elegir un cliente registrado (indispensable para ventas a Crédito). Seleccione Efectivo, Tarjeta / SPEI o Crédito.',
          },
          {
            step: 'Paso 4',
            title: 'Capture el pago en la calculadora y cobre',
            detail: 'Use los botones de billetes rápidos ($50, $100, $200, $500, $1000, Exacto) o el teclado numérico para ingresar el efectivo recibido. El sistema calcula el cambio al instante. Presione "COBRAR / GENERAR TICKET".',
          },
        ],
      },
      {
        id: 'pos-extras',
        title: '4.2 Organización visual, edición rápida, ticket 80 mm y corte de caja',
        paragraphs: [
          'El POS incorpora herramientas diseñadas para el día a día de mostrador:',
        ],
        bullets: [
          'Reordenamiento por arrastre: Arrastre cualquier tarjeta de variedad con el ratón o con el dedo para colocar las rosas más vendidas al principio de la pantalla.',
          'Botón "Editar Fotos / Precios": Permite actualizar la fotografía y los precios de Largo, Mediano y Chico de cada variedad sin salir del punto de venta.',
          'Impresión térmica de 80 mm: Al confirmar el cobro se genera el comprobante con logotipo, folio, fecha, desglose de paquetes, total, efectivo recibido y cambio, listo para impresora térmica.',
          'Corte de Caja: Desde el botón superior "Corte de Caja" consulte las ventas del turno desglosadas por método de pago (Efectivo, Tarjeta/SPEI y Crédito), total de paquetes vendidos y detalle de cada ticket.',
          'Versión móvil optimizada: En teléfonos celulares el POS muestra pestañas superiores ("Productos" y "Calculadora") y una barra inferior fija con el total y acceso directo a cobrar en un toque.',
        ],
      },
    ],
  },
  {
    id: 'ventas-cobranza',
    number: '05',
    shortTitle: 'Ventas y Cobranza',
    title: 'Ventas, Cargas de Camioneta, Remisiones y Cobranza',
    subtitle: 'Logística de entregas, prorrateo de gastos de viaje y cuentas por cobrar',
    summary:
      'Administre rutas de reparto, gastos de viaje por paquete, notas de remisión y cobranza de clientes con saldo actualizado automáticamente.',
    subsections: [
      {
        id: 'cargas-remisiones',
        title: '5.1 Flujo comercial completo',
        paragraphs: [
          'El módulo "Ventas, Remisiones y Cobranza" complementa al POS para operaciones de mayoreo, envíos en camioneta y seguimiento de créditos.',
        ],
        table: {
          caption: 'Secciones integradas en Ventas, Remisiones y Cobranza',
          headers: ['Apartado', 'Operación que realiza'],
          rows: [
            [
              'Cargas de Camioneta (CARGA-*)',
              'Registra los paquetes cargados por variedad y calibre, el chofer, destino, reparto de paquetes por dueño y gastos del viaje (casetas, gasolina, pago de piso, comida y extras). Calcula automáticamente el costo logístico por paquete.',
            ],
            [
              'Remisiones (REM-*)',
              'Emite notas de venta detalladas al contado, depósito o crédito. Si la remisión se vincula a una carga previa, evita el doble descuento del inventario del invernadero.',
            ],
            [
              'Clientes y Cobranza',
              'Administra el directorio de clientes con límite de crédito y saldo pendiente. Permite registrar abonos parciales o pagos totales actualizando el saldo y el historial del cliente.',
            ],
            [
              'Puntos de Venta',
              'Catálogo de plazas y mercados activos donde opera Aroma Flower, disponibles tanto en Remisiones como en el POS.',
            ],
            [
              'Resumen Diario (Histórico)',
              'Módulo complementario que concentra las ventas diarias consolidadas por fecha, canal y variedad.',
            ],
          ],
        },
      },
    ],
  },
  {
    id: 'produccion-campo',
    number: '06',
    shortTitle: 'Producción y Campo',
    title: 'Producción, Bitácora, Foliares y Croquis de Monitoreo',
    subtitle: 'Control diario del cultivo en Santa Cruz, Saúl y Tlapizaco',
    summary:
      'Registre la producción diaria de paquetes, coordine labores culturales, programe riegos y aplicaciones foliares, y ubique incidencias fitosanitarias directamente sobre el croquis.',
    subsections: [
      {
        id: 'produccion-inventario',
        title: '6.1 Producción e Inventario Diario',
        paragraphs: [
          'Permite capturar al cierre o durante la jornada cuántos paquetes de cada variedad fueron cortados y clasificados en calibres Largo (LAR), Mediano (MED) y Chico (CHI), o mediante captura de total directo en productos especiales como Combinados y STD y MOL.',
          'El inventario resultante alimenta de forma automática la disponibilidad visible en Ventas y en el POS, y puede exportarse a Excel o PDF para reportes de empaque.',
        ],
      },
      {
        id: 'bitacora-riego-croquis',
        title: '6.2 Bitácora Agrícola, Riego y Croquis Interactivo',
        paragraphs: [
          'El módulo "Bitácora" reúne las tres herramientas esenciales de seguimiento agronómico en campo:',
        ],
        bullets: [
          'Labores Culturales: Registro por fecha y módulo (Santa Cruz M1/M2, Saúl M1/M2, Tlapizaco M1/M2/M3) con catálogo sugerido de 17 actividades (deshoje, tutoreo, toque de hoja, podas, desmalezado, manejo de cortinas, mantenimiento), personal asignado, porcentaje de avance (0–100%) y estado.',
          'Control de Riego y Fertirrigación: Registro por módulo y método (Aspersión, Regadera o Pasillo), volumen de agua en litros, insumos aplicados con dosis y cálculo del costo total de cada riego.',
          'Croquis Interactivo de Monitoreo: Mapa visual por unidad productiva, sección (A o B) y número de pasillo con la variedad sembrada. Al tocar cualquier punto del pasillo se coloca un marcador con la plaga o enfermedad detectada (araña roja, trips, cenicilla, peronospora, botrytis, etc.), severidad (Baja, Media, Alta), porcentaje de incidencia y acción recomendada hasta marcarla como controlada.',
        ],
      },
      {
        id: 'aplicaciones-foliares',
        title: '6.3 Aplicaciones Foliares (General y Parchoneo)',
        paragraphs: [
          'El módulo "Aplicaciones Foliares" separa el manejo preventivo general del control focalizado:',
        ],
        table: {
          caption: 'Modalidades de aplicación foliar y cálculo automático',
          headers: ['Modalidad', 'Funcionamiento', 'Cálculo automático'],
          rows: [
            [
              'Aplicación General',
              'Organiza la aplicación simultánea en las 3 unidades: Santa Cruz (1,000 L base), Saúl (400 L base) y Tlapizaco (400 L base).',
              'Convierte automáticamente la dosis recomendada del agroquímico al volumen de agua de cada unidad y determina el costo exacto por producto y total general.',
            ],
            [
              'Parchoneo Localizado',
              'Registra tratamientos dirigidos a un módulo y variedad específicos con un volumen menor de agua.',
              'Calcula de manera proporcional la dosis exacta requerida para los litros preparados y el costo aplicado.',
            ],
          ],
        },
      },
    ],
  },
  {
    id: 'administracion-finanzas',
    number: '07',
    shortTitle: 'Administración y Finanzas',
    title: 'Almacén, Lista de Precios, Nómina, Proveedores y Costos',
    subtitle: 'Gestión integral de recursos, compras, personal y rentabilidad',
    summary:
      'Domine los módulos administrativos: almacén de insumos, importación de listas de precios desde Excel, cálculo semanal de nómina con préstamos y análisis de utilidad.',
    subsections: [
      {
        id: 'insumos-almacen',
        title: '7.1 Insumos, Compras y Aplicaciones',
        paragraphs: [
          'Separa el inventario en áreas claras: Invernadero, Empaque, Comida de trabajadores y Otros. Cada producto cuenta con ficha técnica ("¿Para qué sirve?"), ingrediente activo, presentación (líquido/polvo), dosis recomendada, existencia actual, stock mínimo y costo unitario.',
          'Al registrar una compra el stock se incrementa automáticamente; al registrar una aplicación el consumo se descuenta del almacén y actualiza el costo operativo.',
        ],
      },
      {
        id: 'lista-precios',
        title: '7.2 Lista de Precios de Insumos (Importación y Exportación Excel / CSV)',
        paragraphs: [
          'El módulo "Lista de Precios" centraliza las cotizaciones de todos los proveedores de agroquímicos, fertilizantes y materiales del invernadero con sincronización directa a la nube. Además, todos los productos capturados o importados aquí aparecen automáticamente como opciones seleccionables dentro de Bitácora (Labores Culturales, Aplicaciones Foliares, Parchoneo y Riego) con cálculo automático de costo.',
        ],
        steps: [
          {
            step: 'Paso 1',
            title: 'Prepare o descargue la plantilla Excel',
            detail: 'Utilice su archivo Excel (.xlsx / .xls) o CSV con las 6 columnas estándar: Proveedor, Producto, Presentación, Precio (MXN), Observaciones e Ingrediente activo / composición. También puede descargar una plantilla vacía desde el botón "Plantilla".',
          },
          {
            step: 'Paso 2',
            title: 'Importe con vista previa y corrección automática',
            detail: 'Presione "Importar Excel / CSV", revise el resumen de filas detectadas (el sistema limpia signos de pesos, comas y acentos automáticamente) y elija "Agregar / Actualizar" o "Reemplazar toda la lista".',
          },
          {
            step: 'Paso 3',
            title: 'Compare precios y filtre rápidamente',
            detail: 'Filtre por proveedor, busque por producto o ingrediente activo, visualice artículos con precio "Por confirmar" y active "Comparar repetidos" para destacar automáticamente el mejor precio cuando un mismo insumo lo cotizan varios proveedores.',
          },
          {
            step: 'Paso 4',
            title: 'Exporte en cualquier momento',
            detail: 'Genere un archivo Excel actualizado con las 6 columnas exactas o un catálogo en PDF horizontal listo para compartir o imprimir.',
          },
        ],
      },
      {
        id: 'nomina-personal',
        title: '7.3 Empleados, Nómina Semanal y Préstamos / Incidencias',
        paragraphs: [
          'La gestión de personal se divide en tres módulos coordinados que trabajan sobre el mismo expediente del trabajador:',
        ],
        bullets: [
          'Empleados: Alta y baja de personal, cuadrilla asignada, puesto, salario semanal base (6 días), derecho a bono de asistencia/puntualidad y saldo actual de préstamo.',
          'Préstamos, Descuentos y Comisiones: Registra nuevos préstamos, abonos, descuentos por faltas, bonos de productividad y comisiones que quedan pendientes hasta aplicarse en la siguiente nómina.',
          'Nómina y Pagos: Calcula automáticamente el pago semanal proporcional a días trabajados, bono de asistencia y puntualidad (configurable), fumigadas, cargadas, horas extra, destajos, trabajos extras con concepto libre, abono a préstamo con arrastre automático de saldo y neto a pagar. Permite exportar recibos y sábana de nómina.',
        ],
      },
      {
        id: 'proveedores-costos',
        title: '7.4 Proveedores, Catálogo de Productos y Control de Costos',
        paragraphs: [
          'Proveedores y Cuentas por Pagar mantiene el historial de facturas, pagos totales o parciales, métodos de pago y saldos pendientes por proveedor.',
          'Catálogo de Productos permite gestionar las 23 variedades de rosa, actualizar precios de referencia por calibre (LAR, MED, CHI), cargar fotografías y controlar qué variedades están activas.',
          'Control de Costos y Utilidad consolida los ingresos por ventas frente a los egresos de nómina, insumos, proveedores y logística para mostrar la rentabilidad neta del invernadero.',
        ],
      },
    ],
  },
  {
    id: 'datos-pwa',
    number: '08',
    shortTitle: 'Datos, Nube y PWA',
    title: 'Base de Datos en la Nube, Respaldos e Instalación (PWA)',
    subtitle: 'Sincronización multi-dispositivo, respaldos portables e instalación en celular o PC',
    summary:
      'Aprenda a administrar la sincronización con la nube desde el panel Datos & DB, generar copias de seguridad e instalar Aroma Flower como aplicación en sus dispositivos.',
    subsections: [
      {
        id: 'datos-db',
        title: '8.1 Panel "Datos & DB" (exclusivo de Administrador)',
        paragraphs: [
          'Accesible desde la barra superior para cuentas con permiso Admin total, este panel concentra el mantenimiento de la información del sistema:',
        ],
        bullets: [
          'Estado de conexión a la nube: Verifica en un toque la comunicación con la base de datos en línea y muestra el conteo de registros activos.',
          'Sincronización bidireccional: Permite subir cambios guardados en el dispositivo hacia la nube o descargar la información más reciente en un equipo nuevo.',
          'Respaldo JSON portable: Descarga una copia completa de toda la operación en un archivo .json para resguardo externo o restauración posterior.',
          'Limpieza de registros de prueba: Incluye una herramienta segura con confirmación para eliminar datos de demostración tanto del navegador como de la nube, evitando que vuelvan a cargarse.',
        ],
      },
      {
        id: 'instalacion-pwa',
        title: '8.2 Cómo instalar Aroma Flower en celular, tablet o computadora',
        paragraphs: [
          'Aroma Flower es una Aplicación Web Progresiva (PWA), por lo que puede instalarse directamente desde el navegador sin ocupar espacio excesivo ni depender de tiendas de aplicaciones:',
        ],
        table: {
          caption: 'Guía rápida de instalación por sistema operativo',
          headers: ['Dispositivo / Navegador', 'Pasos para instalar'],
          rows: [
            [
              'Android (Google Chrome / Edge)',
              'Presione el botón "Instalar App" en la barra superior de Aroma Flower, o abra el menú (⋮) del navegador y toque "Instalar aplicación" / "Agregar a pantalla principal".',
            ],
            [
              'iPhone / iPad (Safari)',
              'Toque el botón "Compartir" en la barra inferior de Safari, deslice hacia abajo y seleccione "Agregar a inicio". Confirme el nombre Aroma Flower y presione "Agregar".',
            ],
            [
              'Windows / macOS (Chrome / Edge)',
              'Haga clic en el botón "Instalar App" de la barra superior o en el icono de instalación situado en el extremo derecho de la barra de direcciones.',
            ],
          ],
        },
      },
    ],
  },
  {
    id: 'aspectos-tecnicos',
    number: '09',
    shortTitle: 'Aspectos Técnicos',
    title: 'Aspectos Técnicos y Arquitectura del Sistema',
    subtitle: 'Especificaciones de software, persistencia de datos, seguridad y requisitos',
    summary:
      'Documentación técnica de referencia sobre las tecnologías empleadas, modelo de sincronización, seguridad y requerimientos mínimos de hardware y software.',
    subsections: [
      {
        id: 'arquitectura-stack',
        title: '9.1 Arquitectura tecnológica',
        paragraphs: [
          'Aroma Flower está construido bajo una arquitectura web moderna de página única (SPA) optimizada como Aplicación Web Progresiva (PWA), con persistencia híbrida local + nube para garantizar velocidad instantánea y alta disponibilidad.',
        ],
        table: {
          caption: 'Ficha técnica de componentes y tecnologías',
          headers: ['Capa / Componente', 'Tecnología implementada', 'Propósito técnico'],
          rows: [
            [
              'Interfaz de Usuario (Frontend)',
              'React 19 + TypeScript',
              'Arquitectura modular tipada de alto rendimiento y bajo consumo de memoria en dispositivos móviles y escritorio.',
            ],
            [
              'Diseño y Estilizado',
              'Tailwind CSS v4 + Lucide Icons',
              'Sistema de diseño responsivo adaptable a pantallas desde 360 px hasta monitores de escritorio de alta resolución.',
            ],
            [
              'Empaquetado y PWA',
              'Vite + Workbox Service Worker',
              'Carga ultrarrápida, caché inteligente de activos estáticos y soporte de instalación nativa (manifest.webmanifest).',
            ],
            [
              'Base de Datos en la Nube',
              'PostgreSQL gestionado (Supabase)',
              'Persistencia relacional centralizada con 24 tablas activas, consultas indexadas y políticas de seguridad a nivel de fila (RLS).',
            ],
            [
              'Persistencia Offline',
              'Almacenamiento Local (Web Storage + Cache API)',
              'Permite continuar trabajando sin interrupciones ante cortes de internet y sincronizar al restablecer la red.',
            ],
            [
              'Generación de Documentos',
              'SheetJS (XLSX) + jsPDF / AutoTable',
              'Importación y exportación de libros Excel (.xlsx / .csv) y generación vectorial de reportes PDF directamente en el navegador.',
            ],
            [
              'Impresión de Tickets POS',
              'CSS Print Media (80 mm)',
              'Formato optimizado para impresoras térmicas de punto de venta de 80 mm sin requerir controladores propietarios adicionales.',
            ],
          ],
        },
      },
      {
        id: 'requisitos-sistema',
        title: '9.2 Requisitos mínimos y compatibilidad',
        paragraphs: [
          'Al ejecutarse directamente en navegadores modernos, Aroma Flower no requiere instalaciones pesadas ni servidores locales en el invernadero.',
        ],
        table: {
          caption: 'Requerimientos técnicos recomendados',
          headers: ['Recurso', 'Requisito mínimo', 'Recomendado para operación óptima'],
          rows: [
            [
              'Navegador Web',
              'Chrome 100+, Edge 100+, Safari 16+, Firefox 110+',
              'Google Chrome o Safari en su versión estable más reciente.',
            ],
            [
              'Dispositivos móviles / tablets',
              'Android 10+ o iOS 16+ con 3 GB RAM',
              'Tablets de 8" a 11" para captura en campo/POS; smartphones con pantalla HD.',
            ],
            [
              'Computadora de escritorio',
              'Windows 10 / macOS 12 / Linux con 4 GB RAM',
              'Pantalla de 1366×768 o Full HD (1920×1080) para visualización amplia de tablas y POS.',
            ],
            [
              'Conectividad',
              'Intermitente (soporte offline temporal)',
              'Wi-Fi o datos móviles 4G/5G para sincronización continua entre dispositivos.',
            ],
            [
              'Periféricos opcionales',
              'Ninguno obligatorio',
              'Impresora térmica de tickets de 80 mm (USB o Bluetooth) para caja POS.',
            ],
          ],
        },
      },
      {
        id: 'seguridad-datos',
        title: '9.3 Seguridad, respaldo e integridad de datos',
        paragraphs: [
          'La información operativa de Aroma Flower se protege mediante controles en múltiples capas:',
        ],
        bullets: [
          'Cifrado en tránsito mediante protocolo HTTPS/TLS en todas las comunicaciones entre el navegador y la base de datos en la nube.',
          'Control de acceso basado en roles y permisos por módulo (RBAC), impidiendo que usuarios operativos visualicen o modifiquen áreas administrativas no autorizadas.',
          'Respaldos portables en formato JSON descargables por el Administrador para resguardo histórico fuera de línea.',
          'Identificadores únicos por registro que permiten sincronizar múltiples dispositivos evitando sobrescrituras accidentales.',
        ],
      },
    ],
  },
  {
    id: 'faq-soporte',
    number: '10',
    shortTitle: 'Preguntas Frecuentes',
    title: 'Preguntas Frecuentes y Resolución de Problemas',
    subtitle: 'Soluciones rápidas a situaciones comunes durante la operación diaria',
    summary:
      'Consulte respuestas inmediatas sobre trabajo sin internet, importación de Excel, permisos de usuario, impresión de tickets y actualizaciones.',
    subsections: [],
  },
];

export const MANUAL_FAQS: ManualFaqItem[] = [
  {
    category: 'Conectividad',
    question: '¿Qué sucede si se pierde la conexión a internet dentro del invernadero?',
    answer:
      'El sistema mostrará el aviso "Modo Sin Conexión" en la parte superior y guardará automáticamente cada captura (producción, bitácora, ventas o foliares) en la memoria del dispositivo. Al recuperar señal, los datos quedan listos para sincronizarse con la nube sin perder su trabajo.',
  },
  {
    category: 'Roles y Accesos',
    question: '¿Por qué un usuario de Ventas o Bitácora no ve el menú de Nómina o Costos?',
    answer:
      'Por seguridad, el sistema oculta automáticamente los módulos que no están asignados al perfil del usuario. Si desea habilitar un módulo adicional a un colaborador, ingrese como Administrador a "Panel Admin & Usuarios", edite al usuario y marque las casillas correspondientes.',
  },
  {
    category: 'Lista de Precios',
    question: '¿Qué formato debe tener el archivo de Excel para importar la Lista de Precios?',
    answer:
      'Puede subir archivos .xlsx, .xls o .csv con las columnas: Proveedor, Producto, Presentación, Precio (MXN), Observaciones e Ingrediente activo / composición. Si algún insumo aún no tiene precio, puede dejar la celda vacía y se mostrará como "Por confirmar". El sistema corrige automáticamente acentos y formatos de moneda.',
  },
  {
    category: 'Punto de Venta (POS)',
    question: '¿Cómo uso la calculadora del POS desde un teléfono celular?',
    answer:
      'En pantallas móviles el POS muestra dos pestañas en la parte superior ("Productos" y "Calculadora") y una barra inferior fija que indica el total del ticket. Al agregar productos y tocar "Calculadora y Cobrar", se abre de inmediato la pantalla completa de pago con billetes rápidos, teclado numérico y botón de cobro.',
  },
  {
    category: 'Datos y Arranque',
    question: '¿Cómo elimino los registros de demostración para empezar con datos reales?',
    answer:
      'Desde una cuenta Admin, abra el botón "Datos & DB" en la barra superior y seleccione la opción de limpiar datos de muestra. El borrado se aplica tanto en el navegador como en la nube y evita que los ejemplos vuelvan a recargarse automáticamente.',
  },
  {
    category: 'Actualizaciones',
    question: '¿Cómo aseguro tener la versión más reciente del programa instalada?',
    answer:
      'El sistema se actualiza automáticamente al recargar con conexión a internet. Si realizó una actualización importante y tiene la app instalada en su celular o computadora, simplemente cierre la ventana y vuelva a abrirla, o presione recargar (F5 / deslizar hacia abajo) con conexión activa.',
  },
];
