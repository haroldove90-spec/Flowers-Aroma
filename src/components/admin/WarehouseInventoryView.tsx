import React, { useMemo, useState } from 'react';
import {
  Wrench,
  Plus,
  Search,
  ArrowDownCircle,
  ArrowUpCircle,
  AlertTriangle,
  Edit3,
  Trash2,
  FileSpreadsheet,
  FileText,
  X,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Package,
  MapPin,
  ClipboardList,
} from 'lucide-react';
import { useGreenhouse } from '../../context/GreenhouseContext';
import {
  WarehouseAsset,
  WarehouseAssetCategory,
  WarehouseAssetCondition,
  WarehouseMovementReason,
  WarehouseMovementType,
  hasFullAccess,
} from '../../types/greenhouse';
import { AromaFlowersLogo } from '../common/AromaFlowersLogo';
import {
  exportWarehouseInventoryExcel,
  exportWarehouseInventoryPdf,
} from '../../utils/exportReports';

export const WAREHOUSE_GENERAL_SQL = `-- ================================================================
-- AROMA FLOWER — ALMACÉN GENERAL (EQUIPOS, HERRAMIENTAS Y MATERIALES)
-- Ejecutar 1 sola vez en Supabase -> SQL Editor -> Run
-- ================================================================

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

ALTER TABLE warehouse_assets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "aroma_flower_full_access" ON warehouse_assets;
CREATE POLICY "aroma_flower_full_access" ON warehouse_assets FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

ALTER TABLE warehouse_movements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "aroma_flower_full_access" ON warehouse_movements;
CREATE POLICY "aroma_flower_full_access" ON warehouse_movements FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
`;

const todayIso = () => new Date().toISOString().slice(0, 10);

const fmtMoney = (n: number) =>
  `$${Number(n || 0).toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const CATEGORY_OPTIONS: Array<{ value: WarehouseAssetCategory; label: string }> = [
  { value: 'equipo_maquinaria', label: 'Equipo / Maquinaria' },
  { value: 'herramienta', label: 'Herramienta' },
  { value: 'material_trabajo', label: 'Material de Trabajo / Ferretería' },
  { value: 'epp', label: 'Equipo de Protección (EPP)' },
  { value: 'refacciones', label: 'Refacciones' },
  { value: 'otros', label: 'Otros' },
];

const CATEGORY_LABELS: Record<WarehouseAssetCategory, string> = {
  equipo_maquinaria: 'Equipo / Maquinaria',
  herramienta: 'Herramienta',
  material_trabajo: 'Material de Trabajo',
  epp: 'Equipo de Protección (EPP)',
  refacciones: 'Refacciones',
  otros: 'Otros',
};

const CONDITION_LABELS: Record<WarehouseAssetCondition, string> = {
  operativo: 'Operativo',
  mantenimiento: 'En Mantenimiento',
  danado: 'Dañado',
};

const LOCATION_PRESETS = [
  'Bodega Central',
  'Santa Cruz',
  'Saúl',
  'Tlapizaco',
  'Área de Empaque',
  'Taller / Mantenimiento',
];

const UNIT_PRESETS = ['pza', 'juego', 'par', 'rollo', 'metro', 'caja', 'paquete', 'kg', 'L'];

const ENTRADA_REASONS: Array<{ value: WarehouseMovementReason; label: string }> = [
  { value: 'compra_reposicion', label: 'Compra / Reposición' },
  { value: 'devolucion_trabajador', label: 'Devolución de Trabajador' },
  { value: 'ajuste_entrada', label: 'Ajuste de Inventario (+)' },
];

const SALIDA_REASONS: Array<{ value: WarehouseMovementReason; label: string }> = [
  { value: 'entrega_trabajador', label: 'Entrega / Préstamo a Trabajador' },
  { value: 'asignacion_modulo', label: 'Asignación a Unidad / Módulo' },
  { value: 'consumo_material', label: 'Consumo de Material en Campo' },
  { value: 'baja_dano', label: 'Baja por Daño / Extravío' },
  { value: 'ajuste_salida', label: 'Ajuste de Inventario (-)' },
];

const ALL_REASON_LABELS: Record<WarehouseMovementReason, string> = {
  compra_reposicion: 'Compra / Reposición',
  devolucion_trabajador: 'Devolución de Trabajador',
  ajuste_entrada: 'Ajuste de Inventario (+)',
  entrega_trabajador: 'Entrega / Préstamo a Trabajador',
  asignacion_modulo: 'Asignación a Unidad / Módulo',
  consumo_material: 'Consumo de Material',
  baja_dano: 'Baja por Daño / Extravío',
  ajuste_salida: 'Ajuste de Inventario (-)',
};

type SubTab = 'catalogo' | 'movimientos';

export const WarehouseInventoryView: React.FC = () => {
  const {
    currentUser,
    activeRole,
    canAccessModule,
    payrollEmployees,
    warehouseAssets,
    warehouseMovements,
    saveWarehouseAsset,
    deleteWarehouseAsset,
    addWarehouseMovement,
    deleteWarehouseMovement,
  } = useGreenhouse();

  const isAdminUser =
    hasFullAccess(currentUser) || activeRole === 'admin' || canAccessModule('admin_costos');
  const canViewCosts = isAdminUser;

  const [subTab, setSubTab] = useState<SubTab>('catalogo');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [locationFilter, setLocationFilter] = useState<string>('ALL');
  const [conditionFilter, setConditionFilter] = useState<string>('ALL');
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  // Movement filters
  const [movTypeFilter, setMovTypeFilter] = useState<'ALL' | WarehouseMovementType>('ALL');
  const [movDateFrom, setMovDateFrom] = useState('');
  const [movDateTo, setMovDateTo] = useState('');

  // Asset form state
  const [showAssetForm, setShowAssetForm] = useState(false);
  const [editingAssetId, setEditingAssetId] = useState<string | null>(null);
  const [assetCode, setAssetCode] = useState('');
  const [assetName, setAssetName] = useState('');
  const [assetCategory, setAssetCategory] = useState<WarehouseAssetCategory>('herramienta');
  const [assetUnit, setAssetUnit] = useState('pza');
  const [assetLocation, setAssetLocation] = useState('Bodega Central');
  const [assetCondition, setAssetCondition] = useState<WarehouseAssetCondition>('operativo');
  const [assetStock, setAssetStock] = useState('0');
  const [assetMinStock, setAssetMinStock] = useState('1');
  const [assetUnitCost, setAssetUnitCost] = useState('0');
  const [assetNotes, setAssetNotes] = useState('');

  // Movement form state
  const [showMovForm, setShowMovForm] = useState(false);
  const [movDate, setMovDate] = useState(todayIso());
  const [movType, setMovType] = useState<WarehouseMovementType>('salida');
  const [movAssetId, setMovAssetId] = useState<string>('');
  const [movQuantity, setMovQuantity] = useState('1');
  const [movReason, setMovReason] = useState<WarehouseMovementReason>('entrega_trabajador');
  const [movResponsible, setMovResponsible] = useState('');
  const [movLocation, setMovLocation] = useState('Santa Cruz');
  const [movNotes, setMovNotes] = useState('');

  // Feedback, confirm delete & SQL banner
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ kind: 'asset' | 'movement'; id: string } | null>(
    null
  );
  const [showSqlBanner, setShowSqlBanner] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4800);
  };

  const activeEmployees = useMemo(
    () =>
      payrollEmployees
        .filter((e) => e.active !== false)
        .sort((a, b) => a.fullName.localeCompare(b.fullName)),
    [payrollEmployees]
  );

  const uniqueLocations = useMemo(() => {
    const set = new Set<string>(LOCATION_PRESETS);
    warehouseAssets.forEach((a) => {
      if (a.location) set.add(a.location);
    });
    return Array.from(set);
  }, [warehouseAssets]);

  const kpis = useMemo(() => {
    const totalItems = warehouseAssets.length;
    const totalUnits = warehouseAssets.reduce((acc, a) => acc + Number(a.stock || 0), 0);
    const lowStockCount = warehouseAssets.filter(
      (a) => Number(a.minStock || 0) > 0 && Number(a.stock || 0) <= Number(a.minStock || 0)
    ).length;
    const totalValue = warehouseAssets.reduce(
      (acc, a) => acc + Number(a.stock || 0) * Number(a.unitCost || 0),
      0
    );
    const maintenanceOrDamaged = warehouseAssets.filter(
      (a) => a.condition === 'mantenimiento' || a.condition === 'danado'
    ).length;
    const currentMonth = todayIso().slice(0, 7);
    const monthEntries = warehouseMovements.filter(
      (m) => m.movementType === 'entrada' && m.movementDate.startsWith(currentMonth)
    ).length;
    const monthExits = warehouseMovements.filter(
      (m) => m.movementType === 'salida' && m.movementDate.startsWith(currentMonth)
    ).length;

    return {
      totalItems,
      totalUnits,
      lowStockCount,
      totalValue,
      maintenanceOrDamaged,
      monthEntries,
      monthExits,
    };
  }, [warehouseAssets, warehouseMovements]);

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return warehouseAssets.filter((a) => {
      if (categoryFilter !== 'ALL' && a.category !== categoryFilter) return false;
      if (locationFilter !== 'ALL' && a.location !== locationFilter) return false;
      if (conditionFilter !== 'ALL' && a.condition !== conditionFilter) return false;
      if (onlyLowStock && !(Number(a.minStock || 0) > 0 && Number(a.stock || 0) <= Number(a.minStock || 0))) {
        return false;
      }
      if (q) {
        const hay = `${a.code} ${a.name} ${a.location} ${a.notes || ''} ${CATEGORY_LABELS[a.category] || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [warehouseAssets, search, categoryFilter, locationFilter, conditionFilter, onlyLowStock]);

  const filteredMovements = useMemo(() => {
    const q = search.trim().toLowerCase();
    return warehouseMovements.filter((m) => {
      if (movTypeFilter !== 'ALL' && m.movementType !== movTypeFilter) return false;
      if (movDateFrom && m.movementDate < movDateFrom) return false;
      if (movDateTo && m.movementDate > movDateTo) return false;
      if (q) {
        const hay = `${m.assetName} ${m.responsibleName} ${m.unitLocation || ''} ${m.notes || ''} ${ALL_REASON_LABELS[m.reason] || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [warehouseMovements, search, movTypeFilter, movDateFrom, movDateTo]);

  const resetAssetForm = () => {
    setEditingAssetId(null);
    setAssetCode('');
    setAssetName('');
    setAssetCategory('herramienta');
    setAssetUnit('pza');
    setAssetLocation('Bodega Central');
    setAssetCondition('operativo');
    setAssetStock('0');
    setAssetMinStock('1');
    setAssetUnitCost('0');
    setAssetNotes('');
    setShowAssetForm(false);
  };

  const openEditAsset = (a: WarehouseAsset) => {
    setEditingAssetId(a.id);
    setAssetCode(a.code || '');
    setAssetName(a.name);
    setAssetCategory(a.category);
    setAssetUnit(a.unit || 'pza');
    setAssetLocation(a.location || 'Bodega Central');
    setAssetCondition(a.condition || 'operativo');
    setAssetStock(String(a.stock ?? 0));
    setAssetMinStock(String(a.minStock ?? 0));
    setAssetUnitCost(String(a.unitCost ?? 0));
    setAssetNotes(a.notes || '');
    setShowAssetForm(true);
    setSubTab('catalogo');
  };

  const openQuickMovement = (asset: WarehouseAsset, type: WarehouseMovementType) => {
    setMovType(type);
    setMovReason(type === 'entrada' ? 'devolucion_trabajador' : 'entrega_trabajador');
    setMovAssetId(asset.id);
    setMovQuantity('1');
    setMovDate(todayIso());
    setMovLocation(asset.location || 'Bodega Central');
    setMovNotes('');
    setShowMovForm(true);
    setSubTab('movimientos');
  };

  const handleSaveAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await saveWarehouseAsset(
      {
        code: assetCode.trim(),
        name: assetName.trim(),
        category: assetCategory,
        unit: assetUnit.trim() || 'pza',
        location: assetLocation.trim() || 'Bodega Central',
        condition: assetCondition,
        stock: Math.max(0, parseFloat(assetStock || '0') || 0),
        minStock: Math.max(0, parseFloat(assetMinStock || '0') || 0),
        unitCost: canViewCosts ? Math.max(0, parseFloat(assetUnitCost || '0') || 0) : 0,
        notes: assetNotes.trim() || undefined,
        active: true,
      },
      editingAssetId || undefined
    );

    if (!res.ok) {
      showToast('err', res.cloudError || 'No se pudo guardar el artículo.');
      return;
    }
    if (res.missingTable) {
      setShowSqlBanner(true);
    }
    resetAssetForm();
    showToast(
      'ok',
      res.cloudSynced
        ? `Artículo "${res.entry?.name}" guardado y sincronizado en Supabase.`
        : `Artículo "${res.entry?.name}" guardado localmente.`
    );
  };

  const handleSaveMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    const selectedAsset = warehouseAssets.find((a) => a.id === movAssetId);
    if (!selectedAsset) {
      showToast('err', 'Selecciona un equipo, herramienta o material del catálogo.');
      return;
    }
    const qty = Math.max(0, parseFloat(movQuantity || '0') || 0);
    if (qty <= 0) {
      showToast('err', 'La cantidad debe ser mayor a cero.');
      return;
    }
    if (movType === 'salida' && qty > Number(selectedAsset.stock || 0)) {
      showToast(
        'err',
        `Stock insuficiente. Existencia actual de "${selectedAsset.name}": ${selectedAsset.stock} ${selectedAsset.unit}.`
      );
      return;
    }

    const res = await addWarehouseMovement({
      movementDate: movDate,
      assetId: selectedAsset.id,
      movementType: movType,
      reason: movReason,
      quantity: qty,
      responsibleName: movResponsible.trim() || currentUser?.fullName || 'Almacén',
      unitLocation: movLocation.trim() || selectedAsset.location,
      notes: movNotes.trim() || undefined,
    });

    if (!res.ok) {
      showToast('err', res.cloudError || 'No se pudo registrar el movimiento.');
      return;
    }
    if (res.missingTable) {
      setShowSqlBanner(true);
    }

    setMovQuantity('1');
    setMovNotes('');
    setShowMovForm(false);
    showToast(
      'ok',
      `${movType === 'entrada' ? 'Entrada' : 'Salida'} registrada: ${qty} ${selectedAsset.unit} de ${selectedAsset.name}. Existencia actualizada automáticamente.`
    );
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    if (confirmDelete.kind === 'asset') {
      await deleteWarehouseAsset(confirmDelete.id);
      showToast('ok', 'Artículo eliminado del catálogo de Almacén General.');
    } else {
      await deleteWarehouseMovement(confirmDelete.id);
      showToast('ok', 'Movimiento eliminado y existencia revertida automáticamente.');
    }
    setConfirmDelete(null);
  };

  const selectedMovAsset = warehouseAssets.find((a) => a.id === movAssetId);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Banner */}
      <div className="bg-linear-to-r from-[#5C1125] via-[#430c1b] to-[#000000] text-white p-5 sm:p-7 rounded-2xl shadow-sm border border-[#C3A25D]/30">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <AromaFlowersLogo size="lg" className="shrink-0" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#C3A25D]">
                  Inventario Operativo &bull; Aroma Flower
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#535B28] text-white">
                  {canViewCosts ? 'Control Total (Admin)' : 'Control Operativo (Bitácora)'}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight mt-0.5">
                Almacén General — Equipos, Herramientas y Materiales
              </h1>
              <p className="text-xs sm:text-sm text-[#d6be83] mt-0.5">
                Control de existencias disponibles, estado físico, entregas a trabajadores y kárdex de entradas y salidas.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                exportWarehouseInventoryExcel(warehouseAssets, warehouseMovements, canViewCosts)
              }
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#535B28] hover:bg-[#3b411c] text-white text-xs font-bold transition cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#C3A25D]" />
              <span>Exportar Excel</span>
            </button>
            <button
              type="button"
              onClick={() =>
                exportWarehouseInventoryPdf(warehouseAssets, warehouseMovements, canViewCosts)
              }
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#C3A25D] hover:bg-[#d6be83] text-[#000000] text-xs font-bold transition cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>Exportar PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
            feedback.type === 'ok'
              ? 'bg-[#f7f8f2] border-[#dce4bf] text-[#535B28]'
              : 'bg-[#fbf2f4] border-[#ebccd4] text-[#5C1125]'
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            {feedback.text}
          </span>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Missing SQL Banner (Admin only) */}
      {showSqlBanner && canViewCosts && (
        <div className="bg-[#fcfaf4] border border-[#C3A25D] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div>
            <p className="font-bold text-[#5C1125]">
              Tablas de Almacén General pendientes en Supabase
            </p>
            <p className="text-stone-600 mt-0.5">
              Tus cambios ya se guardaron en este navegador. Para sincronizarlos en todos los dispositivos, copia el SQL y ejecútalo en Supabase &rarr; SQL Editor.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(WAREHOUSE_GENERAL_SQL);
              setCopiedSql(true);
              setTimeout(() => setCopiedSql(false), 2600);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#5C1125] text-white font-bold cursor-pointer shrink-0"
          >
            {copiedSql ? (
              <Check className="w-3.5 h-3.5 text-[#C3A25D]" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#C3A25D]" />
            )}
            <span>{copiedSql ? 'SQL Copiado' : 'Copiar SQL Almacén'}</span>
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
              Artículos en Catálogo
            </span>
            <Package className="w-4 h-4 text-[#5C1125]" />
          </div>
          <p className="text-2xl font-black text-[#000000] tabular-nums mt-1">{kpis.totalItems}</p>
          <p className="text-[11px] text-stone-500 mt-0.5 tabular-nums">
            {kpis.totalUnits.toLocaleString('es-MX')} unidades totales en stock
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
              Alertas Stock Bajo
            </span>
            <AlertTriangle
              className={`w-4 h-4 ${kpis.lowStockCount > 0 ? 'text-rose-600' : 'text-[#535B28]'}`}
            />
          </div>
          <p
            className={`text-2xl font-black tabular-nums mt-1 ${
              kpis.lowStockCount > 0 ? 'text-rose-700' : 'text-[#535B28]'
            }`}
          >
            {kpis.lowStockCount}
          </p>
          <p className="text-[11px] text-stone-500 mt-0.5">
            {kpis.lowStockCount > 0 ? 'Requieren reposición' : 'Existencias saludables'}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
              Movimientos del Mes
            </span>
            <ClipboardList className="w-4 h-4 text-[#535B28]" />
          </div>
          <p className="text-2xl font-black text-[#000000] tabular-nums mt-1">
            {kpis.monthEntries + kpis.monthExits}
          </p>
          <p className="text-[11px] text-stone-500 mt-0.5 tabular-nums">
            +{kpis.monthEntries} entradas · -{kpis.monthExits} salidas
          </p>
        </div>

        {canViewCosts ? (
          <div className="p-4 rounded-2xl bg-white border border-[#C3A25D]/50 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#8a6d2b]">
                Valor del Almacén
              </span>
              <Wrench className="w-4 h-4 text-[#8a6d2b]" />
            </div>
            <p className="text-2xl font-black text-[#5C1125] tabular-nums mt-1">
              {fmtMoney(kpis.totalValue)}
            </p>
            <p className="text-[11px] text-stone-500 mt-0.5">
              {kpis.maintenanceOrDamaged} en mantenimiento / dañados
            </p>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Revisión / Dañados
              </span>
              <Wrench className="w-4 h-4 text-[#8a6d2b]" />
            </div>
            <p className="text-2xl font-black text-[#8a6d2b] tabular-nums mt-1">
              {kpis.maintenanceOrDamaged}
            </p>
            <p className="text-[11px] text-stone-500 mt-0.5">
              Equipos en taller o para reposición
            </p>
          </div>
        )}
      </div>

      {/* Sub-tabs & Primary Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('catalogo')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              subTab === 'catalogo'
                ? 'bg-[#5C1125] text-white shadow-sm'
                : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'
            }`}
          >
            <Wrench className="w-4 h-4 text-[#C3A25D]" />
            <span>1. Catálogo y Existencias ({warehouseAssets.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('movimientos')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              subTab === 'movimientos'
                ? 'bg-[#5C1125] text-white shadow-sm'
                : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'
            }`}
          >
            <ClipboardList className="w-4 h-4 text-[#C3A25D]" />
            <span>2. Entradas y Salidas ({warehouseMovements.length})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSubTab('catalogo');
              setEditingAssetId(null);
              setShowAssetForm((v) => !v);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5C1125] hover:bg-[#430c1b] text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#C3A25D]" />
            <span>Nuevo Artículo</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTab('movimientos');
              setMovType('entrada');
              setMovReason('compra_reposicion');
              if (!movAssetId && warehouseAssets[0]) setMovAssetId(warehouseAssets[0].id);
              setShowMovForm(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#535B28] hover:bg-[#3f461e] text-white text-xs font-bold cursor-pointer"
          >
            <ArrowDownCircle className="w-4 h-4 text-[#C3A25D]" />
            <span>+ Entrada</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTab('movimientos');
              setMovType('salida');
              setMovReason('entrega_trabajador');
              if (!movAssetId && warehouseAssets[0]) setMovAssetId(warehouseAssets[0].id);
              setShowMovForm(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#000000] hover:bg-stone-800 text-white text-xs font-bold cursor-pointer"
          >
            <ArrowUpCircle className="w-4 h-4 text-[#C3A25D]" />
            <span>- Salida / Entrega</span>
          </button>
        </div>
      </div>

      {/* TAB 1: CATÁLOGO Y EXISTENCIAS */}
      {subTab === 'catalogo' && (
        <div className="space-y-4">
          {showAssetForm && (
            <form
              onSubmit={handleSaveAsset}
              className="bg-white border-2 border-[#C3A25D]/60 rounded-2xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <div>
                  <h2 className="text-sm font-extrabold text-[#5C1125]">
                    {editingAssetId
                      ? 'Editar Artículo de Almacén General'
                      : 'Registrar Nuevo Equipo, Herramienta o Material'}
                  </h2>
                  <p className="text-[11px] text-stone-500">
                    Captura la existencia inicial y stock mínimo para recibir alertas automáticas.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetAssetForm}
                  className="text-stone-500 hover:text-stone-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="lg:col-span-2">
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Nombre del Equipo, Herramienta o Material *
                  </label>
                  <input
                    type="text"
                    required
                    value={assetName}
                    onChange={(e) => setAssetName(e.target.value)}
                    placeholder="Ej. Tijera de poda Felco #2, Bomba aspersora 20L, Alambre galvanizado..."
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg focus:outline-none focus:border-[#5C1125]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Código / Clave (opcional)
                  </label>
                  <input
                    type="text"
                    value={assetCode}
                    onChange={(e) => setAssetCode(e.target.value)}
                    placeholder="Auto (ej. ALM-001)"
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg focus:outline-none focus:border-[#5C1125]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">Categoría</label>
                  <select
                    value={assetCategory}
                    onChange={(e) => setAssetCategory(e.target.value as WarehouseAssetCategory)}
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg bg-white focus:outline-none focus:border-[#5C1125]"
                  >
                    {CATEGORY_OPTIONS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Unidad de Medida
                  </label>
                  <select
                    value={assetUnit}
                    onChange={(e) => setAssetUnit(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg bg-white focus:outline-none focus:border-[#5C1125]"
                  >
                    {UNIT_PRESETS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Ubicación / Bodega
                  </label>
                  <input
                    type="text"
                    list="warehouse-location-presets"
                    value={assetLocation}
                    onChange={(e) => setAssetLocation(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg bg-white focus:outline-none focus:border-[#5C1125]"
                  />
                  <datalist id="warehouse-location-presets">
                    {LOCATION_PRESETS.map((loc) => (
                      <option key={loc} value={loc} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Estado Físico
                  </label>
                  <select
                    value={assetCondition}
                    onChange={(e) => setAssetCondition(e.target.value as WarehouseAssetCondition)}
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg bg-white focus:outline-none focus:border-[#5C1125]"
                  >
                    <option value="operativo">Operativo</option>
                    <option value="mantenimiento">En Mantenimiento</option>
                    <option value="danado">Dañado</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Existencia Actual
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={assetStock}
                    onChange={(e) => setAssetStock(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-bold border border-stone-300 rounded-lg tabular-nums focus:outline-none focus:border-[#5C1125]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Stock Mínimo (Alerta)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={assetMinStock}
                    onChange={(e) => setAssetMinStock(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-bold border border-stone-300 rounded-lg tabular-nums focus:outline-none focus:border-[#5C1125]"
                  />
                </div>

                {canViewCosts && (
                  <div>
                    <label className="block text-[11px] font-bold text-stone-700 mb-1">
                      Costo Unitario Referencia ($ MXN)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={assetUnitCost}
                      onChange={(e) => setAssetUnitCost(e.target.value)}
                      placeholder="0.00"
                      className="w-full px-3 py-2 text-xs font-bold border border-stone-300 rounded-lg tabular-nums focus:outline-none focus:border-[#5C1125]"
                    />
                  </div>
                )}

                <div className={canViewCosts ? 'lg:col-span-2' : 'lg:col-span-3'}>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Notas / Marca / Serie (opcional)
                  </label>
                  <input
                    type="text"
                    value={assetNotes}
                    onChange={(e) => setAssetNotes(e.target.value)}
                    placeholder="Ej. Marca Truper, serie, observaciones de uso..."
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg focus:outline-none focus:border-[#5C1125]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={resetAssetForm}
                  className="px-4 py-2 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-stone-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#5C1125] hover:bg-[#430c1b] text-white text-xs font-bold cursor-pointer"
                >
                  {editingAssetId ? 'Guardar Cambios' : 'Registrar en Almacén'}
                </button>
              </div>
            </form>
          )}

          {/* Filters */}
          <div className="bg-white rounded-xl border border-stone-200 p-3.5 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar herramienta, equipo, código, notas..."
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-stone-300 rounded-lg focus:outline-none focus:border-[#5C1125]"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-1.5 text-xs border border-stone-300 rounded-lg bg-white"
            >
              <option value="ALL">Todas las categorías</option>
              {CATEGORY_OPTIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>

            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="px-3 py-1.5 text-xs border border-stone-300 rounded-lg bg-white"
            >
              <option value="ALL">Todas las ubicaciones</option>
              {uniqueLocations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>

            <select
              value={conditionFilter}
              onChange={(e) => setConditionFilter(e.target.value)}
              className="px-3 py-1.5 text-xs border border-stone-300 rounded-lg bg-white"
            >
              <option value="ALL">Todos los estados</option>
              <option value="operativo">Operativo</option>
              <option value="mantenimiento">En Mantenimiento</option>
              <option value="danado">Dañado</option>
            </select>

            <label className="flex items-center gap-1.5 text-xs font-semibold text-stone-700 px-2.5 py-1.5 rounded-lg bg-[#FAF8F5] border border-stone-200 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyLowStock}
                onChange={(e) => setOnlyLowStock(e.target.checked)}
                className="accent-[#5C1125]"
              />
              <span>Solo stock bajo</span>
            </label>
          </div>

          {/* Assets Table */}
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#5C1125] text-white text-[11px] uppercase tracking-wider">
                    <th className="py-3 px-4 font-semibold">Código / Artículo</th>
                    <th className="py-3 px-3 font-semibold">Categoría</th>
                    <th className="py-3 px-3 font-semibold">Ubicación</th>
                    <th className="py-3 px-3 font-semibold">Estado</th>
                    <th className="py-3 px-3 font-semibold text-right">Existencia</th>
                    {canViewCosts && (
                      <th className="py-3 px-3 font-semibold text-right">Costo / Valor</th>
                    )}
                    <th className="py-3 px-4 font-semibold text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filteredAssets.length === 0 ? (
                    <tr>
                      <td
                        colSpan={canViewCosts ? 7 : 6}
                        className="py-12 text-center text-stone-500"
                      >
                        {warehouseAssets.length === 0
                          ? 'Aún no hay equipos, herramientas o materiales registrados. Haz clic en "+ Nuevo Artículo" para comenzar tu inventario.'
                          : 'No hay artículos que coincidan con los filtros seleccionados.'}
                      </td>
                    </tr>
                  ) : (
                    filteredAssets.map((a) => {
                      const isLow =
                        Number(a.minStock || 0) > 0 && Number(a.stock || 0) <= Number(a.minStock || 0);
                      const rowValue = Number(a.stock || 0) * Number(a.unitCost || 0);
                      return (
                        <tr key={a.id} className="hover:bg-[#FAF8F5]">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-bold text-stone-500 font-mono">
                                {a.code}
                              </span>
                              <span className="font-bold text-[#000000]">{a.name}</span>
                            </div>
                            {a.notes && (
                              <p className="text-[11px] text-stone-500 mt-0.5 truncate max-w-xs">
                                {a.notes}
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-3 text-stone-700 whitespace-nowrap">
                            {CATEGORY_LABELS[a.category] || a.category}
                          </td>
                          <td className="py-3 px-3 text-stone-700 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-stone-400" />
                              {a.location}
                            </span>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span
                              className={`font-bold text-[11px] ${
                                a.condition === 'operativo'
                                  ? 'text-[#535B28]'
                                  : a.condition === 'mantenimiento'
                                  ? 'text-amber-700'
                                  : 'text-rose-700'
                              }`}
                            >
                              {CONDITION_LABELS[a.condition] || a.condition}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums whitespace-nowrap">
                            <span
                              className={`text-sm font-black ${
                                isLow ? 'text-rose-700' : 'text-[#000000]'
                              }`}
                            >
                              {Number(a.stock || 0)} {a.unit}
                            </span>
                            <div className="text-[10px] text-stone-500">
                              Mín: {Number(a.minStock || 0)} {a.unit}
                              {isLow && (
                                <span className="ml-1 font-bold text-rose-700">· STOCK BAJO</span>
                              )}
                            </div>
                          </td>
                          {canViewCosts && (
                            <td className="py-3 px-3 text-right tabular-nums whitespace-nowrap">
                              <div className="font-bold text-[#000000]">{fmtMoney(rowValue)}</div>
                              <div className="text-[10px] text-stone-500">
                                {fmtMoney(a.unitCost)} / {a.unit}
                              </div>
                            </td>
                          )}
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openQuickMovement(a, 'entrada')}
                                className="px-2 py-1 rounded-md bg-[#535B28] hover:bg-[#3f461e] text-white text-[11px] font-bold cursor-pointer"
                              >
                                + Entrada
                              </button>
                              <button
                                type="button"
                                onClick={() => openQuickMovement(a, 'salida')}
                                className="px-2 py-1 rounded-md bg-[#5C1125] hover:bg-[#430c1b] text-white text-[11px] font-bold cursor-pointer"
                              >
                                - Salida
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditAsset(a)}
                                title="Editar artículo"
                                className="p-1.5 rounded-md border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              {canViewCosts && (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDelete({ kind: 'asset', id: a.id })}
                                  title="Eliminar artículo"
                                  className="p-1.5 rounded-md border border-stone-300 bg-white hover:bg-rose-50 text-rose-600 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ENTRADAS Y SALIDAS (KÁRDEX) */}
      {subTab === 'movimientos' && (
        <div className="space-y-4">
          {showMovForm && (
            <form
              onSubmit={handleSaveMovement}
              className="bg-white border-2 border-[#C3A25D]/60 rounded-2xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <div>
                  <h2 className="text-sm font-extrabold text-[#5C1125]">
                    Registrar {movType === 'entrada' ? 'Entrada a Almacén' : 'Salida / Entrega de Almacén'}
                  </h2>
                  <p className="text-[11px] text-stone-500">
                    La existencia del artículo seleccionado se actualizará automáticamente al guardar.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMovForm(false)}
                  className="text-stone-500 hover:text-stone-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMovType('entrada');
                    setMovReason('compra_reposicion');
                  }}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    movType === 'entrada'
                      ? 'bg-[#535B28] text-white border-[#535B28]'
                      : 'bg-[#FAF8F5] text-stone-700 border-stone-300'
                  }`}
                >
                  + Entrada (Compra / Devolución / Ajuste)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMovType('salida');
                    setMovReason('entrega_trabajador');
                  }}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    movType === 'salida'
                      ? 'bg-[#5C1125] text-white border-[#5C1125]'
                      : 'bg-[#FAF8F5] text-stone-700 border-stone-300'
                  }`}
                >
                  - Salida (Entrega / Asignación / Consumo / Baja)
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">Fecha *</label>
                  <input
                    type="date"
                    required
                    value={movDate}
                    onChange={(e) => setMovDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-bold border border-stone-300 rounded-lg focus:outline-none focus:border-[#5C1125]"
                  />
                </div>

                <div className="lg:col-span-2">
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Equipo, Herramienta o Material *
                  </label>
                  <select
                    required
                    value={movAssetId}
                    onChange={(e) => {
                      setMovAssetId(e.target.value);
                      const found = warehouseAssets.find((a) => a.id === e.target.value);
                      if (found) setMovLocation(found.location || 'Bodega Central');
                    }}
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg bg-white font-semibold focus:outline-none focus:border-[#5C1125]"
                  >
                    <option value="">-- Seleccionar artículo --</option>
                    {warehouseAssets.map((a) => (
                      <option key={a.id} value={a.id}>
                        [{a.code}] {a.name} (Stock: {a.stock} {a.unit})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Cantidad {selectedMovAsset ? `(${selectedMovAsset.unit})` : ''} *
                  </label>
                  <input
                    type="number"
                    required
                    min={0.01}
                    step="0.01"
                    value={movQuantity}
                    onChange={(e) => setMovQuantity(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-black border border-stone-300 rounded-lg tabular-nums focus:outline-none focus:border-[#5C1125]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">Motivo</label>
                  <select
                    value={movReason}
                    onChange={(e) => setMovReason(e.target.value as WarehouseMovementReason)}
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg bg-white focus:outline-none focus:border-[#5C1125]"
                  >
                    {(movType === 'entrada' ? ENTRADA_REASONS : SALIDA_REASONS).map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Responsable / Trabajador
                  </label>
                  <input
                    type="text"
                    list="warehouse-employee-list"
                    value={movResponsible}
                    onChange={(e) => setMovResponsible(e.target.value)}
                    placeholder="Selecciona o escribe nombre"
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg focus:outline-none focus:border-[#5C1125]"
                  />
                  <datalist id="warehouse-employee-list">
                    {activeEmployees.map((emp) => (
                      <option key={emp.id} value={emp.fullName} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Unidad / Módulo / Destino
                  </label>
                  <input
                    type="text"
                    list="warehouse-location-presets-mov"
                    value={movLocation}
                    onChange={(e) => setMovLocation(e.target.value)}
                    placeholder="Ej. Santa Cruz Mód. 1"
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg focus:outline-none focus:border-[#5C1125]"
                  />
                  <datalist id="warehouse-location-presets-mov">
                    {uniqueLocations.map((loc) => (
                      <option key={loc} value={loc} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Notas / Observaciones
                  </label>
                  <input
                    type="text"
                    value={movNotes}
                    onChange={(e) => setMovNotes(e.target.value)}
                    placeholder="Opcional..."
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg focus:outline-none focus:border-[#5C1125]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setShowMovForm(false)}
                  className="px-4 py-2 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-stone-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 rounded-lg text-white text-xs font-bold cursor-pointer ${
                    movType === 'entrada'
                      ? 'bg-[#535B28] hover:bg-[#3f461e]'
                      : 'bg-[#5C1125] hover:bg-[#430c1b]'
                  }`}
                >
                  {movType === 'entrada' ? 'Registrar Entrada' : 'Registrar Salida'}
                </button>
              </div>
            </form>
          )}

          {/* Movement Filters */}
          <div className="bg-white rounded-xl border border-stone-200 p-3.5 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar artículo, trabajador, ubicación, notas..."
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-stone-300 rounded-lg focus:outline-none focus:border-[#5C1125]"
              />
            </div>

            <select
              value={movTypeFilter}
              onChange={(e) => setMovTypeFilter(e.target.value as 'ALL' | WarehouseMovementType)}
              className="px-3 py-1.5 text-xs border border-stone-300 rounded-lg bg-white font-semibold"
            >
              <option value="ALL">Entradas y Salidas</option>
              <option value="entrada">Solo Entradas</option>
              <option value="salida">Solo Salidas</option>
            </select>

            <input
              type="date"
              value={movDateFrom}
              onChange={(e) => setMovDateFrom(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-stone-300 rounded-lg bg-white"
            />
            <span className="text-xs text-stone-400">a</span>
            <input
              type="date"
              value={movDateTo}
              onChange={(e) => setMovDateTo(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-stone-300 rounded-lg bg-white"
            />
            {(movDateFrom || movDateTo) && (
              <button
                type="button"
                onClick={() => {
                  setMovDateFrom('');
                  setMovDateTo('');
                }}
                className="text-xs font-bold text-[#5C1125] hover:underline cursor-pointer"
              >
                Limpiar fechas
              </button>
            )}
          </div>

          {/* Movements Ledger Table */}
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#5C1125] text-white text-[11px] uppercase tracking-wider">
                    <th className="py-3 px-4 font-semibold">Fecha</th>
                    <th className="py-3 px-3 font-semibold">Tipo</th>
                    <th className="py-3 px-3 font-semibold">Artículo</th>
                    <th className="py-3 px-3 font-semibold text-right">Cantidad</th>
                    <th className="py-3 px-3 font-semibold">Motivo</th>
                    <th className="py-3 px-3 font-semibold">Responsable / Destino</th>
                    <th className="py-3 px-4 font-semibold text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filteredMovements.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-stone-500">
                        Sin movimientos registrados todavía. Usa "+ Entrada" o "- Salida / Entrega" para comenzar el kárdex.
                      </td>
                    </tr>
                  ) : (
                    filteredMovements.map((m) => (
                      <tr key={m.id} className="hover:bg-[#FAF8F5]">
                        <td className="py-3 px-4 tabular-nums font-medium text-stone-700 whitespace-nowrap">
                          {m.movementDate}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`font-black text-[11px] uppercase ${
                              m.movementType === 'entrada' ? 'text-[#535B28]' : 'text-[#5C1125]'
                            }`}
                          >
                            {m.movementType === 'entrada' ? '+ ENTRADA' : '- SALIDA'}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-[#000000]">{m.assetName}</div>
                          {m.notes && (
                            <div className="text-[11px] text-stone-500 truncate max-w-xs">
                              {m.notes}
                            </div>
                          )}
                        </td>
                        <td
                          className={`py-3 px-3 text-right font-black tabular-nums whitespace-nowrap ${
                            m.movementType === 'entrada' ? 'text-[#535B28]' : 'text-[#5C1125]'
                          }`}
                        >
                          {m.movementType === 'entrada' ? '+' : '-'}
                          {Number(m.quantity || 0)} {m.assetUnit}
                        </td>
                        <td className="py-3 px-3 text-stone-700 whitespace-nowrap">
                          {ALL_REASON_LABELS[m.reason] || m.reason}
                        </td>
                        <td className="py-3 px-3 text-stone-700">
                          <div className="font-semibold">{m.responsibleName || '—'}</div>
                          <div className="text-[11px] text-stone-500">
                            {m.unitLocation || '—'}
                            {m.createdBy ? ` · Reg: ${m.createdBy}` : ''}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setConfirmDelete({ kind: 'movement', id: m.id })}
                            title="Eliminar y revertir existencia"
                            className="p-1.5 rounded-md border border-stone-300 bg-white hover:bg-rose-50 text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 border border-stone-200 shadow-xl">
            <h3 className="text-sm font-extrabold text-[#5C1125]">
              {confirmDelete.kind === 'asset'
                ? '¿Eliminar artículo del catálogo?'
                : '¿Eliminar movimiento y revertir stock?'}
            </h3>
            <p className="text-xs text-stone-600">
              {confirmDelete.kind === 'asset'
                ? 'Esta acción eliminará el artículo del inventario de Almacén General.'
                : 'Se eliminará el movimiento del historial y se restaurará automáticamente la existencia del artículo.'}
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-3.5 py-2 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-stone-700 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-3.5 py-2 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold cursor-pointer"
              >
                Confirmar Eliminación
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
