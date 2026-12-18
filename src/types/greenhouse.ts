export type UserRole =
  | 'admin'
  | 'ventas'
  | 'pos'
  | 'bitacora'
  | 'insumos'
  | 'produccion'
  | 'perfil'
  | 'director'
  | 'operaciones'
  | 'agronomo'
  | 'cosecha'
  | 'sistema'
  | 'aroma_flowers';

export type AppUserRole = 'admin' | 'produccion';

export type AppModuleId =
  | 'admin_panel'
  | 'pos_caja'
  | 'produccion_dia'
  | 'bitacora'
  | 'aplicaciones_foliares'
  | 'ventas_operacion'
  | 'admin_insumos'
  | 'admin_costos'
  | 'admin_pagos'
  | 'admin_incidencias'
  | 'admin_proveedores'
  | 'admin_empleados'
  | 'admin_productos'
  | 'admin_lista_precios'
  | 'admin_despensa'
  | 'admin_almacen_general'
  | 'resumen_ventas';

export interface AppModuleDefinition {
  id: AppModuleId;
  label: string;
  shortLabel: string;
  group: 'operacion' | 'administracion';
}

export const APP_MODULES_CONFIG: AppModuleDefinition[] = [
  { id: 'pos_caja', label: 'POS • Punto de Venta (Pantalla Completa)', shortLabel: 'POS', group: 'operacion' },
  { id: 'ventas_operacion', label: 'Ventas, Remisiones y Cobranza', shortLabel: 'Ventas / Remisiones', group: 'operacion' },
  { id: 'produccion_dia', label: 'Producción e Inventario', shortLabel: 'Producción', group: 'operacion' },
  { id: 'bitacora', label: 'Bitácora (Labores, Foliares, Riego, Monitoreo)', shortLabel: 'Bitácora', group: 'operacion' },
  { id: 'aplicaciones_foliares', label: 'Aplicaciones Foliares (General y Parchoneo)', shortLabel: 'Foliares', group: 'operacion' },
  { id: 'admin_almacen_general', label: 'Almacén General (Equipos, Herramientas y Materiales)', shortLabel: 'Almacén General', group: 'administracion' },
  { id: 'admin_panel', label: 'Panel Admin y Usuarios', shortLabel: 'Panel Admin', group: 'administracion' },
  { id: 'admin_pagos', label: 'Pago de Nómina', shortLabel: 'Nómina', group: 'administracion' },
  { id: 'admin_incidencias', label: 'Préstamos, Descuentos y Comisiones', shortLabel: 'Préstamos y Desc.', group: 'administracion' },
  { id: 'admin_proveedores', label: 'Proveedores y Cuentas por Pagar', shortLabel: 'Proveedores', group: 'administracion' },
  { id: 'admin_insumos', label: 'Insumos e Inventarios (Agroquímicos, Almacén, Despensa y Proveedores)', shortLabel: 'Insumos e Inv.', group: 'administracion' },
  { id: 'admin_costos', label: 'Control de Costos y Utilidad', shortLabel: 'Costos', group: 'administracion' },
  { id: 'admin_empleados', label: 'Empleados', shortLabel: 'Empleados', group: 'administracion' },
  { id: 'admin_productos', label: 'Catálogo de Productos', shortLabel: 'Productos', group: 'administracion' },
  { id: 'admin_lista_precios', label: 'Lista de Precios (Insumos)', shortLabel: 'Lista de Precios', group: 'administracion' },
  { id: 'admin_despensa', label: 'Despensa y Comedor (Sub-pestaña de Insumos)', shortLabel: 'Despensa', group: 'administracion' },
  { id: 'resumen_ventas', label: 'Resumen Diario (Histórico)', shortLabel: 'Histórico', group: 'administracion' },
];

export const ROLE_VENTAS_MODULES: AppModuleId[] = [
  'ventas_operacion',
  'resumen_ventas',
  'produccion_dia',
];

export const ROLE_POS_MODULES: AppModuleId[] = [
  'pos_caja',
  'ventas_operacion',
  'produccion_dia',
  'resumen_ventas',
];

export const ROLE_POS_ONLY_MODULES: AppModuleId[] = [...ROLE_POS_MODULES];

export const ROLE_BITACORA_MODULES: AppModuleId[] = [
  'bitacora',
  'aplicaciones_foliares',
  'admin_almacen_general',
];

export const ROLE_INSUMOS_MODULES: AppModuleId[] = [
  'admin_insumos',
  'admin_almacen_general',
  'admin_despensa',
  'admin_proveedores',
  'admin_lista_precios',
];

export const DEFAULT_PRODUCTION_MODULES: AppModuleId[] = [
  'produccion_dia',
  'bitacora',
  'ventas_operacion',
  'pos_caja',
];

export type EffectiveRoleId = 'admin' | 'ventas' | 'pos' | 'bitacora' | 'insumos' | 'personalizado';

export const hasFullAccess = (user: AppUser | null | undefined): boolean => {
  if (!user) return false;
  const mods = Array.isArray(user.allowedModules) ? user.allowedModules : [];
  return user.role === 'admin' && mods.length === 0;
};

export const getUserRoleDisplayInfo = (
  user: AppUser | null | undefined
): { roleId: EffectiveRoleId; label: string; shortLabel: string } => {
  if (!user) {
    return { roleId: 'personalizado', label: 'Sin rol', shortLabel: 'Usuario' };
  }
  const mods = Array.isArray(user.allowedModules) ? user.allowedModules : [];
  if (user.role === 'admin' && mods.length === 0) {
    return { roleId: 'admin', label: 'Admin (Acceso Total)', shortLabel: 'Admin' };
  }
  const effectiveMods = mods.length > 0 ? mods : DEFAULT_PRODUCTION_MODULES;
  const isOnlyBitacora =
    effectiveMods.length > 0 &&
    effectiveMods.every(
      (m) =>
        m === 'bitacora' ||
        m === 'aplicaciones_foliares' ||
        m === 'admin_almacen_general'
    );
  if (isOnlyBitacora) {
    return { roleId: 'bitacora', label: 'Rol Bitácora', shortLabel: 'Bitácora' };
  }
  const isPosRole =
    effectiveMods.length > 0 &&
    effectiveMods.includes('pos_caja') &&
    effectiveMods.every(
      (m) =>
        m === 'pos_caja' ||
        m === 'ventas_operacion' ||
        m === 'resumen_ventas' ||
        m === 'produccion_dia'
    );
  if (isPosRole) {
    return { roleId: 'pos', label: 'Rol POS (Caja + Dashboard)', shortLabel: 'POS' };
  }
  const isOnlyVentas =
    effectiveMods.length > 0 &&
    effectiveMods.includes('ventas_operacion') &&
    !effectiveMods.includes('pos_caja') &&
    effectiveMods.every(
      (m) =>
        m === 'ventas_operacion' ||
        m === 'resumen_ventas' ||
        m === 'produccion_dia'
    );
  if (isOnlyVentas) {
    return { roleId: 'ventas', label: 'Rol Ventas', shortLabel: 'Ventas' };
  }
  const isInsumosRole =
    effectiveMods.length > 0 &&
    (effectiveMods.includes('admin_insumos') ||
      effectiveMods.includes('admin_almacen_general') ||
      effectiveMods.includes('admin_despensa') ||
      effectiveMods.includes('admin_proveedores')) &&
    effectiveMods.every(
      (m) =>
        m === 'admin_insumos' ||
        m === 'admin_almacen_general' ||
        m === 'admin_despensa' ||
        m === 'admin_proveedores' ||
        m === 'admin_lista_precios'
    );
  if (isInsumosRole) {
    return { roleId: 'insumos', label: 'Rol Insumos e Inventarios', shortLabel: 'Insumos' };
  }
  return { roleId: 'personalizado', label: 'Acceso Personalizado', shortLabel: 'Personalizado' };
};

export interface AppUser {
  id: string;
  fullName: string;
  username: string;
  password: string;
  role: AppUserRole;
  /**
   * Permisos granulares por módulo.
   * - Si role === 'admin' y allowedModules está vacío o indefinido => Acceso Total a todos los módulos.
   * - Si allowedModules tiene elementos => El usuario solo puede entrar a los módulos listados.
   */
  allowedModules?: AppModuleId[];
  avatarUrl?: string;
  email?: string;
  phone?: string;
  jobTitle?: string;
  department?: string;
  notes?: string;
  active: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface RoleConfig {
  id: UserRole;
  title: string;
  shortTitle: string;
  badge: string;
  color: string;
  iconName: string;
  enabled?: boolean;
}

export const ROLES: RoleConfig[] = [
  {
    id: 'admin',
    title: 'Admin',
    shortTitle: 'Admin',
    badge: 'Acceso Total • Todos los Módulos y Roles',
    color: 'wine',
    iconName: 'ShieldCheck',
    enabled: true,
  },
  {
    id: 'ventas',
    title: 'Ventas',
    shortTitle: 'Ventas',
    badge: 'Remisiones, Cargas, Cobranza e Inventario',
    color: 'gold',
    iconName: 'TrendingUp',
    enabled: true,
  },
  {
    id: 'pos',
    title: 'POS',
    shortTitle: 'POS',
    badge: 'Entrada Directa a Caja • Acceso a Dashboard POS',
    color: 'wine',
    iconName: 'Store',
    enabled: true,
  },
  {
    id: 'bitacora',
    title: 'Bitácora',
    shortTitle: 'Bitácora',
    badge: 'Labores, Foliares, Riego y Monitoreo en Croquis',
    color: 'olive',
    iconName: 'ClipboardList',
    enabled: true,
  },
  {
    id: 'insumos',
    title: 'Insumos e Inventarios',
    shortTitle: 'Insumos',
    badge: 'Agroquímicos, Almacén General, Despensa y Proveedores',
    color: 'olive',
    iconName: 'Sprout',
    enabled: true,
  },
  {
    id: 'produccion',
    title: 'Producción',
    shortTitle: 'Producción',
    badge: 'Integrado en Admin y Ventas',
    color: 'olive',
    iconName: 'PackageCheck',
    enabled: false,
  },
  {
    id: 'perfil',
    title: 'Perfil',
    shortTitle: 'Perfil',
    badge: 'Módulo Integrado en Todos los Roles',
    color: 'gold',
    iconName: 'UserCog',
    enabled: false,
  },
  {
    id: 'aroma_flowers',
    title: 'Aroma Flowers',
    shortTitle: 'Aroma Flowers',
    badge: 'Producción, Empaque y Ventas Excel',
    color: 'wine',
    iconName: 'PackageCheck',
    enabled: false,
  },
  {
    id: 'director',
    title: 'Director General / Gerente Propietario',
    shortTitle: 'Dirección General',
    badge: 'Administración y Alta Dirección',
    color: 'emerald',
    iconName: 'Building2',
    enabled: false,
  },
  {
    id: 'operaciones',
    title: 'Administrador / Jefe de Operaciones',
    shortTitle: 'Operaciones',
    badge: 'Gestión de Recursos y Producción',
    color: 'blue',
    iconName: 'Settings',
    enabled: false,
  },
  {
    id: 'agronomo',
    title: 'Ingeniero Agrónomo / Encargado de Riego y Sanidad',
    shortTitle: 'Agronomía & Sanidad',
    badge: 'Cultivo, Riego y Fitoprotección',
    color: 'teal',
    iconName: 'Sprout',
    enabled: false,
  },
  {
    id: 'cosecha',
    title: 'Jefe de Cosecha, Poscosecha y Empaque',
    shortTitle: 'Cosecha & Empaque',
    badge: 'Corte, Selección y Calidad',
    color: 'rose',
    iconName: 'Flower2',
    enabled: false,
  },
  {
    id: 'ventas',
    title: 'Encargado de Ventas y Comercialización',
    shortTitle: 'Comercialización',
    badge: 'Ventas, Clientes y Cobranza',
    color: 'amber',
    iconName: 'TrendingUp',
    enabled: false,
  },
  {
    id: 'sistema',
    title: 'Sistema / Soporte Técnico y Operadores en Campo',
    shortTitle: 'Sistema & Campo',
    badge: 'Operación Ágil y Tecnología',
    color: 'purple',
    iconName: 'Tablet',
    enabled: false,
  },
];

// Aroma Flowers Standardized Catalog (23 Varieties/Products)
export const AROMA_FLOWER_VARIETIES = [
  'FREEDOM',
  'MONDIAL',
  'MUNDIAL',
  'PROUD',
  'HERMOSA',
  'TOPAZ',
  'CARICIA',
  'HOMER',
  'DEEP PURPLE',
  'COOL WATER',
  'NOVIA',
  'BOULEVARD',
  'SAMURAY',
  'SALMA',
  'BLANCARICIA',
  'SHIMER',
  'MANDALA',
  'BEE SWEET',
  'OCEAN SUN',
  'GOTCHA',
  'INGLESA',
  'COMBINADOS',
  'STD Y MOL',
] as const;

export type AromaFlowerVariety = typeof AROMA_FLOWER_VARIETIES[number];

export type ProductCaptureMode = 'lar_med_chi' | 'direct_total';

export interface AromaProduct {
  id: string;
  name: string;
  captureMode: ProductCaptureMode;
  sortOrder: number;
  active: boolean;
  imageUrl?: string;
  priceLar?: number;
  priceMed?: number;
  priceChi?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface DailyProductionRow {
  productId: string;
  productName: string;
  captureMode: ProductCaptureMode;
  lar: number;
  med: number;
  chi: number;
  total: number;
}

export interface DailyProductionEntry {
  id: string;
  productionDate: string; // YYYY-MM-DD
  employeeUserId: string;
  employeeUsername: string;
  employeeName: string;
  rows: DailyProductionRow[];
  totalLar: number;
  totalMed: number;
  totalChi: number;
  grandTotal: number;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface DailySalesRow {
  productId: string;
  productName: string;
  captureMode: ProductCaptureMode;
  packagesSold: number;
  unitPrice: number;
  subtotal: number;
}

export interface DailySalesEntry {
  id: string;
  saleDate: string; // YYYY-MM-DD
  employeeUserId: string;
  employeeUsername: string;
  employeeName: string;
  channel: string;
  rows: DailySalesRow[];
  totalPackages: number;
  totalAmount: number;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

// ==================== EMPLEADOS & PAGOS / NÓMINA ====================

export interface PayrollEmployee {
  id: string;
  fullName: string;
  teamGroup: string; // ej. 'AARON', 'DAVID', 'INVERNADERO'
  jobTitle: string;
  phone: string;
  email: string;
  weeklySalary: number; // P/ SEMANAL (base 6 días)
  hasAttendanceBonus: boolean; // BONO/AyP automático si cumple 6 días
  defaultBonusAmount: number; // default $150.00
  loanBalance: number; // Saldo actual de préstamo pendiente
  hireDate: string; // YYYY-MM-DD
  terminationDate?: string; // Fecha de baja si active === false
  terminationReason?: string;
  active: boolean;
  linkedUserId?: string; // Vínculo opcional con app_users.id
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface PayrollRates {
  fumigadaRate: number; // default 20
  cargadaRate: number; // configurable
  extraHourRate: number; // configurable
  destajoRate: number; // configurable
  defaultBonus: number; // default 150 (100 asistencia + 50 puntualidad)
  workDaysPerWeek: number; // default 6
  attendanceBonusPart?: number; // default 100
  punctualityBonusPart?: number; // default 50
  unjustifiedPenalty?: number; // default 150
  manyTardiesBonus?: number; // default 50 (configurable a 0 o 50 para >2 retardos)
}

export interface PayrollExtraWorkItem {
  id: string;
  concept: string;
  amount: number;
}

export interface PayrollWeekRow {
  employeeId: string;
  employeeName: string;
  teamGroup: string;
  daysWorked: number; // DIAS (base 6)
  tardiesCount?: number; // Retardos en la semana
  permissionsCount?: number; // Faltas con permiso previo (>=1 día de anticipación)
  manualBonusOverride?: boolean; // true si el admin ajustó manualmente el bono/penalización
  weeklySalary: number; // P/ SEMANAL
  weekPay: number; // SEMANA = (weeklySalary / 6) * daysWorked
  attendanceBonus: number; // BONO/AyP (+)
  attendanceDiscount?: number; // Penalización / Descuento por asistencia (-)
  fumigadasQty: number; // Tambos / aplicaciones realizadas
  fumigadasAmount: number;
  cargadasQty: number;
  cargadasAmount: number;
  extraHoursQty: number;
  extraHoursAmount: number;
  destajosQty: number;
  destajosAmount: number;
  extraWorkQty: number;
  extraWorkAmount: number; // TRABAJO EXTRA ($) = suma de extraWorkItems
  extraWorkDescription?: string; // Resumen textual de trabajos extras
  extraWorkItems?: PayrollExtraWorkItem[]; // Lista dinámica de trabajos extras (concepto + monto)
  commissionBonusAmount?: number; // Bonos de productividad, comisiones y pagos adicionales (+)
  commissionBonusNotes?: string; // Detalle de bonos/comisiones
  otherDeductions: number; // Otros descuentos (daños, vales, etc.)
  appliedAdjustmentIds?: string[]; // IDs de incidencias/ajustes sincronizados en esta nómina
  loanDate?: string; // Fecha del préstamo (YYYY-MM-DD)
  loanPreviousBalance: number; // Saldo anterior arrastrado
  loanAddedAmount?: number; // Préstamo nuevo otorgado esta semana
  loanPayment: number; // Abono / Pago de préstamo descontado en esta nómina
  loanRemainingBalance: number; // Saldo pendiente = max(0, loanPreviousBalance + loanAddedAmount - loanPayment)
  totalNetPay: number; // TOTAL neto a pagar
  paid: boolean;
  notes?: string;
}

export interface PayrollWeekEntry {
  id: string;
  weekLabel: string; // ej. '23 NOV - 29 NOV 2026'
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  teamGroup: string; // ej. 'AARON' o 'TODOS'
  rates: PayrollRates;
  rows: PayrollWeekRow[];
  totalWeekPay: number;
  totalBonus: number;
  totalAttendanceDiscounts?: number;
  totalFumigadas: number;
  totalCargadas: number;
  totalExtraHours: number;
  totalDestajos: number;
  totalExtraWork: number;
  totalCommissions?: number;
  totalOtherDeductions: number;
  totalNewLoans?: number;
  totalLoanPayments: number;
  totalLoanRemaining: number;
  grandTotalPay: number;
  status: 'borrador' | 'pagada';
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export type EmployeeLoanMovementType = 'prestamo' | 'abono' | 'descuento';

export interface EmployeeLoanMovement {
  id: string;
  employeeId: string;
  employeeName: string;
  movementDate: string; // YYYY-MM-DD
  movementType: EmployeeLoanMovementType;
  amount: number;
  balanceAfter: number;
  concept: string;
  payrollWeekId?: string; // Si fue descontado desde una nómina semanal
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export type EmployeeAdjustmentType =
  | 'descuento_falta'
  | 'otro_descuento'
  | 'bono_productividad'
  | 'comision'
  | 'pago_adicional';

export type EmployeeAdjustmentDirection = 'suma' | 'resta';

export interface EmployeeAdjustment {
  id: string;
  employeeId: string;
  employeeName: string;
  adjustmentDate: string; // YYYY-MM-DD
  adjustmentType: EmployeeAdjustmentType;
  direction: EmployeeAdjustmentDirection;
  amount: number;
  concept: string;
  status: 'pendiente' | 'aplicado';
  appliedPayrollWeekId?: string;
  appliedWeekLabel?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export type SupplierPaymentCategory =
  | 'agroquimicos'
  | 'fertilizantes'
  | 'empaques'
  | 'fletes_transporte'
  | 'servicios'
  | 'renta'
  | 'mantenimiento'
  | 'otros'
  | (string & {});

export type SupplierPaymentMethod = 'efectivo' | 'transferencia' | 'cheque' | 'tarjeta';
export type SupplierPaymentStatus = 'pagado' | 'pendiente' | 'parcial';

export interface Supplier {
  id: string;
  name: string;
  contactName?: string;
  phone?: string;
  email?: string;
  rfc?: string;
  category: SupplierPaymentCategory;
  bankInfo?: string;
  creditDays: number;
  creditLimit: number;
  notes?: string;
  active: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface SupplierPayment {
  id: string;
  supplierId?: string;
  paymentDate: string; // YYYY-MM-DD
  supplierName: string;
  category: SupplierPaymentCategory;
  concept: string;
  reference?: string; // Factura / folio
  amount: number;
  paidAmount: number;
  paymentMethod: SupplierPaymentMethod;
  status: SupplierPaymentStatus;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

// ==================== VENTAS, PUNTOS DE VENTA, CARGAS, REMISIONES Y COBRANZA ====================

export interface SalesPoint {
  id: string;
  name: string; // ej. 'Central de Abastos CDMX', 'Mercado Puebla'
  city: string;
  address?: string;
  contactPhone?: string;
  notes?: string;
  active: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface SalesClient {
  id: string;
  name: string; // ej. 'Chema'
  phone: string;
  defaultSalesPointId?: string;
  defaultSalesPointName?: string;
  creditLimit: number;
  balance: number; // Saldo pendiente actual (Cuentas por Cobrar)
  notes?: string;
  active: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface TripExpenses {
  casetas: number;
  gasolina: number;
  pagoPiso: number;
  comida: number;
  extra: number;
  extraNotes?: string;
}

export interface TruckLoadOwnerShare {
  ownerName: string; // ej. 'Harold (Administrador)', 'David', 'Aaron'
  packages: number;
  expenseShare: number;
  grossSales: number;
  netPayout: number;
}

export interface TruckLoad {
  id: string;
  folio: string; // ej. 'CARGA-2026-001'
  loadDate: string; // YYYY-MM-DD
  salesPointId: string;
  salesPointName: string;
  driverUserId?: string;
  driverName: string; // ej. 'David'
  vehicleLabel?: string;
  rows: DailyProductionRow[]; // Misma tabla de variedades + LAR / MED / CHI
  ownerShares: TruckLoadOwnerShare[]; // Reparto de paquetes por dueño para prorrateo
  totalLar: number;
  totalMed: number;
  totalChi: number;
  totalPackages: number;
  expenses: TripExpenses;
  totalExpenses: number;
  costPerPackage: number; // totalExpenses / totalPackages
  status: 'en_ruta' | 'liquidada';
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export type RemissionPaymentMethod = 'contado' | 'credito' | 'deposito';
export type RemissionPaymentStatus = 'pagado' | 'pendiente' | 'parcial';

export interface RemissionNoteRow {
  productId: string;
  productName: string;
  captureMode?: ProductCaptureMode;
  lar: number;
  med: number;
  chi: number;
  totalPackages: number;
  colorNote?: string; // Color / calidad opcional
  unitPrice: number; // Precio promedio / compatibilidad histórica
  priceLar?: number; // Precio libre independiente para tamaño Larga
  priceMed?: number; // Precio libre independiente para tamaño Mediana
  priceChi?: number; // Precio libre independiente para tamaño Chica
  subtotal: number;
}

export interface RemissionNote {
  id: string;
  folio: string; // ej. 'REM-2026-001'
  noteDate: string; // YYYY-MM-DD
  loadId?: string; // Si pertenece a una carga de camioneta (evita doble descuento de inventario)
  loadFolio?: string;
  salesPointId: string;
  salesPointName: string;
  clientId: string;
  clientName: string;
  clientPhone?: string;
  sellerUserId?: string;
  sellerName: string; // Vendedor / Chofer que realizó la entrega
  ownerName?: string; // Dueño de la flor vendida (opcional para liquidación directa)
  rows: RemissionNoteRow[];
  totalPackages: number;
  totalAmount: number;
  paymentMethod: RemissionPaymentMethod;
  paymentStatus: RemissionPaymentStatus;
  paidAmount: number;
  balanceDue: number;
  deductsInventory: boolean; // true = venta directa sin carga previa; false = ya descontado en TruckLoad
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export type ClientPaymentType = 'abono' | 'pago_total';
export type ClientPaymentMethod = 'efectivo' | 'deposito' | 'transferencia';

export interface ClientPayment {
  id: string;
  clientId: string;
  clientName: string;
  remissionNoteId?: string;
  remissionFolio?: string;
  paymentDate: string; // YYYY-MM-DD
  paymentType: ClientPaymentType;
  paymentMethod: ClientPaymentMethod;
  amount: number;
  balanceAfter: number;
  reference?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

// ==================== COMPRAS, INSUMOS POR ÁREA Y APLICACIONES EN INVERNADEROS ====================

export type SupplyArea = 'invernadero' | 'empaque' | 'comida_trabajadores' | 'otros';

export interface SupplyItem {
  id: string;
  name: string; // ej. 'Consist Max'
  area: SupplyArea;
  areaCustom?: string;
  category: string; // ej. 'Fungicida', 'Fertilizante', 'Capuchones', 'Despensa'
  unit: string; // ej. 'L', 'kg', 'g', 'ml', 'paq', 'pza'
  presentation?: 'liquido' | 'polvo'; // Presentación para agroquímicos (Líquido / Polvo)
  purpose: string; // Ficha: "¿Para qué sirve?"
  activeIngredient?: string;
  recommendedDose?: string; // ej. '100 ml / 200L'
  stock: number;
  minStock: number;
  unitCost: number;
  supplier?: string;
  active: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface SupplyPurchase {
  id: string;
  purchaseDate: string; // YYYY-MM-DD
  supplyItemId: string;
  supplyName: string;
  area: SupplyArea;
  supplierName: string;
  quantity: number;
  unit: string;
  unitCost: number;
  totalCost: number;
  paymentMethod?: string;
  invoiceRef?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export type GreenhouseApplicationType = 'foliar' | 'fertilizacion' | 'drench' | 'otro';

export interface GreenhouseApplicationItem {
  lineNo: number; // 1..8+
  supplyItemId?: string;
  productName: string; // PRODUCTO
  dose: string; // DOSIS legible (ej. "300 ml", "2 kg")
  quantityUsed: number; // Cantidad numérica capturada en doseUnit
  doseUnit: string; // 'ml' | 'L' | 'g' | 'kg' | 'pza' | 'paq' | 'Lote'
  stockDeductedQty: number; // Cantidad equivalente en la unidad del inventario para descuento automático
  activeIngredient?: string; // INGREDIENTE ACTIVO (se auto-llena al elegir producto, editable)
  objective: string; // OBJETIVO (plaga/enfermedad a tratar, se auto-llena, editable)
  unitCost: number; // Costo unitario de referencia del insumo
  cost: number; // COSTO de la línea ($ MXN)
}

export interface GreenhouseApplication {
  id: string;
  folio?: string; // ej. APL-2026-001
  applicationDate: string; // YYYY-MM-DD
  unitName?: string; // Santa Cruz | Saúl | Tlapizaco
  moduleName?: string; // Módulo 1 | Módulo 2 | Módulo 3
  greenhouseName: string; // ej. 'Santa Cruz — Módulo 1'
  applicationType: GreenhouseApplicationType;
  items?: GreenhouseApplicationItem[]; // Tabla 1..8 productos de la hoja
  supplyItemId: string; // Primer producto o resumen para compatibilidad
  supplyName: string;
  supplyPurpose: string; // Se jala automáticamente de SupplyItem.purpose
  quantityUsed: number;
  unit: string;
  unitCost?: number;
  totalCost: number;
  estimatedCost?: number;
  doseUsed?: string;
  drums200L?: number; // Tambos de 200L preparados
  applicatorName: string;
  notes?: string; // Observaciones
  createdAt: string;
  updatedAt?: string;
}

export type AromaFlowerModuleType =
  | 'fi_general'
  | 'produccion_aaron'
  | 'suma_paquetes'
  | 'resumen_variedades'
  | 'venta'
  | 'resumen_venta'
  | 'matriz_2026';

export interface VarietyQuantityRow {
  variedad: string;
  lar: number;
  med: number;
  chi: number;
  total: number;
}

export interface AromaFlowerSheetEntry {
  id: string;
  moduleType: AromaFlowerModuleType;
  date: string; // YYYY-MM-DD
  responsable: string;
  title: string;
  rows: VarietyQuantityRow[];
  totalLar: number;
  totalMed: number;
  totalChi: number;
  grandTotal: number;
  notes?: string;
  createdAt: string;
}

// Production Unit (Módulo / Invernadero)
export interface GreenhouseModule {
  id: string;
  code: string; // ej: M-01
  name: string;
  variety: string;
  areaM2: number;
  bedsCount: number;
  plantsCount: number;
  densityPerM2: number;
  plantingDate: string;
  expectedYieldStems: number;
  status: 'vegetativo' | 'floracion' | 'cosecha' | 'renovacion';
  irrigationSector: string;
  tenure: 'propiedad' | 'arrendamiento' | 'asociacion';
  location: string;
  coordinates?: string;
  supervisor: string;
}

// Cultural Tasks (Labores)
export interface CulturalTask {
  id: string;
  moduleId: string;
  moduleCode: string;
  taskType: 'tutoreo' | 'desahije' | 'desbotonado_pinch' | 'toque_hoja' | 'poda' | 'desmalezado' | 'manejo_cortinas' | 'limpieza';
  taskName: string;
  date: string;
  assignedTeam: string;
  scheduledBeds: number;
  executedBeds: number;
  status: 'pendiente' | 'en_progreso' | 'completado';
  notes?: string;
  hasPhotos?: boolean;
}

// Irrigation & Nutrition
export interface IrrigationLog {
  id: string;
  date: string;
  time: string;
  moduleId: string;
  moduleCode: string;
  sector: string;
  volumeM3: number;
  durationMinutes: number;
  phInput: number;
  phDrainage: number;
  ecInput: number; // Conductividad eléctrica dS/m
  ecDrainage: number;
  tensiometerCbar: number; // Tensión de humedad
  tankARecipe: string;
  tankBRecipe: string;
  operator: string;
  applicationMethod?: IrrigationApplicationMethod;
  notes?: string;
}

// Phytosanitary / Sanidad
export interface PestMonitoring {
  id: string;
  date: string;
  moduleId: string;
  moduleCode: string;
  section: string;
  pestName: 'Araña Roja (Tetranychus)' | 'Trips (Frankliniella)' | 'Oídio / Cenicilla' | 'Botrytis' | 'Mosca Blanca' | 'Pulgón';
  severity: 'baja' | 'media' | 'alta' | 'critica';
  incidencePercent: number; // 0 - 100%
  status: 'vigilancia' | 'requiere_aplicacion' | 'tratada';
  notes: string;
}

export interface PhytosanitaryApplication {
  id: string;
  date: string;
  moduleId: string;
  moduleCode: string;
  targetPest: string;
  productName: string;
  activeIngredient: string;
  dosePer100L: string;
  waterVolumeLiters: number;
  treatedAreaM2: number;
  operator: string;
  safetyEquipment: string;
  reentryHours: number;
  costTotal: number;
  status: 'programada' | 'aplicada' | 'evaluada';
  efficacyPercent?: number;
}

// Harvest & Postharvest
export interface HarvestRecord {
  id: string;
  date: string;
  moduleId: string;
  moduleCode: string;
  variety: string;
  stemsCut: number;
  harvesterTeam: string;
  stemsGrade40cm: number;
  stemsGrade50cm: number;
  stemsGrade60cm: number;
  stemsGrade70cm: number;
  stemsGrade80cm: number;
  stemsWaste: number;
  wasteReason: string;
  packages25Stems: number; // paquetes comerciales de 25
  coldRoomCode: string;
  solutionTreatment: string;
  status: 'en_hidratacion' | 'en_camara_fria' | 'listo_empaque' | 'despachado';
}

// Inventory & Warehouse
export interface InventoryItem {
  id: string;
  code: string;
  name: string;
  category: 'fertilizante' | 'fitosanitario' | 'empaque' | 'sustrato' | 'herramienta';
  unit: 'kg' | 'L' | 'piezas' | 'sacos' | 'rollos';
  stock: number;
  minStock: number;
  avgCost: number;
  lastLot: string;
  expirationDate: string;
  supplier: string;
  warehouseLocation: string;
}

// Asset / Infrastructure
export interface EquipmentAsset {
  id: string;
  code: string;
  name: string;
  type: 'maquinaria' | 'vehiculo' | 'sistema_riego' | 'camara_fria' | 'caldera' | 'herramienta_mayor';
  brandModel: string;
  acquisitionDate: string;
  value: number;
  lastMaintenance: string;
  nextMaintenance: string;
  status: 'operativo' | 'requiere_servicio' | 'en_taller';
}

// Personnel & HR
export interface Worker {
  id: string;
  code: string;
  name: string;
  role: string;
  team: string;
  dailyRate: number;
  phone: string;
  hireDate: string;
  active: boolean;
  attendanceToday: 'presente' | 'retardo' | 'falta' | 'permiso';
  stemsHarvestedWeek?: number;
  efficiencyRating: number; // 1-100
}

// Sales & Commercialization
export interface Customer {
  id: string;
  name: string;
  type: 'mayorista' | 'floreria' | 'distribuidor' | 'exportacion';
  channel: 'Central de Abasto' | 'Local' | 'Regional' | 'Exportación';
  contactPhone: string;
  email: string;
  city: string;
  creditDays: number;
  creditLimit: number;
  currentBalance: number;
}

export interface SalesOrder {
  id: string;
  orderNumber: string;
  date: string;
  customerId: string;
  customerName: string;
  channel: string;
  variety: string;
  grade: string;
  packages25: number;
  totalStems: number;
  unitPricePerPackage: number;
  totalAmount: number;
  paymentType: 'contado' | 'credito';
  dueDate: string;
  status: 'pendiente' | 'empacado' | 'enviado' | 'entregado' | 'pagado';
  paidAmount: number;
}

// Financials & Directorship
export interface BankAccount {
  id: string;
  bankName: string;
  accountType: 'cheques' | 'debito' | 'efectivo_caja' | 'tarjeta_credito';
  accountNumber: string;
  balance: number;
  currency: string;
}

export interface FinancialMovement {
  id: string;
  date: string;
  type: 'ingreso' | 'egreso' | 'transferencia' | 'prestamo' | 'amortizacion';
  scope: 'empresarial' | 'personal'; // separación de gastos personales vs de negocio
  category: string;
  amount: number;
  description: string;
  bankAccountId: string;
  reconciled: boolean;
  moduleId?: string;
}

export interface ActiveLoan {
  id: string;
  institution: string;
  totalAmount: number;
  outstandingBalance: number;
  interestRateAnnual: number;
  monthlyPayment: number;
  termMonths: number;
  remainingMonths: number;
  collateral: string; // garantía
  nextDueDate: string;
}

// Audit log entry
export interface AuditLogEntry {
  id: string;
  timestamp: string;
  userRole: UserRole;
  action: string;
  details: string;
}

// ==================== BITÁCORA DIARIA DE OPERACIONES AGRÍCOLAS ====================

export type BitacoraCategory =
  | 'labores_culturales'
  | 'aplicaciones_foliares'
  | 'riego'
  | 'monitoreo'
  | 'control_produccion'
  | (string & {});

export const BITACORA_UNITS = [
  'Santa Cruz',
  'Saúl',
  'Tlapizaco',
] as const;

export type BitacoraUnitName = (typeof BITACORA_UNITS)[number];

export const BITACORA_UNIT_GENERAL_MODULES = [
  'Santa Cruz (General — Toda la Unidad)',
  'Saúl (General — Toda la Unidad)',
  'Tlapizaco (General — Toda la Unidad)',
] as const;

export const BITACORA_MODULES = [
  'Santa Cruz Módulo 1',
  'Santa Cruz Módulo 2',
  'Saúl Módulo 1',
  'Saúl Módulo 2',
  'Tlapizaco Módulo 1',
  'Tlapizaco Módulo 2',
  'Tlapizaco Módulo 3',
] as const;

export type BitacoraModuleName =
  | (typeof BITACORA_MODULES)[number]
  | (typeof BITACORA_UNIT_GENERAL_MODULES)[number];

export const isGeneralUnitScope = (moduleName?: string): boolean =>
  /\(General\s*[—-]\s*Toda la Unidad\)/i.test(moduleName || '');

export const getUnitFromBitacoraScope = (moduleName?: string): BitacoraUnitName | '' => {
  const clean = (moduleName || '').toLowerCase();
  if (clean.includes('santa cruz')) return 'Santa Cruz';
  if (clean.includes('saúl') || clean.includes('saul')) return 'Saúl';
  if (clean.includes('tlapizaco') || clean.includes('tlapisaco') || clean.includes('lapisaco')) {
    return 'Tlapizaco';
  }
  return '';
};

export const BITACORA_ACTIVITY_SUGGESTIONS = [
  'Deshojar',
  'Tutorear',
  'Dar toque de hoja',
  'Desmalezar (a mano)',
  'Desmalezar (con azadón)',
  'Retirar vástagos y palos secos',
  'Limpieza de la planta, podas y pinch',
  'Limpieza general',
  'Aplicaciones foliares',
  'Fertilizaciones granuladas',
  'Picar el suelo para descompactar',
  'Manejo de cortinas',
  'Subir tierra (con motocultor)',
  'Subir tierra (con pala)',
  'Chapeo o aplicación de herbicidas en exteriores',
  'Mantenimiento y lavado de los sistemas de riego',
  'Mantenimiento de los anillos de cortinas y tensores',
] as const;

export type BitacoraStatus = 'pendiente' | 'en_proceso' | 'terminado';

export interface BitacoraEntry {
  id: string;
  category: BitacoraCategory;
  entryDate: string; // YYYY-MM-DD
  moduleName: string;
  activity: string;
  personnelCount: number;
  progressPercent: number; // 0 - 100
  status: BitacoraStatus;
  notes?: string;
  extraData?: Record<string, any>;
  createdBy?: string;
  sortOrder: number;
  createdAt: string;
  updatedAt?: string;
}

// ==================== APLICACIONES FOLIARES (APLICACIÓN GENERAL + PARCHONEO) ====================

export type FoliarDoseUnit = 'ml' | 'g' | 'kg' | 'L';
export type FoliarProductPresentation = 'liquido' | 'polvo';

export const FOLIAR_DOSE_UNITS: FoliarDoseUnit[] = ['ml', 'g', 'kg', 'L'];

export const FOLIAR_PRODUCTION_UNITS = [
  { id: 'santa_cruz', name: 'Unidad de Producción Santa Cruz', shortName: 'Santa Cruz', defaultWaterLiters: 1000 },
  { id: 'saul', name: 'Unidad de Producción Saúl', shortName: 'Saúl', defaultWaterLiters: 400 },
  { id: 'tlapizaco', name: 'Unidad de Producción Tlapizaco', shortName: 'Tlapizaco', defaultWaterLiters: 400 },
] as const;

export const FOLIAR_PARCHONEO_MODULES = [
  'Santa Cruz Módulo 1',
  'Santa Cruz Módulo 2',
  'Saúl Módulo 1',
  'Saúl Módulo 2',
  'Tlapizaco Módulo 1',
  'Tlapizaco Módulo 2',
  'Tlapizaco Módulo 3',
] as const;

export const FOLIAR_OBJECTIVE_SUGGESTIONS = [
  'Cenicilla',
  'Peronospora',
  'Botrytis',
  'Araña roja',
  'Trips',
  'Mosca blanca',
  'Pulgón',
  'Roya',
  'Adherente / Coadyuvante',
  'Nutrición foliar',
] as const;

export interface FoliarGeneralProductRow {
  id: string;
  productId: string;
  productName: string;
  activeIngredient?: string;
  objective: string;
  dose: number;
  unit: FoliarDoseUnit;
  calculatedCost: number;
  /** Conversión automática según dosis recomendada y volumen de agua de la unidad */
  autoCalc?: boolean;
  recommendedDose?: number;
  recommendedDoseUnit?: FoliarDoseUnit;
  recommendedWaterLiters?: number;
}

export interface FoliarGeneralUnitBlock {
  unitId: string;
  unitName: string;
  waterLiters: number;
  rows: FoliarGeneralProductRow[];
  unitTotalCost: number;
}

export interface FoliarGeneralApplication {
  id: string;
  applicationDate: string; // YYYY-MM-DD
  units: FoliarGeneralUnitBlock[];
  totalWaterLiters: number;
  totalProductsCount: number;
  grandTotalCost: number;
  notes?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface FoliarParchoneoEntry {
  id: string;
  applicationDate: string; // YYYY-MM-DD
  moduleName: string;
  variety: string;
  waterLiters: number;
  productId: string;
  productName: string;
  activeIngredient?: string;
  objective: string;
  baseDoseAmount: number;
  baseDoseUnit: FoliarDoseUnit;
  baseWaterLiters: number;
  calculatedDose: number;
  unitCostApplied: number; // Costo por unidad base usada (ml/g/kg/L)
  calculatedCost: number;
  notes?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt?: string;
}

// ==================== APARTADO DE RIEGO (ASPERSIÓN / REGADERA / PASILLO) ====================

export type IrrigationApplicationMethod = 'aspersion' | 'regadera' | 'pasillo';

export const IRRIGATION_APPLICATION_METHODS: Array<{
  id: IrrigationApplicationMethod;
  label: string;
  description: string;
}> = [
  { id: 'aspersion', label: 'Aspersión', description: 'Aplicación por sistema de aspersión' },
  { id: 'regadera', label: 'Regadera', description: 'Aplicación dirigida con regadera / manguera' },
  { id: 'pasillo', label: 'Pasillo', description: 'Aplicación o desinfección en pasillos' },
];

export const IRRIGATION_OBJECTIVE_SUGGESTIONS = [
  'Fertirrigación / Nutrición',
  'Enraizamiento',
  'Control preventivo de raíz (Drench)',
  'Ajuste de pH / Acidificación',
  'Lavado de sales',
  'Bioestimulante radicular',
  'Humectante / Surfactante de suelo',
  'Desinfección de pasillo',
  'Control de hongos de suelo',
] as const;

export interface IrrigationProductRow {
  id: string;
  productId: string;
  productName: string;
  activeIngredient?: string;
  objective: string;
  dose: number;
  unit: FoliarDoseUnit;
  calculatedCost: number;
}

export interface IrrigationApplication {
  id: string;
  applicationDate: string; // YYYY-MM-DD
  moduleName: string;
  applicationMethod: IrrigationApplicationMethod;
  waterLiters: number;
  rows: IrrigationProductRow[];
  totalCost: number;
  notes?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt?: string;
}

// ==================== CROQUIS INTERACTIVO Y MONITOREO DE CAMPO ====================

export type CroquisUnitId = 'santa_cruz' | 'saul' | 'tlapizaco';

export type MonitoringSeverity = 'baja' | 'media' | 'alta';

export type MonitoringStatus = 'activo' | 'controlado';

export const MONITORING_FINDING_SUGGESTIONS = [
  'Araña roja (Tetranychus)',
  'Trips (Frankliniella)',
  'Cenicilla (Oídio)',
  'Peronospora (Mildiú velloso)',
  'Botrytis (Moho gris)',
  'Mosca blanca',
  'Pulgón',
  'Roya',
  'Minador de hoja',
  'Deficiencia nutricional',
  'Estrés hídrico / Falla de riego',
  'Daño mecánico / Clima',
] as const;

export const MONITORING_ACTION_SUGGESTIONS = [
  'Parchoneo localizado',
  'Aplicación general foliar',
  'Control en riego (Drench)',
  'Poda sanitaria / Deshoje',
  'Monitoreo preventivo (seguimiento)',
  'Ajuste de ventilación / cortinas',
  'Revisión de goteros / manguera',
] as const;

export interface MonitoringPin {
  id: string;
  monitoringDate: string; // YYYY-MM-DD
  unitId: CroquisUnitId;
  unitName: string; // Santa Cruz | Saúl | Tlapizaco
  moduleNumber: number; // 1 | 2 | 3
  moduleName: string; // ej. "Santa Cruz Módulo 1"
  section: 'A' | 'B';
  aisleNumber: number; // Pasillo / cama exacto del croquis
  variety: string; // Variedad asignada a ese pasillo
  positionPercent: number; // 0-100 a lo largo del pasillo (0=izquierda, 100=derecha)
  positionMeters?: number; // Metro aproximado a lo largo del pasillo
  pestOrFinding: string; // Plaga, enfermedad o hallazgo
  severity: MonitoringSeverity;
  incidencePercent: number; // 0-100 % de incidencia observada
  recommendedAction?: string; // Acción sugerida (Parchoneo, Aplicación general, etc.)
  status: MonitoringStatus; // activo | controlado
  inspectorName?: string; // Responsable del monitoreo
  notes?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt?: string;
}

// ==================== LISTA DE PRECIOS DE INSUMOS (EXCEL / SUPABASE) ====================

export interface SupplyPriceListItem {
  id: string;
  supplierName: string; // Proveedor
  productName: string; // Producto
  presentation: string; // Presentación
  priceMxn: number | null; // Precio (MXN) — null cuando está pendiente por confirmar
  observations: string; // Observaciones
  activeIngredient: string; // Ingrediente activo / composición
  objective?: string; // Objetivo (plaga o enfermedad a tratar)
  createdAt: string;
  updatedAt?: string;
}

// ==================== DESPENSA Y COMEDOR (PLANEADOR SEMANAL AUTOMÁTICO) ====================

export type PantryCategory =
  | 'verdura'
  | 'carne'
  | 'tienda'
  | 'cremeria'
  | 'tortilleria'
  | 'refrigerio'
  | 'aseo'
  | 'otros';

export type PantryRoundingMode = 'integer' | 'quarter' | 'tenth' | 'exact';

export const PANTRY_CATEGORY_META: Record<
  PantryCategory,
  { label: string; shortLabel: string; order: number }
> = {
  verdura: { label: 'Verdura y Fruta', shortLabel: 'Verdura', order: 1 },
  carne: { label: 'Carnicería y Pollo', shortLabel: 'Carne', order: 2 },
  cremeria: { label: 'Cremería y Lácteos', shortLabel: 'Cremería', order: 3 },
  tienda: { label: 'Tienda y Abarrotes', shortLabel: 'Tienda', order: 4 },
  tortilleria: { label: 'Tortillería y Masa', shortLabel: 'Tortillería', order: 5 },
  refrigerio: { label: 'Refrigerios y Bebidas', shortLabel: 'Refrigerio', order: 6 },
  aseo: { label: 'Artículos de Aseo', shortLabel: 'Aseo', order: 7 },
  otros: { label: 'Otros / Botanas', shortLabel: 'Otros', order: 8 },
};

export interface PantryProductItem {
  id: string;
  name: string;
  category: PantryCategory;
  unit: string; // 'kg' | 'g' | 'L' | 'pza' | 'bolsa' | 'sobre' | 'paq' | 'caja' | 'docena' | 'mxn'
  unitPrice: number; // Precio unitario de referencia ($ MXN)
  roundingMode: PantryRoundingMode;
  defaultWeeklyQty?: number;
  notes?: string;
  active: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface PantryIngredientLine {
  id: string;
  catalogId?: string;
  name: string;
  category: PantryCategory;
  quantity: number; // Cantidad para la base del menú (14 personas comida / 13 refrigerio)
  unit: string;
  roundingMode?: PantryRoundingMode;
  scaleBasis?: 'meals' | 'snacks' | 'fixed'; // Escala por trabajadores comida, refrigerio o fijo semanal
}

export interface PantryDayMenu {
  dayKey: 'lunes' | 'martes' | 'miercoles' | 'jueves' | 'viernes' | 'sabado';
  dayLabel: string;
  mainDish: string;
  starter: string;
  beansNote: string;
  snackTitle: string;
  mainIngredients: PantryIngredientLine[];
  starterIngredients: PantryIngredientLine[];
  snackIngredients: PantryIngredientLine[];
}

export interface PantryWeekMenu {
  id: string; // 'semana-1' | 'semana-2' | 'semana-3' | 'semana-4'
  weekNumber: number;
  title: string;
  baseMealsWorkers: number; // default 14
  baseSnackWorkers: number; // default 13
  days: PantryDayMenu[];
  weeklyBasics: PantryIngredientLine[]; // Frijol, cebolla, ajo, aceite, tortilla, Knorr, sobres agua, etc.
  weeklyCleaning: PantryIngredientLine[]; // Brilosa, Clarasol, Downy, Ariel
  notes?: string;
  updatedAt?: string;
}

export interface PantryPurchaseLine {
  catalogId?: string;
  name: string;
  category: PantryCategory;
  unit: string;
  baseQty: number;
  scaledQty: number;
  kitchenStock: number;
  qtyToBuy: number;
  unitPrice: number;
  actualSubtotal: number;
  checked: boolean;
  sources?: string[];
}

export interface PantryWeeklyPurchase {
  id: string;
  purchaseDate: string; // YYYY-MM-DD
  weekStartDate: string; // YYYY-MM-DD
  weekEndDate: string; // YYYY-MM-DD
  menuWeekId: string;
  menuWeekTitle: string;
  workersMealsCount: number;
  workersSnackCount: number;
  includeSnacks: boolean;
  includeCleaning: boolean;
  items: PantryPurchaseLine[];
  estimatedTotal: number;
  actualTotal: number;
  categoryTotals: Record<string, number>;
  linkedSupplyPurchaseId?: string;
  status: 'planeada' | 'comprada';
  notes?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt?: string;
}

// ==================== PRESUPUESTO MENSUAL VS. GASTO REAL (3_GASTOS) ====================

export type MonthlyBudgetCategoryKey =
  | 'mano_obra'
  | 'insumos_agricolas'
  | 'materiales_empaque'
  | 'gastos_directos_despensa'
  | 'gastos_indirectos'
  | 'herramienta'
  | (string & {});

export interface MonthlyBudgetCategoryItem {
  key: MonthlyBudgetCategoryKey;
  label: string;
  description: string;
  monthlyBudget: number;
  isAnnual?: boolean; // Si es presupuesto anual (ej. Herramienta $80,000/año ÷ 12 = $6,666.67/mes)
  annualBudget?: number; // Monto anual antes de prorratear entre 12 meses
  manualExtraSpent?: number; // Gasto adicional capturado manualmente en el mes (ej. luz, internet, herramienta no capturada en proveedores)
  isCustom?: boolean; // Partida personalizada agregada por el administrador
}

export interface MonthlyBudgetConfig {
  id: string; // ej. 'presupuesto-mensual-aroma'
  periodKey: string; // 'general' o 'YYYY-MM'
  title: string;
  weeklyPackagesTarget: number; // 1306
  weeklyStemsTarget: number; // 31344
  categories: MonthlyBudgetCategoryItem[];
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

// ==================== BITÁCORA: CONTROL DE PRODUCCIÓN (PRODUCTIVIDAD EN SACOS POR MÓDULO Y VARIEDAD) ====================

export type BitacoraProductionUnitId = 'santa_cruz' | 'saul' | 'tlapizaco';

export interface BitacoraProductionSlot {
  key: string; // Clave estable ej. 'sc-m1-freedom'
  unitId: BitacoraProductionUnitId;
  unitName: string; // 'Santa Cruz' | 'Saúl' | 'Tlapizaco'
  moduleNumber: number; // 1 | 2 | 3
  moduleLabel: string; // 'Módulo 1' | 'Módulo 2' | 'Módulo 3'
  sectionLabel: string; // 'Sec. A y B' | 'Sec. A' | 'Sec. B'
  variety: string; // Nombre canónico de variedad ej. 'Freedom', 'Hermosa'
  displayLabel: string; // Etiqueta visible en tabla ej. 'Hermosa (Sec. A)'
}

export interface BitacoraProductionCut {
  id: string;
  cutDate: string; // YYYY-MM-DD
  weekKey: string; // ej. '2026-W49'
  monthKey: string; // ej. '2026-12'
  entries: Record<string, number>; // slot.key -> No. de sacos cortados
  totalSacks: number;
  unitTotals: Record<string, number>; // unitId -> total sacos
  varietyTotals: Record<string, number>; // variety -> total sacos
  responsibleName?: string;
  notes?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt?: string;
}

// ==================== ALMACÉN GENERAL (EQUIPOS, HERRAMIENTAS Y MATERIALES) ====================

export type WarehouseAssetCategory =
  | 'equipo_maquinaria'
  | 'herramienta'
  | 'material_trabajo'
  | 'epp'
  | 'refacciones'
  | 'otros';

export type WarehouseAssetCondition = 'operativo' | 'mantenimiento' | 'danado';

export interface WarehouseAsset {
  id: string;
  code: string;
  name: string;
  category: WarehouseAssetCategory;
  unit: string; // pza, juego, rollo, metro, caja, kg, L, par
  location: string; // Bodega Central, Santa Cruz, Saúl, Tlapizaco
  condition: WarehouseAssetCondition;
  stock: number;
  minStock: number;
  unitCost: number;
  notes?: string;
  active: boolean;
  createdAt: string;
  updatedAt?: string;
}

export type WarehouseMovementType = 'entrada' | 'salida';

export type WarehouseMovementReason =
  | 'compra_reposicion'
  | 'devolucion_trabajador'
  | 'ajuste_entrada'
  | 'entrega_trabajador'
  | 'asignacion_modulo'
  | 'consumo_material'
  | 'baja_dano'
  | 'ajuste_salida';

export interface WarehouseMovement {
  id: string;
  movementDate: string; // YYYY-MM-DD
  assetId: string;
  assetName: string;
  assetUnit: string;
  movementType: WarehouseMovementType;
  reason: WarehouseMovementReason;
  quantity: number;
  unitCostSnapshot?: number;
  responsibleName: string;
  unitLocation?: string;
  notes?: string;
  createdBy?: string;
  createdAt: string;
}






