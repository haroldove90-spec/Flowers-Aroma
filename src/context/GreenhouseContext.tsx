import React, { createContext, useContext, useState, useEffect, useMemo, useRef } from 'react';
import {
  UserRole,
  GreenhouseModule,
  CulturalTask,
  IrrigationLog,
  PestMonitoring,
  PhytosanitaryApplication,
  HarvestRecord,
  InventoryItem,
  EquipmentAsset,
  Worker,
  Customer,
  SalesOrder,
  BankAccount,
  FinancialMovement,
  ActiveLoan,
  AuditLogEntry,
  AromaFlowerSheetEntry,
  AromaProduct,
  DailyProductionEntry,
  DailySalesEntry,
  AppUser,
  PayrollEmployee,
  PayrollWeekEntry,
  EmployeeLoanMovement,
  EmployeeAdjustment,
  Supplier,
  SupplierPayment,
  SalesPoint,
  SalesClient,
  TruckLoad,
  RemissionNote,
  ClientPayment,
  SupplyItem,
  SupplyPurchase,
  GreenhouseApplication,
  BitacoraEntry,
  FoliarGeneralApplication,
  FoliarParchoneoEntry,
  IrrigationApplication,
  MonitoringPin,
  SupplyPriceListItem,
  PantryProductItem,
  PantryWeekMenu,
  PantryWeeklyPurchase,
  MonthlyBudgetConfig,
  BitacoraProductionCut,
  WarehouseAsset,
  WarehouseMovement,
  AppModuleId,
  APP_MODULES_CONFIG,
  DEFAULT_PRODUCTION_MODULES,
  ROLES,
  getUserRoleDisplayInfo,
} from '../types/greenhouse';
import {
  INITIAL_MODULES,
  INITIAL_TASKS,
  INITIAL_IRRIGATION,
  INITIAL_PEST_MONITORING,
  INITIAL_APPLICATIONS,
  INITIAL_HARVEST,
  INITIAL_INVENTORY,
  INITIAL_EQUIPMENT,
  INITIAL_WORKERS,
  INITIAL_CUSTOMERS,
  INITIAL_ORDERS,
  INITIAL_ACCOUNTS,
  INITIAL_MOVEMENTS,
  INITIAL_LOANS,
  INITIAL_AUDIT_LOGS,
  INITIAL_AROMA_FLOWER_SHEETS,
  INITIAL_AROMA_PRODUCTS,
  INITIAL_DAILY_PRODUCTIONS,
  INITIAL_DAILY_SALES,
  INITIAL_APP_USERS,
  INITIAL_PAYROLL_EMPLOYEES,
  INITIAL_PAYROLL_WEEKS,
  INITIAL_EMPLOYEE_LOANS,
  INITIAL_EMPLOYEE_ADJUSTMENTS,
  INITIAL_SUPPLIERS,
  INITIAL_SUPPLIER_PAYMENTS,
  INITIAL_SALES_POINTS,
  INITIAL_SALES_CLIENTS,
  INITIAL_TRUCK_LOADS,
  INITIAL_REMISSION_NOTES,
  INITIAL_CLIENT_PAYMENTS,
  INITIAL_SUPPLY_ITEMS,
  INITIAL_SUPPLY_PURCHASES,
  INITIAL_GREENHOUSE_APPLICATIONS,
} from '../data/mockData';
import {
  DEFAULT_PANTRY_CATALOG,
  DEFAULT_PANTRY_WEEK_MENUS,
  DEFAULT_MONTHLY_BUDGET_CONFIG,
  normalizeMonthlyBudgetConfig,
} from '../data/pantryDefaultMenus';
import {
  getPosPortalInstanceFromUrl,
  isPosPortalPath,
  normalizePosUrlIfNeeded,
  navigateToPortal,
  PortalMode,
  PosPortalInstance,
  POS_INSTANCE_CONFIG,
} from '../utils/posPortal';
import {
  convertDoseToStoredUnit,
  normalizeFoliarUnit,
  round4,
} from '../utils/foliarCalculations';
import {
  computeBitacoraCutTotals,
  getIsoWeekKey,
} from '../data/bitacoraProductionLayout';
import {
  DEFAULT_SUPABASE_KEY,
  DEFAULT_SUPABASE_URL,
  SupabaseSyncStatus,
  SupabaseTestResult,
  clearTablesInSupabase,
  deleteRowFromSupabase,
  fetchAllFromSupabase,
  getSupabaseClient,
  resetCatalogBalancesInSupabase,
  mapAccountToDb,
  mapAppUserFromDb,
  mapAppUserToDb,
  mapApplicationToDb,
  mapAromaProductFromDb,
  mapAromaProductToDb,
  mapAuditToDb,
  mapAromaSheetToDb,
  mapClientPaymentFromDb,
  mapClientPaymentToDb,
  mapCustomerToDb,
  mapDailyProductionFromDb,
  mapDailyProductionToDb,
  mapDailySaleFromDb,
  mapDailySaleToDb,
  mapEmployeeAdjustmentFromDb,
  mapEmployeeAdjustmentToDb,
  mapEmployeeLoanFromDb,
  mapEmployeeLoanToDb,
  mapEquipmentToDb,
  mapGreenhouseApplicationFromDb,
  mapGreenhouseApplicationToDb,
  mapBitacoraEntryFromDb,
  mapBitacoraEntryToDb,
  mapFoliarGeneralFromDb,
  mapFoliarGeneralToDb,
  mapFoliarParchoneoFromDb,
  mapFoliarParchoneoToDb,
  mapIrrigationApplicationFromDb,
  mapIrrigationApplicationToDb,
  mapMonitoringPinFromDb,
  mapMonitoringPinToDb,
  mapSupplyPriceListFromDb,
  mapSupplyPriceListToDb,
  mapPantryProductFromDb,
  mapPantryProductToDb,
  mapPantryWeekMenuFromDb,
  mapPantryWeekMenuToDb,
  mapPantryWeeklyPurchaseFromDb,
  mapPantryWeeklyPurchaseToDb,
  mapMonthlyBudgetConfigFromDb,
  mapMonthlyBudgetConfigToDb,
  mapBitacoraProductionCutFromDb,
  mapBitacoraProductionCutToDb,
  mapHarvestToDb,
  mapInventoryToDb,
  mapIrrigationToDb,
  mapLoanToDb,
  mapModuleToDb,
  mapMovementToDb,
  mapOrderToDb,
  mapPayrollEmployeeFromDb,
  mapPayrollEmployeeToDb,
  mapPayrollWeekFromDb,
  mapPayrollWeekToDb,
  mapPestToDb,
  mapRemissionNoteFromDb,
  mapRemissionNoteToDb,
  mapSalesClientFromDb,
  mapSalesClientToDb,
  mapSalesPointFromDb,
  mapSalesPointToDb,
  mapSupplierFromDb,
  mapSupplierToDb,
  mapSupplierPaymentFromDb,
  mapSupplierPaymentToDb,
  mapSupplyItemFromDb,
  mapSupplyItemToDb,
  mapSupplyPurchaseFromDb,
  mapSupplyPurchaseToDb,
  mapTaskToDb,
  mapTruckLoadFromDb,
  mapTruckLoadToDb,
  mapWarehouseAssetFromDb,
  mapWarehouseAssetToDb,
  mapWarehouseMovementFromDb,
  mapWarehouseMovementToDb,
  mapWorkerToDb,
  normalizeSupabaseUrl,
  pushAllLocalToSupabase,
  testSupabaseConnection,
  upsertRowsToSupabase,
  upsertSingleRecordToSupabase,
} from '../lib/supabase';

export interface GeneralInventoryRow {
  productId: string;
  productName: string;
  captureMode: 'lar_med_chi' | 'direct_total';
  producedLar: number;
  producedMed: number;
  producedChi: number;
  producedTotal: number;
  dispatchedLar: number;
  dispatchedMed: number;
  dispatchedChi: number;
  dispatchedTotal: number;
  availableLar: number;
  availableMed: number;
  availableChi: number;
  availableTotal: number;
  byProducer: Record<string, number>;
}

interface SupabaseConfig {
  url: string;
  anonKey: string;
  isConnected: boolean;
}

interface OfflineOperation {
  id: string;
  table: string;
  op: 'upsert' | 'delete';
  payload?: Record<string, any>;
  recordId?: string;
}

interface GreenhouseContextType {
  // Authentication & Users
  currentUser: AppUser | null;
  appUsers: AppUser[];
  login: (
    username: string,
    password: string,
    options?: { posOnly?: boolean }
  ) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  canAccessRole: (role: UserRole) => boolean;
  hasFullAccess: (user?: AppUser | null) => boolean;
  getAllowedModulesForUser: (user?: AppUser | null) => AppModuleId[];
  canAccessModule: (moduleId: string) => boolean;
  getDefaultAllowedView: (user?: AppUser | null) => string;
  saveAppUser: (
    userInput: Omit<AppUser, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<{
    ok: boolean;
    error?: string;
    cloudSynced?: boolean;
    cloudError?: string;
    user?: AppUser;
  }>;
  updateCurrentProfile: (
    updates: Partial<AppUser>
  ) => Promise<{ ok: boolean; error?: string; cloudSynced?: boolean; cloudError?: string }>;
  deleteAppUser: (id: string) => Promise<{ ok: boolean; error?: string; cloudSynced?: boolean }>;

  // Navigation & Role
  activeRole: UserRole | null;
  setActiveRole: (role: UserRole | null) => void;
  activeView: string;
  setActiveView: (view: string) => void;
  isPosPortal: boolean;
  posPortalInstance: PosPortalInstance | null;
  switchPortal: (mode: PortalMode) => void;

  // Data Collections
  modules: GreenhouseModule[];
  tasks: CulturalTask[];
  irrigation: IrrigationLog[];
  pestMonitoring: PestMonitoring[];
  applications: PhytosanitaryApplication[];
  harvest: HarvestRecord[];
  inventory: InventoryItem[];
  equipment: EquipmentAsset[];
  workers: Worker[];
  customers: Customer[];
  orders: SalesOrder[];
  bankAccounts: BankAccount[];
  movements: FinancialMovement[];
  loans: ActiveLoan[];
  auditLogs: AuditLogEntry[];
  offlineQueue: OfflineOperation[];

  // Aroma Flowers Sheets (Legacy 7 Modules)
  aromaSheets: AromaFlowerSheetEntry[];
  saveAromaSheet: (sheet: Omit<AromaFlowerSheetEntry, 'id' | 'createdAt'>, existingId?: string) => void;
  deleteAromaSheet: (id: string) => void;

  // Dynamic Catalog of Products & Daily Production by Employee
  aromaProducts: AromaProduct[];
  saveAromaProduct: (
    product: Omit<AromaProduct, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<{ ok: boolean; error?: string; cloudSynced?: boolean; cloudError?: string }>;
  deleteAromaProduct: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;

  dailyProductions: DailyProductionEntry[];
  saveDailyProduction: (
    entry: Omit<DailyProductionEntry, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<{ entry: DailyProductionEntry; cloudSynced: boolean; cloudError?: string }>;
  deleteDailyProduction: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;

  dailySales: DailySalesEntry[];
  saveDailySale: (
    entry: Omit<DailySalesEntry, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<{ entry: DailySalesEntry; cloudSynced: boolean; cloudError?: string }>;
  deleteDailySale: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;

  // Empleados, Nómina Semanal, Préstamos y Pagos a Proveedores
  payrollEmployees: PayrollEmployee[];
  savePayrollEmployee: (
    empInput: Omit<PayrollEmployee, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<{
    ok: boolean;
    error?: string;
    employee?: PayrollEmployee;
    cloudSynced?: boolean;
    cloudError?: string;
  }>;
  setPayrollEmployeeActive: (
    id: string,
    active: boolean,
    terminationReason?: string
  ) => Promise<{ ok: boolean; cloudSynced?: boolean }>;
  deletePayrollEmployee: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;

  payrollWeeks: PayrollWeekEntry[];
  savePayrollWeek: (
    weekInput: Omit<PayrollWeekEntry, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
    syncLoanBalances?: boolean
  ) => Promise<{ entry: PayrollWeekEntry; cloudSynced: boolean; cloudError?: string }>;
  deletePayrollWeek: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;

  employeeLoans: EmployeeLoanMovement[];
  addEmployeeLoanMovement: (
    input: Omit<EmployeeLoanMovement, 'id' | 'balanceAfter' | 'createdAt' | 'updatedAt'>
  ) => Promise<{ ok: boolean; error?: string; movement?: EmployeeLoanMovement; cloudSynced?: boolean; cloudError?: string }>;
  deleteEmployeeLoanMovement: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;

  employeeAdjustments: EmployeeAdjustment[];
  saveEmployeeAdjustment: (
    input: Omit<EmployeeAdjustment, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<{ ok: boolean; error?: string; entry?: EmployeeAdjustment; cloudSynced?: boolean; cloudError?: string }>;
  deleteEmployeeAdjustment: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;
  markEmployeeAdjustmentsApplied: (
    ids: string[],
    payrollWeekId: string,
    weekLabel: string
  ) => Promise<void>;

  suppliers: Supplier[];
  saveSupplier: (
    input: Omit<Supplier, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<{ ok: boolean; error?: string; entry?: Supplier; cloudSynced?: boolean; cloudError?: string }>;
  deleteSupplier: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;

  supplierPayments: SupplierPayment[];
  saveSupplierPayment: (
    input: Omit<SupplierPayment, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<{ entry: SupplierPayment; cloudSynced: boolean; cloudError?: string }>;
  deleteSupplierPayment: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;

  // Inventario General Único (Calculado en tiempo real: Producción - Cargas/Ventas)
  generalInventory: GeneralInventoryRow[];

  // Puntos de Venta, Clientes, Cargas de Camioneta, Notas de Remisión y Cuentas por Cobrar
  salesPoints: SalesPoint[];
  saveSalesPoint: (
    input: Omit<SalesPoint, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<{ ok: boolean; entry?: SalesPoint; error?: string; cloudSynced?: boolean; cloudError?: string }>;
  deleteSalesPoint: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;

  salesClients: SalesClient[];
  saveSalesClient: (
    input: Omit<SalesClient, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<{ ok: boolean; entry?: SalesClient; error?: string; cloudSynced?: boolean; cloudError?: string }>;
  deleteSalesClient: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;

  truckLoads: TruckLoad[];
  saveTruckLoad: (
    input: Omit<TruckLoad, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<{ entry: TruckLoad; cloudSynced: boolean; cloudError?: string }>;
  deleteTruckLoad: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;

  remissionNotes: RemissionNote[];
  saveRemissionNote: (
    input: Omit<RemissionNote, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<{ entry: RemissionNote; cloudSynced: boolean; cloudError?: string }>;
  deleteRemissionNote: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;

  clientPayments: ClientPayment[];
  addClientPayment: (
    input: Omit<ClientPayment, 'id' | 'balanceAfter' | 'createdAt' | 'updatedAt'>
  ) => Promise<{ ok: boolean; entry?: ClientPayment; error?: string; cloudSynced?: boolean; cloudError?: string }>;
  deleteClientPayment: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;

  // Insumos por Área, Compras y Aplicaciones Foliares / Fertilización en Invernaderos
  supplyItems: SupplyItem[];
  saveSupplyItem: (
    input: Omit<SupplyItem, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<{ ok: boolean; entry?: SupplyItem; error?: string; cloudSynced?: boolean; cloudError?: string }>;
  deleteSupplyItem: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;

  supplyPurchases: SupplyPurchase[];
  addSupplyPurchase: (
    input: Omit<SupplyPurchase, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<{ ok: boolean; entry?: SupplyPurchase; cloudSynced?: boolean; cloudError?: string }>;
  deleteSupplyPurchase: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;

  greenhouseApplications: GreenhouseApplication[];
  addGreenhouseApplication: (
    input: Omit<GreenhouseApplication, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<{ ok: boolean; entry?: GreenhouseApplication; cloudSynced?: boolean; cloudError?: string }>;
  deleteGreenhouseApplication: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;

  // Bitácora diaria de operaciones agrícolas
  bitacoraEntries: BitacoraEntry[];
  saveBitacoraEntry: (
    input: Omit<BitacoraEntry, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<{ ok: boolean; entry?: BitacoraEntry; cloudSynced?: boolean; cloudError?: string }>;
  deleteBitacoraEntry: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;

  // Aplicaciones Foliares (Aplicación General por Unidad + Parchoneo con Regla de Tres)
  foliarGeneralApplications: FoliarGeneralApplication[];
  saveFoliarGeneralApplication: (
    input: Omit<FoliarGeneralApplication, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<{ ok: boolean; entry?: FoliarGeneralApplication; cloudSynced?: boolean; cloudError?: string }>;
  deleteFoliarGeneralApplication: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;

  foliarParchoneos: FoliarParchoneoEntry[];
  saveFoliarParchoneo: (
    input: Omit<FoliarParchoneoEntry, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<{ ok: boolean; entry?: FoliarParchoneoEntry; cloudSynced?: boolean; cloudError?: string }>;
  deleteFoliarParchoneo: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;

  // Apartado de Riego (Aspersión / Regadera / Pasillo)
  irrigationApplications: IrrigationApplication[];
  saveIrrigationApplication: (
    input: Omit<IrrigationApplication, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<{ ok: boolean; entry?: IrrigationApplication; cloudSynced?: boolean; cloudError?: string }>;
  deleteIrrigationApplication: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;

  // Monitoreo Visual en Croquis (Marcadores por Unidad / Módulo / Sección / Pasillo)
  monitoringPins: MonitoringPin[];
  saveMonitoringPin: (
    input: Omit<MonitoringPin, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<{ ok: boolean; entry?: MonitoringPin; cloudSynced?: boolean; cloudError?: string }>;
  deleteMonitoringPin: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;

  // Lista de Precios de Insumos (Importación / Exportación Excel + Supabase)
  supplyPriceList: SupplyPriceListItem[];
  saveSupplyPriceListItem: (
    input: Omit<SupplyPriceListItem, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<{ ok: boolean; entry?: SupplyPriceListItem; cloudSynced?: boolean; missingTable?: boolean; cloudError?: string }>;
  importSupplyPriceList: (
    items: Array<Omit<SupplyPriceListItem, 'id' | 'createdAt' | 'updatedAt'>>,
    mode: 'append' | 'replace'
  ) => Promise<{
    ok: boolean;
    importedCount: number;
    cloudSynced: boolean;
    missingTable?: boolean;
    cloudError?: string;
  }>;
  deleteSupplyPriceListItem: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;
  clearSupplyPriceList: () => Promise<{ ok: boolean; cloudSynced?: boolean; cloudError?: string }>;

  // Despensa y Comedor (Catálogo, Menú Rotativo 4 Semanas y Compras Semanales)
  pantryCatalog: PantryProductItem[];
  savePantryProduct: (
    input: Omit<PantryProductItem, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<{ ok: boolean; entry?: PantryProductItem; cloudSynced?: boolean; missingTable?: boolean; cloudError?: string }>;
  deletePantryProduct: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;
  pantryWeekMenus: PantryWeekMenu[];
  savePantryWeekMenu: (
    menu: PantryWeekMenu
  ) => Promise<{ ok: boolean; entry?: PantryWeekMenu; cloudSynced?: boolean; missingTable?: boolean; cloudError?: string }>;
  pantryWeeklyPurchases: PantryWeeklyPurchase[];
  savePantryWeeklyPurchase: (
    input: Omit<PantryWeeklyPurchase, 'id' | 'createdAt' | 'updatedAt'>,
    options?: { existingId?: string; syncToSupplyPurchases?: boolean; updateCatalogPrices?: boolean }
  ) => Promise<{ ok: boolean; entry?: PantryWeeklyPurchase; cloudSynced?: boolean; missingTable?: boolean; cloudError?: string }>;
  deletePantryWeeklyPurchase: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;
  restoreDefaultPantryData: () => Promise<{ ok: boolean; cloudSynced: boolean; missingTable?: boolean; cloudError?: string }>;

  // Presupuesto Mensual vs. Gasto Real (3_Gastos)
  monthlyBudgetConfig: MonthlyBudgetConfig;
  saveMonthlyBudgetConfig: (
    config: MonthlyBudgetConfig
  ) => Promise<{ ok: boolean; entry?: MonthlyBudgetConfig; cloudSynced?: boolean; missingTable?: boolean; cloudError?: string }>;

  // Bitácora: Control de Producción (Sacos por Unidad, Módulo y Variedad)
  bitacoraProductionCuts: BitacoraProductionCut[];
  saveBitacoraProductionCut: (
    input: {
      cutDate: string;
      entries: Record<string, number>;
      responsibleName?: string;
      notes?: string;
    },
    existingId?: string
  ) => Promise<{ ok: boolean; entry?: BitacoraProductionCut; cloudSynced?: boolean; missingTable?: boolean; cloudError?: string }>;
  deleteBitacoraProductionCut: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;

  // Almacén General (Equipos, Herramientas y Materiales de Trabajo + Entradas/Salidas)
  warehouseAssets: WarehouseAsset[];
  warehouseMovements: WarehouseMovement[];
  saveWarehouseAsset: (
    input: Omit<WarehouseAsset, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<{ ok: boolean; entry?: WarehouseAsset; cloudSynced?: boolean; missingTable?: boolean; cloudError?: string }>;
  deleteWarehouseAsset: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;
  addWarehouseMovement: (
    input: Omit<WarehouseMovement, 'id' | 'createdAt' | 'assetName' | 'assetUnit' | 'unitCostSnapshot'>
  ) => Promise<{ ok: boolean; entry?: WarehouseMovement; cloudSynced?: boolean; missingTable?: boolean; cloudError?: string }>;
  deleteWarehouseMovement: (id: string) => Promise<{ ok: boolean; cloudSynced?: boolean }>;

  refreshFromSupabase: () => Promise<boolean>;

  // Mutators
  addModule: (mod: GreenhouseModule) => void;
  updateModule: (mod: GreenhouseModule) => void;
  deleteModule: (id: string) => void;

  addTask: (task: CulturalTask) => void;
  updateTask: (task: CulturalTask) => void;

  addIrrigation: (log: IrrigationLog) => void;
  addPestMonitoring: (item: PestMonitoring) => void;
  addApplication: (app: PhytosanitaryApplication) => void;

  addHarvest: (record: HarvestRecord) => void;
  updateHarvest: (record: HarvestRecord) => void;

  addInventoryItem: (item: InventoryItem) => void;
  updateInventoryStock: (id: string, newStock: number) => void;

  addWorker: (worker: Worker) => void;
  updateWorkerAttendance: (id: string, status: Worker['attendanceToday']) => void;

  addCustomer: (cust: Customer) => void;
  addOrder: (order: SalesOrder) => void;
  updateOrderStatus: (orderId: string, status: SalesOrder['status']) => void;

  addFinancialMovement: (movement: FinancialMovement) => void;
  addLoan: (loan: ActiveLoan) => void;

  addAuditLog: (action: string, details: string) => void;

  // Demo Data Management & Supabase
  demoDataCleared: boolean;
  clearAllDemoData: (options?: {
    includeCatalogs?: boolean;
    includeProducts?: boolean;
  }) => Promise<{
    ok: boolean;
    clearedSupabase: boolean;
    clearedTablesCount: number;
    message: string;
  }>;
  restoreDemoData: () => void;
  neverShowDemoAgain: boolean;
  setNeverShowDemoAgain: (val: boolean) => void;

  // Supabase Integration State
  supabaseConfig: SupabaseConfig;
  supabaseStatus: SupabaseSyncStatus;
  supabaseMessage: string;
  isSyncingSupabase: boolean;
  saveSupabaseConfig: (url: string, key: string) => void;
  testSupabase: (overrideUrl?: string, overrideKey?: string) => Promise<SupabaseTestResult>;
  syncAllToSupabase: () => Promise<{ ok: boolean; syncedCount: number; message: string }>;
  generateSupabaseSql: () => string;
  generateSupabaseCleanupSql: () => string;

  // Backup
  exportDataJson: () => string;
  importDataJson: (jsonStr: string) => boolean;

  // Offline
  isOnline: boolean;
  syncOfflineQueue: () => Promise<void>;
}

const STORAGE_KEY_PREFIX = 'aroma_flowers_';

const GreenhouseContext = createContext<GreenhouseContextType | undefined>(undefined);

export const GreenhouseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Never auto-load sample/demo records in browser; Supabase is the single source of truth
  const storedDemoCleared = localStorage.getItem(`${STORAGE_KEY_PREFIX}demo_cleared`) !== 'false';
  const storedNeverShow = localStorage.getItem(`${STORAGE_KEY_PREFIX}never_show_demo`) !== 'false';

  const [demoDataCleared, setDemoDataCleared] = useState<boolean>(storedDemoCleared || storedNeverShow);
  const [neverShowDemoAgain, setNeverShowDemoAgainState] = useState<boolean>(storedNeverShow);

  // Users & Session State (respects deletions; only falls back to INITIAL_APP_USERS if storage is empty)
  const [appUsers, setAppUsers] = useState<AppUser[]>(() => {
    const local = localStorage.getItem(`${STORAGE_KEY_PREFIX}app_users`);
    if (local) {
      try {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch {
        return INITIAL_APP_USERS;
      }
    }
    return INITIAL_APP_USERS;
  });

  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    return localStorage.getItem(`${STORAGE_KEY_PREFIX}session_user_id`);
  });

  const currentUser = appUsers.find((u) => u.id === currentUserId && u.active !== false) || null;

  // Dedicated POS Portal (/pos, /pos-1, /pos-2) mode detection & URL sync
  const [posPortalInstance, setPosPortalInstance] = useState<PosPortalInstance | null>(() =>
    getPosPortalInstanceFromUrl()
  );
  const isPosPortal = posPortalInstance !== null;
  const posPortalSyncedUserRef = useRef<string | null>(null);

  // Active Role and View
  const [activeRole, setActiveRoleState] = useState<UserRole | null>(() =>
    isPosPortalPath() ? 'pos' : null
  );
  const [activeView, setActiveView] = useState<string>(() =>
    isPosPortalPath() ? 'pos_caja' : 'produccion_dia'
  );

  useEffect(() => {
    normalizePosUrlIfNeeded();
    const handlePopState = () => {
      normalizePosUrlIfNeeded();
      const nextInstance = getPosPortalInstanceFromUrl();
      setPosPortalInstance(nextInstance);
      if (!nextInstance) {
        posPortalSyncedUserRef.current = null;
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const manifestEl = document.getElementById('app-manifest-link') as HTMLLinkElement | null;
    const appleTitleEl = document.getElementById('apple-title-meta') as HTMLMetaElement | null;

    if (posPortalInstance === 'pos-1' || posPortalInstance === 'pos-2') {
      const cfg = POS_INSTANCE_CONFIG[posPortalInstance];
      document.title = `Aroma Flower ${cfg.label}`;
      if (manifestEl) manifestEl.href = `/${posPortalInstance}-manifest.webmanifest`;
      if (appleTitleEl) appleTitleEl.content = cfg.shortLabel;
    } else if (posPortalInstance === 'pos') {
      document.title = 'Aroma Flower POS - Punto de Venta';
      if (manifestEl) manifestEl.href = '/pos-manifest.webmanifest';
      if (appleTitleEl) appleTitleEl.content = 'Aroma POS';
    } else {
      document.title = 'Aroma Flower - Sistema de Gestión de Invernadero';
      if (manifestEl) manifestEl.href = '/manifest.webmanifest';
      if (appleTitleEl) appleTitleEl.content = 'Aroma Flower';
    }
  }, [posPortalInstance]);

  const switchPortal = (mode: PortalMode) => {
    const targetIsPos = mode !== 'main';
    if (targetIsPos) {
      posPortalSyncedUserRef.current = null;
    }
    navigateToPortal(mode);
    setPosPortalInstance(mode === 'main' ? null : mode);
    if (targetIsPos && currentUser) {
      const canUsePos =
        hasFullAccess(currentUser) ||
        getAllowedModulesForUser(currentUser).includes('pos_caja');
      if (canUsePos) {
        setActiveRoleState('pos');
        setActiveView('pos_caja');
        posPortalSyncedUserRef.current = currentUser.id;
      }
    } else if (mode === 'main' && currentUser) {
      if (hasFullAccess(currentUser)) {
        setActiveRoleState('admin');
        setActiveView('admin_panel');
      } else {
        setActiveRoleState(resolveUserWorkspaceRole(currentUser));
        setActiveView(getDefaultAllowedView(currentUser));
      }
    }
  };

  // Network status
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [offlineQueue, setOfflineQueue] = useState<OfflineOperation[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}offline_queue`);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return [];
      }
    }
    return [];
  });

  // Supabase Config (pre-configured with project syrchvrxkkwvwynvtzfq unless overridden in localStorage)
  const [supabaseConfig, setSupabaseConfig] = useState<SupabaseConfig>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}supabase_cfg`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.url || parsed.anonKey) {
          const cleanUrl = normalizeSupabaseUrl(parsed.url || '');
          const cleanKey = (parsed.anonKey || '').trim();
          return {
            url: cleanUrl,
            anonKey: cleanKey,
            isConnected: Boolean(cleanUrl && cleanKey),
          };
        }
      } catch {
        // fallback to default
      }
    }
    const cleanDefaultUrl = normalizeSupabaseUrl(DEFAULT_SUPABASE_URL);
    return {
      url: cleanDefaultUrl,
      anonKey: DEFAULT_SUPABASE_KEY,
      isConnected: Boolean(cleanDefaultUrl && DEFAULT_SUPABASE_KEY),
    };
  });

  const [supabaseStatus, setSupabaseStatus] = useState<SupabaseSyncStatus>('idle');
  const [supabaseMessage, setSupabaseMessage] = useState<string>('');
  const [isSyncingSupabase, setIsSyncingSupabase] = useState<boolean>(false);

  // Data Collections helper: NEVER re-seed sample/mock data in the browser.
  // Reads saved local cache (if any) and synchronizes from Supabase as single source of truth.
  const loadInitial = <T,>(key: string, _seed?: T[]): T[] => {
    const local = localStorage.getItem(`${STORAGE_KEY_PREFIX}${key}`);
    if (local) {
      try {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        return [];
      }
    }
    return [];
  };

  const [modules, setModules] = useState<GreenhouseModule[]>(() => loadInitial('modules'));
  const [tasks, setTasks] = useState<CulturalTask[]>(() => loadInitial('tasks'));
  const [irrigation, setIrrigation] = useState<IrrigationLog[]>(() => loadInitial('irrigation'));
  const [pestMonitoring, setPestMonitoring] = useState<PestMonitoring[]>(() => loadInitial('pest_monitoring'));
  const [applications, setApplications] = useState<PhytosanitaryApplication[]>(() => loadInitial('applications'));
  const [harvest, setHarvest] = useState<HarvestRecord[]>(() => loadInitial('harvest'));
  const [inventory, setInventory] = useState<InventoryItem[]>(() => loadInitial('inventory'));
  const [equipment, setEquipment] = useState<EquipmentAsset[]>(() => loadInitial('equipment'));
  const [workers, setWorkers] = useState<Worker[]>(() => loadInitial('workers'));
  const [customers, setCustomers] = useState<Customer[]>(() => loadInitial('customers'));
  const [orders, setOrders] = useState<SalesOrder[]>(() => loadInitial('orders'));
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>(() => loadInitial('bank_accounts'));
  const [movements, setMovements] = useState<FinancialMovement[]>(() => loadInitial('movements'));
  const [loans, setLoans] = useState<ActiveLoan[]>(() => loadInitial('loans'));
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => loadInitial('audit_logs'));
  const [aromaSheets, setAromaSheets] = useState<AromaFlowerSheetEntry[]>(() => loadInitial('aroma_sheets'));

  // Normalizer to fix spelling BOUEVARD -> BOULEVARD and guarantee ESTÁNDAR & MOLOTE exist when catalog is active
  const normalizeAromaProducts = (items: AromaProduct[]): AromaProduct[] => {
    const normalized = items.map((p) => {
      if (p.id === 'prod-bouevard' || p.name.trim().toUpperCase() === 'BOUEVARD') {
        return { ...p, name: 'BOULEVARD' };
      }
      return p;
    });

    if (normalized.length > 0) {
      const hasName = (target: string) =>
        normalized.some(
          (p) =>
            p.name
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '')
              .trim()
              .toUpperCase() === target
        );
      let nextOrder =
        normalized.reduce((max, p) => Math.max(max, Number(p.sortOrder || 0)), 0) + 1;
      if (!hasName('ESTANDAR')) {
        normalized.push({
          id: 'prod-estandar',
          name: 'ESTÁNDAR',
          captureMode: 'direct_total',
          sortOrder: nextOrder++,
          active: true,
          createdAt: '2026-11-09 08:00',
        });
      }
      if (!hasName('MOLOTE')) {
        normalized.push({
          id: 'prod-molote',
          name: 'MOLOTE',
          captureMode: 'direct_total',
          sortOrder: nextOrder++,
          active: true,
          createdAt: '2026-11-09 08:00',
        });
      }
    }

    return normalized.sort((a, b) => a.sortOrder - b.sortOrder);
  };

  // Catalog of Products (respects empty array if Admin deletes all products; Supabase is source of truth)
  const [aromaProducts, setAromaProducts] = useState<AromaProduct[]>(() => {
    const local = localStorage.getItem(`${STORAGE_KEY_PREFIX}app_products`);
    if (local !== null) {
      try {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed)) {
          return normalizeAromaProducts(parsed);
        }
      } catch {
        return [];
      }
    }
    return [];
  });

  // Daily Production Entries by employee and date
  const [dailyProductions, setDailyProductions] = useState<DailyProductionEntry[]>(() =>
    loadInitial('daily_productions')
  );

  // Daily Sales Entries (Resumen de Ventas CEDA CDMX)
  const [dailySales, setDailySales] = useState<DailySalesEntry[]>(() =>
    loadInitial('daily_sales')
  );

  // Empleados de Nómina & Directorio (sin recargar muestra en navegador)
  const [payrollEmployees, setPayrollEmployees] = useState<PayrollEmployee[]>(() =>
    loadInitial('payroll_employees')
  );

  // Nóminas Semanales (Módulo Pagos)
  const [payrollWeeks, setPayrollWeeks] = useState<PayrollWeekEntry[]>(() =>
    loadInitial('payroll_weeks')
  );

  // Préstamos y Descuentos de Empleados
  const [employeeLoans, setEmployeeLoans] = useState<EmployeeLoanMovement[]>(() =>
    loadInitial('employee_loans')
  );

  // Incidencias de Nómina: Descuentos por Faltas, Otros Descuentos, Bonos de Productividad y Comisiones
  const [employeeAdjustments, setEmployeeAdjustments] = useState<EmployeeAdjustment[]>(() =>
    loadInitial('employee_adjustments')
  );

  // Catálogo Formal de Proveedores (sin recargar muestra en navegador)
  const [suppliers, setSuppliers] = useState<Supplier[]>(() => loadInitial('suppliers'));

  // Pagos a Proveedores y Otros Gastos
  const [supplierPayments, setSupplierPayments] = useState<SupplierPayment[]>(() =>
    loadInitial('supplier_payments')
  );

  // Puntos de Venta (sin recargar muestra en navegador)
  const [salesPoints, setSalesPoints] = useState<SalesPoint[]>(() => loadInitial('sales_points'));

  // Clientes Comerciales y Cuentas por Cobrar (sin recargar muestra en navegador)
  const [salesClients, setSalesClients] = useState<SalesClient[]>(() => loadInitial('sales_clients'));
  const salesClientsRef = useRef<SalesClient[]>(salesClients);
  salesClientsRef.current = salesClients;

  // Cargas de Camioneta y Gastos de Viaje (Prorrateo)
  const [truckLoads, setTruckLoads] = useState<TruckLoad[]>(() => loadInitial('truck_loads'));

  // Notas de Remisión (Tablet / Vendedor / Contado-Crédito-Depósito)
  const [remissionNotes, setRemissionNotes] = useState<RemissionNote[]>(() =>
    loadInitial('remission_notes')
  );

  // Abonos y Pagos a Cuenta de Clientes
  const [clientPayments, setClientPayments] = useState<ClientPayment[]>(() =>
    loadInitial('client_payments')
  );

  // Catálogo de Insumos por Área (sin recargar muestra en navegador)
  const [supplyItems, setSupplyItems] = useState<SupplyItem[]>(() => loadInitial('supply_items'));
  const supplyItemsRef = useRef<SupplyItem[]>(supplyItems);
  supplyItemsRef.current = supplyItems;

  // Compras de Insumos
  const [supplyPurchases, setSupplyPurchases] = useState<SupplyPurchase[]>(() =>
    loadInitial('supply_purchases')
  );

  // Aplicaciones Foliares y Fertilización en Invernaderos
  const [greenhouseApplications, setGreenhouseApplications] = useState<GreenhouseApplication[]>(() =>
    loadInitial('greenhouse_applications')
  );

  // Bitácora diaria de operaciones agrícolas (Labores culturales, Aplicaciones foliares, Riego, Monitoreo)
  const [bitacoraEntries, setBitacoraEntries] = useState<BitacoraEntry[]>(() => {
    const local = localStorage.getItem(`${STORAGE_KEY_PREFIX}bitacora_entries`);
    if (local) {
      try {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        return [];
      }
    }
    return [];
  });

  // Aplicaciones Foliares (Aplicación General + Parchoneo)
  const [foliarGeneralApplications, setFoliarGeneralApplications] = useState<
    FoliarGeneralApplication[]
  >(() => {
    const local = localStorage.getItem(`${STORAGE_KEY_PREFIX}foliar_general_applications`);
    if (local) {
      try {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        return [];
      }
    }
    return [];
  });

  const [foliarParchoneos, setFoliarParchoneos] = useState<FoliarParchoneoEntry[]>(() => {
    const local = localStorage.getItem(`${STORAGE_KEY_PREFIX}foliar_parchoneos`);
    if (local) {
      try {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        return [];
      }
    }
    return [];
  });

  // Apartado de Riego (Aspersión / Regadera / Pasillo)
  const [irrigationApplications, setIrrigationApplications] = useState<IrrigationApplication[]>(() => {
    const local = localStorage.getItem(`${STORAGE_KEY_PREFIX}irrigation_applications`);
    if (local) {
      try {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        return [];
      }
    }
    return [];
  });

  // Monitoreo Visual en Croquis (Marcadores por Unidad / Módulo / Sección / Pasillo)
  const [monitoringPins, setMonitoringPins] = useState<MonitoringPin[]>(() => {
    const local = localStorage.getItem(`${STORAGE_KEY_PREFIX}monitoring_pins`);
    if (local) {
      try {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        return [];
      }
    }
    return [];
  });

  // Lista de Precios de Insumos (Importación / Exportación Excel + Supabase)
  const [supplyPriceList, setSupplyPriceList] = useState<SupplyPriceListItem[]>(() => {
    const local = localStorage.getItem(`${STORAGE_KEY_PREFIX}supply_price_list`);
    if (local) {
      try {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        return [];
      }
    }
    return [];
  });

  // Despensa y Comedor: Catálogo base (inicializado con los productos limpios del cliente si nunca se guardó antes)
  const [pantryCatalog, setPantryCatalog] = useState<PantryProductItem[]>(() => {
    const local = localStorage.getItem(`${STORAGE_KEY_PREFIX}pantry_catalog`);
    if (local !== null) {
      try {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        return DEFAULT_PANTRY_CATALOG;
      }
    }
    return DEFAULT_PANTRY_CATALOG;
  });

  // Despensa y Comedor: Menú rotativo de 4 semanas
  const [pantryWeekMenus, setPantryWeekMenus] = useState<PantryWeekMenu[]>(() => {
    const local = localStorage.getItem(`${STORAGE_KEY_PREFIX}pantry_week_menus`);
    if (local !== null) {
      try {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {
        return DEFAULT_PANTRY_WEEK_MENUS;
      }
    }
    return DEFAULT_PANTRY_WEEK_MENUS;
  });

  // Despensa y Comedor: Historial de compras semanales
  const [pantryWeeklyPurchases, setPantryWeeklyPurchases] = useState<PantryWeeklyPurchase[]>(() => {
    const local = localStorage.getItem(`${STORAGE_KEY_PREFIX}pantry_weekly_purchases`);
    if (local) {
      try {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        return [];
      }
    }
    return [];
  });

  // Presupuesto Mensual Operativo (6 rubros de 3_Gastos.csv + metas semanales; Herramienta anual ÷ 12)
  const [monthlyBudgetConfig, setMonthlyBudgetConfig] = useState<MonthlyBudgetConfig>(() => {
    const local = localStorage.getItem(`${STORAGE_KEY_PREFIX}monthly_budget_config`);
    if (local) {
      try {
        const parsed = JSON.parse(local);
        if (parsed && Array.isArray(parsed.categories) && parsed.categories.length > 0) {
          return normalizeMonthlyBudgetConfig(parsed);
        }
      } catch {
        return DEFAULT_MONTHLY_BUDGET_CONFIG;
      }
    }
    return DEFAULT_MONTHLY_BUDGET_CONFIG;
  });

  // Bitácora: Control de Producción en campo (Sacos por unidad, módulo y variedad)
  const [bitacoraProductionCuts, setBitacoraProductionCuts] = useState<BitacoraProductionCut[]>(() => {
    const local = localStorage.getItem(`${STORAGE_KEY_PREFIX}bitacora_production_cuts`);
    if (local) {
      try {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        return [];
      }
    }
    return [];
  });

  // Almacén General (Equipos, Herramientas y Materiales de Trabajo)
  const [warehouseAssets, setWarehouseAssets] = useState<WarehouseAsset[]>(() => {
    const local = localStorage.getItem(`${STORAGE_KEY_PREFIX}warehouse_assets`);
    if (local) {
      try {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        return [];
      }
    }
    return [];
  });

  const [warehouseMovements, setWarehouseMovements] = useState<WarehouseMovement[]>(() => {
    const local = localStorage.getItem(`${STORAGE_KEY_PREFIX}warehouse_movements`);
    if (local) {
      try {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        return [];
      }
    }
    return [];
  });

  // Inventario General Único (Consolidado Producción - Cargas de Camioneta - Remisiones Directas)
  const generalInventory = useMemo<GeneralInventoryRow[]>(() => {
    const map = new Map<string, GeneralInventoryRow>();
    const orderMap = new Map<string, number>();

    [...aromaProducts]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .forEach((p, idx) => {
        const key = p.name.trim().toUpperCase();
        orderMap.set(key, p.sortOrder || idx + 1);
        map.set(key, {
          productId: p.id,
          productName: p.name,
          captureMode: p.captureMode,
          producedLar: 0,
          producedMed: 0,
          producedChi: 0,
          producedTotal: 0,
          dispatchedLar: 0,
          dispatchedMed: 0,
          dispatchedChi: 0,
          dispatchedTotal: 0,
          availableLar: 0,
          availableMed: 0,
          availableChi: 0,
          availableTotal: 0,
          byProducer: {},
        });
      });

    const getOrCreate = (
      productId: string,
      productName: string,
      captureMode: 'lar_med_chi' | 'direct_total' = 'lar_med_chi'
    ) => {
      const key = productName.trim().toUpperCase();
      let row = map.get(key);
      if (!row) {
        row = {
          productId: productId || `var-${key}`,
          productName: productName.trim().toUpperCase(),
          captureMode,
          producedLar: 0,
          producedMed: 0,
          producedChi: 0,
          producedTotal: 0,
          dispatchedLar: 0,
          dispatchedMed: 0,
          dispatchedChi: 0,
          dispatchedTotal: 0,
          availableLar: 0,
          availableMed: 0,
          availableChi: 0,
          availableTotal: 0,
          byProducer: {},
        };
        map.set(key, row);
      }
      return row;
    };

    dailyProductions.forEach((entry) => {
      const prodLabel = entry.employeeName || entry.employeeUsername || 'Sin asignar';
      entry.rows.forEach((r) => {
        const row = getOrCreate(r.productId, r.productName, r.captureMode);
        if (row.captureMode === 'direct_total' || r.captureMode === 'direct_total') {
          const t = Number(r.total || 0);
          row.producedTotal += t;
          row.byProducer[prodLabel] = (row.byProducer[prodLabel] || 0) + t;
        } else {
          const lar = Number(r.lar || 0);
          const med = Number(r.med || 0);
          const chi = Number(r.chi || 0);
          const tot = lar + med + chi;
          row.producedLar += lar;
          row.producedMed += med;
          row.producedChi += chi;
          row.producedTotal += tot;
          if (tot > 0) {
            row.byProducer[prodLabel] = (row.byProducer[prodLabel] || 0) + tot;
          }
        }
      });
    });

    truckLoads.forEach((load) => {
      load.rows.forEach((r) => {
        const row = getOrCreate(r.productId, r.productName, r.captureMode);
        if (row.captureMode === 'direct_total' || r.captureMode === 'direct_total') {
          row.dispatchedTotal += Number(r.total || 0);
        } else {
          const lar = Number(r.lar || 0);
          const med = Number(r.med || 0);
          const chi = Number(r.chi || 0);
          row.dispatchedLar += lar;
          row.dispatchedMed += med;
          row.dispatchedChi += chi;
          row.dispatchedTotal += lar + med + chi;
        }
      });
    });

    remissionNotes.forEach((note) => {
      if (!note.deductsInventory) return;
      note.rows.forEach((r) => {
        const row = getOrCreate(r.productId, r.productName, 'lar_med_chi');
        const lar = Number(r.lar || 0);
        const med = Number(r.med || 0);
        const chi = Number(r.chi || 0);
        const tot = Number(r.totalPackages || lar + med + chi);
        if (row.captureMode === 'direct_total') {
          row.dispatchedTotal += tot;
        } else {
          row.dispatchedLar += lar;
          row.dispatchedMed += med;
          row.dispatchedChi += chi;
          row.dispatchedTotal += tot;
        }
      });
    });

    return Array.from(map.values())
      .map((row) => ({
        ...row,
        availableLar: row.producedLar - row.dispatchedLar,
        availableMed: row.producedMed - row.dispatchedMed,
        availableChi: row.producedChi - row.dispatchedChi,
        availableTotal: row.producedTotal - row.dispatchedTotal,
      }))
      .sort((a, b) => {
        const oa = orderMap.get(a.productName.trim().toUpperCase()) ?? 999;
        const ob = orderMap.get(b.productName.trim().toUpperCase()) ?? 999;
        return oa - ob || a.productName.localeCompare(b.productName);
      });
  }, [aromaProducts, dailyProductions, truckLoads, remissionNotes]);

  // Sync online status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Save changes to localStorage
  const saveState = (key: string, value: any) => {
    try {
      localStorage.setItem(`${STORAGE_KEY_PREFIX}${key}`, JSON.stringify(value));
    } catch (e) {
      console.error(`Error saving ${key}:`, e);
    }
  };

  const enqueueOfflineOp = (op: Omit<OfflineOperation, 'id'>) => {
    setOfflineQueue((prev) => {
      const updated: OfflineOperation[] = [
        ...prev,
        { ...op, id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
      ];
      saveState('offline_queue', updated);
      return updated;
    });
  };

  const onlyAromaFlowers = ROLES.every(
    (r) =>
      r.id === 'admin' ||
      r.id === 'ventas' ||
      r.id === 'bitacora' ||
      r.id === 'produccion' ||
      r.enabled === false
  );

  const pushUpsertToSupabase = async (
    table: string,
    payload: Record<string, any>
  ): Promise<{ ok: boolean; error?: string; savedRow?: Record<string, any> }> => {
    if (!supabaseConfig.isConnected) {
      return { ok: false, error: 'Supabase no está configurado.' };
    }
    const ACTIVE_AROMA_TABLES = new Set([
      'app_users',
      'app_products',
      'daily_productions',
      'daily_sales',
      'payroll_employees',
      'payroll_weeks',
      'employee_loans',
      'employee_adjustments',
      'suppliers',
      'supplier_payments',
      'sales_points',
      'sales_clients',
      'truck_loads',
      'remission_notes',
      'client_payments',
      'supply_items',
      'supply_purchases',
      'greenhouse_applications',
      'bitacora_entries',
      'foliar_general_applications',
      'foliar_parchoneos',
      'irrigation_applications',
      'monitoring_pins',
      'supply_price_list',
      'pantry_catalog',
      'pantry_week_menus',
      'pantry_weekly_purchases',
      'monthly_budget_configs',
      'bitacora_production_cuts',
      'warehouse_assets',
      'warehouse_movements',
    ]);
    if (onlyAromaFlowers && !ACTIVE_AROMA_TABLES.has(table)) {
      return { ok: true };
    }
    if (!isOnline) {
      enqueueOfflineOp({ table, op: 'upsert', payload });
      return { ok: false, error: 'Sin conexión a internet; guardado en cola offline.' };
    }
    const client = getSupabaseClient(supabaseConfig.url, supabaseConfig.anonKey);
    if (!client) {
      return { ok: false, error: 'Cliente Supabase inválido.' };
    }
    const res = await upsertSingleRecordToSupabase(client, table, payload);
    if (res.ok) {
      setSupabaseStatus('connected');
      setSupabaseMessage('Conectado a Supabase');
      return { ok: true, savedRow: res.savedRow };
    }
    if (res.missingTable) {
      setSupabaseStatus('missing_tables');
      setSupabaseMessage(`Falta la tabla "${table}" en Supabase.`);
    } else {
      setSupabaseMessage(`Error al guardar en "${table}": ${res.error || 'Error desconocido'}`);
    }
    enqueueOfflineOp({ table, op: 'upsert', payload });
    return { ok: false, error: res.error || 'Error al sincronizar con Supabase.' };
  };

  const pushDeleteToSupabase = async (
    table: string,
    recordId: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!supabaseConfig.isConnected) {
      return { ok: false, error: 'Supabase no está configurado.' };
    }
    const ACTIVE_AROMA_TABLES = new Set([
      'app_users',
      'app_products',
      'daily_productions',
      'daily_sales',
      'payroll_employees',
      'payroll_weeks',
      'employee_loans',
      'employee_adjustments',
      'suppliers',
      'supplier_payments',
      'sales_points',
      'sales_clients',
      'truck_loads',
      'remission_notes',
      'client_payments',
      'supply_items',
      'supply_purchases',
      'greenhouse_applications',
      'bitacora_entries',
      'foliar_general_applications',
      'foliar_parchoneos',
      'irrigation_applications',
      'monitoring_pins',
      'supply_price_list',
      'pantry_catalog',
      'pantry_week_menus',
      'pantry_weekly_purchases',
      'monthly_budget_configs',
      'bitacora_production_cuts',
      'warehouse_assets',
      'warehouse_movements',
    ]);
    if (onlyAromaFlowers && !ACTIVE_AROMA_TABLES.has(table)) {
      return { ok: true };
    }
    if (!isOnline) {
      enqueueOfflineOp({ table, op: 'delete', recordId });
      return { ok: false, error: 'Sin conexión; eliminación en cola offline.' };
    }
    const client = getSupabaseClient(supabaseConfig.url, supabaseConfig.anonKey);
    if (!client) return { ok: false, error: 'Cliente Supabase inválido.' };
    const res = await deleteRowFromSupabase(client, table, recordId);
    if (!res.ok) {
      if (res.missingTable) setSupabaseStatus('missing_tables');
      enqueueOfflineOp({ table, op: 'delete', recordId });
      return { ok: false, error: res.error };
    }
    return { ok: true };
  };

  const getPendingTables = (): Set<string> => {
    const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}offline_queue`);
    const set = new Set<string>();
    if (!saved) return set;
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        parsed.forEach((op: OfflineOperation) => set.add(op.table));
      }
    } catch {
      // ignore
    }
    return set;
  };

  const applyRemoteSnapshot = (snap: Awaited<ReturnType<typeof fetchAllFromSupabase>>) => {
    setSupabaseStatus(snap.status);
    if (snap.status === 'missing_tables') {
      setSupabaseMessage('Faltan crear/actualizar las tablas en Supabase. Ejecuta el SQL actualizado.');
    } else if (snap.status === 'error') {
      setSupabaseMessage('Error al consultar Supabase. Verifica tu conexión o políticas RLS.');
      return;
    } else {
      setSupabaseMessage('Conectado a Supabase');
    }
    const pendingTables = getPendingTables();

    if (snap.aromaSheets !== undefined) {
      setAromaSheets(snap.aromaSheets);
      saveState('aroma_sheets', snap.aromaSheets);
    }
    if (snap.appUsers && snap.appUsers.length > 0 && !pendingTables.has('app_users')) {
      setAppUsers(snap.appUsers);
      saveState('app_users', snap.appUsers);
    }
    if (snap.aromaProducts !== undefined && !pendingTables.has('app_products')) {
      const sorted = normalizeAromaProducts(snap.aromaProducts);
      setAromaProducts(sorted);
      saveState('app_products', sorted);
    }
    if (snap.dailyProductions !== undefined && !pendingTables.has('daily_productions')) {
      setDailyProductions(snap.dailyProductions);
      saveState('daily_productions', snap.dailyProductions);
    }
    if (snap.dailySales !== undefined && !pendingTables.has('daily_sales')) {
      setDailySales(snap.dailySales);
      saveState('daily_sales', snap.dailySales);
    }
    if (snap.payrollEmployees !== undefined && !pendingTables.has('payroll_employees')) {
      setPayrollEmployees(snap.payrollEmployees);
      saveState('payroll_employees', snap.payrollEmployees);
    }
    if (snap.payrollWeeks !== undefined && !pendingTables.has('payroll_weeks')) {
      setPayrollWeeks(snap.payrollWeeks);
      saveState('payroll_weeks', snap.payrollWeeks);
    }
    if (snap.employeeLoans !== undefined && !pendingTables.has('employee_loans')) {
      setEmployeeLoans(snap.employeeLoans);
      saveState('employee_loans', snap.employeeLoans);
    }
    if (snap.employeeAdjustments !== undefined && !pendingTables.has('employee_adjustments')) {
      setEmployeeAdjustments(snap.employeeAdjustments);
      saveState('employee_adjustments', snap.employeeAdjustments);
    }
    if (snap.suppliers !== undefined && !pendingTables.has('suppliers')) {
      setSuppliers(snap.suppliers);
      saveState('suppliers', snap.suppliers);
    }
    if (snap.supplierPayments !== undefined && !pendingTables.has('supplier_payments')) {
      setSupplierPayments(snap.supplierPayments);
      saveState('supplier_payments', snap.supplierPayments);
    }
    if (snap.salesPoints !== undefined && !pendingTables.has('sales_points')) {
      setSalesPoints(snap.salesPoints);
      saveState('sales_points', snap.salesPoints);
    }
    if (snap.salesClients !== undefined && !pendingTables.has('sales_clients')) {
      setSalesClients(snap.salesClients);
      saveState('sales_clients', snap.salesClients);
    }
    if (snap.truckLoads !== undefined && !pendingTables.has('truck_loads')) {
      setTruckLoads(snap.truckLoads);
      saveState('truck_loads', snap.truckLoads);
    }
    if (snap.remissionNotes !== undefined && !pendingTables.has('remission_notes')) {
      setRemissionNotes(snap.remissionNotes);
      saveState('remission_notes', snap.remissionNotes);
    }
    if (snap.clientPayments !== undefined && !pendingTables.has('client_payments')) {
      setClientPayments(snap.clientPayments);
      saveState('client_payments', snap.clientPayments);
    }
    if (snap.supplyItems !== undefined && !pendingTables.has('supply_items')) {
      setSupplyItems(snap.supplyItems);
      saveState('supply_items', snap.supplyItems);
    }
    if (snap.supplyPurchases !== undefined && !pendingTables.has('supply_purchases')) {
      setSupplyPurchases(snap.supplyPurchases);
      saveState('supply_purchases', snap.supplyPurchases);
    }
    if (snap.greenhouseApplications !== undefined && !pendingTables.has('greenhouse_applications')) {
      setGreenhouseApplications(snap.greenhouseApplications);
      saveState('greenhouse_applications', snap.greenhouseApplications);
    }
    if (snap.bitacoraEntries !== undefined && !pendingTables.has('bitacora_entries')) {
      setBitacoraEntries(snap.bitacoraEntries);
      saveState('bitacora_entries', snap.bitacoraEntries);
    }
    if (
      snap.foliarGeneralApplications !== undefined &&
      !pendingTables.has('foliar_general_applications')
    ) {
      setFoliarGeneralApplications(snap.foliarGeneralApplications);
      saveState('foliar_general_applications', snap.foliarGeneralApplications);
    }
    if (snap.foliarParchoneos !== undefined && !pendingTables.has('foliar_parchoneos')) {
      setFoliarParchoneos(snap.foliarParchoneos);
      saveState('foliar_parchoneos', snap.foliarParchoneos);
    }
    if (
      snap.irrigationApplications !== undefined &&
      !pendingTables.has('irrigation_applications')
    ) {
      setIrrigationApplications(snap.irrigationApplications);
      saveState('irrigation_applications', snap.irrigationApplications);
    }
    if (
      snap.monitoringPins !== undefined &&
      !pendingTables.has('monitoring_pins')
    ) {
      setMonitoringPins(snap.monitoringPins);
      saveState('monitoring_pins', snap.monitoringPins);
    }
    if (
      snap.supplyPriceList !== undefined &&
      !pendingTables.has('supply_price_list')
    ) {
      setSupplyPriceList(snap.supplyPriceList);
      saveState('supply_price_list', snap.supplyPriceList);
    }
    if (
      snap.pantryCatalog !== undefined &&
      snap.pantryCatalog.length > 0 &&
      !pendingTables.has('pantry_catalog')
    ) {
      setPantryCatalog(snap.pantryCatalog);
      saveState('pantry_catalog', snap.pantryCatalog);
    }
    if (
      snap.pantryWeekMenus !== undefined &&
      snap.pantryWeekMenus.length > 0 &&
      !pendingTables.has('pantry_week_menus')
    ) {
      setPantryWeekMenus(snap.pantryWeekMenus);
      saveState('pantry_week_menus', snap.pantryWeekMenus);
    }
    if (
      snap.pantryWeeklyPurchases !== undefined &&
      !pendingTables.has('pantry_weekly_purchases')
    ) {
      setPantryWeeklyPurchases(snap.pantryWeeklyPurchases);
      saveState('pantry_weekly_purchases', snap.pantryWeeklyPurchases);
    }
    if (
      snap.monthlyBudgetConfigs !== undefined &&
      snap.monthlyBudgetConfigs.length > 0 &&
      !pendingTables.has('monthly_budget_configs')
    ) {
      const primaryBudget =
        snap.monthlyBudgetConfigs.find((b) => b.id === DEFAULT_MONTHLY_BUDGET_CONFIG.id) ||
        snap.monthlyBudgetConfigs[0];
      if (primaryBudget && Array.isArray(primaryBudget.categories) && primaryBudget.categories.length > 0) {
        const normalized = normalizeMonthlyBudgetConfig(primaryBudget);
        setMonthlyBudgetConfig(normalized);
        saveState('monthly_budget_config', normalized);
      }
    }
    if (
      snap.bitacoraProductionCuts !== undefined &&
      !pendingTables.has('bitacora_production_cuts')
    ) {
      setBitacoraProductionCuts(snap.bitacoraProductionCuts);
      saveState('bitacora_production_cuts', snap.bitacoraProductionCuts);
    }
    if (snap.warehouseAssets !== undefined && !pendingTables.has('warehouse_assets')) {
      setWarehouseAssets(snap.warehouseAssets);
      saveState('warehouse_assets', snap.warehouseAssets);
    }
    if (snap.warehouseMovements !== undefined && !pendingTables.has('warehouse_movements')) {
      setWarehouseMovements(snap.warehouseMovements);
      saveState('warehouse_movements', snap.warehouseMovements);
    }
    if (snap.modules) {
      setModules(snap.modules);
      saveState('modules', snap.modules);
    }
    if (snap.tasks) {
      setTasks(snap.tasks);
      saveState('tasks', snap.tasks);
    }
    if (snap.irrigation) {
      setIrrigation(snap.irrigation);
      saveState('irrigation', snap.irrigation);
    }
    if (snap.pestMonitoring) {
      setPestMonitoring(snap.pestMonitoring);
      saveState('pest_monitoring', snap.pestMonitoring);
    }
    if (snap.applications) {
      setApplications(snap.applications);
      saveState('applications', snap.applications);
    }
    if (snap.harvest) {
      setHarvest(snap.harvest);
      saveState('harvest', snap.harvest);
    }
    if (snap.inventory) {
      setInventory(snap.inventory);
      saveState('inventory', snap.inventory);
    }
    if (snap.equipment) {
      setEquipment(snap.equipment);
      saveState('equipment', snap.equipment);
    }
    if (snap.workers) {
      setWorkers(snap.workers);
      saveState('workers', snap.workers);
    }
    if (snap.customers) {
      setCustomers(snap.customers);
      saveState('customers', snap.customers);
    }
    if (snap.orders) {
      setOrders(snap.orders);
      saveState('orders', snap.orders);
    }
    if (snap.bankAccounts) {
      setBankAccounts(snap.bankAccounts);
      saveState('bank_accounts', snap.bankAccounts);
    }
    if (snap.movements) {
      setMovements(snap.movements);
      saveState('movements', snap.movements);
    }
    if (snap.loans) {
      setLoans(snap.loans);
      saveState('loans', snap.loans);
    }
    if (snap.auditLogs) {
      setAuditLogs(snap.auditLogs);
      saveState('audit_logs', snap.auditLogs);
    }
  };

  const flushOfflineQueue = async (client: NonNullable<ReturnType<typeof getSupabaseClient>>) => {
    const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}offline_queue`);
    if (!raw) return;
    let queue: OfflineOperation[] = [];
    try {
      queue = JSON.parse(raw);
    } catch {
      return;
    }
    if (!Array.isArray(queue) || queue.length === 0) return;

    const remaining: OfflineOperation[] = [];
    let synced = 0;

    for (const item of queue) {
      if (item.op === 'upsert' && item.payload) {
        const res = await upsertSingleRecordToSupabase(client, item.table, item.payload);
        if (res.ok) synced++;
        else remaining.push(item);
      } else if (item.op === 'delete' && item.recordId) {
        const res = await deleteRowFromSupabase(client, item.table, item.recordId);
        if (res.ok) synced++;
        else remaining.push(item);
      }
    }

    setOfflineQueue(remaining);
    saveState('offline_queue', remaining);
    if (synced > 0) {
      setSupabaseStatus('connected');
      setSupabaseMessage('Conectado a Supabase');
    }
  };

  const refreshFromSupabase = async (): Promise<boolean> => {
    if (!supabaseConfig.isConnected || !isOnline) return false;
    const client = getSupabaseClient(supabaseConfig.url, supabaseConfig.anonKey);
    if (!client) return false;
    await flushOfflineQueue(client);
    const snap = await fetchAllFromSupabase(client, onlyAromaFlowers);
    applyRemoteSnapshot(snap);
    return snap.status === 'connected';
  };

  // Hydrate / check Supabase status on startup and poll every 15s for real-time employee sync
  useEffect(() => {
    if (!supabaseConfig.isConnected || !isOnline) {
      if (!supabaseConfig.isConnected) setSupabaseStatus('disconnected');
      return;
    }
    const client = getSupabaseClient(supabaseConfig.url, supabaseConfig.anonKey);
    if (!client) return;

    let cancelled = false;
    setSupabaseStatus('connecting');
    flushOfflineQueue(client)
      .then(() => fetchAllFromSupabase(client, onlyAromaFlowers))
      .then((snap) => {
        if (cancelled) return;
        applyRemoteSnapshot(snap);
      });

    const intervalId = window.setInterval(async () => {
      await flushOfflineQueue(client);
      const snap = await fetchAllFromSupabase(client, onlyAromaFlowers);
      if (!cancelled && snap.status === 'connected') {
        applyRemoteSnapshot(snap);
      }
    }, 15000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [supabaseConfig.url, supabaseConfig.anonKey, supabaseConfig.isConnected, isOnline]);

  const addAuditLog = (action: string, details: string) => {
    const newLog: AuditLogEntry = {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16),
      userRole: activeRole || 'sistema',
      action,
      details,
    };
    setAuditLogs((prev) => {
      const updated = [newLog, ...prev.slice(0, 49)];
      saveState('audit_logs', updated);
      return updated;
    });
    pushUpsertToSupabase('audit_logs', mapAuditToDb(newLog));
  };

  // Mutators
  const addModule = (mod: GreenhouseModule) => {
    setModules((prev) => {
      const updated = [mod, ...prev];
      saveState('modules', updated);
      return updated;
    });
    pushUpsertToSupabase('modules', mapModuleToDb(mod));
    addAuditLog('Alta de Módulo', `Módulo ${mod.code} - ${mod.name} (${mod.variety})`);
  };

  const updateModule = (mod: GreenhouseModule) => {
    setModules((prev) => {
      const updated = prev.map((m) => (m.id === mod.id ? mod : m));
      saveState('modules', updated);
      return updated;
    });
    pushUpsertToSupabase('modules', mapModuleToDb(mod));
    addAuditLog('Actualización de Módulo', `Módulo ${mod.code} actualizado`);
  };

  const deleteModule = (id: string) => {
    setModules((prev) => {
      const updated = prev.filter((m) => m.id !== id);
      saveState('modules', updated);
      return updated;
    });
    pushDeleteToSupabase('modules', id);
    addAuditLog('Eliminación de Módulo', `Módulo ID ${id} eliminado`);
  };

  const addTask = (task: CulturalTask) => {
    setTasks((prev) => {
      const updated = [task, ...prev];
      saveState('tasks', updated);
      return updated;
    });
    pushUpsertToSupabase('cultural_tasks', mapTaskToDb(task));
    addAuditLog('Programación de Labor', `${task.taskName} en ${task.moduleCode}`);
  };

  const updateTask = (task: CulturalTask) => {
    setTasks((prev) => {
      const updated = prev.map((t) => (t.id === task.id ? task : t));
      saveState('tasks', updated);
      return updated;
    });
    pushUpsertToSupabase('cultural_tasks', mapTaskToDb(task));
    addAuditLog('Avance de Labor', `${task.taskName} marcado ${task.status}`);
  };

  const addIrrigation = (log: IrrigationLog) => {
    setIrrigation((prev) => {
      const updated = [log, ...prev];
      saveState('irrigation', updated);
      return updated;
    });
    pushUpsertToSupabase('irrigation_logs', mapIrrigationToDb(log));
    addAuditLog('Riego y Nutrición', `${log.volumeM3}m³ en ${log.moduleCode} pH:${log.phInput} CE:${log.ecInput}`);
  };

  const addPestMonitoring = (item: PestMonitoring) => {
    setPestMonitoring((prev) => {
      const updated = [item, ...prev];
      saveState('pest_monitoring', updated);
      return updated;
    });
    pushUpsertToSupabase('pest_monitoring', mapPestToDb(item));
    addAuditLog('Monitoreo Fitosanitario', `${item.pestName} en ${item.moduleCode} severidad ${item.severity}`);
  };

  const addApplication = (app: PhytosanitaryApplication) => {
    setApplications((prev) => {
      const updated = [app, ...prev];
      saveState('applications', updated);
      return updated;
    });
    pushUpsertToSupabase('phytosanitary_applications', mapApplicationToDb(app));
    addAuditLog('Aplicación Fitosanitaria', `${app.productName} en ${app.moduleCode} ($${app.costTotal})`);
  };

  const addHarvest = (record: HarvestRecord) => {
    setHarvest((prev) => {
      const updated = [record, ...prev];
      saveState('harvest', updated);
      return updated;
    });
    pushUpsertToSupabase('harvest_records', mapHarvestToDb(record));
    addAuditLog('Corte y Clasificación', `${record.stemsCut} tallos cortados (${record.packages25Stems} bonches de 25)`);
  };

  const updateHarvest = (record: HarvestRecord) => {
    setHarvest((prev) => {
      const updated = prev.map((h) => (h.id === record.id ? record : h));
      saveState('harvest', updated);
      return updated;
    });
    pushUpsertToSupabase('harvest_records', mapHarvestToDb(record));
  };

  const addInventoryItem = (item: InventoryItem) => {
    setInventory((prev) => {
      const updated = [item, ...prev];
      saveState('inventory', updated);
      return updated;
    });
    pushUpsertToSupabase('inventory_items', mapInventoryToDb(item));
    addAuditLog('Alta en Almacén', `${item.name} (${item.stock} ${item.unit})`);
  };

  const updateInventoryStock = (id: string, newStock: number) => {
    let target: InventoryItem | undefined;
    setInventory((prev) => {
      const updated = prev.map((item) => {
        if (item.id === id) {
          target = { ...item, stock: newStock };
          return target;
        }
        return item;
      });
      saveState('inventory', updated);
      return updated;
    });
    if (target) pushUpsertToSupabase('inventory_items', mapInventoryToDb(target));
  };

  const addWorker = (worker: Worker) => {
    setWorkers((prev) => {
      const updated = [worker, ...prev];
      saveState('workers', updated);
      return updated;
    });
    pushUpsertToSupabase('workers', mapWorkerToDb(worker));
    addAuditLog('Alta de Personal', `${worker.name} (${worker.role})`);
  };

  const updateWorkerAttendance = (id: string, status: Worker['attendanceToday']) => {
    let target: Worker | undefined;
    setWorkers((prev) => {
      const updated = prev.map((w) => {
        if (w.id === id) {
          target = { ...w, attendanceToday: status };
          return target;
        }
        return w;
      });
      saveState('workers', updated);
      return updated;
    });
    if (target) pushUpsertToSupabase('workers', mapWorkerToDb(target));
  };

  const addCustomer = (cust: Customer) => {
    setCustomers((prev) => {
      const updated = [cust, ...prev];
      saveState('customers', updated);
      return updated;
    });
    pushUpsertToSupabase('customers', mapCustomerToDb(cust));
    addAuditLog('Alta de Cliente', `${cust.name} (${cust.channel})`);
  };

  const addOrder = (order: SalesOrder) => {
    setOrders((prev) => {
      const updated = [order, ...prev];
      saveState('orders', updated);
      return updated;
    });
    pushUpsertToSupabase('sales_orders', mapOrderToDb(order));
    // Add movement if paid
    if (order.paymentType === 'contado') {
      const newMov: FinancialMovement = {
        id: `mov-${Date.now()}`,
        date: order.date,
        type: 'ingreso',
        scope: 'empresarial',
        category: 'Venta de Flor',
        amount: order.totalAmount,
        description: `Cobro contado Pedido ${order.orderNumber} - ${order.customerName}`,
        bankAccountId: bankAccounts[0]?.id || 'bco-1',
        reconciled: true,
      };
      setMovements((prev) => {
        const updated = [newMov, ...prev];
        saveState('movements', updated);
        return updated;
      });
      pushUpsertToSupabase('financial_movements', mapMovementToDb(newMov));
    }
    addAuditLog('Nuevo Pedido de Venta', `Pedido ${order.orderNumber} por $${order.totalAmount} a ${order.customerName}`);
  };

  const updateOrderStatus = (orderId: string, status: SalesOrder['status']) => {
    let target: SalesOrder | undefined;
    setOrders((prev) => {
      const updated = prev.map((o) => {
        if (o.id === orderId) {
          target = { ...o, status };
          return target;
        }
        return o;
      });
      saveState('orders', updated);
      return updated;
    });
    if (target) pushUpsertToSupabase('sales_orders', mapOrderToDb(target));
  };

  const addFinancialMovement = (movement: FinancialMovement) => {
    setMovements((prev) => {
      const updated = [movement, ...prev];
      saveState('movements', updated);
      return updated;
    });
    pushUpsertToSupabase('financial_movements', mapMovementToDb(movement));
    // update bank balance
    let updatedAcc: BankAccount | undefined;
    setBankAccounts((prev) => {
      const updated = prev.map((acc) => {
        if (acc.id === movement.bankAccountId) {
          const delta = movement.type === 'ingreso' ? movement.amount : -movement.amount;
          updatedAcc = { ...acc, balance: acc.balance + delta };
          return updatedAcc;
        }
        return acc;
      });
      saveState('bank_accounts', updated);
      return updated;
    });
    if (updatedAcc) pushUpsertToSupabase('bank_accounts', mapAccountToDb(updatedAcc));
    addAuditLog('Movimiento Financiero', `${movement.type.toUpperCase()}: $${movement.amount} [${movement.scope}]`);
  };

  const addLoan = (loan: ActiveLoan) => {
    setLoans((prev) => {
      const updated = [loan, ...prev];
      saveState('loans', updated);
      return updated;
    });
    pushUpsertToSupabase('active_loans', mapLoanToDb(loan));
    addAuditLog('Registro de Préstamo', `${loan.institution} por $${loan.totalAmount}`);
  };

  // Aroma Flowers Sheets Mutators
  const saveAromaSheet = (
    sheet: Omit<AromaFlowerSheetEntry, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const savedEntry: AromaFlowerSheetEntry = existingId
      ? {
          ...sheet,
          id: existingId,
          createdAt: aromaSheets.find((item) => item.id === existingId)?.createdAt || now,
        }
      : {
          ...sheet,
          id: `sheet-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          createdAt: now,
        };

    setAromaSheets((prev) => {
      const updated = existingId
        ? prev.map((item) => (item.id === existingId ? savedEntry : item))
        : [savedEntry, ...prev];
      saveState('aroma_sheets', updated);
      return updated;
    });
    pushUpsertToSupabase('aroma_flower_sheets', mapAromaSheetToDb(savedEntry));
    addAuditLog('Aroma Flowers', `Planilla ${sheet.title} guardada (${sheet.grandTotal} tallos/paquetes)`);
  };

  const deleteAromaSheet = (id: string) => {
    setAromaSheets((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      saveState('aroma_sheets', updated);
      return updated;
    });
    pushDeleteToSupabase('aroma_flower_sheets', id);
    addAuditLog('Aroma Flowers', `Planilla eliminada (ID: ${id})`);
  };

  // ---------- Aroma Products Catalog Mutators (Admin) ----------
  const saveAromaProduct = async (
    productInput: Omit<AromaProduct, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<{ ok: boolean; error?: string; cloudSynced?: boolean; cloudError?: string }> => {
    const cleanName = productInput.name.trim().toUpperCase();
    if (!cleanName) {
      return { ok: false, error: 'El nombre del producto/variedad es obligatorio.' };
    }
    const dup = aromaProducts.find(
      (p) => p.name.trim().toUpperCase() === cleanName && p.id !== existingId
    );
    if (dup) {
      return { ok: false, error: `El producto "${cleanName}" ya existe en el catálogo.` };
    }

    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const existing = existingId ? aromaProducts.find((p) => p.id === existingId) : undefined;
    const saved: AromaProduct = {
      ...existing,
      ...productInput,
      name: cleanName,
      id: existingId || `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    setAromaProducts((prev) => {
      const updated = existingId
        ? prev.map((p) => (p.id === existingId ? saved : p))
        : [...prev, saved];
      const sorted = [...updated].sort((a, b) => a.sortOrder - b.sortOrder);
      saveState('app_products', sorted);
      return sorted;
    });

    let cloudRes = await pushUpsertToSupabase('app_products', mapAromaProductToDb(saved));
    if (
      !cloudRes.ok &&
      cloudRes.error &&
      /column .* does not exist|image_url|price_lar|price_med|price_chi/i.test(cloudRes.error)
    ) {
      // Fallback safely to base columns if user hasn't run the POS ALTER TABLE yet
      const basePayload = {
        id: saved.id,
        name: saved.name,
        capture_mode: saved.captureMode,
        sort_order: Number(saved.sortOrder || 0),
        active: saved.active !== false,
        created_at: saved.createdAt || '',
        updated_at: new Date().toISOString(),
      };
      cloudRes = await pushUpsertToSupabase('app_products', basePayload);
    }
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = mapAromaProductFromDb(cloudRes.savedRow);
      const merged: AromaProduct = {
        ...synced,
        imageUrl: synced.imageUrl ?? saved.imageUrl,
        priceLar: synced.priceLar ?? saved.priceLar,
        priceMed: synced.priceMed ?? saved.priceMed,
        priceChi: synced.priceChi ?? saved.priceChi,
      };
      setAromaProducts((prev) => {
        const updated = prev.map((p) => (p.id === saved.id ? merged : p));
        const sorted = [...updated].sort((a, b) => a.sortOrder - b.sortOrder);
        saveState('app_products', sorted);
        return sorted;
      });
    }
    addAuditLog('Catálogo de Productos', `Producto "${saved.name}" guardado`);
    return { ok: true, cloudSynced: cloudRes.ok, cloudError: cloudRes.error };
  };

  const deleteAromaProduct = async (id: string): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    setAromaProducts((prev) => {
      const updated = prev.filter((p) => p.id !== id);
      saveState('app_products', updated);
      return updated;
    });
    const res = await pushDeleteToSupabase('app_products', id);
    addAuditLog('Catálogo de Productos', `Producto eliminado (ID: ${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  // ---------- Daily Production Mutators (Empleados + Admin) ----------
  const saveDailyProduction = async (
    entryInput: Omit<DailyProductionEntry, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<{ entry: DailyProductionEntry; cloudSynced: boolean; cloudError?: string }> => {
    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const matchedSameDay =
      existingId
        ? dailyProductions.find((d) => d.id === existingId)
        : dailyProductions.find(
            (d) =>
              d.productionDate === entryInput.productionDate &&
              d.employeeUserId === entryInput.employeeUserId
          );

    const targetId =
      existingId ||
      matchedSameDay?.id ||
      `dp-${entryInput.productionDate}-${entryInput.employeeUsername.toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now().toString(36)}`;

    const saved: DailyProductionEntry = {
      ...entryInput,
      id: targetId,
      createdAt: matchedSameDay?.createdAt || now,
      updatedAt: now,
    };

    setDailyProductions((prev) => {
      const exists = prev.some((d) => d.id === saved.id);
      const updated = exists
        ? prev.map((d) => (d.id === saved.id ? saved : d))
        : [saved, ...prev];
      saveState('daily_productions', updated);
      return updated;
    });

    const cloudRes = await pushUpsertToSupabase('daily_productions', mapDailyProductionToDb(saved));
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = mapDailyProductionFromDb(cloudRes.savedRow);
      setDailyProductions((prev) => {
        const updated = prev.map((d) => (d.id === saved.id ? synced : d));
        saveState('daily_productions', updated);
        return updated;
      });
    }
    addAuditLog(
      'Producción del Día',
      `${saved.employeeName} registró ${saved.grandTotal} unidades el ${saved.productionDate}`
    );
    return { entry: saved, cloudSynced: cloudRes.ok, cloudError: cloudRes.error };
  };

  const deleteDailyProduction = async (id: string): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    setDailyProductions((prev) => {
      const updated = prev.filter((d) => d.id !== id);
      saveState('daily_productions', updated);
      return updated;
    });
    const res = await pushDeleteToSupabase('daily_productions', id);
    addAuditLog('Producción del Día (CEDA CDMX)', `Registro eliminado (ID: ${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  // ---------- Daily Sales Mutators (Resumen de Ventas CEDA CDMX) ----------
  const saveDailySale = async (
    entryInput: Omit<DailySalesEntry, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<{ entry: DailySalesEntry; cloudSynced: boolean; cloudError?: string }> => {
    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const matchedSameDay =
      existingId
        ? dailySales.find((d) => d.id === existingId)
        : dailySales.find(
            (d) =>
              d.saleDate === entryInput.saleDate &&
              d.employeeUserId === entryInput.employeeUserId
          );

    const targetId =
      existingId ||
      matchedSameDay?.id ||
      `ds-${entryInput.saleDate}-${entryInput.employeeUsername.toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now().toString(36)}`;

    const saved: DailySalesEntry = {
      ...entryInput,
      channel: entryInput.channel || 'CEDA CDMX',
      id: targetId,
      createdAt: matchedSameDay?.createdAt || now,
      updatedAt: now,
    };

    setDailySales((prev) => {
      const exists = prev.some((d) => d.id === saved.id);
      const updated = exists
        ? prev.map((d) => (d.id === saved.id ? saved : d))
        : [saved, ...prev];
      saveState('daily_sales', updated);
      return updated;
    });

    const cloudRes = await pushUpsertToSupabase('daily_sales', mapDailySaleToDb(saved));
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = mapDailySaleFromDb(cloudRes.savedRow);
      setDailySales((prev) => {
        const updated = prev.map((d) => (d.id === saved.id ? synced : d));
        saveState('daily_sales', updated);
        return updated;
      });
    }
    addAuditLog(
      'Resumen de Ventas',
      `${saved.employeeName} registró venta de ${saved.totalPackages} paq. ($${saved.totalAmount}) el ${saved.saleDate}`
    );
    return { entry: saved, cloudSynced: cloudRes.ok, cloudError: cloudRes.error };
  };

  const deleteDailySale = async (id: string): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    setDailySales((prev) => {
      const updated = prev.filter((d) => d.id !== id);
      saveState('daily_sales', updated);
      return updated;
    });
    const res = await pushDeleteToSupabase('daily_sales', id);
    addAuditLog('Resumen de Ventas', `Venta eliminada (ID: ${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  // ---------- Empleados, Nómina Semanal, Préstamos y Proveedores (Admin) ----------
  const round2 = (n: number) => Math.round((Number(n) || 0) * 100) / 100;

  const savePayrollEmployee = async (
    empInput: Omit<PayrollEmployee, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<{
    ok: boolean;
    error?: string;
    employee?: PayrollEmployee;
    cloudSynced?: boolean;
    cloudError?: string;
  }> => {
    const cleanName = empInput.fullName.trim().toUpperCase();
    if (!cleanName) {
      return { ok: false, error: 'El nombre del empleado es obligatorio.' };
    }
    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const existing = existingId ? payrollEmployees.find((e) => e.id === existingId) : undefined;
    const saved: PayrollEmployee = {
      ...empInput,
      fullName: cleanName,
      teamGroup: (empInput.teamGroup || 'AARON').trim().toUpperCase(),
      jobTitle: (empInput.jobTitle || '').trim(),
      phone: (empInput.phone || '').trim(),
      email: (empInput.email || '').trim(),
      weeklySalary: round2(empInput.weeklySalary),
      defaultBonusAmount: round2(empInput.defaultBonusAmount ?? 150),
      loanBalance: Math.max(0, round2(empInput.loanBalance)),
      id:
        existingId ||
        `emp-${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 20)}-${Date.now().toString(36)}`,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    setPayrollEmployees((prev) => {
      const exists = prev.some((e) => e.id === saved.id);
      const updated = exists
        ? prev.map((e) => (e.id === saved.id ? saved : e))
        : [...prev, saved];
      saveState('payroll_employees', updated);
      return updated;
    });

    const cloudRes = await pushUpsertToSupabase('payroll_employees', mapPayrollEmployeeToDb(saved));
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = mapPayrollEmployeeFromDb(cloudRes.savedRow);
      setPayrollEmployees((prev) => {
        const updated = prev.map((e) => (e.id === saved.id ? synced : e));
        saveState('payroll_employees', updated);
        return updated;
      });
    }
    addAuditLog('Empleados', `Empleado ${saved.fullName} (${saved.teamGroup}) guardado`);
    return {
      ok: true,
      employee: saved,
      cloudSynced: cloudRes.ok,
      cloudError: cloudRes.error,
    };
  };

  const setPayrollEmployeeActive = async (
    id: string,
    active: boolean,
    terminationReason?: string
  ): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    const existing = payrollEmployees.find((e) => e.id === id);
    if (!existing) return { ok: false };
    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const today = new Date().toISOString().slice(0, 10);
    const updatedEmp: PayrollEmployee = {
      ...existing,
      active,
      terminationDate: active ? undefined : today,
      terminationReason: active ? undefined : terminationReason?.trim() || 'Baja registrada por Admin',
      updatedAt: now,
    };

    setPayrollEmployees((prev) => {
      const updated = prev.map((e) => (e.id === id ? updatedEmp : e));
      saveState('payroll_employees', updated);
      return updated;
    });

    const cloudRes = await pushUpsertToSupabase(
      'payroll_employees',
      mapPayrollEmployeeToDb(updatedEmp)
    );

    // Also synchronize linked system credential active status if linked (prevent terminated employee login)
    if (existing.linkedUserId) {
      const linkedUser = appUsers.find((u) => u.id === existing.linkedUserId);
      if (linkedUser && linkedUser.id !== currentUser?.id) {
        const updatedUser: AppUser = {
          ...linkedUser,
          active,
          updatedAt: new Date().toISOString(),
        };
        setAppUsers((prev) => {
          const next = prev.map((u) => (u.id === updatedUser.id ? updatedUser : u));
          saveState('app_users', next);
          return next;
        });
        await pushUpsertToSupabase('app_users', mapAppUserToDb(updatedUser));
      }
    }

    addAuditLog(
      'Empleados',
      active ? `Empleado ${existing.fullName} reactivado` : `Baja de empleado ${existing.fullName}`
    );
    return { ok: true, cloudSynced: cloudRes.ok };
  };

  const deletePayrollEmployee = async (
    id: string
  ): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    setPayrollEmployees((prev) => {
      const updated = prev.filter((e) => e.id !== id);
      saveState('payroll_employees', updated);
      return updated;
    });
    const res = await pushDeleteToSupabase('payroll_employees', id);
    addAuditLog('Empleados', `Empleado eliminado (ID: ${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  const savePayrollWeek = async (
    weekInput: Omit<PayrollWeekEntry, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
    syncLoanBalances = true
  ): Promise<{ entry: PayrollWeekEntry; cloudSynced: boolean; cloudError?: string }> => {
    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const existing = existingId ? payrollWeeks.find((w) => w.id === existingId) : undefined;
    const saved: PayrollWeekEntry = {
      ...weekInput,
      id:
        existingId ||
        `pw-${weekInput.startDate}-${(weekInput.teamGroup || 'general').toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now().toString(36)}`,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    setPayrollWeeks((prev) => {
      const exists = prev.some((w) => w.id === saved.id);
      const updated = exists
        ? prev.map((w) => (w.id === saved.id ? saved : w))
        : [saved, ...prev];
      saveState('payroll_weeks', updated);
      return updated;
    });

    const cloudRes = await pushUpsertToSupabase('payroll_weeks', mapPayrollWeekToDb(saved));
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = mapPayrollWeekFromDb(cloudRes.savedRow);
      setPayrollWeeks((prev) => {
        const updated = prev.map((w) => (w.id === saved.id ? synced : w));
        saveState('payroll_weeks', updated);
        return updated;
      });
    }

    // Automatically sync employee loan balances and record deterministic loan payment movements
    if (syncLoanBalances) {
      const employeesToSync: PayrollEmployee[] = [];
      const loansToSync: EmployeeLoanMovement[] = [];

      for (const row of saved.rows) {
        const emp = payrollEmployees.find((e) => e.id === row.employeeId);
        if (!emp) continue;
        const addedLoan = Math.max(0, round2(row.loanAddedAmount || 0));
        const paidLoan = Math.max(0, round2(row.loanPayment || 0));
        const targetBalance = Math.max(
          0,
          round2(Number(row.loanPreviousBalance || 0) + addedLoan - paidLoan)
        );
        if (
          addedLoan > 0 ||
          paidLoan > 0 ||
          (row.loanPreviousBalance > 0 && targetBalance !== emp.loanBalance)
        ) {
          employeesToSync.push({
            ...emp,
            loanBalance: targetBalance,
            updatedAt: now,
          });
        }
        if (addedLoan > 0) {
          const newLoanMovId = `eln-pw-new-${saved.id}-${row.employeeId}`;
          const balanceAfterNewLoan = round2(Number(row.loanPreviousBalance || 0) + addedLoan);
          loansToSync.push({
            id: newLoanMovId,
            employeeId: row.employeeId,
            employeeName: row.employeeName,
            movementDate: row.loanDate || saved.startDate || saved.endDate,
            movementType: 'prestamo',
            amount: addedLoan,
            balanceAfter: balanceAfterNewLoan,
            concept: `Préstamo registrado en nómina ${saved.weekLabel}`,
            payrollWeekId: saved.id,
            notes: `Saldo anterior: $${round2(row.loanPreviousBalance).toFixed(2)} + Préstamo: $${addedLoan.toFixed(2)}`,
            createdAt: now,
            updatedAt: now,
          });
        }
        if (paidLoan > 0) {
          const movementId = `eln-pw-${saved.id}-${row.employeeId}`;
          loansToSync.push({
            id: movementId,
            employeeId: row.employeeId,
            employeeName: row.employeeName,
            movementDate: saved.endDate || saved.startDate,
            movementType: 'abono',
            amount: paidLoan,
            balanceAfter: targetBalance,
            concept: `Pago de préstamo en nómina ${saved.weekLabel}`,
            payrollWeekId: saved.id,
            notes: `Saldo anterior: $${round2(row.loanPreviousBalance).toFixed(2)}${addedLoan > 0 ? ` + Nuevo: $${addedLoan.toFixed(2)}` : ''} → Resta: $${targetBalance.toFixed(2)}`,
            createdAt: now,
            updatedAt: now,
          });
        }
      }

      if (employeesToSync.length > 0) {
        const mapById = new Map(employeesToSync.map((e) => [e.id, e]));
        setPayrollEmployees((prev) => {
          const updated = prev.map((e) => mapById.get(e.id) || e);
          saveState('payroll_employees', updated);
          return updated;
        });
        for (const emp of employeesToSync) {
          await pushUpsertToSupabase('payroll_employees', mapPayrollEmployeeToDb(emp));
        }
      }

      if (loansToSync.length > 0) {
        setEmployeeLoans((prev) => {
          const byId = new Map(prev.map((m) => [m.id, m]));
          loansToSync.forEach((m) => byId.set(m.id, m));
          const updated = Array.from(byId.values()).sort((a, b) =>
            b.movementDate.localeCompare(a.movementDate)
          );
          saveState('employee_loans', updated);
          return updated;
        });
        for (const loanMov of loansToSync) {
          await pushUpsertToSupabase('employee_loans', mapEmployeeLoanToDb(loanMov));
        }
      }

      // Automatically mark any synced employee adjustments as applied so they are not double-counted
      const appliedIds = Array.from(
        new Set(
          saved.rows.flatMap((r) => (Array.isArray(r.appliedAdjustmentIds) ? r.appliedAdjustmentIds : []))
        )
      );
      if (appliedIds.length > 0) {
        await markEmployeeAdjustmentsApplied(appliedIds, saved.id, saved.weekLabel);
      }
    }

    addAuditLog(
      'Pagos y Nómina',
      `Nómina ${saved.weekLabel} (${saved.teamGroup}) guardada por $${saved.grandTotalPay.toFixed(2)}`
    );
    return { entry: saved, cloudSynced: cloudRes.ok, cloudError: cloudRes.error };
  };

  const deletePayrollWeek = async (
    id: string
  ): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    setPayrollWeeks((prev) => {
      const updated = prev.filter((w) => w.id !== id);
      saveState('payroll_weeks', updated);
      return updated;
    });
    const res = await pushDeleteToSupabase('payroll_weeks', id);
    addAuditLog('Pagos y Nómina', `Nómina semanal eliminada (ID: ${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  const addEmployeeLoanMovement = async (
    input: Omit<EmployeeLoanMovement, 'id' | 'balanceAfter' | 'createdAt' | 'updatedAt'>
  ): Promise<{
    ok: boolean;
    error?: string;
    movement?: EmployeeLoanMovement;
    cloudSynced?: boolean;
    cloudError?: string;
  }> => {
    const emp = payrollEmployees.find((e) => e.id === input.employeeId);
    if (!emp) {
      return { ok: false, error: 'Selecciona un empleado válido.' };
    }
    const cleanAmount = round2(input.amount);
    if (cleanAmount <= 0) {
      return { ok: false, error: 'Ingresa un monto mayor a cero.' };
    }
    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const newBalance =
      input.movementType === 'prestamo'
        ? round2((emp.loanBalance || 0) + cleanAmount)
        : Math.max(0, round2((emp.loanBalance || 0) - cleanAmount));

    const movement: EmployeeLoanMovement = {
      ...input,
      employeeName: emp.fullName,
      amount: cleanAmount,
      balanceAfter: newBalance,
      id: `eln-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: now,
      updatedAt: now,
    };

    const updatedEmp: PayrollEmployee = {
      ...emp,
      loanBalance: newBalance,
      updatedAt: now,
    };

    setEmployeeLoans((prev) => {
      const updated = [movement, ...prev];
      saveState('employee_loans', updated);
      return updated;
    });

    setPayrollEmployees((prev) => {
      const updated = prev.map((e) => (e.id === emp.id ? updatedEmp : e));
      saveState('payroll_employees', updated);
      return updated;
    });

    const [loanRes, empRes] = await Promise.all([
      pushUpsertToSupabase('employee_loans', mapEmployeeLoanToDb(movement)),
      pushUpsertToSupabase('payroll_employees', mapPayrollEmployeeToDb(updatedEmp)),
    ]);

    if (loanRes.ok && loanRes.savedRow) {
      const synced = mapEmployeeLoanFromDb(loanRes.savedRow);
      setEmployeeLoans((prev) => {
        const updated = prev.map((m) => (m.id === movement.id ? synced : m));
        saveState('employee_loans', updated);
        return updated;
      });
    }

    addAuditLog(
      'Préstamos Empleados',
      `${input.movementType.toUpperCase()} $${cleanAmount.toFixed(2)} a ${emp.fullName} (Saldo: $${newBalance.toFixed(2)})`
    );
    return {
      ok: true,
      movement,
      cloudSynced: loanRes.ok && empRes.ok,
      cloudError: loanRes.error || empRes.error,
    };
  };

  const deleteEmployeeLoanMovement = async (
    id: string
  ): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    const target = employeeLoans.find((m) => m.id === id);
    setEmployeeLoans((prev) => {
      const updated = prev.filter((m) => m.id !== id);
      saveState('employee_loans', updated);
      return updated;
    });
    const res = await pushDeleteToSupabase('employee_loans', id);

    // Revert balance on employee cleanly
    if (target) {
      const emp = payrollEmployees.find((e) => e.id === target.employeeId);
      if (emp) {
        const revertedBalance =
          target.movementType === 'prestamo'
            ? Math.max(0, round2(emp.loanBalance - target.amount))
            : round2(emp.loanBalance + target.amount);
        const updatedEmp: PayrollEmployee = {
          ...emp,
          loanBalance: revertedBalance,
          updatedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
        };
        setPayrollEmployees((prev) => {
          const updated = prev.map((e) => (e.id === emp.id ? updatedEmp : e));
          saveState('payroll_employees', updated);
          return updated;
        });
        await pushUpsertToSupabase('payroll_employees', mapPayrollEmployeeToDb(updatedEmp));
      }
    }

    addAuditLog('Préstamos Empleados', `Movimiento eliminado (ID: ${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  const saveEmployeeAdjustment = async (
    input: Omit<EmployeeAdjustment, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<{
    ok: boolean;
    error?: string;
    entry?: EmployeeAdjustment;
    cloudSynced?: boolean;
    cloudError?: string;
  }> => {
    const emp = payrollEmployees.find((e) => e.id === input.employeeId);
    if (!emp) {
      return { ok: false, error: 'Selecciona un empleado válido.' };
    }
    const cleanAmount = round2(input.amount);
    if (cleanAmount <= 0) {
      return { ok: false, error: 'Ingresa un monto mayor a cero.' };
    }
    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const existing = existingId ? employeeAdjustments.find((a) => a.id === existingId) : undefined;
    const computedDirection: 'suma' | 'resta' =
      input.adjustmentType === 'descuento_falta' || input.adjustmentType === 'otro_descuento'
        ? 'resta'
        : 'suma';

    const saved: EmployeeAdjustment = {
      ...input,
      employeeName: emp.fullName,
      direction: computedDirection,
      amount: cleanAmount,
      concept: input.concept.trim(),
      status: input.status || existing?.status || 'pendiente',
      id: existingId || `eadj-${input.adjustmentDate}-${Date.now().toString(36)}`,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    setEmployeeAdjustments((prev) => {
      const exists = prev.some((a) => a.id === saved.id);
      const updated = exists
        ? prev.map((a) => (a.id === saved.id ? saved : a))
        : [saved, ...prev];
      saveState('employee_adjustments', updated);
      return updated;
    });

    const cloudRes = await pushUpsertToSupabase(
      'employee_adjustments',
      mapEmployeeAdjustmentToDb(saved)
    );
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = mapEmployeeAdjustmentFromDb(cloudRes.savedRow);
      setEmployeeAdjustments((prev) => {
        const updated = prev.map((a) => (a.id === saved.id ? synced : a));
        saveState('employee_adjustments', updated);
        return updated;
      });
    }

    addAuditLog(
      'Incidencias Empleados',
      `${saved.direction === 'suma' ? '+' : '-'}$${cleanAmount.toFixed(2)} (${saved.adjustmentType}) para ${emp.fullName}`
    );
    return { ok: true, entry: saved, cloudSynced: cloudRes.ok, cloudError: cloudRes.error };
  };

  const deleteEmployeeAdjustment = async (
    id: string
  ): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    setEmployeeAdjustments((prev) => {
      const updated = prev.filter((a) => a.id !== id);
      saveState('employee_adjustments', updated);
      return updated;
    });
    const res = await pushDeleteToSupabase('employee_adjustments', id);
    addAuditLog('Incidencias Empleados', `Incidencia eliminada (ID: ${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  const markEmployeeAdjustmentsApplied = async (
    ids: string[],
    payrollWeekId: string,
    weekLabel: string
  ): Promise<void> => {
    if (!ids.length) return;
    const idSet = new Set(ids);
    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const toSync: EmployeeAdjustment[] = [];
    setEmployeeAdjustments((prev) => {
      const updated = prev.map((a) => {
        if (!idSet.has(a.id)) return a;
        const next: EmployeeAdjustment = {
          ...a,
          status: 'aplicado',
          appliedPayrollWeekId: payrollWeekId,
          appliedWeekLabel: weekLabel,
          updatedAt: now,
        };
        toSync.push(next);
        return next;
      });
      saveState('employee_adjustments', updated);
      return updated;
    });
    for (const item of toSync) {
      await pushUpsertToSupabase('employee_adjustments', mapEmployeeAdjustmentToDb(item));
    }
  };

  const saveSupplier = async (
    input: Omit<Supplier, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<{
    ok: boolean;
    error?: string;
    entry?: Supplier;
    cloudSynced?: boolean;
    cloudError?: string;
  }> => {
    const cleanName = input.name.trim();
    if (!cleanName) return { ok: false, error: 'Ingresa el nombre o razón social del proveedor.' };
    const dup = suppliers.find(
      (s) => s.name.trim().toLowerCase() === cleanName.toLowerCase() && s.id !== existingId
    );
    if (dup) return { ok: false, error: `Ya existe un proveedor llamado "${cleanName}".` };

    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const existing = existingId ? suppliers.find((s) => s.id === existingId) : undefined;
    const saved: Supplier = {
      ...input,
      id: existingId || `prov-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      name: cleanName,
      contactName: (input.contactName || '').trim(),
      phone: (input.phone || '').trim(),
      email: (input.email || '').trim(),
      rfc: (input.rfc || '').trim().toUpperCase(),
      bankInfo: (input.bankInfo || '').trim(),
      creditDays: Math.max(0, Number(input.creditDays || 0)),
      creditLimit: Math.max(0, round2(input.creditLimit || 0)),
      notes: (input.notes || '').trim(),
      active: input.active !== false,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    setSuppliers((prev) => {
      const exists = prev.some((s) => s.id === saved.id);
      const updated = exists
        ? prev.map((s) => (s.id === saved.id ? saved : s))
        : [...prev, saved];
      saveState('suppliers', updated);
      return updated;
    });

    const cloudRes = await pushUpsertToSupabase('suppliers', mapSupplierToDb(saved));
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = mapSupplierFromDb(cloudRes.savedRow);
      setSuppliers((prev) => {
        const updated = prev.map((s) => (s.id === saved.id ? synced : s));
        saveState('suppliers', updated);
        return updated;
      });
    }

    addAuditLog('Proveedores', `${existingId ? 'Actualizado' : 'Registrado'} proveedor ${saved.name}`);
    return { ok: true, entry: saved, cloudSynced: cloudRes.ok, cloudError: cloudRes.error };
  };

  const deleteSupplier = async (
    id: string
  ): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    setSuppliers((prev) => {
      const updated = prev.filter((s) => s.id !== id);
      saveState('suppliers', updated);
      return updated;
    });
    const res = await pushDeleteToSupabase('suppliers', id);
    addAuditLog('Proveedores', `Proveedor eliminado (ID: ${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  const saveSupplierPayment = async (
    input: Omit<SupplierPayment, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<{ entry: SupplierPayment; cloudSynced: boolean; cloudError?: string }> => {
    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const existing = existingId ? supplierPayments.find((s) => s.id === existingId) : undefined;
    const cleanSupplierName = input.supplierName.trim();
    const matchedSupplier = input.supplierId
      ? suppliers.find((s) => s.id === input.supplierId)
      : suppliers.find((s) => s.name.trim().toLowerCase() === cleanSupplierName.toLowerCase());

    const saved: SupplierPayment = {
      ...input,
      supplierId: input.supplierId || matchedSupplier?.id || undefined,
      supplierName: cleanSupplierName || matchedSupplier?.name || '',
      concept: input.concept.trim(),
      amount: round2(input.amount),
      paidAmount:
        input.status === 'pagado'
          ? round2(input.amount)
          : input.status === 'pendiente'
          ? 0
          : Math.min(round2(input.amount), round2(input.paidAmount)),
      id: existingId || `sp-${input.paymentDate}-${Date.now().toString(36)}`,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    setSupplierPayments((prev) => {
      const exists = prev.some((s) => s.id === saved.id);
      const updated = exists
        ? prev.map((s) => (s.id === saved.id ? saved : s))
        : [saved, ...prev];
      saveState('supplier_payments', updated);
      return updated;
    });

    const cloudRes = await pushUpsertToSupabase('supplier_payments', mapSupplierPaymentToDb(saved));
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = mapSupplierPaymentFromDb(cloudRes.savedRow);
      setSupplierPayments((prev) => {
        const updated = prev.map((s) => (s.id === saved.id ? synced : s));
        saveState('supplier_payments', updated);
        return updated;
      });
    }
    addAuditLog(
      'Pagos Proveedores',
      `${saved.supplierName} - $${saved.amount.toFixed(2)} (${saved.status})`
    );
    return { entry: saved, cloudSynced: cloudRes.ok, cloudError: cloudRes.error };
  };

  const deleteSupplierPayment = async (
    id: string
  ): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    setSupplierPayments((prev) => {
      const updated = prev.filter((s) => s.id !== id);
      saveState('supplier_payments', updated);
      return updated;
    });
    const res = await pushDeleteToSupabase('supplier_payments', id);
    addAuditLog('Pagos Proveedores', `Pago eliminado (ID: ${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  // ---------- Authentication, Permissions & User Profile Management ----------
  const hasFullAccess = (user: AppUser | null | undefined = currentUser): boolean => {
    if (!user) return false;
    return (
      user.role === 'admin' &&
      (!Array.isArray(user.allowedModules) || user.allowedModules.length === 0)
    );
  };

  const getAllowedModulesForUser = (
    user: AppUser | null | undefined = currentUser
  ): AppModuleId[] => {
    if (!user) return [];
    if (hasFullAccess(user)) {
      return APP_MODULES_CONFIG.map((m) => m.id);
    }
    if (Array.isArray(user.allowedModules) && user.allowedModules.length > 0) {
      return user.allowedModules;
    }
    return DEFAULT_PRODUCTION_MODULES;
  };

  const canAccessModule = (moduleId: string): boolean => {
    if (!currentUser) return false;
    if (moduleId === 'mi_perfil' || moduleId === 'manual_usuario') return true;
    if (hasFullAccess(currentUser)) return true;
    if (
      moduleId === 'admin_almacen_general' &&
      getUserRoleDisplayInfo(currentUser).roleId === 'bitacora'
    ) {
      return true;
    }
    return getAllowedModulesForUser(currentUser).includes(moduleId as AppModuleId);
  };

  const getDefaultAllowedView = (user: AppUser | null | undefined = currentUser): string => {
    if (!user) return 'produccion_dia';
    if (hasFullAccess(user)) return 'admin_panel';
    const allowed = getAllowedModulesForUser(user);
    const roleInfo = getUserRoleDisplayInfo(user);
    if (roleInfo.roleId === 'pos' && allowed.includes('pos_caja')) {
      return 'pos_caja';
    }
    return allowed[0] || 'mi_perfil';
  };

  const resolveUserWorkspaceRole = (user: AppUser): UserRole => {
    const info = getUserRoleDisplayInfo(user);
    if (info.roleId === 'admin') return 'admin';
    if (info.roleId === 'pos') return 'pos';
    if (info.roleId === 'bitacora') return 'bitacora';
    if (info.roleId === 'insumos') return 'insumos';
    if (info.roleId === 'ventas') return 'ventas';
    const allowed = getAllowedModulesForUser(user);
    if (allowed.includes('pos_caja') && allowed[0] === 'pos_caja') {
      return 'pos';
    }
    if (allowed.includes('bitacora') && !allowed.includes('ventas_operacion')) {
      return 'bitacora';
    }
    if (allowed.includes('admin_insumos') && !allowed.includes('ventas_operacion')) {
      return 'insumos';
    }
    return 'ventas';
  };

  const canAccessRole = (role: UserRole): boolean => {
    if (!currentUser) return false;
    const cfg = ROLES.find((r) => r.id === role);
    if (!cfg || cfg.enabled === false) return false;
    if (hasFullAccess(currentUser)) {
      return (
        role === 'admin' ||
        role === 'ventas' ||
        role === 'pos' ||
        role === 'bitacora' ||
        role === 'insumos'
      );
    }
    return role === resolveUserWorkspaceRole(currentUser);
  };

  // When landing directly on /pos with an already-authenticated POS/Admin session, jump directly into pos_caja once
  useEffect(() => {
    if (!isPosPortal || !currentUser) return;
    if (posPortalSyncedUserRef.current === currentUser.id) return;
    const canUsePos =
      hasFullAccess(currentUser) ||
      getAllowedModulesForUser(currentUser).includes('pos_caja');
    if (canUsePos) {
      setActiveRoleState('pos');
      setActiveView('pos_caja');
      posPortalSyncedUserRef.current = currentUser.id;
    }
  }, [isPosPortal, currentUser]);

  // Auto-enter permitted module for restricted users (so Rol Bitácora / Rol Ventas never get stuck in RoleSelector)
  useEffect(() => {
    if (!currentUser) return;
    if (!hasFullAccess(currentUser)) {
      const targetRole: UserRole = resolveUserWorkspaceRole(currentUser);
      if (activeRole !== targetRole) {
        setActiveRoleState(targetRole);
      }
      const allowed = getAllowedModulesForUser(currentUser);
      if (
        activeView !== 'mi_perfil' &&
        activeView !== 'manual_usuario' &&
        !allowed.includes(activeView as AppModuleId)
      ) {
        setActiveView(allowed[0] || 'mi_perfil');
      }
    }
  }, [currentUser, activeRole, activeView]);

  const setActiveRole = (role: UserRole | null) => {
    if (role === null) {
      if (currentUser && !hasFullAccess(currentUser)) {
        return;
      }
      setActiveRoleState(null);
      return;
    }
    if (!currentUser) return;
    if (!hasFullAccess(currentUser) && role !== resolveUserWorkspaceRole(currentUser)) return;
    setActiveRoleState(role);
  };

  const login = async (
    rawUsername: string,
    rawPassword: string,
    options?: { posOnly?: boolean }
  ): Promise<{ ok: boolean; error?: string }> => {
    const cleanUser = rawUsername.trim();
    const cleanPass = rawPassword;

    if (!cleanUser || !cleanPass) {
      return { ok: false, error: 'Ingresa tu usuario y contraseña.' };
    }

    // Try matching live Supabase user first if online & connected
    let matchedUser: AppUser | undefined;
    if (supabaseConfig.isConnected && isOnline) {
      const client = getSupabaseClient(supabaseConfig.url, supabaseConfig.anonKey);
      if (client) {
        const { data, error } = await client
          .from('app_users')
          .select('*')
          .ilike('username', cleanUser)
          .limit(1);
        if (!error && data && data.length > 0) {
          const remoteUser = mapAppUserFromDb(data[0]);
          if (remoteUser.password === cleanPass) {
            matchedUser = remoteUser;
            setAppUsers((prev) => {
              const exists = prev.some((u) => u.id === remoteUser.id);
              const updated = exists
                ? prev.map((u) => (u.id === remoteUser.id ? remoteUser : u))
                : [remoteUser, ...prev];
              saveState('app_users', updated);
              return updated;
            });
          } else {
            return { ok: false, error: 'Usuario o contraseña incorrectos.' };
          }
        }
      }
    }

    if (!matchedUser) {
      matchedUser = appUsers.find(
        (u) =>
          u.username.trim().toLowerCase() === cleanUser.toLowerCase() &&
          u.password === cleanPass
      );
    }

    if (!matchedUser) {
      return { ok: false, error: 'Usuario o contraseña incorrectos.' };
    }

    if (matchedUser.active === false) {
      return { ok: false, error: 'Esta cuenta se encuentra desactivada. Contacta al Administrador.' };
    }

    const full = hasFullAccess(matchedUser);
    const enforcePos = Boolean(options?.posOnly || isPosPortal);
    if (enforcePos) {
      const allowedMods = getAllowedModulesForUser(matchedUser);
      if (!full && !allowedMods.includes('pos_caja')) {
        return {
          ok: false,
          error:
            'Tu cuenta no tiene permiso de acceso al Punto de Venta (POS). Ingresa desde el acceso general del sistema o solicita el Rol POS al Administrador.',
        };
      }
    }

    setCurrentUserId(matchedUser.id);
    localStorage.setItem(`${STORAGE_KEY_PREFIX}session_user_id`, matchedUser.id);
    if (enforcePos) {
      setActiveRoleState('pos');
      setActiveView('pos_caja');
      posPortalSyncedUserRef.current = matchedUser.id;
    } else if (full) {
      setActiveRoleState(null);
      setActiveView('admin_panel');
    } else {
      setActiveRoleState(resolveUserWorkspaceRole(matchedUser));
      setActiveView(getDefaultAllowedView(matchedUser));
    }
    addAuditLog(
      'Inicio de Sesión',
      `Usuario ${matchedUser.username} (${matchedUser.role}) ingresó ${enforcePos ? 'al Portal POS (/pos)' : 'al sistema'}`
    );
    return { ok: true };
  };

  const logout = () => {
    if (currentUser) {
      addAuditLog('Cierre de Sesión', `Usuario ${currentUser.username} cerró sesión`);
    }
    setCurrentUserId(null);
    setActiveRoleState(null);
    posPortalSyncedUserRef.current = null;
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}session_user_id`);
  };

  const saveAppUser = async (
    userInput: Omit<AppUser, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<{
    ok: boolean;
    error?: string;
    cloudSynced?: boolean;
    cloudError?: string;
    user?: AppUser;
  }> => {
    const cleanUsername = userInput.username.trim();
    if (!cleanUsername || !userInput.fullName.trim() || !userInput.password) {
      return { ok: false, error: 'Nombre, usuario y contraseña son obligatorio.' };
    }
    const duplicate = appUsers.find(
      (u) =>
        u.username.toLowerCase() === cleanUsername.toLowerCase() && u.id !== existingId
    );
    if (duplicate) {
      return { ok: false, error: `El usuario "${cleanUsername}" ya existe.` };
    }

    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const existing = existingId ? appUsers.find((u) => u.id === existingId) : undefined;
    const saved: AppUser = {
      ...userInput,
      username: cleanUsername,
      fullName: userInput.fullName.trim(),
      id: existingId || `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    setAppUsers((prev) => {
      const updated = existingId
        ? prev.map((u) => (u.id === existingId ? saved : u))
        : [...prev, saved];
      saveState('app_users', updated);
      return updated;
    });

    const cloudRes = await pushUpsertToSupabase('app_users', mapAppUserToDb(saved));
    let finalUser = saved;
    if (cloudRes.ok && cloudRes.savedRow) {
      finalUser = mapAppUserFromDb(cloudRes.savedRow);
      setAppUsers((prev) => {
        const updated = prev.map((u) => (u.id === saved.id ? finalUser : u));
        saveState('app_users', updated);
        return updated;
      });
    }
    addAuditLog('Gestión de Usuarios', `Usuario ${finalUser.username} (${finalUser.role}) guardado`);
    return {
      ok: true,
      user: finalUser,
      cloudSynced: cloudRes.ok,
      cloudError: cloudRes.error,
    };
  };

  const updateCurrentProfile = async (
    updates: Partial<AppUser>
  ): Promise<{ ok: boolean; error?: string; cloudSynced?: boolean; cloudError?: string }> => {
    if (!currentUser) return { ok: false, error: 'No hay sesión activa.' };
    const nextUsername = (updates.username ?? currentUser.username).trim();
    const duplicate = appUsers.find(
      (u) =>
        u.username.toLowerCase() === nextUsername.toLowerCase() &&
        u.id !== currentUser.id
    );
    if (duplicate) {
      return { ok: false, error: `El nombre de usuario "${nextUsername}" ya está en uso.` };
    }

    const now = new Date().toISOString();
    const updatedUser: AppUser = {
      ...currentUser,
      ...updates,
      username: nextUsername,
      fullName: (updates.fullName ?? currentUser.fullName).trim(),
      email: (updates.email ?? currentUser.email ?? '').trim(),
      phone: (updates.phone ?? currentUser.phone ?? '').trim(),
      jobTitle: (updates.jobTitle ?? currentUser.jobTitle ?? '').trim(),
      department: (updates.department ?? currentUser.department ?? '').trim(),
      notes: (updates.notes ?? currentUser.notes ?? '').trim(),
      role: currentUser.role, // users keep their assigned role on self-profile edit
      updatedAt: now,
    };

    setAppUsers((prev) => {
      const updated = prev.map((u) => (u.id === currentUser.id ? updatedUser : u));
      saveState('app_users', updated);
      return updated;
    });

    const cloudRes = await pushUpsertToSupabase('app_users', mapAppUserToDb(updatedUser));
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = mapAppUserFromDb(cloudRes.savedRow);
      if (synced.id !== currentUser.id) {
        setCurrentUserId(synced.id);
        localStorage.setItem(`${STORAGE_KEY_PREFIX}session_user_id`, synced.id);
      }
      setAppUsers((prev) => {
        const updated = prev.map((u) =>
          u.id === currentUser.id || u.id === synced.id ? synced : u
        );
        saveState('app_users', updated);
        return updated;
      });
    }
    addAuditLog('Actualización de Perfil', `${updatedUser.username} actualizó sus datos personales`);
    return { ok: true, cloudSynced: cloudRes.ok, cloudError: cloudRes.error };
  };

  const deleteAppUser = async (
    id: string
  ): Promise<{ ok: boolean; error?: string; cloudSynced?: boolean }> => {
    if (currentUser?.id === id) {
      return { ok: false, error: 'No puedes eliminar tu propia cuenta activa.' };
    }
    setAppUsers((prev) => {
      const updated = prev.filter((u) => u.id !== id);
      saveState('app_users', updated);
      return updated;
    });
    const res = await pushDeleteToSupabase('app_users', id);
    addAuditLog('Gestión de Usuarios', `Usuario eliminado (ID: ${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  // ==================== PUNTOS DE VENTA, CLIENTES, CARGAS, REMISIONES Y COBRANZA ====================

  const saveSalesPoint = async (
    input: Omit<SalesPoint, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<{ ok: boolean; entry?: SalesPoint; error?: string; cloudSynced?: boolean; cloudError?: string }> => {
    const cleanName = input.name.trim();
    if (!cleanName) return { ok: false, error: 'Ingresa el nombre del punto de venta.' };
    const dup = salesPoints.find(
      (p) => p.name.trim().toLowerCase() === cleanName.toLowerCase() && p.id !== existingId
    );
    if (dup) return { ok: false, error: `Ya existe el punto de venta "${cleanName}".` };

    const now = new Date().toISOString();
    const prevItem = existingId ? salesPoints.find((p) => p.id === existingId) : undefined;
    const entry: SalesPoint = {
      ...input,
      id: existingId || `pos-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      city: (input.city || '').trim(),
      address: (input.address || '').trim(),
      contactPhone: (input.contactPhone || '').trim(),
      active: input.active !== false,
      notes: (input.notes || '').trim(),
      createdAt: prevItem?.createdAt || now,
      updatedAt: now,
    };

    setSalesPoints((prev) => {
      const exists = prev.some((p) => p.id === entry.id);
      const updated = exists ? prev.map((p) => (p.id === entry.id ? entry : p)) : [...prev, entry];
      saveState('sales_points', updated);
      return updated;
    });

    const cloudRes = await pushUpsertToSupabase('sales_points', mapSalesPointToDb(entry));
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = mapSalesPointFromDb(cloudRes.savedRow);
      setSalesPoints((prev) => {
        const updated = prev.map((p) => (p.id === entry.id ? synced : p));
        saveState('sales_points', updated);
        return updated;
      });
    }
    addAuditLog('Puntos de Venta', `${existingId ? 'Actualizado' : 'Registrado'}: ${entry.name}`);
    return { ok: true, entry, cloudSynced: cloudRes.ok, cloudError: cloudRes.error };
  };

  const deleteSalesPoint = async (id: string): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    setSalesPoints((prev) => {
      const updated = prev.filter((p) => p.id !== id);
      saveState('sales_points', updated);
      return updated;
    });
    const res = await pushDeleteToSupabase('sales_points', id);
    addAuditLog('Puntos de Venta', `Punto de venta eliminado (${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  const saveSalesClient = async (
    input: Omit<SalesClient, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<{ ok: boolean; entry?: SalesClient; error?: string; cloudSynced?: boolean; cloudError?: string }> => {
    const cleanName = input.name.trim();
    if (!cleanName) return { ok: false, error: 'Ingresa el nombre del cliente.' };
    const now = new Date().toISOString();
    const prevItem = existingId ? salesClients.find((c) => c.id === existingId) : undefined;
    const entry: SalesClient = {
      ...input,
      id: existingId || `cli-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      phone: (input.phone || '').trim(),
      defaultSalesPointId: input.defaultSalesPointId || '',
      defaultSalesPointName: (input.defaultSalesPointName || '').trim(),
      creditLimit: Number(input.creditLimit || 0),
      balance: Number(input.balance ?? prevItem?.balance ?? 0),
      active: input.active !== false,
      notes: (input.notes || '').trim(),
      createdAt: prevItem?.createdAt || now,
      updatedAt: now,
    };

    const nextClientsImmediate = salesClientsRef.current.some((c) => c.id === entry.id)
      ? salesClientsRef.current.map((c) => (c.id === entry.id ? entry : c))
      : [...salesClientsRef.current, entry];
    salesClientsRef.current = nextClientsImmediate;
    setSalesClients((prev) => {
      const exists = prev.some((c) => c.id === entry.id);
      const updated = exists ? prev.map((c) => (c.id === entry.id ? entry : c)) : [...prev, entry];
      salesClientsRef.current = updated;
      saveState('sales_clients', updated);
      return updated;
    });

    const cloudRes = await pushUpsertToSupabase('sales_clients', mapSalesClientToDb(entry));
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = mapSalesClientFromDb(cloudRes.savedRow);
      setSalesClients((prev) => {
        const updated = prev.map((c) => (c.id === entry.id ? synced : c));
        salesClientsRef.current = updated;
        saveState('sales_clients', updated);
        return updated;
      });
    }
    addAuditLog('Clientes', `${existingId ? 'Actualizado' : 'Registrado'}: ${entry.name}`);
    return { ok: true, entry, cloudSynced: cloudRes.ok, cloudError: cloudRes.error };
  };

  const deleteSalesClient = async (id: string): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    setSalesClients((prev) => {
      const updated = prev.filter((c) => c.id !== id);
      saveState('sales_clients', updated);
      return updated;
    });
    const res = await pushDeleteToSupabase('sales_clients', id);
    addAuditLog('Clientes', `Cliente eliminado (${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  // Recalcula el saldo del cliente basado en notas de remisión + abonos
  const syncClientBalance = async (
    clientId: string,
    nextNotes: RemissionNote[],
    nextPayments: ClientPayment[],
    fallbackClient?: SalesClient
  ) => {
    const client =
      salesClientsRef.current.find((c) => c.id === clientId) ||
      salesClients.find((c) => c.id === clientId) ||
      fallbackClient;
    if (!client) return;
    const totalCreditCharges = nextNotes
      .filter((n) => n.clientId === clientId)
      .reduce((acc, n) => acc + Math.max(0, Number(n.totalAmount || 0) - Number(n.paidAmount || 0)), 0);
    // Payments with remissionNoteId (single note or 'fifo:...') already updated note paidAmount.
    // Only unallocated general payments or FIFO residual ('|rem:X') deduct directly from client balance.
    const generalPayments = nextPayments
      .filter((p) => p.clientId === clientId)
      .reduce((acc, p) => {
        if (!p.remissionNoteId) return acc + Number(p.amount || 0);
        if (p.remissionNoteId.startsWith('fifo:')) {
          const remMatch = p.remissionNoteId.match(/\|rem:([0-9.]+)/);
          return acc + (remMatch ? Number(remMatch[1] || 0) : 0);
        }
        return acc;
      }, 0);
    const computedBalance = Math.max(0, Number((totalCreditCharges - generalPayments).toFixed(2)));
    const updatedClient: SalesClient = {
      ...client,
      balance: computedBalance,
      updatedAt: new Date().toISOString(),
    };
    setSalesClients((prev) => {
      const exists = prev.some((c) => c.id === clientId);
      const updated = exists
        ? prev.map((c) => (c.id === clientId ? updatedClient : c))
        : [updatedClient, ...prev];
      salesClientsRef.current = updated;
      saveState('sales_clients', updated);
      return updated;
    });
    await pushUpsertToSupabase('sales_clients', mapSalesClientToDb(updatedClient));
  };

  const saveTruckLoad = async (
    input: Omit<TruckLoad, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<{ entry: TruckLoad; cloudSynced: boolean; cloudError?: string }> => {
    const now = new Date().toISOString();
    const prevItem = existingId ? truckLoads.find((l) => l.id === existingId) : undefined;
    const exp = input.expenses || { casetas: 0, gasolina: 0, pagoPiso: 0, comida: 0, extra: 0, extraNotes: '' };
    const totalExpenses = Number(
      (
        Number(exp.casetas || 0) +
        Number(exp.gasolina || 0) +
        Number(exp.pagoPiso || 0) +
        Number(exp.comida || 0) +
        Number(exp.extra || 0)
      ).toFixed(2)
    );
    const totalPackages = Number(input.totalPackages || 0);
    const costPerPackage = totalPackages > 0 ? Number((totalExpenses / totalPackages).toFixed(4)) : 0;

    const ownerShares = (input.ownerShares || []).map((o) => {
      const pkg = Number(o.packages || 0);
      const expenseShare = Number((pkg * costPerPackage).toFixed(2));
      const grossSales = Number(o.grossSales || 0);
      return {
        ...o,
        packages: pkg,
        expenseShare,
        grossSales,
        netPayout: Number((grossSales - expenseShare).toFixed(2)),
      };
    });

    const entry: TruckLoad = {
      ...input,
      id: existingId || `load-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      folio: input.folio?.trim() || `CARGA-${new Date().getFullYear()}-${String(truckLoads.length + 1).padStart(3, '0')}`,
      totalPackages,
      expenses: exp,
      totalExpenses,
      costPerPackage,
      ownerShares,
      createdAt: prevItem?.createdAt || now,
      updatedAt: now,
    };

    setTruckLoads((prev) => {
      const exists = prev.some((l) => l.id === entry.id);
      const updated = exists ? prev.map((l) => (l.id === entry.id ? entry : l)) : [entry, ...prev];
      saveState('truck_loads', updated);
      return updated;
    });

    const cloudRes = await pushUpsertToSupabase('truck_loads', mapTruckLoadToDb(entry));
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = mapTruckLoadFromDb(cloudRes.savedRow);
      setTruckLoads((prev) => {
        const updated = prev.map((l) => (l.id === entry.id ? synced : l));
        saveState('truck_loads', updated);
        return updated;
      });
    }
    addAuditLog('Carga de Camioneta', `${entry.folio} (${entry.salesPointName} - ${entry.driverName}: ${entry.totalPackages} paq.)`);
    return { entry, cloudSynced: cloudRes.ok, cloudError: cloudRes.error };
  };

  const deleteTruckLoad = async (id: string): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    setTruckLoads((prev) => {
      const updated = prev.filter((l) => l.id !== id);
      saveState('truck_loads', updated);
      return updated;
    });
    const res = await pushDeleteToSupabase('truck_loads', id);
    addAuditLog('Carga de Camioneta', `Carga eliminada (${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  const saveRemissionNote = async (
    input: Omit<RemissionNote, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<{ entry: RemissionNote; cloudSynced: boolean; cloudError?: string }> => {
    const now = new Date().toISOString();
    const prevItem = existingId ? remissionNotes.find((n) => n.id === existingId) : undefined;
    const totalAmount = Number(input.totalAmount || 0);
    const paidAmount = Math.min(totalAmount, Math.max(0, Number(input.paidAmount || 0)));
    const balanceDue = Math.max(0, Number((totalAmount - paidAmount).toFixed(2)));
    const paymentStatus: RemissionNote['paymentStatus'] =
      balanceDue <= 0.01 ? 'pagado' : paidAmount > 0 ? 'parcial' : 'pendiente';

    const entry: RemissionNote = {
      ...input,
      id: existingId || `rem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      folio: input.folio?.trim() || `REM-${new Date().getFullYear()}-${String(remissionNotes.length + 1).padStart(3, '0')}`,
      totalAmount,
      paidAmount,
      balanceDue,
      paymentStatus,
      deductsInventory: input.loadId ? false : input.deductsInventory !== false,
      createdAt: prevItem?.createdAt || now,
      updatedAt: now,
    };

    const nextNotes = remissionNotes.some((n) => n.id === entry.id)
      ? remissionNotes.map((n) => (n.id === entry.id ? entry : n))
      : [entry, ...remissionNotes];
    setRemissionNotes(nextNotes);
    saveState('remission_notes', nextNotes);

    const cloudRes = await pushUpsertToSupabase('remission_notes', mapRemissionNoteToDb(entry));
    let finalEntry = entry;
    let finalNotes = nextNotes;
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = mapRemissionNoteFromDb(cloudRes.savedRow);
      // Preserve credit paymentStatus/balanceDue in case legacy cloud DB lacks columns or defaults payment_status='pagado'
      finalEntry =
        entry.paymentMethod === 'credito' && entry.balanceDue > 0.01 && synced.balanceDue <= 0.01
          ? {
              ...synced,
              paidAmount: entry.paidAmount,
              balanceDue: entry.balanceDue,
              paymentStatus: entry.paymentStatus,
            }
          : synced;
      finalNotes = nextNotes.map((n) => (n.id === entry.id ? finalEntry : n));
      setRemissionNotes((prev) => {
        const updated = prev.map((n) => (n.id === entry.id ? finalEntry : n));
        saveState('remission_notes', updated);
        return updated;
      });
    }

    if (finalEntry.clientId) {
      await syncClientBalance(finalEntry.clientId, finalNotes, clientPayments);
    }
    if (prevItem?.clientId && prevItem.clientId !== finalEntry.clientId) {
      await syncClientBalance(prevItem.clientId, finalNotes, clientPayments);
    }

    addAuditLog('Nota de Remisión', `${finalEntry.folio} (${finalEntry.clientName} - $${finalEntry.totalAmount.toLocaleString('es-MX')})`);
    return { entry: finalEntry, cloudSynced: cloudRes.ok, cloudError: cloudRes.error };
  };

  const deleteRemissionNote = async (id: string): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    const target = remissionNotes.find((n) => n.id === id);
    const nextNotes = remissionNotes.filter((n) => n.id !== id);
    setRemissionNotes(nextNotes);
    saveState('remission_notes', nextNotes);
    const res = await pushDeleteToSupabase('remission_notes', id);
    if (target?.clientId) {
      await syncClientBalance(target.clientId, nextNotes, clientPayments);
    }
    addAuditLog('Nota de Remisión', `Nota eliminada (${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  const addClientPayment = async (
    input: Omit<ClientPayment, 'id' | 'balanceAfter' | 'createdAt' | 'updatedAt'>
  ): Promise<{ ok: boolean; entry?: ClientPayment; error?: string; cloudSynced?: boolean; cloudError?: string }> => {
    const amt = Number(Number(input.amount || 0).toFixed(2));
    if (amt <= 0) return { ok: false, error: 'El monto del pago debe ser mayor a $0.' };
    const client = salesClients.find((c) => c.id === input.clientId);
    if (!client) return { ok: false, error: 'Cliente no encontrado.' };

    const now = new Date().toISOString();
    let nextNotes = [...remissionNotes];
    let resolvedRemissionNoteId = input.remissionNoteId || undefined;
    let resolvedRemissionFolio = input.remissionFolio || undefined;
    const modifiedNotes: RemissionNote[] = [];

    if (input.remissionNoteId) {
      // Apply payment to a specific note
      const targetNote = nextNotes.find((n) => n.id === input.remissionNoteId);
      if (targetNote) {
        const newPaid = Math.min(targetNote.totalAmount, Number((targetNote.paidAmount + amt).toFixed(2)));
        const newBal = Math.max(0, Number((targetNote.totalAmount - newPaid).toFixed(2)));
        const updatedNote: RemissionNote = {
          ...targetNote,
          paidAmount: newPaid,
          balanceDue: newBal,
          paymentStatus: newBal <= 0.01 ? 'pagado' : newPaid > 0 ? 'parcial' : 'pendiente',
          updatedAt: now,
        };
        nextNotes = nextNotes.map((n) => (n.id === updatedNote.id ? updatedNote : n));
        modifiedNotes.push(updatedNote);
        if (!resolvedRemissionFolio) resolvedRemissionFolio = updatedNote.folio;
      }
    } else {
      // Apply general payment automatically FIFO across client's oldest unpaid/partial notes
      const pendingNotes = nextNotes
        .filter((n) => n.clientId === input.clientId && Number(n.balanceDue || 0) > 0.01)
        .sort((a, b) => {
          const dateCmp = (a.noteDate || '').localeCompare(b.noteDate || '');
          if (dateCmp !== 0) return dateCmp;
          return (a.createdAt || '').localeCompare(b.createdAt || '');
        });

      let remaining = amt;
      const allocations: Array<{ noteId: string; folio: string; applied: number }> = [];

      for (const note of pendingNotes) {
        if (remaining <= 0.009) break;
        const noteDue = Math.max(0, Number((note.totalAmount - note.paidAmount).toFixed(2)));
        if (noteDue <= 0.009) continue;
        const applied = Number(Math.min(remaining, noteDue).toFixed(2));
        const newPaid = Number((note.paidAmount + applied).toFixed(2));
        const newBal = Math.max(0, Number((note.totalAmount - newPaid).toFixed(2)));
        const updatedNote: RemissionNote = {
          ...note,
          paidAmount: newPaid,
          balanceDue: newBal,
          paymentStatus: newBal <= 0.01 ? 'pagado' : newPaid > 0 ? 'parcial' : 'pendiente',
          updatedAt: now,
        };
        nextNotes = nextNotes.map((n) => (n.id === updatedNote.id ? updatedNote : n));
        modifiedNotes.push(updatedNote);
        allocations.push({ noteId: note.id, folio: note.folio, applied });
        remaining = Number(Math.max(0, remaining - applied).toFixed(2));
      }

      if (allocations.length > 0) {
        const allocStr = allocations.map((a) => `${a.noteId}:${a.applied}`).join(',');
        resolvedRemissionNoteId =
          remaining > 0.01 ? `fifo:${allocStr}|rem:${remaining}` : `fifo:${allocStr}`;
        resolvedRemissionFolio =
          allocations.length === 1
            ? allocations[0].folio
            : `FIFO: ${allocations.map((a) => a.folio).join(', ')}`;
      }
    }

    if (modifiedNotes.length > 0) {
      setRemissionNotes(nextNotes);
      saveState('remission_notes', nextNotes);
      for (const mNote of modifiedNotes) {
        await pushUpsertToSupabase('remission_notes', mapRemissionNoteToDb(mNote));
      }
    }

    const totalPendingNotes = nextNotes
      .filter((n) => n.clientId === input.clientId)
      .reduce((acc, n) => acc + Math.max(0, Number(n.totalAmount || 0) - Number(n.paidAmount || 0)), 0);

    const previewPayment: ClientPayment = {
      ...input,
      remissionNoteId: resolvedRemissionNoteId,
      remissionFolio: resolvedRemissionFolio,
      id: `cpay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      amount: amt,
      balanceAfter: 0,
      createdAt: now,
      updatedAt: now,
    };

    const nextPayments = [previewPayment, ...clientPayments];
    const generalPaymentsTotal = nextPayments
      .filter((p) => p.clientId === input.clientId)
      .reduce((acc, p) => {
        if (!p.remissionNoteId) return acc + Number(p.amount || 0);
        if (p.remissionNoteId.startsWith('fifo:')) {
          const remMatch = p.remissionNoteId.match(/\|rem:([0-9.]+)/);
          return acc + (remMatch ? Number(remMatch[1] || 0) : 0);
        }
        return acc;
      }, 0);

    const balanceAfter = Math.max(0, Number((totalPendingNotes - generalPaymentsTotal).toFixed(2)));
    const entry: ClientPayment = {
      ...previewPayment,
      balanceAfter,
    };
    const finalPayments = [entry, ...clientPayments];

    setClientPayments(finalPayments);
    saveState('client_payments', finalPayments);

    const cloudRes = await pushUpsertToSupabase('client_payments', mapClientPaymentToDb(entry));
    await syncClientBalance(input.clientId, nextNotes, finalPayments);

    addAuditLog(
      'Cuentas por Cobrar',
      `${input.paymentType === 'pago_total' ? 'Pago total' : 'Abono'} de ${client.name}: $${amt.toLocaleString('es-MX')}`
    );
    return { ok: true, entry, cloudSynced: cloudRes.ok, cloudError: cloudRes.error };
  };

  const deleteClientPayment = async (id: string): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    const target = clientPayments.find((p) => p.id === id);
    const nextPayments = clientPayments.filter((p) => p.id !== id);
    setClientPayments(nextPayments);
    saveState('client_payments', nextPayments);

    let nextNotes = [...remissionNotes];
    const revertedNotes: RemissionNote[] = [];

    if (target?.remissionNoteId) {
      if (target.remissionNoteId.startsWith('fifo:')) {
        const payload = target.remissionNoteId.slice(5).split('|')[0];
        const pairs = payload
          .split(',')
          .map((item) => {
            const sep = item.lastIndexOf(':');
            if (sep <= 0) return null;
            return { noteId: item.slice(0, sep), applied: Number(item.slice(sep + 1)) || 0 };
          })
          .filter(Boolean) as Array<{ noteId: string; applied: number }>;

        for (const pair of pairs) {
          const note = nextNotes.find((n) => n.id === pair.noteId);
          if (!note || pair.applied <= 0) continue;
          const revertedPaid = Math.max(0, Number((note.paidAmount - pair.applied).toFixed(2)));
          const revertedBal = Math.max(0, Number((note.totalAmount - revertedPaid).toFixed(2)));
          const updatedNote: RemissionNote = {
            ...note,
            paidAmount: revertedPaid,
            balanceDue: revertedBal,
            paymentStatus: revertedBal <= 0.01 ? 'pagado' : revertedPaid > 0 ? 'parcial' : 'pendiente',
            updatedAt: new Date().toISOString(),
          };
          nextNotes = nextNotes.map((n) => (n.id === updatedNote.id ? updatedNote : n));
          revertedNotes.push(updatedNote);
        }
      } else {
        const note = nextNotes.find((n) => n.id === target.remissionNoteId);
        if (note) {
          const revertedPaid = Math.max(0, Number((note.paidAmount - target.amount).toFixed(2)));
          const revertedBal = Math.max(0, Number((note.totalAmount - revertedPaid).toFixed(2)));
          const updatedNote: RemissionNote = {
            ...note,
            paidAmount: revertedPaid,
            balanceDue: revertedBal,
            paymentStatus: revertedBal <= 0.01 ? 'pagado' : revertedPaid > 0 ? 'parcial' : 'pendiente',
            updatedAt: new Date().toISOString(),
          };
          nextNotes = nextNotes.map((n) => (n.id === updatedNote.id ? updatedNote : n));
          revertedNotes.push(updatedNote);
        }
      }
    }

    if (revertedNotes.length > 0) {
      setRemissionNotes(nextNotes);
      saveState('remission_notes', nextNotes);
      for (const rNote of revertedNotes) {
        await pushUpsertToSupabase('remission_notes', mapRemissionNoteToDb(rNote));
      }
    }

    const res = await pushDeleteToSupabase('client_payments', id);
    if (target?.clientId) {
      await syncClientBalance(target.clientId, nextNotes, nextPayments);
    }
    addAuditLog('Cuentas por Cobrar', `Abono eliminado (${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  // ==================== INSUMOS POR ÁREA, COMPRAS Y APLICACIONES INVERNADERO ====================

  const saveSupplyItem = async (
    input: Omit<SupplyItem, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<{ ok: boolean; entry?: SupplyItem; error?: string; cloudSynced?: boolean; cloudError?: string }> => {
    const cleanName = input.name.trim();
    if (!cleanName) return { ok: false, error: 'Ingresa el nombre del insumo o producto.' };
    const now = new Date().toISOString();
    const prevItem = existingId ? supplyItems.find((s) => s.id === existingId) : undefined;
    const entry: SupplyItem = {
      ...input,
      id: existingId || `sup-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      category: (input.category || '').trim() || 'General',
      purpose: (input.purpose || '').trim(),
      activeIngredient: (input.activeIngredient || '').trim(),
      recommendedDose: (input.recommendedDose || '').trim(),
      unit: (input.unit || 'L').trim(),
      presentation:
        input.presentation ||
        (['kg', 'g'].includes((input.unit || '').toLowerCase()) ? 'polvo' : 'liquido'),
      stock: Number(input.stock || 0),
      minStock: Number(input.minStock || 0),
      unitCost: Number(input.unitCost || 0),
      supplier: (input.supplier || '').trim(),
      active: input.active !== false,
      createdAt: prevItem?.createdAt || now,
      updatedAt: now,
    };

    setSupplyItems((prev) => {
      const exists = prev.some((s) => s.id === entry.id);
      const updated = exists ? prev.map((s) => (s.id === entry.id ? entry : s)) : [entry, ...prev];
      saveState('supply_items', updated);
      return updated;
    });

    const cloudRes = await pushUpsertToSupabase('supply_items', mapSupplyItemToDb(entry));
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = mapSupplyItemFromDb(cloudRes.savedRow);
      setSupplyItems((prev) => {
        const updated = prev.map((s) => (s.id === entry.id ? synced : s));
        saveState('supply_items', updated);
        return updated;
      });
    }
    addAuditLog('Insumos', `${existingId ? 'Actualizado' : 'Registrado'}: ${entry.name} (${entry.area})`);
    return { ok: true, entry, cloudSynced: cloudRes.ok, cloudError: cloudRes.error };
  };

  const deleteSupplyItem = async (id: string): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    setSupplyItems((prev) => {
      const updated = prev.filter((s) => s.id !== id);
      saveState('supply_items', updated);
      return updated;
    });
    const res = await pushDeleteToSupabase('supply_items', id);
    addAuditLog('Insumos', `Insumo eliminado (${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  const addSupplyPurchase = async (
    input: Omit<SupplyPurchase, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<{ ok: boolean; entry?: SupplyPurchase; cloudSynced?: boolean; cloudError?: string }> => {
    const now = new Date().toISOString();
    const qty = Number(input.quantity || 0);
    const unitCost = Number(input.unitCost || 0);
    const totalCost = Number((input.totalCost || qty * unitCost).toFixed(2));
    const entry: SupplyPurchase = {
      ...input,
      id: `pur-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      quantity: qty,
      unitCost,
      totalCost,
      createdAt: now,
      updatedAt: now,
    };

    setSupplyPurchases((prev) => {
      const updated = [entry, ...prev];
      saveState('supply_purchases', updated);
      return updated;
    });

    // Automatically add stock to linked SupplyItem and update unitCost
    if (entry.supplyItemId && qty > 0) {
      const item = supplyItems.find((s) => s.id === entry.supplyItemId);
      if (item) {
        const updatedItem: SupplyItem = {
          ...item,
          stock: Number((item.stock + qty).toFixed(2)),
          unitCost: unitCost > 0 ? unitCost : item.unitCost,
          supplier: entry.supplierName || item.supplier,
          updatedAt: now,
        };
        setSupplyItems((prev) => {
          const updated = prev.map((s) => (s.id === item.id ? updatedItem : s));
          saveState('supply_items', updated);
          return updated;
        });
        await pushUpsertToSupabase('supply_items', mapSupplyItemToDb(updatedItem));
      }
    }

    const cloudRes = await pushUpsertToSupabase('supply_purchases', mapSupplyPurchaseToDb(entry));
    addAuditLog('Compra de Insumos', `${entry.supplyName} (+${qty} ${entry.unit} • $${totalCost.toLocaleString('es-MX')})`);
    return { ok: true, entry, cloudSynced: cloudRes.ok, cloudError: cloudRes.error };
  };

  const deleteSupplyPurchase = async (id: string): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    const target = supplyPurchases.find((p) => p.id === id);
    setSupplyPurchases((prev) => {
      const updated = prev.filter((p) => p.id !== id);
      saveState('supply_purchases', updated);
      return updated;
    });
    if (target?.supplyItemId && target.quantity > 0) {
      const item = supplyItems.find((s) => s.id === target.supplyItemId);
      if (item) {
        const updatedItem: SupplyItem = {
          ...item,
          stock: Math.max(0, Number((item.stock - target.quantity).toFixed(2))),
          updatedAt: new Date().toISOString(),
        };
        setSupplyItems((prev) => {
          const updated = prev.map((s) => (s.id === item.id ? updatedItem : s));
          saveState('supply_items', updated);
          return updated;
        });
        await pushUpsertToSupabase('supply_items', mapSupplyItemToDb(updatedItem));
      }
    }
    const res = await pushDeleteToSupabase('supply_purchases', id);
    addAuditLog('Compra de Insumos', `Compra eliminada (${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  const addGreenhouseApplication = async (
    input: Omit<GreenhouseApplication, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<{ ok: boolean; entry?: GreenhouseApplication; cloudSynced?: boolean; cloudError?: string }> => {
    const now = new Date().toISOString();
    const year = (input.applicationDate || now.slice(0, 10)).slice(0, 4);
    const nextSeq = String(greenhouseApplications.length + 1).padStart(3, '0');
    const folio = input.folio?.trim() || `APL-${year}-${nextSeq}`;

    // Build normalized multi-product items list (1..8+)
    const rawItems = Array.isArray(input.items) && input.items.length > 0 ? input.items : [];
    const normalizedItems =
      rawItems.length > 0
        ? rawItems.map((it, idx) => {
            const linked = it.supplyItemId
              ? supplyItems.find((s) => s.id === it.supplyItemId)
              : undefined;
            const stockQty = Number(it.stockDeductedQty ?? it.quantityUsed ?? 0);
            const unitCost = Number(it.unitCost ?? linked?.unitCost ?? 0);
            const lineCost =
              Number(it.cost || 0) > 0
                ? Number(it.cost)
                : Number((stockQty * unitCost).toFixed(2));
            return {
              lineNo: idx + 1,
              supplyItemId: it.supplyItemId || '',
              productName: it.productName || linked?.name || '',
              dose: it.dose || `${Number(it.quantityUsed || 0)} ${it.doseUnit || linked?.unit || 'L'}`,
              quantityUsed: Number(it.quantityUsed || 0),
              doseUnit: it.doseUnit || linked?.unit || 'L',
              stockDeductedQty: stockQty,
              objective: it.objective || linked?.purpose || '',
              unitCost,
              cost: Number(lineCost.toFixed(2)),
            };
          })
        : (() => {
            const linked = supplyItems.find((s) => s.id === input.supplyItemId);
            const qty = Number(input.quantityUsed || 0);
            const cost =
              Number(input.totalCost || input.estimatedCost || 0) > 0
                ? Number(input.totalCost || input.estimatedCost)
                : Number((qty * Number(linked?.unitCost || 0)).toFixed(2));
            return [
              {
                lineNo: 1,
                supplyItemId: input.supplyItemId || '',
                productName: input.supplyName || linked?.name || '',
                dose: input.doseUsed || `${qty} ${input.unit || linked?.unit || 'L'}`,
                quantityUsed: qty,
                doseUnit: input.unit || linked?.unit || 'L',
                stockDeductedQty: qty,
                objective: input.supplyPurpose || linked?.purpose || '',
                unitCost: Number(linked?.unitCost || input.unitCost || 0),
                cost: Number(cost.toFixed(2)),
              },
            ];
          })();

    const itemsTotalCost = Number(
      normalizedItems.reduce((acc, it) => acc + Number(it.cost || 0), 0).toFixed(2)
    );
    const finalTotalCost =
      itemsTotalCost > 0
        ? itemsTotalCost
        : Number(input.totalCost || input.estimatedCost || 0);

    const primaryItem = normalizedItems[0];
    const summaryProductNames =
      normalizedItems.length === 1
        ? primaryItem.productName
        : `${primaryItem.productName} + ${normalizedItems.length - 1} más`;
    const summaryObjective = normalizedItems
      .map((i) => i.objective)
      .filter(Boolean)
      .slice(0, 2)
      .join(' | ');

    const unitName = input.unitName?.trim() || '';
    const moduleName = input.moduleName?.trim() || '';
    const ghDisplayName =
      input.greenhouseName?.trim() ||
      [unitName, moduleName].filter(Boolean).join(' — ') ||
      'Invernadero General';

    const entry: GreenhouseApplication = {
      ...input,
      id: `gapp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      folio,
      unitName,
      moduleName,
      greenhouseName: ghDisplayName,
      items: normalizedItems,
      supplyItemId: primaryItem?.supplyItemId || input.supplyItemId || '',
      supplyName: input.supplyName?.trim() || summaryProductNames,
      supplyPurpose: input.supplyPurpose?.trim() || summaryObjective,
      unit: primaryItem?.doseUnit || input.unit || 'L',
      quantityUsed: primaryItem?.stockDeductedQty ?? Number(input.quantityUsed || 0),
      doseUsed:
        input.doseUsed ||
        normalizedItems.map((i) => `${i.productName}: ${i.dose}`).join('; '),
      totalCost: finalTotalCost,
      estimatedCost: finalTotalCost,
      createdAt: now,
      updatedAt: now,
    };

    setGreenhouseApplications((prev) => {
      const updated = [entry, ...prev];
      saveState('greenhouse_applications', updated);
      return updated;
    });

    // Deduct stock for EVERY linked SupplyItem in the multi-product sheet
    const deductionsBySupply = new Map<string, number>();
    normalizedItems.forEach((it) => {
      if (it.supplyItemId && Number(it.stockDeductedQty || 0) > 0) {
        deductionsBySupply.set(
          it.supplyItemId,
          Number(((deductionsBySupply.get(it.supplyItemId) || 0) + Number(it.stockDeductedQty)).toFixed(4))
        );
      }
    });

    if (deductionsBySupply.size > 0) {
      const modifiedSupplies: SupplyItem[] = [];
      setSupplyItems((prev) => {
        const updated = prev.map((s) => {
          const deduct = deductionsBySupply.get(s.id);
          if (!deduct) return s;
          const nextItem: SupplyItem = {
            ...s,
            stock: Math.max(0, Number((s.stock - deduct).toFixed(3))),
            updatedAt: now,
          };
          modifiedSupplies.push(nextItem);
          return nextItem;
        });
        saveState('supply_items', updated);
        return updated;
      });
      for (const modItem of modifiedSupplies) {
        await pushUpsertToSupabase('supply_items', mapSupplyItemToDb(modItem));
      }
    }

    const cloudRes = await pushUpsertToSupabase(
      'greenhouse_applications',
      mapGreenhouseApplicationToDb(entry)
    );
    addAuditLog(
      'Aplicación Invernadero',
      `${folio} • ${ghDisplayName}: ${normalizedItems.length} producto(s) ($${finalTotalCost.toFixed(2)})`
    );
    return { ok: true, entry, cloudSynced: cloudRes.ok, cloudError: cloudRes.error };
  };

  const deleteGreenhouseApplication = async (id: string): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    const target = greenhouseApplications.find((a) => a.id === id);
    setGreenhouseApplications((prev) => {
      const updated = prev.filter((a) => a.id !== id);
      saveState('greenhouse_applications', updated);
      return updated;
    });

    // Restore stock for all linked items in the deleted sheet
    const restoresBySupply = new Map<string, number>();
    if (target?.items && target.items.length > 0) {
      target.items.forEach((it) => {
        if (it.supplyItemId && Number(it.stockDeductedQty || 0) > 0) {
          restoresBySupply.set(
            it.supplyItemId,
            Number(((restoresBySupply.get(it.supplyItemId) || 0) + Number(it.stockDeductedQty)).toFixed(4))
          );
        }
      });
    } else if (target?.supplyItemId && target.quantityUsed > 0) {
      restoresBySupply.set(target.supplyItemId, target.quantityUsed);
    }

    if (restoresBySupply.size > 0) {
      const now = new Date().toISOString();
      const restoredItems: SupplyItem[] = [];
      setSupplyItems((prev) => {
        const updated = prev.map((s) => {
          const addBack = restoresBySupply.get(s.id);
          if (!addBack) return s;
          const nextItem: SupplyItem = {
            ...s,
            stock: Number((s.stock + addBack).toFixed(3)),
            updatedAt: now,
          };
          restoredItems.push(nextItem);
          return nextItem;
        });
        saveState('supply_items', updated);
        return updated;
      });
      for (const item of restoredItems) {
        await pushUpsertToSupabase('supply_items', mapSupplyItemToDb(item));
      }
    }

    const res = await pushDeleteToSupabase('greenhouse_applications', id);
    addAuditLog('Aplicación Invernadero', `Aplicación eliminada (${target?.folio || id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  // ==================== BITÁCORA DIARIA DE OPERACIONES AGRÍCOLAS ====================
  const saveBitacoraEntry = async (
    input: Omit<BitacoraEntry, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<{ ok: boolean; entry?: BitacoraEntry; cloudSynced?: boolean; cloudError?: string }> => {
    const now = new Date().toISOString();
    const existing = existingId ? bitacoraEntries.find((b) => b.id === existingId) : undefined;
    const pct = Math.max(0, Math.min(100, Math.round(Number(input.progressPercent || 0))));
    const computedStatus =
      pct >= 100 ? 'terminado' : pct > 0 ? 'en_proceso' : 'pendiente';
    const entry: BitacoraEntry = {
      id: existingId || `bit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category: input.category || 'labores_culturales',
      entryDate: input.entryDate || new Date().toISOString().slice(0, 10),
      moduleName: input.moduleName || 'Santa Cruz Módulo 1',
      activity: input.activity ?? '',
      personnelCount: Math.max(0, Math.round(Number(input.personnelCount || 0))),
      progressPercent: pct,
      status: input.status || computedStatus,
      notes: input.notes ?? '',
      extraData: input.extraData || {},
      createdBy: input.createdBy || existing?.createdBy || currentUser?.fullName || '',
      sortOrder: Number(input.sortOrder ?? existing?.sortOrder ?? Date.now()),
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    setBitacoraEntries((prev) => {
      const exists = prev.some((b) => b.id === entry.id);
      const updated = exists
        ? prev.map((b) => (b.id === entry.id ? entry : b))
        : [...prev, entry];
      saveState('bitacora_entries', updated);
      return updated;
    });

    const cloudRes = await pushUpsertToSupabase('bitacora_entries', mapBitacoraEntryToDb(entry));
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = mapBitacoraEntryFromDb(cloudRes.savedRow);
      setBitacoraEntries((prev) => {
        const updated = prev.map((b) => (b.id === entry.id ? synced : b));
        saveState('bitacora_entries', updated);
        return updated;
      });
    }
    return { ok: true, entry, cloudSynced: cloudRes.ok, cloudError: cloudRes.error };
  };

  const deleteBitacoraEntry = async (
    id: string
  ): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    setBitacoraEntries((prev) => {
      const updated = prev.filter((b) => b.id !== id);
      saveState('bitacora_entries', updated);
      return updated;
    });
    const res = await pushDeleteToSupabase('bitacora_entries', id);
    addAuditLog('Bitácora', `Registro de bitácora eliminado (${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  // ==================== APLICACIONES FOLIARES (APLICACIÓN GENERAL + PARCHONEO) ====================
  // Descuento / devolución automática de stock en Catálogo de Agroquímicos e Insumos
  const applyAgrochemicalStockDeltas = async (
    usages: Array<{ productId?: string; productName?: string; dose: number; unit: string }>,
    direction: -1 | 1
  ) => {
    if (!usages || usages.length === 0) return;
    const currentItems = supplyItemsRef.current;
    if (currentItems.length === 0) return;

    const normName = (raw?: string) =>
      (raw || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();

    const deltaBySupplyId = new Map<string, number>();

    for (const u of usages) {
      const qty = Math.max(0, Number(u.dose || 0));
      if (qty <= 0) continue;
      const target =
        currentItems.find((s) => u.productId && s.id === u.productId) ||
        currentItems.find((s) => normName(s.name) === normName(u.productName));
      if (!target) continue;

      const doseUnit = normalizeFoliarUnit(u.unit);
      const storedUnit = normalizeFoliarUnit(target.unit);
      const converted = convertDoseToStoredUnit(qty, doseUnit, storedUnit);
      if (converted <= 0) continue;

      const prevDelta = deltaBySupplyId.get(target.id) || 0;
      deltaBySupplyId.set(target.id, prevDelta + direction * converted);
    }

    if (deltaBySupplyId.size === 0) return;

    const updatedSupplyItems: SupplyItem[] = [];
    const nowIso = new Date().toISOString();

    setSupplyItems((prev) => {
      const next = prev.map((item) => {
        const delta = deltaBySupplyId.get(item.id);
        if (!delta) return item;
        const nextStock = Math.max(0, round4(Number(item.stock || 0) + delta));
        const updatedItem: SupplyItem = {
          ...item,
          stock: nextStock,
          updatedAt: nowIso,
        };
        updatedSupplyItems.push(updatedItem);
        return updatedItem;
      });
      supplyItemsRef.current = next;
      saveState('supply_items', next);
      return next;
    });

    for (const item of updatedSupplyItems) {
      await pushUpsertToSupabase('supply_items', mapSupplyItemToDb(item));
    }
  };

  const extractFoliarGeneralUsages = (app?: FoliarGeneralApplication) => {
    if (!app || !Array.isArray(app.units)) return [];
    const list: Array<{ productId?: string; productName?: string; dose: number; unit: string }> = [];
    for (const u of app.units) {
      for (const row of u.rows || []) {
        if (Number(row.dose || 0) > 0) {
          list.push({
            productId: row.productId,
            productName: row.productName,
            dose: Number(row.dose || 0),
            unit: row.unit || 'ml',
          });
        }
      }
    }
    return list;
  };

  const saveFoliarGeneralApplication = async (
    input: Omit<FoliarGeneralApplication, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<{
    ok: boolean;
    entry?: FoliarGeneralApplication;
    cloudSynced?: boolean;
    cloudError?: string;
  }> => {
    const now = new Date().toISOString();
    const existing = existingId
      ? foliarGeneralApplications.find((f) => f.id === existingId)
      : undefined;
    const entry: FoliarGeneralApplication = {
      ...input,
      id: existingId || `fg-${input.applicationDate || now.slice(0, 10)}-${Date.now().toString(36)}`,
      applicationDate: input.applicationDate || now.slice(0, 10),
      units: Array.isArray(input.units) ? input.units : [],
      totalWaterLiters: Number(input.totalWaterLiters || 0),
      totalProductsCount: Number(input.totalProductsCount || 0),
      grandTotalCost: Number(Number(input.grandTotalCost || 0).toFixed(2)),
      notes: input.notes || '',
      createdBy: input.createdBy || existing?.createdBy || currentUser?.fullName || '',
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    setFoliarGeneralApplications((prev) => {
      const exists = prev.some((f) => f.id === entry.id);
      const updated = exists
        ? prev.map((f) => (f.id === entry.id ? entry : f))
        : [entry, ...prev];
      saveState('foliar_general_applications', updated);
      return updated;
    });

    // Restore previous dosages if editing, then deduct new dosages from agrochemical stock
    if (existing) {
      await applyAgrochemicalStockDeltas(extractFoliarGeneralUsages(existing), 1);
    }
    await applyAgrochemicalStockDeltas(extractFoliarGeneralUsages(entry), -1);

    const cloudRes = await pushUpsertToSupabase(
      'foliar_general_applications',
      mapFoliarGeneralToDb(entry)
    );
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = mapFoliarGeneralFromDb(cloudRes.savedRow);
      setFoliarGeneralApplications((prev) => {
        const updated = prev.map((f) => (f.id === entry.id ? synced : f));
        saveState('foliar_general_applications', updated);
        return updated;
      });
    }
    addAuditLog(
      'Aplicaciones Foliares',
      `Aplicación General ${entry.applicationDate} • ${entry.totalWaterLiters} L • $${entry.grandTotalCost.toFixed(2)} (stock descontado)`
    );
    return { ok: true, entry, cloudSynced: cloudRes.ok, cloudError: cloudRes.error };
  };

  const deleteFoliarGeneralApplication = async (
    id: string
  ): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    const existing = foliarGeneralApplications.find((f) => f.id === id);
    setFoliarGeneralApplications((prev) => {
      const updated = prev.filter((f) => f.id !== id);
      saveState('foliar_general_applications', updated);
      return updated;
    });
    if (existing) {
      await applyAgrochemicalStockDeltas(extractFoliarGeneralUsages(existing), 1);
    }
    const res = await pushDeleteToSupabase('foliar_general_applications', id);
    addAuditLog('Aplicaciones Foliares', `Aplicación general eliminada (${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  const saveFoliarParchoneo = async (
    input: Omit<FoliarParchoneoEntry, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<{
    ok: boolean;
    entry?: FoliarParchoneoEntry;
    cloudSynced?: boolean;
    cloudError?: string;
  }> => {
    const now = new Date().toISOString();
    const existing = existingId
      ? foliarParchoneos.find((p) => p.id === existingId)
      : undefined;
    const entry: FoliarParchoneoEntry = {
      ...input,
      id: existingId || `fpar-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      applicationDate: input.applicationDate || now.slice(0, 10),
      moduleName: input.moduleName || 'Santa Cruz Módulo 1',
      variety: (input.variety || '').trim(),
      waterLiters: Number(input.waterLiters || 0),
      productId: input.productId || '',
      productName: input.productName || '',
      activeIngredient: (input.activeIngredient || '').trim(),
      objective: (input.objective || '').trim(),
      baseDoseAmount: Number(input.baseDoseAmount || 0),
      baseDoseUnit: input.baseDoseUnit || 'ml',
      baseWaterLiters: Number(input.baseWaterLiters || 200),
      calculatedDose: Number(input.calculatedDose || 0),
      unitCostApplied: Number(input.unitCostApplied || 0),
      calculatedCost: Number(Number(input.calculatedCost || 0).toFixed(2)),
      notes: input.notes || '',
      createdBy: input.createdBy || existing?.createdBy || currentUser?.fullName || '',
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    setFoliarParchoneos((prev) => {
      const exists = prev.some((p) => p.id === entry.id);
      const updated = exists
        ? prev.map((p) => (p.id === entry.id ? entry : p))
        : [entry, ...prev];
      saveState('foliar_parchoneos', updated);
      return updated;
    });

    if (existing && Number(existing.calculatedDose || 0) > 0) {
      await applyAgrochemicalStockDeltas(
        [
          {
            productId: existing.productId,
            productName: existing.productName,
            dose: Number(existing.calculatedDose || 0),
            unit: existing.baseDoseUnit || 'ml',
          },
        ],
        1
      );
    }
    if (Number(entry.calculatedDose || 0) > 0) {
      await applyAgrochemicalStockDeltas(
        [
          {
            productId: entry.productId,
            productName: entry.productName,
            dose: Number(entry.calculatedDose || 0),
            unit: entry.baseDoseUnit || 'ml',
          },
        ],
        -1
      );
    }

    const cloudRes = await pushUpsertToSupabase(
      'foliar_parchoneos',
      mapFoliarParchoneoToDb(entry)
    );
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = mapFoliarParchoneoFromDb(cloudRes.savedRow);
      setFoliarParchoneos((prev) => {
        const updated = prev.map((p) => (p.id === entry.id ? synced : p));
        saveState('foliar_parchoneos', updated);
        return updated;
      });
    }
    addAuditLog(
      'Parchoneo Foliar',
      `${entry.moduleName} (${entry.variety || 'General'}) • ${entry.productName} ${entry.calculatedDose} ${entry.baseDoseUnit} • $${entry.calculatedCost.toFixed(2)} (stock descontado)`
    );
    return { ok: true, entry, cloudSynced: cloudRes.ok, cloudError: cloudRes.error };
  };

  const deleteFoliarParchoneo = async (
    id: string
  ): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    const existing = foliarParchoneos.find((p) => p.id === id);
    setFoliarParchoneos((prev) => {
      const updated = prev.filter((p) => p.id !== id);
      saveState('foliar_parchoneos', updated);
      return updated;
    });
    if (existing && Number(existing.calculatedDose || 0) > 0) {
      await applyAgrochemicalStockDeltas(
        [
          {
            productId: existing.productId,
            productName: existing.productName,
            dose: Number(existing.calculatedDose || 0),
            unit: existing.baseDoseUnit || 'ml',
          },
        ],
        1
      );
    }
    const res = await pushDeleteToSupabase('foliar_parchoneos', id);
    addAuditLog('Parchoneo Foliar', `Registro de parchoneo eliminado (${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  // ---------- Apartado de Riego (Aspersión / Regadera / Pasillo) ----------
  const saveIrrigationApplication = async (
    input: Omit<IrrigationApplication, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<{
    ok: boolean;
    entry?: IrrigationApplication;
    cloudSynced?: boolean;
    cloudError?: string;
  }> => {
    const now = new Date().toISOString();
    const existing = existingId
      ? irrigationApplications.find((a) => a.id === existingId)
      : undefined;

    const entry: IrrigationApplication = {
      id: existing?.id || `riego-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      applicationDate: input.applicationDate || new Date().toISOString().slice(0, 10),
      moduleName: input.moduleName || 'Santa Cruz Módulo 1',
      applicationMethod: input.applicationMethod || 'aspersion',
      waterLiters: Math.max(0, Number(input.waterLiters || 0)),
      rows: Array.isArray(input.rows) ? input.rows : [],
      totalCost: Math.max(0, Number(input.totalCost || 0)),
      notes: input.notes?.trim() || undefined,
      createdBy: input.createdBy || existing?.createdBy || currentUser?.fullName || '',
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    setIrrigationApplications((prev) => {
      const exists = prev.some((a) => a.id === entry.id);
      const updated = exists
        ? prev.map((a) => (a.id === entry.id ? entry : a))
        : [entry, ...prev];
      saveState('irrigation_applications', updated);
      return updated;
    });

    if (existing) {
      await applyAgrochemicalStockDeltas(
        (existing.rows || []).map((r) => ({
          productId: r.productId,
          productName: r.productName,
          dose: Number(r.dose || 0),
          unit: r.unit || 'ml',
        })),
        1
      );
    }
    await applyAgrochemicalStockDeltas(
      (entry.rows || []).map((r) => ({
        productId: r.productId,
        productName: r.productName,
        dose: Number(r.dose || 0),
        unit: r.unit || 'ml',
      })),
      -1
    );

    const cloudRes = await pushUpsertToSupabase(
      'irrigation_applications',
      mapIrrigationApplicationToDb(entry)
    );
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = mapIrrigationApplicationFromDb(cloudRes.savedRow);
      setIrrigationApplications((prev) => {
        const updated = prev.map((a) => (a.id === entry.id ? synced : a));
        saveState('irrigation_applications', updated);
        return updated;
      });
    }
    addAuditLog(
      'Aplicación de Riego',
      `${entry.moduleName} • ${entry.applicationMethod.toUpperCase()} • ${entry.rows.length} prod. • $${entry.totalCost.toFixed(2)} (stock descontado)`
    );
    return { ok: true, entry, cloudSynced: cloudRes.ok, cloudError: cloudRes.error };
  };

  const deleteIrrigationApplication = async (
    id: string
  ): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    const existing = irrigationApplications.find((a) => a.id === id);
    setIrrigationApplications((prev) => {
      const updated = prev.filter((a) => a.id !== id);
      saveState('irrigation_applications', updated);
      return updated;
    });
    if (existing) {
      await applyAgrochemicalStockDeltas(
        (existing.rows || []).map((r) => ({
          productId: r.productId,
          productName: r.productName,
          dose: Number(r.dose || 0),
          unit: r.unit || 'ml',
        })),
        1
      );
    }
    const res = await pushDeleteToSupabase('irrigation_applications', id);
    addAuditLog('Aplicación de Riego', `Registro de riego eliminado (${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  // ---------- Monitoreo Visual en Croquis ----------
  const saveMonitoringPin = async (
    input: Omit<MonitoringPin, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<{
    ok: boolean;
    entry?: MonitoringPin;
    cloudSynced?: boolean;
    cloudError?: string;
  }> => {
    const now = new Date().toISOString();
    const existing = existingId
      ? monitoringPins.find((p) => p.id === existingId)
      : undefined;

    const entry: MonitoringPin = {
      id: existing?.id || `monpin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      monitoringDate: input.monitoringDate || new Date().toISOString().slice(0, 10),
      unitId: input.unitId || 'santa_cruz',
      unitName: input.unitName || 'Santa Cruz',
      moduleNumber: Math.max(1, Number(input.moduleNumber || 1)),
      moduleName: input.moduleName || 'Santa Cruz Módulo 1',
      section: input.section === 'B' ? 'B' : 'A',
      aisleNumber: Math.max(1, Math.round(Number(input.aisleNumber || 1))),
      variety: input.variety || 'Sin variedad',
      positionPercent: Math.max(0, Math.min(100, Number(input.positionPercent ?? 50))),
      positionMeters:
        input.positionMeters !== undefined && input.positionMeters !== null
          ? Math.max(0, Number(input.positionMeters))
          : undefined,
      pestOrFinding: (input.pestOrFinding || '').trim(),
      severity: input.severity || 'media',
      incidencePercent: Math.max(0, Math.min(100, Math.round(Number(input.incidencePercent ?? 0)))),
      recommendedAction: input.recommendedAction?.trim() || undefined,
      status: input.status === 'controlado' ? 'controlado' : 'activo',
      inspectorName: input.inspectorName?.trim() || existing?.inspectorName || currentUser?.fullName || undefined,
      notes: input.notes?.trim() || undefined,
      createdBy: input.createdBy || existing?.createdBy || currentUser?.fullName || '',
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    setMonitoringPins((prev) => {
      const exists = prev.some((p) => p.id === entry.id);
      const updated = exists
        ? prev.map((p) => (p.id === entry.id ? entry : p))
        : [entry, ...prev];
      saveState('monitoring_pins', updated);
      return updated;
    });

    const cloudRes = await pushUpsertToSupabase(
      'monitoring_pins',
      mapMonitoringPinToDb(entry)
    );
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = mapMonitoringPinFromDb(cloudRes.savedRow);
      setMonitoringPins((prev) => {
        const updated = prev.map((p) => (p.id === entry.id ? synced : p));
        saveState('monitoring_pins', updated);
        return updated;
      });
    }
    addAuditLog(
      'Monitoreo en Croquis',
      `${entry.moduleName} • Sec. ${entry.section} • Pasillo ${entry.aisleNumber} (${entry.variety}) • ${entry.pestOrFinding} (${entry.incidencePercent}% · ${entry.severity})`
    );
    return { ok: true, entry, cloudSynced: cloudRes.ok, cloudError: cloudRes.error };
  };

  const deleteMonitoringPin = async (
    id: string
  ): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    setMonitoringPins((prev) => {
      const updated = prev.filter((p) => p.id !== id);
      saveState('monitoring_pins', updated);
      return updated;
    });
    const res = await pushDeleteToSupabase('monitoring_pins', id);
    addAuditLog('Monitoreo en Croquis', `Marcador de monitoreo eliminado (${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  // ==================== LISTA DE PRECIOS DE INSUMOS ====================

  const saveSupplyPriceListItem = async (
    input: Omit<SupplyPriceListItem, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<{
    ok: boolean;
    entry?: SupplyPriceListItem;
    cloudSynced?: boolean;
    missingTable?: boolean;
    cloudError?: string;
  }> => {
    const now = new Date().toISOString();
    const existing = existingId
      ? supplyPriceList.find((p) => p.id === existingId)
      : undefined;

    const cleanPrice =
      input.priceMxn !== null && input.priceMxn !== undefined && Number.isFinite(Number(input.priceMxn))
        ? Number(Number(input.priceMxn).toFixed(2))
        : null;

    const entry: SupplyPriceListItem = {
      id: existing?.id || `pricelist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      supplierName: (input.supplierName || '').trim() || 'Proveedor no especificado',
      productName: (input.productName || '').trim(),
      presentation: (input.presentation || '').trim() || 'No especificada',
      priceMxn: cleanPrice,
      observations: (input.observations || '').trim(),
      activeIngredient: (input.activeIngredient || '').trim(),
      objective: (input.objective || '').trim(),
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    if (!entry.productName) {
      return { ok: false, cloudSynced: false, cloudError: 'El nombre del producto es obligatorio.' };
    }

    setSupplyPriceList((prev) => {
      const exists = prev.some((p) => p.id === entry.id);
      const updated = exists
        ? prev.map((p) => (p.id === entry.id ? entry : p))
        : [entry, ...prev];
      saveState('supply_price_list', updated);
      return updated;
    });

    const cloudRes = await pushUpsertToSupabase(
      'supply_price_list',
      mapSupplyPriceListToDb(entry)
    );
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = mapSupplyPriceListFromDb(cloudRes.savedRow);
      setSupplyPriceList((prev) => {
        const updated = prev.map((p) => (p.id === entry.id ? synced : p));
        saveState('supply_price_list', updated);
        return updated;
      });
    }
    const missingTable =
      !cloudRes.ok &&
      Boolean(
        cloudRes.error?.includes('PGRST205') ||
          cloudRes.error?.includes('42P01') ||
          cloudRes.error?.toLowerCase().includes('could not find the table')
      );
    addAuditLog(
      'Lista de Precios',
      `${existing ? 'Actualizado' : 'Registrado'}: ${entry.productName} (${entry.supplierName})`
    );
    return {
      ok: true,
      entry,
      cloudSynced: cloudRes.ok,
      missingTable,
      cloudError: cloudRes.error,
    };
  };

  const importSupplyPriceList = async (
    items: Array<Omit<SupplyPriceListItem, 'id' | 'createdAt' | 'updatedAt'>>,
    mode: 'append' | 'replace'
  ): Promise<{
    ok: boolean;
    importedCount: number;
    cloudSynced: boolean;
    missingTable?: boolean;
    cloudError?: string;
  }> => {
    const now = new Date().toISOString();
    const baseTs = Date.now();
    const normalizedItems: SupplyPriceListItem[] = items
      .filter((it) => (it.productName || '').trim().length > 0)
      .map((it, idx) => {
        const cleanPrice =
          it.priceMxn !== null && it.priceMxn !== undefined && Number.isFinite(Number(it.priceMxn))
            ? Number(Number(it.priceMxn).toFixed(2))
            : null;
        return {
          id: `pricelist-${baseTs}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
          supplierName: (it.supplierName || '').trim() || 'Proveedor no especificado',
          productName: (it.productName || '').trim(),
          presentation: (it.presentation || '').trim() || 'No especificada',
          priceMxn: cleanPrice,
          observations: (it.observations || '').trim(),
          activeIngredient: (it.activeIngredient || '').trim(),
          objective: (it.objective || '').trim(),
          createdAt: now,
          updatedAt: now,
        };
      });

    if (normalizedItems.length === 0) {
      return {
        ok: false,
        importedCount: 0,
        cloudSynced: false,
        cloudError: 'No se encontraron filas válidas con nombre de producto.',
      };
    }

    const nextList =
      mode === 'replace' ? normalizedItems : [...supplyPriceList, ...normalizedItems];
    setSupplyPriceList(nextList);
    saveState('supply_price_list', nextList);

    let cloudSynced = false;
    let missingTable = false;
    let cloudError: string | undefined;

    if (supabaseConfig.isConnected && isOnline) {
      const client = getSupabaseClient(supabaseConfig.url, supabaseConfig.anonKey);
      if (client) {
        if (mode === 'replace') {
          const delRes = await client
            .from('supply_price_list')
            .delete()
            .neq('id', '__never_match_row__');
          if (delRes.error) {
            if (
              delRes.error.code === 'PGRST205' ||
              delRes.error.code === '42P01' ||
              delRes.error.message?.toLowerCase().includes('could not find the table')
            ) {
              missingTable = true;
              cloudError = delRes.error.message;
            } else {
              cloudError = delRes.error.message;
            }
          }
        }

        if (!missingTable && !cloudError) {
          const rowsToUpsert = normalizedItems.map(mapSupplyPriceListToDb);
          // Batch in chunks of 100 rows for reliable Supabase bulk upsert
          const CHUNK_SIZE = 100;
          let allChunksOk = true;
          for (let i = 0; i < rowsToUpsert.length; i += CHUNK_SIZE) {
            const chunk = rowsToUpsert.slice(i, i + CHUNK_SIZE);
            const res = await upsertRowsToSupabase(client, 'supply_price_list', chunk);
            if (!res.ok) {
              allChunksOk = false;
              if (res.missingTable) missingTable = true;
              cloudError = res.error;
              break;
            }
          }
          if (allChunksOk) {
            cloudSynced = true;
            setSupabaseStatus('connected');
            setSupabaseMessage('Conectado a Supabase');
          } else if (missingTable) {
            setSupabaseStatus('missing_tables');
            setSupabaseMessage('Falta la tabla "supply_price_list" en Supabase.');
          }
        }
      }
    } else if (!isOnline) {
      cloudError = 'Sin conexión a internet. Los registros se guardaron localmente.';
    }

    addAuditLog(
      'Lista de Precios',
      `Importación ${mode === 'replace' ? '(reemplazo total)' : '(agregado)'}: ${normalizedItems.length} insumos`
    );

    return {
      ok: true,
      importedCount: normalizedItems.length,
      cloudSynced,
      missingTable,
      cloudError,
    };
  };

  const deleteSupplyPriceListItem = async (
    id: string
  ): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    setSupplyPriceList((prev) => {
      const updated = prev.filter((p) => p.id !== id);
      saveState('supply_price_list', updated);
      return updated;
    });
    const res = await pushDeleteToSupabase('supply_price_list', id);
    addAuditLog('Lista de Precios', `Registro de lista de precios eliminado (${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  const clearSupplyPriceList = async (): Promise<{
    ok: boolean;
    cloudSynced?: boolean;
    cloudError?: string;
  }> => {
    setSupplyPriceList([]);
    saveState('supply_price_list', []);
    if (supabaseConfig.isConnected && isOnline) {
      const client = getSupabaseClient(supabaseConfig.url, supabaseConfig.anonKey);
      if (client) {
        const res = await clearTablesInSupabase(client, ['supply_price_list']);
        addAuditLog('Lista de Precios', 'Lista de precios vaciada');
        return {
          ok: true,
          cloudSynced: res.ok,
          cloudError: res.errors[0],
        };
      }
    }
    return { ok: true, cloudSynced: false };
  };

  // ==================== DESPENSA Y COMEDOR + PRESUPUESTO MENSUAL ====================

  const isMissingTableErr = (err?: string) =>
    Boolean(
      err &&
        (err.includes('PGRST205') ||
          err.includes('42P01') ||
          err.toLowerCase().includes('could not find the table'))
    );

  const savePantryProduct = async (
    input: Omit<PantryProductItem, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<{
    ok: boolean;
    entry?: PantryProductItem;
    cloudSynced?: boolean;
    missingTable?: boolean;
    cloudError?: string;
  }> => {
    const now = new Date().toISOString();
    const existing = existingId ? pantryCatalog.find((p) => p.id === existingId) : undefined;
    const cleanName = (input.name || '').trim();
    if (!cleanName) {
      return { ok: false, cloudSynced: false, cloudError: 'El nombre del producto es obligatorio.' };
    }
    const entry: PantryProductItem = {
      id: existing?.id || `pan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      category: input.category || 'tienda',
      unit: (input.unit || 'kg').trim(),
      unitPrice: Math.max(0, Number(Number(input.unitPrice || 0).toFixed(2))),
      roundingMode: input.roundingMode || 'quarter',
      defaultWeeklyQty: Number(input.defaultWeeklyQty || 0),
      notes: (input.notes || '').trim(),
      active: input.active !== false,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    setPantryCatalog((prev) => {
      const exists = prev.some((p) => p.id === entry.id);
      const updated = exists
        ? prev.map((p) => (p.id === entry.id ? entry : p))
        : [...prev, entry];
      saveState('pantry_catalog', updated);
      return updated;
    });

    const cloudRes = await pushUpsertToSupabase('pantry_catalog', mapPantryProductToDb(entry));
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = mapPantryProductFromDb(cloudRes.savedRow);
      setPantryCatalog((prev) => {
        const updated = prev.map((p) => (p.id === entry.id ? synced : p));
        saveState('pantry_catalog', updated);
        return updated;
      });
    }
    addAuditLog('Despensa y Comedor', `Producto ${existing ? 'actualizado' : 'agregado'}: ${entry.name}`);
    return {
      ok: true,
      entry,
      cloudSynced: cloudRes.ok,
      missingTable: !cloudRes.ok && isMissingTableErr(cloudRes.error),
      cloudError: cloudRes.error,
    };
  };

  const deletePantryProduct = async (
    id: string
  ): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    setPantryCatalog((prev) => {
      const updated = prev.filter((p) => p.id !== id);
      saveState('pantry_catalog', updated);
      return updated;
    });
    const res = await pushDeleteToSupabase('pantry_catalog', id);
    addAuditLog('Despensa y Comedor', `Producto de despensa eliminado (${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  const savePantryWeekMenu = async (
    menu: PantryWeekMenu
  ): Promise<{
    ok: boolean;
    entry?: PantryWeekMenu;
    cloudSynced?: boolean;
    missingTable?: boolean;
    cloudError?: string;
  }> => {
    const now = new Date().toISOString();
    const entry: PantryWeekMenu = {
      ...menu,
      baseMealsWorkers: Math.max(1, Math.round(Number(menu.baseMealsWorkers || 14))),
      baseSnackWorkers: Math.max(1, Math.round(Number(menu.baseSnackWorkers || 13))),
      updatedAt: now,
    };

    setPantryWeekMenus((prev) => {
      const exists = prev.some((m) => m.id === entry.id);
      const updated = exists
        ? prev.map((m) => (m.id === entry.id ? entry : m))
        : [...prev, entry].sort((a, b) => a.weekNumber - b.weekNumber);
      saveState('pantry_week_menus', updated);
      return updated;
    });

    const cloudRes = await pushUpsertToSupabase('pantry_week_menus', mapPantryWeekMenuToDb(entry));
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = mapPantryWeekMenuFromDb(cloudRes.savedRow);
      setPantryWeekMenus((prev) => {
        const updated = prev.map((m) => (m.id === entry.id ? synced : m));
        saveState('pantry_week_menus', updated);
        return updated;
      });
    }
    addAuditLog('Despensa y Comedor', `Menú semanal guardado: ${entry.title}`);
    return {
      ok: true,
      entry,
      cloudSynced: cloudRes.ok,
      missingTable: !cloudRes.ok && isMissingTableErr(cloudRes.error),
      cloudError: cloudRes.error,
    };
  };

  const savePantryWeeklyPurchase = async (
    input: Omit<PantryWeeklyPurchase, 'id' | 'createdAt' | 'updatedAt'>,
    options?: {
      existingId?: string;
      syncToSupplyPurchases?: boolean;
      updateCatalogPrices?: boolean;
    }
  ): Promise<{
    ok: boolean;
    entry?: PantryWeeklyPurchase;
    cloudSynced?: boolean;
    missingTable?: boolean;
    cloudError?: string;
  }> => {
    const now = new Date().toISOString();
    const existing = options?.existingId
      ? pantryWeeklyPurchases.find((p) => p.id === options.existingId)
      : undefined;
    const syncToSupplies = options?.syncToSupplyPurchases !== false;
    const updatePrices = options?.updateCatalogPrices !== false;

    const totalPaid = Number(
      (input.actualTotal > 0 ? input.actualTotal : input.estimatedTotal).toFixed(2)
    );

    let linkedSupplyPurchaseId = existing?.linkedSupplyPurchaseId || input.linkedSupplyPurchaseId;

    // Sincronizar automáticamente con Insumos y Compras (Área: comida_trabajadores) y Control de Costos
    if (syncToSupplies && input.status === 'comprada' && totalPaid > 0) {
      const supplyEntryId =
        linkedSupplyPurchaseId || `pur-desp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      const existingSupplyPur = supplyPurchases.find((sp) => sp.id === supplyEntryId);
      const supplyPurchaseEntry: SupplyPurchase = {
        id: supplyEntryId,
        purchaseDate: input.purchaseDate,
        supplyItemId: '',
        supplyName: `Despensa Semanal — ${input.menuWeekTitle} (${input.workersMealsCount} trab.)`,
        area: 'comida_trabajadores',
        supplierName: 'Mercado / Carnicería / Cremería / Tienda',
        quantity: 1,
        unit: 'semana',
        unitCost: totalPaid,
        totalCost: totalPaid,
        paymentMethod: 'efectivo',
        invoiceRef: `${input.weekStartDate} a ${input.weekEndDate}`,
        notes: input.notes || `Compra semanal vinculada desde Despensa y Comedor (${input.items.length} artículos).`,
        createdAt: existingSupplyPur?.createdAt || now,
        updatedAt: now,
      };
      linkedSupplyPurchaseId = supplyEntryId;

      setSupplyPurchases((prev) => {
        const exists = prev.some((sp) => sp.id === supplyEntryId);
        const updated = exists
          ? prev.map((sp) => (sp.id === supplyEntryId ? supplyPurchaseEntry : sp))
          : [supplyPurchaseEntry, ...prev];
        saveState('supply_purchases', updated);
        return updated;
      });
      await pushUpsertToSupabase('supply_purchases', mapSupplyPurchaseToDb(supplyPurchaseEntry));
    }

    // Actualizar precios de referencia en el catálogo de despensa si el comprador capturó precios nuevos
    if (updatePrices && Array.isArray(input.items) && input.items.length > 0) {
      const priceUpdates = new Map<string, number>();
      for (const line of input.items) {
        if (line.catalogId && Number(line.unitPrice) > 0) {
          priceUpdates.set(line.catalogId, Number(Number(line.unitPrice).toFixed(2)));
        }
      }
      if (priceUpdates.size > 0) {
        const changedProducts: PantryProductItem[] = [];
        setPantryCatalog((prev) => {
          const updated = prev.map((prod) => {
            const nextPrice = priceUpdates.get(prod.id);
            if (nextPrice !== undefined && Math.abs(nextPrice - prod.unitPrice) >= 0.01) {
              const nextProd = { ...prod, unitPrice: nextPrice, updatedAt: now };
              changedProducts.push(nextProd);
              return nextProd;
            }
            return prod;
          });
          if (changedProducts.length > 0) {
            saveState('pantry_catalog', updated);
          }
          return updated;
        });
        if (changedProducts.length > 0 && supabaseConfig.isConnected && isOnline) {
          const client = getSupabaseClient(supabaseConfig.url, supabaseConfig.anonKey);
          if (client) {
            await upsertRowsToSupabase(
              client,
              'pantry_catalog',
              changedProducts.map(mapPantryProductToDb)
            );
          }
        }
      }
    }

    const entry: PantryWeeklyPurchase = {
      ...input,
      id: existing?.id || `desp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      estimatedTotal: Number(Number(input.estimatedTotal || 0).toFixed(2)),
      actualTotal: Number(Number(input.actualTotal || 0).toFixed(2)),
      linkedSupplyPurchaseId,
      createdBy: input.createdBy || currentUser?.fullName || currentUser?.username || 'Admin',
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    setPantryWeeklyPurchases((prev) => {
      const exists = prev.some((p) => p.id === entry.id);
      const updated = exists
        ? prev.map((p) => (p.id === entry.id ? entry : p))
        : [entry, ...prev];
      saveState('pantry_weekly_purchases', updated);
      return updated;
    });

    const cloudRes = await pushUpsertToSupabase(
      'pantry_weekly_purchases',
      mapPantryWeeklyPurchaseToDb(entry)
    );
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = mapPantryWeeklyPurchaseFromDb(cloudRes.savedRow);
      setPantryWeeklyPurchases((prev) => {
        const updated = prev.map((p) => (p.id === entry.id ? synced : p));
        saveState('pantry_weekly_purchases', updated);
        return updated;
      });
    }

    addAuditLog(
      'Despensa y Comedor',
      `Compra semanal ${existing ? 'actualizada' : 'registrada'}: ${entry.menuWeekTitle} (${entry.workersMealsCount} trab. • $${totalPaid.toLocaleString('es-MX')})`
    );
    return {
      ok: true,
      entry,
      cloudSynced: cloudRes.ok,
      missingTable: !cloudRes.ok && isMissingTableErr(cloudRes.error),
      cloudError: cloudRes.error,
    };
  };

  const deletePantryWeeklyPurchase = async (
    id: string
  ): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    const target = pantryWeeklyPurchases.find((p) => p.id === id);
    setPantryWeeklyPurchases((prev) => {
      const updated = prev.filter((p) => p.id !== id);
      saveState('pantry_weekly_purchases', updated);
      return updated;
    });
    const res = await pushDeleteToSupabase('pantry_weekly_purchases', id);
    if (target?.linkedSupplyPurchaseId) {
      await deleteSupplyPurchase(target.linkedSupplyPurchaseId);
    }
    addAuditLog('Despensa y Comedor', `Compra semanal de despensa eliminada (${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  const restoreDefaultPantryData = async (): Promise<{
    ok: boolean;
    cloudSynced: boolean;
    missingTable?: boolean;
    cloudError?: string;
  }> => {
    setPantryCatalog(DEFAULT_PANTRY_CATALOG);
    setPantryWeekMenus(DEFAULT_PANTRY_WEEK_MENUS);
    saveState('pantry_catalog', DEFAULT_PANTRY_CATALOG);
    saveState('pantry_week_menus', DEFAULT_PANTRY_WEEK_MENUS);

    let cloudSynced = false;
    let missingTable = false;
    let cloudError: string | undefined;

    if (supabaseConfig.isConnected && isOnline) {
      const client = getSupabaseClient(supabaseConfig.url, supabaseConfig.anonKey);
      if (client) {
        const catRes = await upsertRowsToSupabase(
          client,
          'pantry_catalog',
          DEFAULT_PANTRY_CATALOG.map(mapPantryProductToDb)
        );
        const menuRes = await upsertRowsToSupabase(
          client,
          'pantry_week_menus',
          DEFAULT_PANTRY_WEEK_MENUS.map(mapPantryWeekMenuToDb)
        );
        cloudSynced = catRes.ok && menuRes.ok;
        missingTable = Boolean(catRes.missingTable || menuRes.missingTable);
        cloudError = catRes.error || menuRes.error;
      }
    }
    addAuditLog('Despensa y Comedor', 'Plantilla base de 4 semanas y catálogo restaurados');
    return { ok: true, cloudSynced, missingTable, cloudError };
  };

  const saveMonthlyBudgetConfig = async (
    config: MonthlyBudgetConfig
  ): Promise<{
    ok: boolean;
    entry?: MonthlyBudgetConfig;
    cloudSynced?: boolean;
    missingTable?: boolean;
    cloudError?: string;
  }> => {
    const now = new Date().toISOString();
    const entry: MonthlyBudgetConfig = normalizeMonthlyBudgetConfig({
      ...config,
      id: config.id || DEFAULT_MONTHLY_BUDGET_CONFIG.id,
      periodKey: config.periodKey || 'general',
      weeklyPackagesTarget: Math.max(0, Math.round(Number(config.weeklyPackagesTarget || 0))),
      weeklyStemsTarget: Math.max(0, Math.round(Number(config.weeklyStemsTarget || 0))),
      categories: config.categories.map((c) => {
        if (c.isAnnual) {
          const ann = Math.max(0, Number(Number(c.annualBudget ?? c.monthlyBudget * 12).toFixed(2)));
          return {
            ...c,
            isAnnual: true,
            annualBudget: ann,
            monthlyBudget: Math.round((ann / 12) * 100) / 100,
            manualExtraSpent: Math.max(0, Number(Number(c.manualExtraSpent || 0).toFixed(2))),
          };
        }
        return {
          ...c,
          monthlyBudget: Math.max(0, Number(Number(c.monthlyBudget || 0).toFixed(2))),
          manualExtraSpent: Math.max(0, Number(Number(c.manualExtraSpent || 0).toFixed(2))),
        };
      }),
      createdAt: config.createdAt || now,
      updatedAt: now,
    });

    setMonthlyBudgetConfig(entry);
    saveState('monthly_budget_config', entry);

    const cloudRes = await pushUpsertToSupabase(
      'monthly_budget_configs',
      mapMonthlyBudgetConfigToDb(entry)
    );
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = normalizeMonthlyBudgetConfig(mapMonthlyBudgetConfigFromDb(cloudRes.savedRow));
      setMonthlyBudgetConfig(synced);
      saveState('monthly_budget_config', synced);
    }

    addAuditLog('Control de Costos', `Presupuesto mensual actualizado (${entry.title})`);
    return {
      ok: true,
      entry,
      cloudSynced: cloudRes.ok,
      missingTable: !cloudRes.ok && isMissingTableErr(cloudRes.error),
      cloudError: cloudRes.error,
    };
  };

  // ==================== BITÁCORA: CONTROL DE PRODUCCIÓN (SACOS POR MÓDULO Y VARIEDAD) ====================

  const saveBitacoraProductionCut = async (
    input: {
      cutDate: string;
      entries: Record<string, number>;
      responsibleName?: string;
      notes?: string;
    },
    existingId?: string
  ): Promise<{
    ok: boolean;
    entry?: BitacoraProductionCut;
    cloudSynced?: boolean;
    missingTable?: boolean;
    cloudError?: string;
  }> => {
    const cleanDate = (input.cutDate || '').slice(0, 10);
    if (!cleanDate) {
      return { ok: false, cloudError: 'Selecciona una fecha de corte válida.' };
    }
    const now = new Date().toISOString();
    const sameDateExisting = !existingId
      ? bitacoraProductionCuts.find((c) => c.cutDate === cleanDate)
      : undefined;
    const prevItem = existingId
      ? bitacoraProductionCuts.find((c) => c.id === existingId)
      : sameDateExisting;
    const id = prevItem?.id || `bpc-${cleanDate}-${Date.now().toString(36)}`;
    const { cleanEntries, totalSacks, unitTotals, varietyTotals } = computeBitacoraCutTotals(
      input.entries || {}
    );

    const saved: BitacoraProductionCut = {
      id,
      cutDate: cleanDate,
      weekKey: getIsoWeekKey(cleanDate),
      monthKey: cleanDate.slice(0, 7),
      entries: cleanEntries,
      totalSacks,
      unitTotals,
      varietyTotals,
      responsibleName: (input.responsibleName || currentUser?.fullName || '').trim(),
      notes: (input.notes || '').trim(),
      createdBy: prevItem?.createdBy || currentUser?.fullName || currentUser?.username || 'Bitácora',
      createdAt: prevItem?.createdAt || now,
      updatedAt: now,
    };

    setBitacoraProductionCuts((prev) => {
      const exists = prev.some((c) => c.id === saved.id);
      const updated = (exists ? prev.map((c) => (c.id === saved.id ? saved : c)) : [saved, ...prev]).sort(
        (a, b) => b.cutDate.localeCompare(a.cutDate)
      );
      saveState('bitacora_production_cuts', updated);
      return updated;
    });

    const cloudRes = await pushUpsertToSupabase(
      'bitacora_production_cuts',
      mapBitacoraProductionCutToDb(saved)
    );
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = mapBitacoraProductionCutFromDb(cloudRes.savedRow);
      setBitacoraProductionCuts((prev) => {
        const updated = prev
          .map((c) => (c.id === saved.id ? synced : c))
          .sort((a, b) => b.cutDate.localeCompare(a.cutDate));
        saveState('bitacora_production_cuts', updated);
        return updated;
      });
    }

    addAuditLog(
      'Bitácora Producción',
      `Corte ${saved.cutDate} registrado (${saved.totalSacks} sacos)`
    );
    return {
      ok: true,
      entry: saved,
      cloudSynced: cloudRes.ok,
      missingTable: !cloudRes.ok && isMissingTableErr(cloudRes.error),
      cloudError: cloudRes.error,
    };
  };

  const deleteBitacoraProductionCut = async (
    id: string
  ): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    setBitacoraProductionCuts((prev) => {
      const updated = prev.filter((c) => c.id !== id);
      saveState('bitacora_production_cuts', updated);
      return updated;
    });
    const res = await pushDeleteToSupabase('bitacora_production_cuts', id);
    addAuditLog('Bitácora Producción', `Corte eliminado (${id})`);
    return { ok: true, cloudSynced: res.ok };
  };

  // ==================== ALMACÉN GENERAL (EQUIPOS, HERRAMIENTAS Y MATERIALES) ====================

  const saveWarehouseAsset = async (
    input: Omit<WarehouseAsset, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): Promise<{
    ok: boolean;
    entry?: WarehouseAsset;
    cloudSynced?: boolean;
    missingTable?: boolean;
    cloudError?: string;
  }> => {
    const cleanName = (input.name || '').trim();
    if (!cleanName) {
      return { ok: false, cloudError: 'Ingresa el nombre del equipo, herramienta o material.' };
    }
    const now = new Date().toISOString();
    const prevItem = existingId ? warehouseAssets.find((a) => a.id === existingId) : undefined;
    const id = prevItem?.id || `wha-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const autoCode =
      (input.code || '').trim() ||
      prevItem?.code ||
      `ALM-${String(warehouseAssets.length + 1).padStart(3, '0')}`;

    const saved: WarehouseAsset = {
      id,
      code: autoCode,
      name: cleanName,
      category: input.category || 'herramienta',
      unit: (input.unit || 'pza').trim(),
      location: (input.location || 'Bodega Central').trim(),
      condition: input.condition || 'operativo',
      stock: Math.max(0, Number(input.stock || 0)),
      minStock: Math.max(0, Number(input.minStock || 0)),
      unitCost: Math.max(0, Number(input.unitCost || 0)),
      notes: (input.notes || '').trim() || undefined,
      active: input.active !== false,
      createdAt: prevItem?.createdAt || now,
      updatedAt: now,
    };

    setWarehouseAssets((prev) => {
      const exists = prev.some((a) => a.id === saved.id);
      const updated = (exists ? prev.map((a) => (a.id === saved.id ? saved : a)) : [saved, ...prev]).sort(
        (a, b) => a.name.localeCompare(b.name)
      );
      saveState('warehouse_assets', updated);
      return updated;
    });

    const cloudRes = await pushUpsertToSupabase('warehouse_assets', mapWarehouseAssetToDb(saved));
    if (cloudRes.ok && cloudRes.savedRow) {
      const synced = mapWarehouseAssetFromDb(cloudRes.savedRow);
      setWarehouseAssets((prev) => {
        const updated = prev
          .map((a) => (a.id === saved.id ? synced : a))
          .sort((a, b) => a.name.localeCompare(b.name));
        saveState('warehouse_assets', updated);
        return updated;
      });
    }

    addAuditLog(
      'Almacén General',
      `${prevItem ? 'Artículo actualizado' : 'Artículo registrado'}: ${saved.name} (${saved.stock} ${saved.unit})`
    );
    return {
      ok: true,
      entry: saved,
      cloudSynced: cloudRes.ok,
      missingTable: !cloudRes.ok && isMissingTableErr(cloudRes.error),
      cloudError: cloudRes.error,
    };
  };

  const deleteWarehouseAsset = async (
    id: string
  ): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    setWarehouseAssets((prev) => {
      const updated = prev.filter((a) => a.id !== id);
      saveState('warehouse_assets', updated);
      return updated;
    });
    const cloudRes = await pushDeleteToSupabase('warehouse_assets', id);
    addAuditLog('Almacén General', `Artículo eliminado (${id})`);
    return { ok: true, cloudSynced: cloudRes.ok };
  };

  const addWarehouseMovement = async (
    input: Omit<WarehouseMovement, 'id' | 'createdAt' | 'assetName' | 'assetUnit' | 'unitCostSnapshot'>
  ): Promise<{
    ok: boolean;
    entry?: WarehouseMovement;
    cloudSynced?: boolean;
    missingTable?: boolean;
    cloudError?: string;
  }> => {
    const asset = warehouseAssets.find((a) => a.id === input.assetId);
    if (!asset) {
      return { ok: false, cloudError: 'Selecciona un artículo válido del catálogo de Almacén General.' };
    }
    const qty = Math.max(0, Number(input.quantity || 0));
    if (qty <= 0) {
      return { ok: false, cloudError: 'La cantidad debe ser mayor a cero.' };
    }
    const now = new Date().toISOString();
    const movement: WarehouseMovement = {
      id: `whm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      movementDate: (input.movementDate || now.slice(0, 10)).slice(0, 10),
      assetId: asset.id,
      assetName: asset.name,
      assetUnit: asset.unit,
      movementType: input.movementType === 'entrada' ? 'entrada' : 'salida',
      reason: input.reason,
      quantity: qty,
      unitCostSnapshot: Number(asset.unitCost || 0),
      responsibleName: (input.responsibleName || currentUser?.fullName || '').trim(),
      unitLocation: (input.unitLocation || asset.location || '').trim() || undefined,
      notes: (input.notes || '').trim() || undefined,
      createdBy: currentUser?.fullName || currentUser?.username || 'Usuario',
      createdAt: now,
    };

    const nextStock =
      movement.movementType === 'entrada'
        ? Math.round((Number(asset.stock || 0) + qty) * 100) / 100
        : Math.max(0, Math.round((Number(asset.stock || 0) - qty) * 100) / 100);
    const updatedAsset: WarehouseAsset = {
      ...asset,
      stock: nextStock,
      updatedAt: now,
    };

    setWarehouseAssets((prev) => {
      const updated = prev.map((a) => (a.id === updatedAsset.id ? updatedAsset : a));
      saveState('warehouse_assets', updated);
      return updated;
    });

    setWarehouseMovements((prev) => {
      const updated = [movement, ...prev].sort(
        (a, b) => b.movementDate.localeCompare(a.movementDate) || b.createdAt.localeCompare(a.createdAt)
      );
      saveState('warehouse_movements', updated);
      return updated;
    });

    const [movRes, assetRes] = await Promise.all([
      pushUpsertToSupabase('warehouse_movements', mapWarehouseMovementToDb(movement)),
      pushUpsertToSupabase('warehouse_assets', mapWarehouseAssetToDb(updatedAsset)),
    ]);

    const missingTable =
      (!movRes.ok && isMissingTableErr(movRes.error)) ||
      (!assetRes.ok && isMissingTableErr(assetRes.error));

    addAuditLog(
      'Almacén General',
      `${movement.movementType === 'entrada' ? 'Entrada' : 'Salida'}: ${qty} ${asset.unit} de ${asset.name} (${movement.responsibleName || 'Sin responsable'})`
    );

    return {
      ok: true,
      entry: movement,
      cloudSynced: movRes.ok && assetRes.ok,
      missingTable,
      cloudError: movRes.error || assetRes.error,
    };
  };

  const deleteWarehouseMovement = async (
    id: string
  ): Promise<{ ok: boolean; cloudSynced?: boolean }> => {
    const target = warehouseMovements.find((m) => m.id === id);
    setWarehouseMovements((prev) => {
      const updated = prev.filter((m) => m.id !== id);
      saveState('warehouse_movements', updated);
      return updated;
    });

    let assetSyncOk = true;
    if (target) {
      const asset = warehouseAssets.find((a) => a.id === target.assetId);
      if (asset) {
        const revertedStock =
          target.movementType === 'entrada'
            ? Math.max(0, Math.round((Number(asset.stock || 0) - Number(target.quantity || 0)) * 100) / 100)
            : Math.round((Number(asset.stock || 0) + Number(target.quantity || 0)) * 100) / 100;
        const updatedAsset: WarehouseAsset = {
          ...asset,
          stock: revertedStock,
          updatedAt: new Date().toISOString(),
        };
        setWarehouseAssets((prev) => {
          const updated = prev.map((a) => (a.id === updatedAsset.id ? updatedAsset : a));
          saveState('warehouse_assets', updated);
          return updated;
        });
        const assetRes = await pushUpsertToSupabase('warehouse_assets', mapWarehouseAssetToDb(updatedAsset));
        assetSyncOk = assetRes.ok;
      }
    }

    const delRes = await pushDeleteToSupabase('warehouse_movements', id);
    addAuditLog('Almacén General', `Movimiento eliminado y stock revertido (${id})`);
    return { ok: true, cloudSynced: delRes.ok && assetSyncOk };
  };

  // Demo data wipe function (as requested in the prompt)
  const clearAllDemoData = async (options?: {
    includeCatalogs?: boolean;
    includeProducts?: boolean;
  }): Promise<{
    ok: boolean;
    clearedSupabase: boolean;
    clearedTablesCount: number;
    message: string;
  }> => {
    const includeCatalogs = options?.includeCatalogs ?? true;
    const includeProducts = options?.includeProducts ?? false;

    // 1. Clear pending offline queue first so deleted sample rows can never re-upload
    setOfflineQueue([]);
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}offline_queue`);

    // 2. Clear all operational & legacy collections in React state
    setModules([]);
    setTasks([]);
    setIrrigation([]);
    setPestMonitoring([]);
    setApplications([]);
    setHarvest([]);
    setInventory([]);
    setEquipment([]);
    setWorkers([]);
    setCustomers([]);
    setOrders([]);
    setBankAccounts([]);
    setMovements([]);
    setLoans([]);
    setAuditLogs([]);
    setAromaSheets([]);
    setDailyProductions([]);
    setDailySales([]);
    setPayrollWeeks([]);
    setEmployeeLoans([]);
    setEmployeeAdjustments([]);
    setSupplierPayments([]);
    setTruckLoads([]);
    setRemissionNotes([]);
    setClientPayments([]);
    setSupplyPurchases([]);
    setGreenhouseApplications([]);
    setBitacoraEntries([]);
    setFoliarGeneralApplications([]);
    setFoliarParchoneos([]);
    setIrrigationApplications([]);
    setMonitoringPins([]);
    setPantryWeeklyPurchases([]);
    setBitacoraProductionCuts([]);

    if (includeCatalogs) {
      setPayrollEmployees([]);
      setSuppliers([]);
      setSalesPoints([]);
      setSalesClients([]);
      setSupplyItems([]);
    } else {
      setPayrollEmployees((prev) => {
        const zeroed = prev.map((e) => ({ ...e, loanBalance: 0 }));
        saveState('payroll_employees', zeroed);
        return zeroed;
      });
      setSalesClients((prev) => {
        const zeroed = prev.map((c) => ({ ...c, balance: 0 }));
        saveState('sales_clients', zeroed);
        return zeroed;
      });
    }

    if (includeProducts) {
      setAromaProducts([]);
    }

    // 3. Persist empty arrays & flags in localStorage so browser reloads stay 100% clean
    localStorage.setItem(`${STORAGE_KEY_PREFIX}demo_cleared`, 'true');
    localStorage.setItem(`${STORAGE_KEY_PREFIX}never_show_demo`, 'true');
    setDemoDataCleared(true);
    setNeverShowDemoAgainState(true);

    const operationalKeys = [
      'modules',
      'tasks',
      'irrigation',
      'pest_monitoring',
      'applications',
      'harvest',
      'inventory',
      'equipment',
      'workers',
      'customers',
      'orders',
      'bank_accounts',
      'movements',
      'loans',
      'audit_logs',
      'aroma_sheets',
      'daily_productions',
      'daily_sales',
      'payroll_weeks',
      'employee_loans',
      'employee_adjustments',
      'supplier_payments',
      'truck_loads',
      'remission_notes',
      'client_payments',
      'supply_purchases',
      'greenhouse_applications',
      'bitacora_entries',
      'foliar_general_applications',
      'foliar_parchoneos',
      'irrigation_applications',
      'monitoring_pins',
      'pantry_weekly_purchases',
      'bitacora_production_cuts',
      'warehouse_movements',
    ];
    operationalKeys.forEach((k) => saveState(k, []));

    if (includeCatalogs) {
      ['payroll_employees', 'suppliers', 'sales_points', 'sales_clients', 'supply_items', 'warehouse_assets'].forEach(
        (k) => saveState(k, [])
      );
    }
    if (includeProducts) {
      saveState('app_products', []);
    }

    // 4. Delete permanently from Supabase so polling/reloads on ANY browser never bring them back
    const supabaseTablesToClear: string[] = [
      'daily_productions',
      'daily_sales',
      'payroll_weeks',
      'employee_loans',
      'employee_adjustments',
      'supplier_payments',
      'truck_loads',
      'remission_notes',
      'client_payments',
      'supply_purchases',
      'greenhouse_applications',
      'bitacora_entries',
      'foliar_general_applications',
      'foliar_parchoneos',
      'irrigation_applications',
      'monitoring_pins',
      'pantry_weekly_purchases',
      'bitacora_production_cuts',
      'warehouse_movements',
      'aroma_flower_sheets',
      'audit_logs',
      'active_loans',
      'financial_movements',
      'bank_accounts',
      'sales_orders',
      'customers',
      'workers',
      'equipment_assets',
      'inventory_items',
      'harvest_records',
      'phytosanitary_applications',
      'pest_monitoring',
      'irrigation_logs',
      'cultural_tasks',
      'modules',
    ];

    if (includeCatalogs) {
      supabaseTablesToClear.push(
        'payroll_employees',
        'suppliers',
        'sales_points',
        'sales_clients',
        'supply_items',
        'warehouse_assets'
      );
    }
    if (includeProducts) {
      supabaseTablesToClear.push('app_products');
    }

    if (supabaseConfig.isConnected && isOnline) {
      const client = getSupabaseClient(supabaseConfig.url, supabaseConfig.anonKey);
      if (client) {
        const res = await clearTablesInSupabase(client, supabaseTablesToClear);
        if (!includeCatalogs) {
          await resetCatalogBalancesInSupabase(client);
        }
        if (res.ok) {
          return {
            ok: true,
            clearedSupabase: true,
            clearedTablesCount: res.clearedTables.length,
            message: `Registros de muestra eliminados permanentemente del navegador y de ${res.clearedTables.length} tablas en Supabase.`,
          };
        }
        return {
          ok: false,
          clearedSupabase: false,
          clearedTablesCount: res.clearedTables.length,
          message: `Limpiado localmente, pero algunas tablas en Supabase reportaron error: ${res.errors.slice(0, 2).join('; ')}`,
        };
      }
    }

    return {
      ok: true,
      clearedSupabase: false,
      clearedTablesCount: 0,
      message:
        'Registros eliminados del navegador. Conecta a internet/Supabase para borrarlos también en la nube.',
    };
  };

  const restoreDemoData = () => {
    setModules(INITIAL_MODULES);
    setTasks(INITIAL_TASKS);
    setIrrigation(INITIAL_IRRIGATION);
    setPestMonitoring(INITIAL_PEST_MONITORING);
    setApplications(INITIAL_APPLICATIONS);
    setHarvest(INITIAL_HARVEST);
    setInventory(INITIAL_INVENTORY);
    setEquipment(INITIAL_EQUIPMENT);
    setWorkers(INITIAL_WORKERS);
    setCustomers(INITIAL_CUSTOMERS);
    setOrders(INITIAL_ORDERS);
    setBankAccounts(INITIAL_ACCOUNTS);
    setMovements(INITIAL_MOVEMENTS);
    setLoans(INITIAL_LOANS);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setAromaSheets(INITIAL_AROMA_FLOWER_SHEETS);
    setDailyProductions(INITIAL_DAILY_PRODUCTIONS);
    setDailySales(INITIAL_DAILY_SALES);
    setPayrollEmployees(INITIAL_PAYROLL_EMPLOYEES);
    setPayrollWeeks(INITIAL_PAYROLL_WEEKS);
    setEmployeeLoans(INITIAL_EMPLOYEE_LOANS);
    setEmployeeAdjustments(INITIAL_EMPLOYEE_ADJUSTMENTS);
    setSuppliers(INITIAL_SUPPLIERS);
    setSupplierPayments(INITIAL_SUPPLIER_PAYMENTS);
    setSalesPoints(INITIAL_SALES_POINTS);
    setSalesClients(INITIAL_SALES_CLIENTS);
    setTruckLoads(INITIAL_TRUCK_LOADS);
    setRemissionNotes(INITIAL_REMISSION_NOTES);
    setClientPayments(INITIAL_CLIENT_PAYMENTS);
    setSupplyItems(INITIAL_SUPPLY_ITEMS);
    setSupplyPurchases(INITIAL_SUPPLY_PURCHASES);
    setGreenhouseApplications(INITIAL_GREENHOUSE_APPLICATIONS);

    localStorage.removeItem(`${STORAGE_KEY_PREFIX}demo_cleared`);
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}never_show_demo`);
    setDemoDataCleared(false);
    setNeverShowDemoAgainState(false);

    addAuditLog('Sistema', 'Datos de muestra restaurados para demostración');
  };

  const setNeverShowDemoAgain = (val: boolean) => {
    setNeverShowDemoAgainState(val);
    if (val) {
      localStorage.setItem(`${STORAGE_KEY_PREFIX}never_show_demo`, 'true');
    } else {
      localStorage.removeItem(`${STORAGE_KEY_PREFIX}never_show_demo`);
    }
  };

  const saveSupabaseConfig = (url: string, key: string) => {
    const cleanUrl = normalizeSupabaseUrl(url);
    const cleanKey = key.trim();
    const cfg = {
      url: cleanUrl,
      anonKey: cleanKey,
      isConnected: Boolean(cleanUrl && cleanKey),
    };
    setSupabaseConfig(cfg);
    localStorage.setItem(`${STORAGE_KEY_PREFIX}supabase_cfg`, JSON.stringify(cfg));
    addAuditLog('Configuración Supabase', cfg.isConnected ? 'Credenciales Supabase guardadas' : 'Supabase desconectado');
  };

  const testSupabase = async (overrideUrl?: string, overrideKey?: string): Promise<SupabaseTestResult> => {
    const targetUrl = overrideUrl !== undefined ? normalizeSupabaseUrl(overrideUrl) : supabaseConfig.url;
    const targetKey = overrideKey !== undefined ? overrideKey.trim() : supabaseConfig.anonKey;
    setSupabaseStatus('connecting');
    const result = await testSupabaseConnection(targetUrl, targetKey);
    setSupabaseStatus(result.status);
    setSupabaseMessage(result.message);
    return result;
  };

  const syncAllToSupabase = async (): Promise<{ ok: boolean; syncedCount: number; message: string }> => {
    const client = getSupabaseClient(supabaseConfig.url, supabaseConfig.anonKey);
    if (!client) {
      return { ok: false, syncedCount: 0, message: 'No hay credenciales válidas de Supabase configuradas.' };
    }
    setIsSyncingSupabase(true);
    try {
      const res = await pushAllLocalToSupabase(
        client,
        {
          aromaSheets,
          appUsers,
          aromaProducts,
          dailyProductions,
          dailySales,
          payrollEmployees,
          payrollWeeks,
          employeeLoans,
          employeeAdjustments,
          suppliers,
          supplierPayments,
          salesPoints,
          salesClients,
          truckLoads,
          remissionNotes,
          clientPayments,
          supplyItems,
          supplyPurchases,
          greenhouseApplications,
          bitacoraEntries,
          foliarGeneralApplications,
          foliarParchoneos,
          irrigationApplications,
          monitoringPins,
          supplyPriceList,
          pantryCatalog,
          pantryWeekMenus,
          pantryWeeklyPurchases,
          monthlyBudgetConfigs: [monthlyBudgetConfig],
          bitacoraProductionCuts,
          warehouseAssets,
          warehouseMovements,
          modules,
          tasks,
          irrigation,
          pestMonitoring,
          applications,
          harvest,
          inventory,
          equipment,
          workers,
          customers,
          orders,
          bankAccounts,
          movements,
          loans,
          auditLogs,
        },
        onlyAromaFlowers
      );
      setSupabaseStatus(res.status);
      setSupabaseMessage(res.message);
      if (res.ok) {
        addAuditLog('Sincronización Supabase', `${res.syncedCount} registros subidos a la nube`);
      }
      return { ok: res.ok, syncedCount: res.syncedCount, message: res.message };
    } finally {
      setIsSyncingSupabase(false);
    }
  };

  const generateSupabaseSql = (): string => {
    if (onlyAromaFlowers) {
      return `-- ================================================================
-- AROMA FLOWER - ESQUEMA COMPLETO ACTUALIZADO PARA SUPABASE (29 TABLAS ACTIVAS)
-- Roles Activos: Admin y Producción (con permisos granulares por módulo y Mi Perfil)
-- Módulos: Producción e Inventario General Único, Ventas y Puntos de Venta,
--          Cargas de Camioneta y Prorrateo de Gastos, Notas de Remisión (Tablet),
--          Cuentas por Cobrar, Empleados, Préstamos/Descuentos/Comisiones,
--          Nómina Semanal, Proveedores y Pagos, Insumos y Compras,
--          Bitácora (Labores Culturales, Aplicaciones Foliares General y Parchoneo,
--          Riego por Aspersión/Regadera/Pasillo y Monitoreo Visual en Croquis).
-- Proyecto: aromaflowers@appdesignsoftware.com's Project (syrchvrxkkwvwynvtzfq)
-- IMPORTANTE: Abre una pestaña NUEVA (+) en SQL Editor, pega este código y haz clic en "Run".
-- Es 100% seguro volver a ejecutarlo: NO borra datos existentes.
-- ================================================================

-- 1. Usuarios, Credenciales, Roles, Permisos por Módulo y Perfil
CREATE TABLE IF NOT EXISTS app_users (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'produccion' CHECK (role IN ('admin', 'produccion')),
    avatar_url TEXT,
    email TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    job_title TEXT DEFAULT '',
    department TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_app_users_username ON app_users (LOWER(username));

INSERT INTO app_users (id, full_name, username, password, role, job_title, department, notes, active, created_at)
VALUES
  ('usr-haroldo90', 'Harold Anguiano Morales', 'haroldo90', 'Chevropar#1970', 'admin', 'Administrador General', 'Dirección & Administración', 'Acceso completo a Admin y Producción.', TRUE, '2026-11-18 05:00'),
  ('usr-admin-1', 'Admin_1', 'Admin_1', 'Chevropar#1970', 'admin', 'Administrador del Sistema', 'Administración', 'Cuenta administrativa principal.', TRUE, '2026-11-18 05:00'),
  ('usr-aaron-mena', 'Aaron Mena', 'aaron_mena', 'Chevropar#1970', 'admin', 'Administrador de Producción', 'Producción & Ventas', 'Acceso completo a Admin y Producción.', TRUE, '2026-11-18 05:00'),
  ('usr-aaron-prod', 'Aaron', 'aaron', 'Chevropar#1970', 'produccion', 'Encargado de Producción', 'Producción Invernadero', 'Cuenta operativa de producción del día.', TRUE, '2026-11-18 05:00'),
  ('usr-david-prod', 'David', 'david', 'Chevropar#1970', 'produccion', 'Chofer / Vendedor / Producción', 'Producción & Reparto', 'Cuenta operativa de producción y reparto.', TRUE, '2026-11-18 05:00')
ON CONFLICT DO NOTHING;

-- 2. Catálogo de Productos / Variedades (incluye fotos y precios POS por calibre)
CREATE TABLE IF NOT EXISTS app_products (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    capture_mode TEXT NOT NULL DEFAULT 'lar_med_chi' CHECK (capture_mode IN ('lar_med_chi', 'direct_total')),
    sort_order INT NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    image_url TEXT,
    price_lar NUMERIC(10, 2),
    price_med NUMERIC(10, 2),
    price_chi NUMERIC(10, 2),
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE app_products ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE app_products ADD COLUMN IF NOT EXISTS price_lar NUMERIC(10, 2);
ALTER TABLE app_products ADD COLUMN IF NOT EXISTS price_med NUMERIC(10, 2);
ALTER TABLE app_products ADD COLUMN IF NOT EXISTS price_chi NUMERIC(10, 2);

CREATE INDEX IF NOT EXISTS idx_app_products_sort ON app_products (sort_order ASC, name ASC);

INSERT INTO app_products (id, name, capture_mode, sort_order, active, created_at)
VALUES
  ('prod-freedom', 'FREEDOM', 'lar_med_chi', 1, TRUE, '2026-11-09 08:00'),
  ('prod-mondial', 'MONDIAL', 'lar_med_chi', 2, TRUE, '2026-11-09 08:00'),
  ('prod-mundial', 'MUNDIAL', 'lar_med_chi', 3, TRUE, '2026-11-26 08:00'),
  ('prod-proud', 'PROUD', 'lar_med_chi', 4, TRUE, '2026-11-09 08:00'),
  ('prod-hermosa', 'HERMOSA', 'lar_med_chi', 5, TRUE, '2026-11-09 08:00'),
  ('prod-topaz', 'TOPAZ', 'lar_med_chi', 6, TRUE, '2026-11-09 08:00'),
  ('prod-caricia', 'CARICIA', 'lar_med_chi', 7, TRUE, '2026-11-09 08:00'),
  ('prod-homer', 'HOMER', 'lar_med_chi', 8, TRUE, '2026-11-09 08:00'),
  ('prod-deep-purple', 'DEEP PURPLE', 'lar_med_chi', 9, TRUE, '2026-11-09 08:00'),
  ('prod-cool-water', 'COOL WATER', 'lar_med_chi', 10, TRUE, '2026-11-09 08:00'),
  ('prod-novia', 'NOVIA', 'lar_med_chi', 11, TRUE, '2026-11-09 08:00'),
  ('prod-bouevard', 'BOULEVARD', 'lar_med_chi', 12, TRUE, '2026-11-09 08:00'),
  ('prod-samuray', 'SAMURAY', 'lar_med_chi', 13, TRUE, '2026-11-09 08:00'),
  ('prod-salma', 'SALMA', 'lar_med_chi', 14, TRUE, '2026-11-09 08:00'),
  ('prod-blancaricia', 'BLANCARICIA', 'lar_med_chi', 15, TRUE, '2026-11-09 08:00'),
  ('prod-shimer', 'SHIMER', 'lar_med_chi', 16, TRUE, '2026-11-09 08:00'),
  ('prod-mandala', 'MANDALA', 'lar_med_chi', 17, TRUE, '2026-11-09 08:00'),
  ('prod-bee-sweet', 'BEE SWEET', 'lar_med_chi', 18, TRUE, '2026-11-09 08:00'),
  ('prod-ocean-sun', 'OCEAN SUN', 'lar_med_chi', 19, TRUE, '2026-11-09 08:00'),
  ('prod-gotcha', 'GOTCHA', 'lar_med_chi', 20, TRUE, '2026-11-09 08:00'),
  ('prod-inglesa', 'INGLESA', 'lar_med_chi', 21, TRUE, '2026-11-09 08:00'),
  ('prod-combinados', 'COMBINADOS', 'lar_med_chi', 22, TRUE, '2026-11-09 08:00'),
  ('prod-std-y-mol', 'STD Y MOL', 'direct_total', 23, TRUE, '2026-11-09 08:00')
ON CONFLICT DO NOTHING;

UPDATE app_products
SET name = 'BOULEVARD'
WHERE (id = 'prod-bouevard' OR UPPER(name) = 'BOUEVARD')
  AND NOT EXISTS (
    SELECT 1 FROM app_products WHERE UPPER(name) = 'BOULEVARD' AND id <> 'prod-bouevard'
  );

-- 4. Producción del Día (Alimenta el Inventario General Único)
CREATE TABLE IF NOT EXISTS daily_productions (
    id TEXT PRIMARY KEY,
    production_date TEXT NOT NULL,
    employee_user_id TEXT NOT NULL,
    employee_username TEXT NOT NULL,
    employee_name TEXT NOT NULL,
    rows JSONB NOT NULL DEFAULT '[]'::jsonb,
    total_lar INT NOT NULL DEFAULT 0,
    total_med INT NOT NULL DEFAULT 0,
    total_chi INT NOT NULL DEFAULT 0,
    grand_total INT NOT NULL DEFAULT 0,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_daily_productions_date_emp ON daily_productions (production_date DESC, employee_user_id);

-- 5. Resumen de Ventas Diarias
CREATE TABLE IF NOT EXISTS daily_sales (
    id TEXT PRIMARY KEY,
    sale_date TEXT NOT NULL,
    employee_user_id TEXT NOT NULL,
    employee_username TEXT NOT NULL,
    employee_name TEXT NOT NULL,
    channel TEXT NOT NULL DEFAULT 'Central de Abastos CDMX',
    rows JSONB NOT NULL DEFAULT '[]'::jsonb,
    total_packages INT NOT NULL DEFAULT 0,
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_daily_sales_date_emp ON daily_sales (sale_date DESC, employee_user_id);

-- 6. Directorio de Empleados y Nómina
CREATE TABLE IF NOT EXISTS payroll_employees (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    team_group TEXT NOT NULL DEFAULT 'AARON',
    job_title TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    weekly_salary NUMERIC(12, 2) NOT NULL DEFAULT 0,
    has_attendance_bonus BOOLEAN NOT NULL DEFAULT TRUE,
    default_bonus_amount NUMERIC(10, 2) NOT NULL DEFAULT 150,
    loan_balance NUMERIC(12, 2) NOT NULL DEFAULT 0,
    hire_date TEXT NOT NULL DEFAULT '',
    termination_date TEXT,
    termination_reason TEXT,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    linked_user_id TEXT,
    notes TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payroll_employees_group_active ON payroll_employees (team_group, active, full_name);

INSERT INTO payroll_employees (id, full_name, team_group, job_title, weekly_salary, has_attendance_bonus, default_bonus_amount, loan_balance, hire_date, active, created_at)
VALUES
  ('emp-fidel', 'FIDEL', 'AARON', 'Encargado de Campo', 3500.00, FALSE, 150.00, 0.00, '2026-01-05', TRUE, '2026-11-09 08:00'),
  ('emp-ing-ana', 'ING ANA', 'AARON', 'Ingeniera Agrónoma', 3000.00, FALSE, 150.00, 0.00, '2026-01-05', TRUE, '2026-11-09 08:00'),
  ('emp-guillermo', 'GUILLERMO', 'AARON', 'Operario Invernadero', 2500.00, TRUE, 150.00, 0.00, '2026-01-10', TRUE, '2026-11-09 08:00'),
  ('emp-samuel', 'SAMUEL', 'AARON', 'Operario / Fumigación', 2400.00, TRUE, 150.00, 400.00, '2026-01-10', TRUE, '2026-11-09 08:00'),
  ('emp-alex', 'ALEX', 'AARON', 'Operario / Fumigación', 2400.00, TRUE, 150.00, 0.00, '2026-01-10', TRUE, '2026-11-09 08:00'),
  ('emp-bruno', 'BRUNO', 'AARON', 'Operario / Fumigación', 2400.00, TRUE, 150.00, 0.00, '2026-01-10', TRUE, '2026-11-09 08:00'),
  ('emp-casimiro', 'CASIMIRO', 'AARON', 'Operario / Fumigación', 2400.00, TRUE, 150.00, 0.00, '2026-01-10', TRUE, '2026-11-09 08:00'),
  ('emp-alejandra', 'ALEJANDRA', 'AARON', 'Operaria de Corte y Empaque', 2400.00, TRUE, 150.00, 0.00, '2026-01-10', TRUE, '2026-11-09 08:00'),
  ('emp-mary', 'MARY', 'AARON', 'Operaria de Corte y Empaque', 2400.00, TRUE, 150.00, 0.00, '2026-01-10', TRUE, '2026-11-09 08:00'),
  ('emp-marilu', 'MARILU', 'AARON', 'Operaria de Corte y Empaque', 2400.00, TRUE, 150.00, 0.00, '2026-01-10', TRUE, '2026-11-09 08:00'),
  ('emp-armando', 'ARMANDO', 'AARON', 'Operario / Fumigación', 2400.00, TRUE, 150.00, 0.00, '2026-01-10', TRUE, '2026-11-09 08:00'),
  ('emp-sergio', 'SERGIO', 'AARON', 'Operario / Fumigación', 2400.00, TRUE, 150.00, 0.00, '2026-01-10', TRUE, '2026-11-09 08:00'),
  ('emp-regina', 'REGINA', 'AARON', 'Operaria Invernadero', 2300.00, TRUE, 150.00, 0.00, '2026-01-10', TRUE, '2026-11-09 08:00')
ON CONFLICT DO NOTHING;

-- 7. Nóminas Semanales (Ficha Individual por Trabajador: Asistencia/Retardos/Permisos, Reglas de Bonos, Fumigadas, Horas/Trabajos Extras y Préstamos)
CREATE TABLE IF NOT EXISTS payroll_weeks (
    id TEXT PRIMARY KEY,
    week_label TEXT NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    team_group TEXT NOT NULL DEFAULT 'AARON',
    rates JSONB NOT NULL DEFAULT '{}'::jsonb,
    rows JSONB NOT NULL DEFAULT '[]'::jsonb,
    total_week_pay NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_bonus NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_attendance_discounts NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_fumigadas NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_cargadas NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_extra_hours NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_destajos NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_extra_work NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_commissions NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_other_deductions NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_new_loans NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_loan_payments NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_loan_remaining NUMERIC(12, 2) NOT NULL DEFAULT 0,
    grand_total_pay NUMERIC(12, 2) NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'borrador' CHECK (status IN ('borrador', 'pagada')),
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE payroll_weeks ADD COLUMN IF NOT EXISTS total_attendance_discounts NUMERIC(12, 2) NOT NULL DEFAULT 0;
ALTER TABLE payroll_weeks ADD COLUMN IF NOT EXISTS total_commissions NUMERIC(12, 2) NOT NULL DEFAULT 0;
ALTER TABLE payroll_weeks ADD COLUMN IF NOT EXISTS total_new_loans NUMERIC(12, 2) NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_payroll_weeks_dates ON payroll_weeks (start_date DESC, team_group);

CREATE OR REPLACE VIEW v_nomina_por_trabajador AS
SELECT
    pw.id AS payroll_week_id,
    pw.week_label,
    pw.start_date,
    pw.end_date,
    pw.team_group,
    pw.status AS week_status,
    (r->>'employeeId') AS employee_id,
    (r->>'employeeName') AS employee_name,
    COALESCE((r->>'weeklySalary')::NUMERIC(12,2), 0) AS weekly_salary,
    COALESCE((r->>'daysWorked')::NUMERIC(6,2), 0) AS days_worked,
    COALESCE((r->>'tardiesCount')::INT, 0) AS tardies_count,
    COALESCE((r->>'permissionsCount')::INT, 0) AS permissions_count,
    COALESCE((r->>'weekPay')::NUMERIC(12,2), 0) AS week_pay,
    COALESCE((r->>'attendanceBonus')::NUMERIC(12,2), 0) AS attendance_bonus,
    COALESCE((r->>'attendanceDiscount')::NUMERIC(12,2), 0) AS attendance_penalty,
    COALESCE((r->>'fumigadasQty')::NUMERIC(10,2), 0) AS fumigadas_qty,
    COALESCE((r->>'fumigadasAmount')::NUMERIC(12,2), 0) AS fumigadas_amount,
    COALESCE((r->>'extraHoursQty')::NUMERIC(10,2), 0) AS extra_hours_qty,
    COALESCE((r->>'extraHoursAmount')::NUMERIC(12,2), 0) AS extra_hours_amount,
    COALESCE((r->>'extraWorkAmount')::NUMERIC(12,2), 0) AS extra_work_amount,
    COALESCE((r->>'extraWorkDescription'), '') AS extra_work_description,
    COALESCE((r->>'commissionBonusAmount')::NUMERIC(12,2), 0) AS commission_bonus_amount,
    COALESCE((r->>'otherDeductions')::NUMERIC(12,2), 0) AS other_deductions,
    COALESCE((r->>'loanDate'), '') AS loan_date,
    COALESCE((r->>'loanPreviousBalance')::NUMERIC(12,2), 0) AS loan_previous_balance,
    COALESCE((r->>'loanAddedAmount')::NUMERIC(12,2), 0) AS loan_added_amount,
    COALESCE((r->>'loanPayment')::NUMERIC(12,2), 0) AS loan_payment,
    COALESCE((r->>'loanRemainingBalance')::NUMERIC(12,2), 0) AS loan_remaining_balance,
    COALESCE((r->>'totalNetPay')::NUMERIC(12,2), 0) AS total_net_pay,
    COALESCE((r->>'paid')::BOOLEAN, FALSE) AS paid
FROM payroll_weeks pw
CROSS JOIN LATERAL jsonb_array_elements(COALESCE(pw.rows, '[]'::jsonb)) AS r;

-- 8. Préstamos y Descuentos de Empleados
CREATE TABLE IF NOT EXISTS employee_loans (
    id TEXT PRIMARY KEY,
    employee_id TEXT NOT NULL,
    employee_name TEXT NOT NULL,
    movement_date TEXT NOT NULL,
    movement_type TEXT NOT NULL CHECK (movement_type IN ('prestamo', 'abono', 'descuento')),
    amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    balance_after NUMERIC(12, 2) NOT NULL DEFAULT 0,
    concept TEXT NOT NULL DEFAULT '',
    payroll_week_id TEXT,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_employee_loans_emp_date ON employee_loans (employee_id, movement_date DESC);

-- 9. Pagos a Proveedores y Otros Gastos Operativos
CREATE TABLE IF NOT EXISTS supplier_payments (
    id TEXT PRIMARY KEY,
    supplier_id TEXT DEFAULT '',
    payment_date TEXT NOT NULL,
    supplier_name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'otros',
    concept TEXT NOT NULL DEFAULT '',
    reference TEXT DEFAULT '',
    amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    paid_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    payment_method TEXT NOT NULL DEFAULT 'efectivo',
    status TEXT NOT NULL DEFAULT 'pagado' CHECK (status IN ('pagado', 'pendiente', 'parcial')),
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE supplier_payments ADD COLUMN IF NOT EXISTS supplier_id TEXT DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_supplier_payments_date ON supplier_payments (payment_date DESC, status);
CREATE INDEX IF NOT EXISTS idx_supplier_payments_supplier ON supplier_payments (supplier_id, supplier_name);

-- 10. Puntos de Venta (Central de Abastos CDMX, Mercado Puebla y nuevos)
CREATE TABLE IF NOT EXISTS sales_points (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    city TEXT DEFAULT '',
    address TEXT DEFAULT '',
    contact_phone TEXT DEFAULT '',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    notes TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO sales_points (id, name, city, address, active, notes, created_at)
VALUES
  ('pos-ceda-cdmx', 'Central de Abastos CDMX', 'Ciudad de México', 'Nave de Flores y Hortalizas, Iztapalapa', TRUE, 'Punto principal CDMX', '2026-11-09 08:00'),
  ('pos-puebla', 'Mercado Puebla', 'Puebla', 'Central de Abastos Puebla, Zona Flores', TRUE, 'Ruta Puebla', '2026-11-09 08:00')
ON CONFLICT DO NOTHING;

-- 11. Clientes Comerciales y Saldo de Cuentas por Cobrar
CREATE TABLE IF NOT EXISTS sales_clients (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT DEFAULT '',
    default_sales_point_id TEXT DEFAULT '',
    default_sales_point_name TEXT DEFAULT '',
    credit_limit NUMERIC(12, 2) NOT NULL DEFAULT 0,
    balance NUMERIC(12, 2) NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    notes TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sales_clients_name ON sales_clients (name);

INSERT INTO sales_clients (id, name, phone, default_sales_point_id, default_sales_point_name, credit_limit, balance, active, notes, created_at)
VALUES
  ('cli-chema', 'Chema', '5512345678', 'pos-ceda-cdmx', 'Central de Abastos CDMX', 25000.00, 4850.00, TRUE, 'Cliente mayorista frecuente en CDMX', '2026-11-09 08:00'),
  ('cli-floreria-puebla', 'Florería Los Ángeles Puebla', '2223456789', 'pos-puebla', 'Mercado Puebla', 15000.00, 0.00, TRUE, 'Entrega semanal Puebla', '2026-11-09 08:00')
ON CONFLICT DO NOTHING;

-- 12. Cargas de Camioneta, Gastos de Viaje y Prorrateo entre Dueños
CREATE TABLE IF NOT EXISTS truck_loads (
    id TEXT PRIMARY KEY,
    folio TEXT NOT NULL,
    load_date TEXT NOT NULL,
    sales_point_id TEXT NOT NULL,
    sales_point_name TEXT NOT NULL,
    driver_user_id TEXT DEFAULT '',
    driver_name TEXT NOT NULL,
    vehicle_label TEXT DEFAULT '',
    rows JSONB NOT NULL DEFAULT '[]'::jsonb,
    total_lar INT NOT NULL DEFAULT 0,
    total_med INT NOT NULL DEFAULT 0,
    total_chi INT NOT NULL DEFAULT 0,
    total_packages INT NOT NULL DEFAULT 0,
    expenses JSONB NOT NULL DEFAULT '{}'::jsonb,
    total_expenses NUMERIC(12, 2) NOT NULL DEFAULT 0,
    cost_per_package NUMERIC(12, 4) NOT NULL DEFAULT 0,
    owner_shares JSONB NOT NULL DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'en_ruta' CHECK (status IN ('en_ruta', 'liquidada')),
    notes TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_truck_loads_date ON truck_loads (load_date DESC, sales_point_id);

-- 13. Notas de Remisión (Vendedor / Tablet / WhatsApp / Contado, Crédito, Depósito)
CREATE TABLE IF NOT EXISTS remission_notes (
    id TEXT PRIMARY KEY,
    folio TEXT NOT NULL,
    note_date TEXT NOT NULL,
    load_id TEXT DEFAULT '',
    load_folio TEXT DEFAULT '',
    sales_point_id TEXT NOT NULL,
    sales_point_name TEXT NOT NULL,
    client_id TEXT NOT NULL,
    client_name TEXT NOT NULL,
    client_phone TEXT DEFAULT '',
    seller_user_id TEXT DEFAULT '',
    seller_name TEXT NOT NULL,
    owner_name TEXT DEFAULT 'Harold',
    rows JSONB NOT NULL DEFAULT '[]'::jsonb,
    total_packages INT NOT NULL DEFAULT 0,
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    payment_method TEXT NOT NULL DEFAULT 'contado' CHECK (payment_method IN ('contado', 'credito', 'deposito')),
    payment_status TEXT NOT NULL DEFAULT 'pagado' CHECK (payment_status IN ('pagado', 'parcial', 'pendiente')),
    paid_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    balance_due NUMERIC(12, 2) NOT NULL DEFAULT 0,
    deducts_inventory BOOLEAN NOT NULL DEFAULT FALSE,
    notes TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_remission_notes_date_client ON remission_notes (note_date DESC, client_id);

-- 14. Abonos y Pagos a Cuenta de Clientes (Estado de Cuenta)
CREATE TABLE IF NOT EXISTS client_payments (
    id TEXT PRIMARY KEY,
    client_id TEXT NOT NULL,
    client_name TEXT NOT NULL,
    remission_note_id TEXT DEFAULT '',
    remission_folio TEXT DEFAULT '',
    payment_date TEXT NOT NULL,
    payment_type TEXT NOT NULL DEFAULT 'abono' CHECK (payment_type IN ('abono', 'pago_total')),
    payment_method TEXT NOT NULL DEFAULT 'efectivo' CHECK (payment_method IN ('efectivo', 'deposito', 'transferencia')),
    amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    balance_after NUMERIC(12, 2) NOT NULL DEFAULT 0,
    reference TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_client_payments_client_date ON client_payments (client_id, payment_date DESC);

-- 15. Inventario de Insumos por Área (Invernadero, Empaque, Comida, Otros) + "¿Para qué sirve?"
CREATE TABLE IF NOT EXISTS supply_items (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    area TEXT NOT NULL DEFAULT 'invernadero' CHECK (area IN ('invernadero', 'empaque', 'comida_trabajadores', 'comida', 'otros')),
    category TEXT NOT NULL DEFAULT 'General',
    purpose TEXT NOT NULL DEFAULT '',
    active_ingredient TEXT DEFAULT '',
    recommended_dose TEXT DEFAULT '',
    unit TEXT NOT NULL DEFAULT 'L',
    stock NUMERIC(12, 2) NOT NULL DEFAULT 0,
    min_stock NUMERIC(12, 2) NOT NULL DEFAULT 0,
    unit_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
    supplier TEXT DEFAULT '',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_supply_items_area ON supply_items (area, active, name);

INSERT INTO supply_items (id, name, area, category, purpose, active_ingredient, recommended_dose, unit, stock, min_stock, unit_cost, supplier, active, created_at)
VALUES
  ('sup-consist-max', 'Consist Max', 'invernadero', 'Fungicida Sistémico', 'Control preventivo y curativo de cenicilla (Oidio), roya y botrytis en rosa de corte. Protege follaje y botón floral.', 'Trifloxistrobin + Tebuconazol', '150 ml por tambo de 200L', 'L', 6.50, 2.00, 1450.00, 'AgroQuímicos del Valle', TRUE, '2026-11-01 08:00'),
  ('sup-nitrato-calcio', 'Nitrato de Calcio Soluble', 'invernadero', 'Fertilizante', 'Aporta calcio asimilable y nitrógeno nítrico para fortalecer tallos largos, evitar cuello doblado y mejorar vida de florero.', 'Ca(NO3)2 15.5-0-0 + 26% CaO', '2 kg por 1,000L de solución', 'Kg', 125.00, 50.00, 32.00, 'Fertilizantes Florícolas MX', TRUE, '2026-11-01 08:00'),
  ('sup-capuchones', 'Capuchones Kraft / Celofán x25', 'empaque', 'Material de Empaque', 'Protección y presentación comercial para ramos de 25 tallos listos para embarque y venta.', '', '1 pieza por paquete', 'Pza', 1800.00, 500.00, 2.80, 'Empaques Florales SA', TRUE, '2026-11-01 08:00'),
  ('sup-despensa', 'Despensa Semanal Cuadrilla', 'comida_trabajadores', 'Comida Trabajadores', 'Insumos de alimentación, tortillas, agua purificada y despensa para el personal en invernadero.', '', 'Según semana operativa', 'Lote', 4.00, 1.00, 1250.00, 'Abarrotes La Central', TRUE, '2026-11-01 08:00')
ON CONFLICT DO NOTHING;

-- 16. Compras de Insumos
CREATE TABLE IF NOT EXISTS supply_purchases (
    id TEXT PRIMARY KEY,
    purchase_date TEXT NOT NULL,
    supply_item_id TEXT DEFAULT '',
    supply_name TEXT NOT NULL,
    area TEXT NOT NULL DEFAULT 'invernadero' CHECK (area IN ('invernadero', 'empaque', 'comida_trabajadores', 'comida', 'otros')),
    supplier_name TEXT NOT NULL DEFAULT '',
    quantity NUMERIC(12, 2) NOT NULL DEFAULT 0,
    unit TEXT NOT NULL DEFAULT 'L',
    unit_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
    payment_method TEXT NOT NULL DEFAULT 'efectivo',
    reference TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_supply_purchases_date ON supply_purchases (purchase_date DESC, area);

-- 17. Hojas de Aplicaciones Foliares y Nutrición por Unidad y Módulo (Santa Cruz, Saúl, Tlapizaco)
CREATE TABLE IF NOT EXISTS greenhouse_applications (
    id TEXT PRIMARY KEY,
    folio TEXT DEFAULT '',
    application_date TEXT NOT NULL,
    unit_name TEXT DEFAULT '',
    module_name TEXT DEFAULT '',
    greenhouse_name TEXT NOT NULL,
    application_type TEXT NOT NULL DEFAULT 'foliar' CHECK (application_type IN ('foliar', 'fertilizacion', 'drench', 'otro')),
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    supply_item_id TEXT DEFAULT '',
    supply_name TEXT NOT NULL,
    supply_purpose TEXT DEFAULT '',
    quantity_used NUMERIC(12, 3) NOT NULL DEFAULT 0,
    unit TEXT NOT NULL DEFAULT 'L',
    dose_used TEXT DEFAULT '',
    tambos_200l NUMERIC(8, 2) NOT NULL DEFAULT 1,
    applicator_name TEXT NOT NULL DEFAULT '',
    estimated_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
    notes TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Migración segura sin borrar datos si la tabla greenhouse_applications ya existía previamente:
ALTER TABLE greenhouse_applications ADD COLUMN IF NOT EXISTS folio TEXT DEFAULT '';
ALTER TABLE greenhouse_applications ADD COLUMN IF NOT EXISTS unit_name TEXT DEFAULT '';
ALTER TABLE greenhouse_applications ADD COLUMN IF NOT EXISTS module_name TEXT DEFAULT '';
ALTER TABLE greenhouse_applications ADD COLUMN IF NOT EXISTS items JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE greenhouse_applications ADD COLUMN IF NOT EXISTS dose_used TEXT DEFAULT '';
ALTER TABLE greenhouse_applications ADD COLUMN IF NOT EXISTS total_cost NUMERIC(12, 2) NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_greenhouse_apps_date ON greenhouse_applications (application_date DESC, unit_name, module_name);

-- 18. Catálogo Formal de Proveedores (Directorio, Crédito y Estado de Cuenta)
CREATE TABLE IF NOT EXISTS suppliers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    contact_name TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    email TEXT DEFAULT '',
    rfc TEXT DEFAULT '',
    category TEXT NOT NULL DEFAULT 'otros',
    bank_info TEXT DEFAULT '',
    credit_days INT NOT NULL DEFAULT 0,
    credit_limit NUMERIC(12, 2) NOT NULL DEFAULT 0,
    notes TEXT DEFAULT '',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_suppliers_name_active ON suppliers (active, name);

INSERT INTO suppliers (id, name, contact_name, phone, email, category, bank_info, credit_days, credit_limit, active, created_at)
VALUES
  ('prov-agroquimicos-valle', 'Agroquímicos del Valle', 'Ing. Roberto Salazar', '55 4120 8890', 'ventas@agroquimicosvalle.mx', 'agroquimicos', 'BBVA CLABE 012180004591223344', 15, 50000.00, TRUE, '2026-11-01 09:00'),
  ('prov-empaques-cdmx', 'Empaques Florales CDMX', 'Lic. Mariana Ortiz', '55 5694 3312', 'pedidos@empaquesflorales.mx', 'empaques', 'Banorte CLABE 072180009912345678', 7, 25000.00, TRUE, '2026-11-01 09:15'),
  ('prov-fertilizantes-hidro', 'Fertilizantes HidroAgrícolas', 'Ing. Luis Morales', '722 318 4409', 'contacto@hidroagricolas.mx', 'fertilizantes', 'Santander CLABE 014180005566778899', 30, 60000.00, TRUE, '2026-11-01 09:30'),
  ('prov-abarrotes-regional', 'Abarrotes Regional', 'Don Martín Flores', '722 509 1122', '', 'otros', 'Efectivo / Transferencia', 0, 10000.00, TRUE, '2026-11-01 09:45')
ON CONFLICT DO NOTHING;

-- 19. Incidencias de Empleados (Descuentos por Faltas, Otros Descuentos, Bonos Productividad, Comisiones y Pagos Adicionales)
CREATE TABLE IF NOT EXISTS employee_adjustments (
    id TEXT PRIMARY KEY,
    employee_id TEXT NOT NULL,
    employee_name TEXT NOT NULL,
    adjustment_date TEXT NOT NULL,
    adjustment_type TEXT NOT NULL CHECK (adjustment_type IN ('descuento_falta', 'otro_descuento', 'bono_productividad', 'comision', 'pago_adicional')),
    direction TEXT NOT NULL CHECK (direction IN ('suma', 'resta')),
    amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    concept TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'aplicado')),
    applied_payroll_week_id TEXT,
    applied_week_label TEXT,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_employee_adjustments_emp_status ON employee_adjustments (employee_id, status, adjustment_date DESC);

-- 20. Bitácora Diaria de Operaciones Agrícolas (Labores culturales, Aplicaciones foliares, Riego, Monitoreo)
CREATE TABLE IF NOT EXISTS bitacora_entries (
    id TEXT PRIMARY KEY,
    category TEXT NOT NULL DEFAULT 'labores_culturales',
    entry_date TEXT NOT NULL,
    module_name TEXT NOT NULL DEFAULT 'Santa Cruz Módulo 1',
    activity TEXT NOT NULL DEFAULT '',
    personnel_count INT NOT NULL DEFAULT 0,
    progress_percent INT NOT NULL DEFAULT 0 CHECK (progress_percent >= 0 AND progress_percent <= 100),
    status TEXT NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'en_proceso', 'terminado')),
    notes TEXT DEFAULT '',
    extra_data JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_by TEXT DEFAULT '',
    sort_order BIGINT NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bitacora_entries_cat_date ON bitacora_entries (category, entry_date DESC, sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_bitacora_entries_module ON bitacora_entries (module_name, entry_date DESC);

-- 21. Aplicaciones Foliares (Presentación en Insumos + Aplicación General por Unidad + Parchoneo)
ALTER TABLE supply_items ADD COLUMN IF NOT EXISTS presentation TEXT NOT NULL DEFAULT 'liquido';

INSERT INTO supply_items (id, name, area, category, purpose, active_ingredient, recommended_dose, unit, presentation, stock, min_stock, unit_cost, supplier, active, created_at)
VALUES
  ('sup-consist-max', 'Consis Max', 'invernadero', 'Fungicida Sistémico', 'Control preventivo y curativo de cenicilla (Oídio) y manchas foliares.', 'Trifloxistrobin + Tebuconazol', '50 ml por 200L', 'L', 'liquido', 4.50, 2.00, 2000.00, 'Agroquímicos del Valle', TRUE, '2026-11-01 08:00'),
  ('sup-tocat-240', 'Tocat 240', 'invernadero', 'Fungicida / Acaricida', 'Control de cenicilla y peronospora en cultivo de rosa.', 'Formulación 240 SC', '100 ml por 200L', 'L', 'liquido', 3.00, 1.00, 1650.00, 'Agroquímicos del Valle', TRUE, '2026-11-01 08:10'),
  ('sup-tocat-cln', 'Tocat CLN', 'invernadero', 'Fungicida Polvo', 'Control preventivo de peronospora y tizón foliar.', 'Polvo humectable', '250 g por 200L', 'kg', 'polvo', 5.00, 2.00, 480.00, 'Agroquímicos del Valle', TRUE, '2026-11-01 08:15'),
  ('sup-adherente', 'Adherente', 'invernadero', 'Coadyuvante / Adherente', 'Mejora dispersión, adherencia y penetración de la mezcla foliar.', 'Surfactante no iónico', '100 ml por 200L', 'L', 'liquido', 10.00, 3.00, 220.00, 'Agroquímicos del Valle', TRUE, '2026-11-01 08:20')
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS foliar_general_applications (
    id TEXT PRIMARY KEY,
    application_date TEXT NOT NULL,
    units JSONB NOT NULL DEFAULT '[]'::jsonb,
    total_water_liters NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_products_count INT NOT NULL DEFAULT 0,
    grand_total_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
    notes TEXT DEFAULT '',
    created_by TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_foliar_general_date ON foliar_general_applications (application_date DESC);

CREATE TABLE IF NOT EXISTS foliar_parchoneos (
    id TEXT PRIMARY KEY,
    application_date TEXT NOT NULL,
    module_name TEXT NOT NULL DEFAULT 'Santa Cruz Módulo 1',
    variety TEXT NOT NULL DEFAULT '',
    water_liters NUMERIC(12, 2) NOT NULL DEFAULT 0,
    product_id TEXT DEFAULT '',
    product_name TEXT NOT NULL DEFAULT '',
    active_ingredient TEXT DEFAULT '',
    objective TEXT NOT NULL DEFAULT '',
    base_dose_amount NUMERIC(12, 4) NOT NULL DEFAULT 0,
    base_dose_unit TEXT NOT NULL DEFAULT 'ml' CHECK (base_dose_unit IN ('ml', 'g', 'kg', 'L')),
    base_water_liters NUMERIC(12, 2) NOT NULL DEFAULT 200,
    calculated_dose NUMERIC(12, 4) NOT NULL DEFAULT 0,
    unit_cost_applied NUMERIC(12, 4) NOT NULL DEFAULT 0,
    calculated_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
    notes TEXT DEFAULT '',
    created_by TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE foliar_parchoneos ADD COLUMN IF NOT EXISTS active_ingredient TEXT DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_foliar_parchoneos_date ON foliar_parchoneos (application_date DESC, module_name);

-- 22. Permisos por módulo en Usuarios + Apartado de Riego (Aspersión / Regadera / Pasillo)
ALTER TABLE app_users ADD COLUMN IF NOT EXISTS allowed_modules JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS irrigation_applications (
    id TEXT PRIMARY KEY,
    application_date TEXT NOT NULL,
    module_name TEXT NOT NULL DEFAULT 'Santa Cruz Módulo 1',
    application_method TEXT NOT NULL DEFAULT 'aspersion' CHECK (application_method IN ('aspersion', 'regadera', 'pasillo')),
    water_liters NUMERIC(12, 2) NOT NULL DEFAULT 0,
    rows JSONB NOT NULL DEFAULT '[]'::jsonb,
    total_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
    notes TEXT DEFAULT '',
    created_by TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_irrigation_apps_date ON irrigation_applications (application_date DESC, module_name);

-- 23. Monitoreo Visual en Croquis (Ubicación exacta: Unidad, Módulo, Sección, Pasillo, Variedad e Incidencia %)
CREATE TABLE IF NOT EXISTS monitoring_pins (
    id TEXT PRIMARY KEY,
    monitoring_date TEXT NOT NULL,
    unit_id TEXT NOT NULL CHECK (unit_id IN ('santa_cruz', 'saul', 'tlapizaco')),
    unit_name TEXT NOT NULL DEFAULT 'Santa Cruz',
    module_number INT NOT NULL DEFAULT 1,
    module_name TEXT NOT NULL DEFAULT 'Santa Cruz Módulo 1',
    section TEXT NOT NULL DEFAULT 'A' CHECK (section IN ('A', 'B')),
    aisle_number INT NOT NULL DEFAULT 1,
    variety TEXT NOT NULL DEFAULT '',
    position_percent NUMERIC(5, 2) NOT NULL DEFAULT 50,
    position_meters NUMERIC(6, 2),
    pest_or_finding TEXT NOT NULL DEFAULT '',
    severity TEXT NOT NULL DEFAULT 'media' CHECK (severity IN ('baja', 'media', 'alta')),
    incidence_percent NUMERIC(5, 2) NOT NULL DEFAULT 0,
    recommended_action TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'activo' CHECK (status IN ('activo', 'controlado')),
    inspector_name TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    created_by TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_monitoring_pins_date ON monitoring_pins (monitoring_date DESC, unit_id, status);

-- 24. Lista de Precios de Insumos (Importación / Exportación Excel + Comparativa por Proveedor)
CREATE TABLE IF NOT EXISTS supply_price_list (
    id TEXT PRIMARY KEY,
    supplier_name TEXT NOT NULL DEFAULT 'Proveedor no especificado',
    product_name TEXT NOT NULL,
    presentation TEXT NOT NULL DEFAULT 'No especificada',
    price_mxn NUMERIC(12, 2),
    observations TEXT DEFAULT '',
    active_ingredient TEXT DEFAULT '',
    objective TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE supply_price_list ADD COLUMN IF NOT EXISTS objective TEXT DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_supply_price_list_supplier ON supply_price_list (supplier_name, product_name);

-- 25. Despensa y Comedor — Catálogo de Productos de Mercado / Tienda / Carnicería / Aseo
CREATE TABLE IF NOT EXISTS pantry_catalog (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'tienda',
    unit TEXT NOT NULL DEFAULT 'kg',
    unit_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
    rounding_mode TEXT NOT NULL DEFAULT 'quarter',
    default_weekly_qty NUMERIC(10, 3) NOT NULL DEFAULT 0,
    notes TEXT DEFAULT '',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pantry_catalog_cat ON pantry_catalog (category, name);

-- 26. Despensa y Comedor — Menú Rotativo de 4 Semanas (Base 14 Comida / 13 Refrigerio)
CREATE TABLE IF NOT EXISTS pantry_week_menus (
    id TEXT PRIMARY KEY,
    week_number INT NOT NULL DEFAULT 1,
    title TEXT NOT NULL,
    base_meals_workers INT NOT NULL DEFAULT 14,
    base_snack_workers INT NOT NULL DEFAULT 13,
    days JSONB NOT NULL DEFAULT '[]'::jsonb,
    weekly_basics JSONB NOT NULL DEFAULT '[]'::jsonb,
    weekly_cleaning JSONB NOT NULL DEFAULT '[]'::jsonb,
    notes TEXT DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 27. Despensa y Comedor — Compras Semanales Calculadas y Liquidadas
CREATE TABLE IF NOT EXISTS pantry_weekly_purchases (
    id TEXT PRIMARY KEY,
    purchase_date TEXT NOT NULL,
    week_start_date TEXT NOT NULL DEFAULT '',
    week_end_date TEXT NOT NULL DEFAULT '',
    menu_week_id TEXT NOT NULL DEFAULT 'semana-1',
    menu_week_title TEXT NOT NULL DEFAULT 'Semana 1',
    workers_meals_count INT NOT NULL DEFAULT 14,
    workers_snack_count INT NOT NULL DEFAULT 13,
    include_snacks BOOLEAN NOT NULL DEFAULT TRUE,
    include_cleaning BOOLEAN NOT NULL DEFAULT TRUE,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    estimated_total NUMERIC(12, 2) NOT NULL DEFAULT 0,
    actual_total NUMERIC(12, 2) NOT NULL DEFAULT 0,
    category_totals JSONB NOT NULL DEFAULT '{}'::jsonb,
    linked_supply_purchase_id TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'comprada',
    notes TEXT DEFAULT '',
    created_by TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pantry_weekly_purchases_date ON pantry_weekly_purchases (purchase_date DESC);

-- 28. Presupuesto Mensual Operativo vs. Gasto Real (6 Rubros + Metas de Producción)
CREATE TABLE IF NOT EXISTS monthly_budget_configs (
    id TEXT PRIMARY KEY,
    period_key TEXT NOT NULL DEFAULT 'general',
    title TEXT NOT NULL DEFAULT 'Presupuesto Mensual Operativo',
    weekly_packages_target INT NOT NULL DEFAULT 1306,
    weekly_stems_target INT NOT NULL DEFAULT 31344,
    categories JSONB NOT NULL DEFAULT '[]'::jsonb,
    notes TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 29. Bitácora: Control de Producción en Campo (Sacos por Unidad, Módulo y Variedad)
CREATE TABLE IF NOT EXISTS bitacora_production_cuts (
    id TEXT PRIMARY KEY,
    cut_date TEXT NOT NULL,
    week_key TEXT NOT NULL DEFAULT '',
    month_key TEXT NOT NULL DEFAULT '',
    entries JSONB NOT NULL DEFAULT '{}'::jsonb,
    total_sacks NUMERIC(12, 2) NOT NULL DEFAULT 0,
    unit_totals JSONB NOT NULL DEFAULT '{}'::jsonb,
    variety_totals JSONB NOT NULL DEFAULT '{}'::jsonb,
    responsible_name TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    created_by TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bitacora_prod_cuts_date ON bitacora_production_cuts (cut_date DESC);
CREATE INDEX IF NOT EXISTS idx_bitacora_prod_cuts_month ON bitacora_production_cuts (month_key DESC);

-- 30. Almacén General: Catálogo de Equipos, Herramientas y Materiales de Trabajo
CREATE TABLE IF NOT EXISTS warehouse_assets (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL DEFAULT '',
    name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'herramienta',
    unit TEXT NOT NULL DEFAULT 'pza',
    location TEXT NOT NULL DEFAULT 'Bodega Central',
    condition TEXT NOT NULL DEFAULT 'operativo',
    stock NUMERIC(12, 2) NOT NULL DEFAULT 0,
    min_stock NUMERIC(12, 2) NOT NULL DEFAULT 0,
    unit_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
    notes TEXT DEFAULT '',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_warehouse_assets_category ON warehouse_assets (category, name);

-- 31. Almacén General: Control de Entradas y Salidas (Kárdex)
CREATE TABLE IF NOT EXISTS warehouse_movements (
    id TEXT PRIMARY KEY,
    movement_date TEXT NOT NULL,
    asset_id TEXT NOT NULL,
    asset_name TEXT NOT NULL DEFAULT '',
    asset_unit TEXT NOT NULL DEFAULT 'pza',
    movement_type TEXT NOT NULL CHECK (movement_type IN ('entrada', 'salida')),
    reason TEXT NOT NULL DEFAULT 'entrega_trabajador',
    quantity NUMERIC(12, 2) NOT NULL DEFAULT 0,
    unit_cost_snapshot NUMERIC(12, 2) NOT NULL DEFAULT 0,
    responsible_name TEXT DEFAULT '',
    unit_location TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    created_by TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_warehouse_movements_date ON warehouse_movements (movement_date DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_warehouse_movements_asset ON warehouse_movements (asset_id);

-- Normalización segura de ortografía "Tlapizaco" en registros históricos
UPDATE bitacora_entries
SET module_name = REPLACE(REPLACE(module_name, 'Tlapisaco', 'Tlapizaco'), 'Lapisaco', 'Tlapizaco')
WHERE module_name ILIKE '%lapisaco%';

UPDATE foliar_parchoneos
SET module_name = REPLACE(REPLACE(module_name, 'Tlapisaco', 'Tlapizaco'), 'Lapisaco', 'Tlapizaco')
WHERE module_name ILIKE '%lapisaco%';

UPDATE irrigation_applications
SET module_name = REPLACE(REPLACE(module_name, 'Tlapisaco', 'Tlapizaco'), 'Lapisaco', 'Tlapizaco')
WHERE module_name ILIKE '%lapisaco%';

UPDATE greenhouse_applications
SET unit_name = REPLACE(REPLACE(unit_name, 'Tlapisaco', 'Tlapizaco'), 'Lapisaco', 'Tlapizaco'),
    module_name = REPLACE(REPLACE(module_name, 'Tlapisaco', 'Tlapizaco'), 'Lapisaco', 'Tlapizaco'),
    greenhouse_name = REPLACE(REPLACE(greenhouse_name, 'Tlapisaco', 'Tlapizaco'), 'Lapisaco', 'Tlapizaco')
WHERE unit_name ILIKE '%lapisaco%' OR module_name ILIKE '%lapisaco%' OR greenhouse_name ILIKE '%lapisaco%';

-- Habilitar RLS y políticas de acceso para las 31 tablas activas de Aroma Flower
DO $$
DECLARE
  t TEXT;
  tbls TEXT[] := ARRAY[
    'app_users',
    'app_products',
    'daily_productions',
    'daily_sales',
    'payroll_employees',
    'payroll_weeks',
    'employee_loans',
    'employee_adjustments',
    'suppliers',
    'supplier_payments',
    'sales_points',
    'sales_clients',
    'truck_loads',
    'remission_notes',
    'client_payments',
    'supply_items',
    'supply_purchases',
    'greenhouse_applications',
    'bitacora_entries',
    'foliar_general_applications',
    'foliar_parchoneos',
    'irrigation_applications',
    'monitoring_pins',
    'supply_price_list',
    'pantry_catalog',
    'pantry_week_menus',
    'pantry_weekly_purchases',
    'monthly_budget_configs',
    'bitacora_production_cuts',
    'warehouse_assets',
    'warehouse_movements'
  ];
BEGIN
  FOREACH t IN ARRAY tbls LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', t);
    EXECUTE format('DROP POLICY IF EXISTS "aroma_flower_full_access" ON %I;', t);
    EXECUTE format(
      'CREATE POLICY "aroma_flower_full_access" ON %I FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);',
      t
    );
  END LOOP;
END $$;
`;
    }

    return `-- ================================================================
-- AROMA FLOWER - ESQUEMA COMPLETO PARA SUPABASE (POSTGRESQL)
-- Proyecto: aromaflowers@appdesignsoftware.com's Project (syrchvrxkkwvwynvtzfq)
-- ================================================================

-- 1. Planillas Aroma Flowers (7 Módulos Excel: FI General, Producción Aaron,
--    Suma Paquetes, Resumen Variedades, Venta, Resumen Venta, Matriz 2026)
CREATE TABLE IF NOT EXISTS aroma_flower_sheets (
    id TEXT PRIMARY KEY,
    module_type TEXT NOT NULL,
    sheet_date TEXT NOT NULL,
    responsable TEXT NOT NULL DEFAULT '',
    title TEXT NOT NULL,
    rows JSONB NOT NULL DEFAULT '[]'::jsonb,
    total_lar INT NOT NULL DEFAULT 0,
    total_med INT NOT NULL DEFAULT 0,
    total_chi INT NOT NULL DEFAULT 0,
    grand_total INT NOT NULL DEFAULT 0,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_aroma_sheets_module_date
  ON aroma_flower_sheets (module_type, sheet_date DESC);

-- 2. Módulos e Invernaderos
CREATE TABLE IF NOT EXISTS modules (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    variety TEXT NOT NULL,
    area_m2 NUMERIC(10, 2) NOT NULL DEFAULT 0,
    beds_count INT NOT NULL DEFAULT 0,
    plants_count INT NOT NULL DEFAULT 0,
    density_per_m2 NUMERIC(6, 2) NOT NULL DEFAULT 0,
    planting_date TEXT,
    expected_yield_stems INT DEFAULT 0,
    status TEXT DEFAULT 'vegetativo',
    irrigation_sector TEXT,
    tenure TEXT DEFAULT 'propiedad',
    location TEXT,
    coordinates TEXT,
    supervisor TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Labores Culturales
CREATE TABLE IF NOT EXISTS cultural_tasks (
    id TEXT PRIMARY KEY,
    module_id TEXT,
    module_code TEXT NOT NULL,
    task_type TEXT NOT NULL,
    task_name TEXT NOT NULL,
    task_date TEXT NOT NULL,
    assigned_team TEXT,
    scheduled_beds INT DEFAULT 0,
    executed_beds INT DEFAULT 0,
    status TEXT DEFAULT 'pendiente',
    notes TEXT,
    has_photos BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Riego y Fertirrigación
CREATE TABLE IF NOT EXISTS irrigation_logs (
    id TEXT PRIMARY KEY,
    log_date TEXT NOT NULL,
    log_time TEXT NOT NULL,
    module_id TEXT,
    module_code TEXT NOT NULL,
    sector TEXT,
    volume_m3 NUMERIC(8, 2) NOT NULL DEFAULT 0,
    duration_minutes INT DEFAULT 0,
    ph_input NUMERIC(4, 2) DEFAULT 0,
    ph_drainage NUMERIC(4, 2) DEFAULT 0,
    ec_input NUMERIC(5, 2) DEFAULT 0,
    ec_drainage NUMERIC(5, 2) DEFAULT 0,
    tensiometer_cbar INT DEFAULT 0,
    tank_a_recipe TEXT,
    tank_b_recipe TEXT,
    operator TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Sanidad Vegetal & Fitosanitarios
CREATE TABLE IF NOT EXISTS pest_monitoring (
    id TEXT PRIMARY KEY,
    monitoring_date TEXT NOT NULL,
    module_id TEXT,
    module_code TEXT NOT NULL,
    section TEXT,
    pest_name TEXT NOT NULL,
    severity TEXT NOT NULL,
    incidence_percent NUMERIC(5, 2) NOT NULL DEFAULT 0,
    status TEXT DEFAULT 'vigilancia',
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS phytosanitary_applications (
    id TEXT PRIMARY KEY,
    application_date TEXT NOT NULL,
    module_id TEXT,
    module_code TEXT NOT NULL,
    target_pest TEXT NOT NULL,
    product_name TEXT NOT NULL,
    active_ingredient TEXT,
    dose_per_100l TEXT,
    water_volume_liters INT DEFAULT 0,
    treated_area_m2 NUMERIC(10, 2) DEFAULT 0,
    operator TEXT,
    safety_equipment TEXT,
    reentry_hours INT DEFAULT 24,
    cost_total NUMERIC(10, 2) DEFAULT 0,
    status TEXT DEFAULT 'programada',
    efficacy_percent NUMERIC(5, 2),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Cosecha, Poscosecha y Empaque
CREATE TABLE IF NOT EXISTS harvest_records (
    id TEXT PRIMARY KEY,
    harvest_date TEXT NOT NULL,
    module_id TEXT,
    module_code TEXT NOT NULL,
    variety TEXT NOT NULL,
    stems_cut INT NOT NULL DEFAULT 0,
    harvester_team TEXT,
    stems_grade_40cm INT DEFAULT 0,
    stems_grade_50cm INT DEFAULT 0,
    stems_grade_60cm INT DEFAULT 0,
    stems_grade_70cm INT DEFAULT 0,
    stems_grade_80cm INT DEFAULT 0,
    stems_waste INT DEFAULT 0,
    waste_reason TEXT,
    packages_25_stems INT NOT NULL DEFAULT 0,
    cold_room_code TEXT,
    solution_treatment TEXT,
    status TEXT DEFAULT 'en_camara_fria',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Inventario, Almacén y Maquinaria
CREATE TABLE IF NOT EXISTS inventory_items (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    unit TEXT NOT NULL,
    stock NUMERIC(12, 2) NOT NULL DEFAULT 0,
    min_stock NUMERIC(12, 2) NOT NULL DEFAULT 0,
    avg_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
    last_lot TEXT,
    expiration_date TEXT,
    supplier TEXT,
    warehouse_location TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS equipment_assets (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    brand_model TEXT,
    acquisition_date TEXT,
    value NUMERIC(12, 2) DEFAULT 0,
    last_maintenance TEXT,
    next_maintenance TEXT,
    status TEXT DEFAULT 'operativo',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Personal y Cuadrillas
CREATE TABLE IF NOT EXISTS workers (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    team TEXT,
    daily_rate NUMERIC(10, 2) DEFAULT 0,
    phone TEXT,
    hire_date TEXT,
    active BOOLEAN DEFAULT TRUE,
    attendance_today TEXT DEFAULT 'presente',
    stems_harvested_week INT DEFAULT 0,
    efficiency_rating INT DEFAULT 100,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Ventas, Pedidos y Clientes
CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT,
    channel TEXT,
    contact_phone TEXT,
    email TEXT,
    city TEXT,
    credit_days INT DEFAULT 0,
    credit_limit NUMERIC(12, 2) DEFAULT 0,
    current_balance NUMERIC(12, 2) DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sales_orders (
    id TEXT PRIMARY KEY,
    order_number TEXT UNIQUE NOT NULL,
    order_date TEXT NOT NULL,
    customer_id TEXT,
    customer_name TEXT NOT NULL,
    channel TEXT,
    variety TEXT,
    grade TEXT,
    packages_25 INT NOT NULL DEFAULT 0,
    total_stems INT NOT NULL DEFAULT 0,
    unit_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    payment_type TEXT DEFAULT 'contado',
    due_date TEXT,
    status TEXT DEFAULT 'pendiente',
    paid_amount NUMERIC(12, 2) DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Finanzas, Tesorería, Préstamos y Bitácora
CREATE TABLE IF NOT EXISTS bank_accounts (
    id TEXT PRIMARY KEY,
    bank_name TEXT NOT NULL,
    account_type TEXT NOT NULL,
    account_number TEXT,
    balance NUMERIC(14, 2) NOT NULL DEFAULT 0,
    currency TEXT DEFAULT 'MXN',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS financial_movements (
    id TEXT PRIMARY KEY,
    movement_date TEXT NOT NULL,
    movement_type TEXT NOT NULL,
    scope TEXT NOT NULL,
    category TEXT NOT NULL,
    amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    description TEXT,
    bank_account_id TEXT,
    reconciled BOOLEAN DEFAULT FALSE,
    module_id TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS active_loans (
    id TEXT PRIMARY KEY,
    institution TEXT NOT NULL,
    total_amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
    outstanding_balance NUMERIC(14, 2) NOT NULL DEFAULT 0,
    interest_rate_annual NUMERIC(6, 2) DEFAULT 0,
    monthly_payment NUMERIC(12, 2) DEFAULT 0,
    term_months INT DEFAULT 0,
    remaining_months INT DEFAULT 0,
    collateral TEXT,
    next_due_date TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    log_timestamp TEXT NOT NULL,
    user_role TEXT NOT NULL,
    action TEXT NOT NULL,
    details TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ================================================================
-- HABILITAR RLS Y POLÍTICAS DE ACCESO PARA LA APP AROMA FLOWER
-- ================================================================
DO $$
DECLARE
  t TEXT;
  tbls TEXT[] := ARRAY[
    'aroma_flower_sheets',
    'modules',
    'cultural_tasks',
    'irrigation_logs',
    'pest_monitoring',
    'phytosanitary_applications',
    'harvest_records',
    'inventory_items',
    'equipment_assets',
    'workers',
    'customers',
    'sales_orders',
    'bank_accounts',
    'financial_movements',
    'active_loans',
    'audit_logs'
  ];
BEGIN
  FOREACH t IN ARRAY tbls LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', t);
    EXECUTE format('DROP POLICY IF EXISTS "aroma_flower_full_access" ON %I;', t);
    EXECUTE format(
      'CREATE POLICY "aroma_flower_full_access" ON %I FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);',
      t
    );
  END LOOP;
END $$;
`;
  };

  const generateSupabaseCleanupSql = (): string => {
    return `-- ================================================================
-- SCRIPT DE LIMPIEZA TOTAL DE REGISTROS DE MUESTRA EN SUPABASE
-- Invernadero Aroma Flower (Conserva usuarios Admin y catálogo de rosas)
-- ================================================================
BEGIN;
DELETE FROM daily_productions;
DELETE FROM daily_sales;
DELETE FROM payroll_weeks;
DELETE FROM employee_loans;
DELETE FROM employee_adjustments;
DELETE FROM supplier_payments;
DELETE FROM truck_loads;
DELETE FROM remission_notes;
DELETE FROM client_payments;
DELETE FROM supply_purchases;
DELETE FROM greenhouse_applications;
DELETE FROM bitacora_entries;
DELETE FROM foliar_general_applications;
DELETE FROM foliar_parchoneos;
DELETE FROM irrigation_applications;
DELETE FROM monitoring_pins;
DELETE FROM pantry_weekly_purchases;
DELETE FROM bitacora_production_cuts;
DELETE FROM warehouse_movements;
DELETE FROM payroll_employees;
DELETE FROM suppliers;
DELETE FROM sales_points;
DELETE FROM sales_clients;
DELETE FROM supply_items;
DELETE FROM warehouse_assets;
COMMIT;
-- Si también deseas borrar las variedades de rosa (Catálogo POS), ejecuta:
-- DELETE FROM app_products;
-- Las cuentas de acceso (app_users) y todas las tablas permanecen intactas.
`;
  };

  const exportDataJson = (): string => {
    const backup = {
      appName: 'Aroma Flower',
      exportedAt: new Date().toISOString(),
      modules,
      tasks,
      irrigation,
      pestMonitoring,
      applications,
      harvest,
      inventory,
      equipment,
      workers,
      customers,
      orders,
      bankAccounts,
      movements,
      loans,
      aromaSheets,
      aromaProducts,
      dailyProductions,
      dailySales,
      payrollEmployees,
      payrollWeeks,
      employeeLoans,
      employeeAdjustments,
      suppliers,
      supplierPayments,
      salesPoints,
      salesClients,
      truckLoads,
      remissionNotes,
      clientPayments,
      supplyItems,
      supplyPurchases,
      greenhouseApplications,
      bitacoraEntries,
      foliarGeneralApplications,
      foliarParchoneos,
      irrigationApplications,
      monitoringPins,
      supplyPriceList,
      pantryCatalog,
      pantryWeekMenus,
      pantryWeeklyPurchases,
      monthlyBudgetConfig,
      bitacoraProductionCuts,
      warehouseAssets,
      warehouseMovements,
    };
    return JSON.stringify(backup, null, 2);
  };

  const importDataJson = (jsonStr: string): boolean => {
    try {
      const data = JSON.parse(jsonStr);
      if (data.modules) setModules(data.modules);
      if (data.tasks) setTasks(data.tasks);
      if (data.irrigation) setIrrigation(data.irrigation);
      if (data.pestMonitoring) setPestMonitoring(data.pestMonitoring);
      if (data.applications) setApplications(data.applications);
      if (data.harvest) setHarvest(data.harvest);
      if (data.inventory) setInventory(data.inventory);
      if (data.equipment) setEquipment(data.equipment);
      if (data.workers) setWorkers(data.workers);
      if (data.customers) setCustomers(data.customers);
      if (data.orders) setOrders(data.orders);
      if (data.bankAccounts) setBankAccounts(data.bankAccounts);
      if (data.movements) setMovements(data.movements);
      if (data.loans) setLoans(data.loans);
      if (data.aromaSheets) setAromaSheets(data.aromaSheets);
      if (data.aromaProducts) setAromaProducts(normalizeAromaProducts(data.aromaProducts));
      if (data.dailyProductions) setDailyProductions(data.dailyProductions);
      if (data.dailySales) setDailySales(data.dailySales);
      if (data.payrollEmployees) setPayrollEmployees(data.payrollEmployees);
      if (data.payrollWeeks) setPayrollWeeks(data.payrollWeeks);
      if (data.employeeLoans) setEmployeeLoans(data.employeeLoans);
      if (data.employeeAdjustments) setEmployeeAdjustments(data.employeeAdjustments);
      if (data.suppliers) setSuppliers(data.suppliers);
      if (data.supplierPayments) setSupplierPayments(data.supplierPayments);
      if (data.salesPoints) setSalesPoints(data.salesPoints);
      if (data.salesClients) setSalesClients(data.salesClients);
      if (data.truckLoads) setTruckLoads(data.truckLoads);
      if (data.remissionNotes) setRemissionNotes(data.remissionNotes);
      if (data.clientPayments) setClientPayments(data.clientPayments);
      if (data.supplyItems) setSupplyItems(data.supplyItems);
      if (data.supplyPurchases) setSupplyPurchases(data.supplyPurchases);
      if (data.greenhouseApplications) setGreenhouseApplications(data.greenhouseApplications);
      if (data.bitacoraEntries) setBitacoraEntries(data.bitacoraEntries);
      if (data.foliarGeneralApplications) setFoliarGeneralApplications(data.foliarGeneralApplications);
      if (data.foliarParchoneos) setFoliarParchoneos(data.foliarParchoneos);
      if (data.irrigationApplications) setIrrigationApplications(data.irrigationApplications);
      if (data.monitoringPins) setMonitoringPins(data.monitoringPins);
      if (data.supplyPriceList) setSupplyPriceList(data.supplyPriceList);
      if (data.pantryCatalog) setPantryCatalog(data.pantryCatalog);
      if (data.pantryWeekMenus) setPantryWeekMenus(data.pantryWeekMenus);
      if (data.pantryWeeklyPurchases) setPantryWeeklyPurchases(data.pantryWeeklyPurchases);
      if (data.monthlyBudgetConfig) setMonthlyBudgetConfig(normalizeMonthlyBudgetConfig(data.monthlyBudgetConfig));
      if (data.bitacoraProductionCuts) setBitacoraProductionCuts(data.bitacoraProductionCuts);
      if (data.warehouseAssets) setWarehouseAssets(data.warehouseAssets);
      if (data.warehouseMovements) setWarehouseMovements(data.warehouseMovements);

      setDemoDataCleared(false);
      addAuditLog('Restauración de Respaldo', 'Base de datos restaurada desde archivo JSON');
      return true;
    } catch (e) {
      console.error('Import error:', e);
      return false;
    }
  };

  const syncOfflineQueue = async () => {
    if (!isOnline || !supabaseConfig.isConnected) return;
    const client = getSupabaseClient(supabaseConfig.url, supabaseConfig.anonKey);
    if (!client) return;
    await flushOfflineQueue(client);
  };

  return (
    <GreenhouseContext.Provider
      value={{
        currentUser,
        appUsers,
        login,
        logout,
        canAccessRole,
        hasFullAccess,
        getAllowedModulesForUser,
        canAccessModule,
        getDefaultAllowedView,
        saveAppUser,
        updateCurrentProfile,
        deleteAppUser,
        activeRole,
        setActiveRole,
        activeView,
        setActiveView,
        isPosPortal,
        posPortalInstance,
        switchPortal,
        modules,
        tasks,
        irrigation,
        pestMonitoring,
        applications,
        harvest,
        inventory,
        equipment,
        workers,
        customers,
        orders,
        bankAccounts,
        movements,
        loans,
        auditLogs,
        offlineQueue,
        aromaSheets,
        saveAromaSheet,
        deleteAromaSheet,
        aromaProducts,
        saveAromaProduct,
        deleteAromaProduct,
        dailyProductions,
        saveDailyProduction,
        deleteDailyProduction,
        dailySales,
        saveDailySale,
        deleteDailySale,
        payrollEmployees,
        savePayrollEmployee,
        setPayrollEmployeeActive,
        deletePayrollEmployee,
        payrollWeeks,
        savePayrollWeek,
        deletePayrollWeek,
        employeeLoans,
        addEmployeeLoanMovement,
        deleteEmployeeLoanMovement,
        employeeAdjustments,
        saveEmployeeAdjustment,
        deleteEmployeeAdjustment,
        markEmployeeAdjustmentsApplied,
        suppliers,
        saveSupplier,
        deleteSupplier,
        supplierPayments,
        saveSupplierPayment,
        deleteSupplierPayment,
        generalInventory,
        salesPoints,
        saveSalesPoint,
        deleteSalesPoint,
        salesClients,
        saveSalesClient,
        deleteSalesClient,
        truckLoads,
        saveTruckLoad,
        deleteTruckLoad,
        remissionNotes,
        saveRemissionNote,
        deleteRemissionNote,
        clientPayments,
        addClientPayment,
        deleteClientPayment,
        supplyItems,
        saveSupplyItem,
        deleteSupplyItem,
        supplyPurchases,
        addSupplyPurchase,
        deleteSupplyPurchase,
        greenhouseApplications,
        addGreenhouseApplication,
        deleteGreenhouseApplication,
        bitacoraEntries,
        saveBitacoraEntry,
        deleteBitacoraEntry,
        foliarGeneralApplications,
        saveFoliarGeneralApplication,
        deleteFoliarGeneralApplication,
        foliarParchoneos,
        saveFoliarParchoneo,
        deleteFoliarParchoneo,
        irrigationApplications,
        saveIrrigationApplication,
        deleteIrrigationApplication,
        monitoringPins,
        saveMonitoringPin,
        deleteMonitoringPin,
        supplyPriceList,
        saveSupplyPriceListItem,
        importSupplyPriceList,
        deleteSupplyPriceListItem,
        clearSupplyPriceList,
        pantryCatalog,
        savePantryProduct,
        deletePantryProduct,
        pantryWeekMenus,
        savePantryWeekMenu,
        pantryWeeklyPurchases,
        savePantryWeeklyPurchase,
        deletePantryWeeklyPurchase,
        restoreDefaultPantryData,
        monthlyBudgetConfig,
        saveMonthlyBudgetConfig,
        bitacoraProductionCuts,
        saveBitacoraProductionCut,
        deleteBitacoraProductionCut,
        warehouseAssets,
        warehouseMovements,
        saveWarehouseAsset,
        deleteWarehouseAsset,
        addWarehouseMovement,
        deleteWarehouseMovement,
        refreshFromSupabase,
        addModule,
        updateModule,
        deleteModule,
        addTask,
        updateTask,
        addIrrigation,
        addPestMonitoring,
        addApplication,
        addHarvest,
        updateHarvest,
        addInventoryItem,
        updateInventoryStock,
        addWorker,
        updateWorkerAttendance,
        addCustomer,
        addOrder,
        updateOrderStatus,
        addFinancialMovement,
        addLoan,
        addAuditLog,
        demoDataCleared,
        clearAllDemoData,
        restoreDemoData,
        neverShowDemoAgain,
        setNeverShowDemoAgain,
        supabaseConfig,
        supabaseStatus,
        supabaseMessage,
        isSyncingSupabase,
        saveSupabaseConfig,
        testSupabase,
        syncAllToSupabase,
        generateSupabaseSql,
        generateSupabaseCleanupSql,
        exportDataJson,
        importDataJson,
        isOnline,
        syncOfflineQueue,
      }}
    >
      {children}
    </GreenhouseContext.Provider>
  );
};

export const useGreenhouse = () => {
  const context = useContext(GreenhouseContext);
  if (!context) {
    throw new Error('useGreenhouse must be used within a GreenhouseProvider');
  }
  return context;
};
