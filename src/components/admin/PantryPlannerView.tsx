import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  ShoppingBasket,
  Users,
  Calendar,
  Copy,
  Check,
  FileSpreadsheet,
  FileText,
  Save,
  Plus,
  Trash2,
  Edit3,
  Search,
  UtensilsCrossed,
  RotateCcw,
  History,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  X,
  RefreshCw,
} from 'lucide-react';
import { useGreenhouse } from '../../context/GreenhouseContext';
import {
  PANTRY_CATEGORY_META,
  PantryCategory,
  PantryIngredientLine,
  PantryProductItem,
  PantryPurchaseLine,
  PantryRoundingMode,
  PantryWeekMenu,
  PantryWeeklyPurchase,
} from '../../types/greenhouse';
import {
  calculateScaledWeeklyList,
  formatPantryQty,
} from '../../data/pantryDefaultMenus';
import { AromaFlowersLogo } from '../common/AromaFlowersLogo';

export const PANTRY_AND_BUDGET_SQL = `-- ================================================================
-- AROMA FLOWER — TABLAS NUEVAS: DESPENSA Y COMEDOR + PRESUPUESTO MENSUAL
-- Ejecuta este script en Supabase -> SQL Editor -> New Query -> Run
-- Es 100% seguro: usa IF NOT EXISTS y NO afecta tablas existentes.
-- ================================================================

-- 1. Catálogo de Productos de Despensa (Verdura, Carne, Cremería, Tienda, Tortillería, Refrigerio, Aseo)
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

-- 2. Menú Rotativo de 4 Semanas (Base 14 personas comida/cena y 13 refrigerios)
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

-- 3. Historial de Compras Semanales de Despensa (Vinculado a Insumos y Control de Costos)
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

-- 4. Presupuesto Mensual Operativo vs. Gasto Real (6 Rubros + Metas Semanales)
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

-- 5. Habilitar RLS y políticas de acceso para la app Aroma Flower
DO $$
DECLARE
  t TEXT;
  tbls TEXT[] := ARRAY[
    'pantry_catalog',
    'pantry_week_menus',
    'pantry_weekly_purchases',
    'monthly_budget_configs'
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
END $$;`;

const fmtMoney = (n: number) =>
  `$${Number(n || 0).toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const CATEGORY_ORDER: PantryCategory[] = [
  'verdura',
  'carne',
  'cremeria',
  'tienda',
  'tortilleria',
  'refrigerio',
  'aseo',
  'otros',
];

const UNIT_OPTIONS = ['kg', 'g', 'L', 'pza', 'bolsa', 'sobre', 'paq', 'caja', 'docena', 'manojo', 'mxn'];

const getMondayAndSaturday = (baseIsoDate: string): { start: string; end: string } => {
  const parts = baseIsoDate.split('-').map(Number);
  const d = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
  const day = d.getDay(); // 0=Sun, 1=Mon
  const diffToMon = day === 0 ? -6 : 1 - day;
  const mon = new Date(d);
  mon.setDate(d.getDate() + diffToMon);
  const sat = new Date(mon);
  sat.setDate(mon.getDate() + 5);
  const toIso = (dt: Date) =>
    `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  return { start: toIso(mon), end: toIso(sat) };
};

export const PantryPlannerView: React.FC = () => {
  const {
    payrollEmployees,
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
    refreshFromSupabase,
  } = useGreenhouse();

  const today = new Date().toISOString().slice(0, 10);
  const defaultWeekRange = useMemo(() => getMondayAndSaturday(today), [today]);

  const activeEmployeesCount = useMemo(
    () => payrollEmployees.filter((e) => e.active !== false).length,
    [payrollEmployees]
  );

  // Main Tabs
  const [activeTab, setActiveTab] = useState<'planner' | 'menus' | 'history'>('planner');

  // Feedback & SQL banner state
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showSqlBanner, setShowSqlBanner] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [copiedWhatsapp, setCopiedWhatsapp] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // ==================== TAB 1: PLANEADOR SEMANAL ====================
  const [selectedMenuId, setSelectedMenuId] = useState<string>(
    pantryWeekMenus[0]?.id || 'semana-1'
  );
  const [workersMeals, setWorkersMeals] = useState<number>(14);
  const [workersSnacks, setWorkersSnacks] = useState<number>(13);
  const [syncSnacksToMeals, setSyncSnacksToMeals] = useState<boolean>(false);
  const [includeSnacks, setIncludeSnacks] = useState<boolean>(true);
  const [includeCleaning, setIncludeCleaning] = useState<boolean>(true);
  const [enabledDays, setEnabledDays] = useState<string[]>([
    'lunes',
    'martes',
    'miercoles',
    'jueves',
    'viernes',
    'sabado',
  ]);
  const [purchaseDate, setPurchaseDate] = useState<string>(today);
  const [weekStartDate, setWeekStartDate] = useState<string>(defaultWeekRange.start);
  const [weekEndDate, setWeekEndDate] = useState<string>(defaultWeekRange.end);
  const [purchaseStatus, setPurchaseStatus] = useState<'comprada' | 'planeada'>('comprada');
  const [syncToSupplyPurchases, setSyncToSupplyPurchases] = useState<boolean>(true);
  const [updateCatalogPrices, setUpdateCatalogPrices] = useState<boolean>(true);
  const [purchaseNotes, setPurchaseNotes] = useState<string>('');
  const [editingPurchaseId, setEditingPurchaseId] = useState<string | undefined>(undefined);

  // Per-row overrides in Planner
  const [kitchenStockMap, setKitchenStockMap] = useState<Record<string, number>>({});
  const [customPriceMap, setCustomPriceMap] = useState<Record<string, number>>({});
  const [customSubtotalMap, setCustomSubtotalMap] = useState<Record<string, number>>({});
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [plannerSearch, setPlannerSearch] = useState<string>('');
  const [plannerCatFilter, setPlannerCatFilter] = useState<string>('all');

  // ==================== TAB 2: MENÚS Y CATÁLOGO ====================
  const [configSubTab, setConfigSubTab] = useState<'menus' | 'catalog'>('menus');
  const [editingMenuId, setEditingMenuId] = useState<string>(pantryWeekMenus[0]?.id || 'semana-1');
  const [menuDraft, setMenuDraft] = useState<PantryWeekMenu | null>(null);
  const [catalogSearch, setCatalogSearch] = useState<string>('');
  const [catalogCatFilter, setCatalogCatFilter] = useState<string>('all');
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productForm, setProductForm] = useState<{
    name: string;
    category: PantryCategory;
    unit: string;
    unitPrice: string;
    roundingMode: PantryRoundingMode;
    notes: string;
  }>({
    name: '',
    category: 'verdura',
    unit: 'kg',
    unitPrice: '0',
    roundingMode: 'quarter',
    notes: '',
  });
  const [confirmRestoreDefaults, setConfirmRestoreDefaults] = useState(false);

  // ==================== TAB 3: HISTORIAL ====================
  const [historyMonth, setHistoryMonth] = useState<string>(today.slice(0, 7));
  const [confirmDeletePurchaseId, setConfirmDeletePurchaseId] = useState<string | null>(null);
  const [confirmDeleteProdId, setConfirmDeleteProdId] = useState<string | null>(null);

  const selectedMenu = useMemo(
    () => pantryWeekMenus.find((m) => m.id === selectedMenuId) || pantryWeekMenus[0],
    [pantryWeekMenus, selectedMenuId]
  );

  const effectiveSnackWorkers = syncSnacksToMeals ? workersMeals : workersSnacks;

  const monthlyPantryBudget = useMemo(() => {
    const cat = monthlyBudgetConfig.categories.find((c) => c.key === 'gastos_directos_despensa');
    return Number(cat?.monthlyBudget || 19200);
  }, [monthlyBudgetConfig]);

  const weeklyBudgetTarget = useMemo(() => Number((monthlyPantryBudget / 4).toFixed(2)), [monthlyPantryBudget]);

  // Inline editable weekly budget configuration
  const [editingWeeklyBudget, setEditingWeeklyBudget] = useState(false);
  const [weeklyBudgetInput, setWeeklyBudgetInput] = useState<string>('');
  const [savingWeeklyBudget, setSavingWeeklyBudget] = useState(false);

  const handleOpenWeeklyBudgetEdit = () => {
    setWeeklyBudgetInput(String(weeklyBudgetTarget));
    setEditingWeeklyBudget(true);
  };

  const handleSaveWeeklyBudget = async () => {
    const parsed = Number(String(weeklyBudgetInput).replace(/,/g, ''));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setFeedback({ type: 'error', text: 'Ingresa un presupuesto semanal válido mayor a $0.' });
      return;
    }
    setSavingWeeklyBudget(true);
    const nextMonthly = Math.round(parsed * 4 * 100) / 100;
    const hasCat = monthlyBudgetConfig.categories.some((c) => c.key === 'gastos_directos_despensa');
    const nextCategories = hasCat
      ? monthlyBudgetConfig.categories.map((c) =>
          c.key === 'gastos_directos_despensa' ? { ...c, monthlyBudget: nextMonthly } : c
        )
      : [
          ...monthlyBudgetConfig.categories,
          {
            key: 'gastos_directos_despensa',
            label: 'Gastos directos (despensa)',
            description: 'Presupuesto semanal y mensual de cocina y despensa',
            group: 'directo' as const,
            monthlyBudget: nextMonthly,
          },
        ];

    const res = await saveMonthlyBudgetConfig({
      ...monthlyBudgetConfig,
      categories: nextCategories,
    });
    setSavingWeeklyBudget(false);
    setEditingWeeklyBudget(false);
    setFeedback({
      type: 'success',
      text: res.cloudSynced
        ? `Presupuesto semanal actualizado a ${fmtMoney(parsed)} (mensual ${fmtMoney(nextMonthly)}) y sincronizado.`
        : `Presupuesto semanal actualizado localmente a ${fmtMoney(parsed)}.`,
    });
  };

  // Compute live scaled shopping list
  const computedLines = useMemo<PantryPurchaseLine[]>(() => {
    if (!selectedMenu) return [];
    const baseLines = calculateScaledWeeklyList({
      weekMenu: selectedMenu,
      catalog: pantryCatalog,
      workersMealsCount: workersMeals,
      workersSnackCount: effectiveSnackWorkers,
      includeSnacks,
      includeCleaning,
      enabledDayKeys: enabledDays,
      existingStockMap: kitchenStockMap,
      customPriceMap,
    });

    return baseLines.map((line) => {
      const rowKey = line.catalogId || `${line.name.toLowerCase()}::${line.unit.toLowerCase()}`;
      const unitPrice =
        customPriceMap[rowKey] !== undefined ? customPriceMap[rowKey] : line.unitPrice;
      const autoSub =
        line.unit.toLowerCase() === 'mxn'
          ? Math.round(line.qtyToBuy * (unitPrice > 0 ? unitPrice : 1) * 100) / 100
          : Math.round(line.qtyToBuy * unitPrice * 100) / 100;
      const actualSubtotal =
        customSubtotalMap[rowKey] !== undefined ? customSubtotalMap[rowKey] : autoSub;
      return {
        ...line,
        unitPrice,
        actualSubtotal,
        checked: Boolean(checkedMap[rowKey]),
      };
    });
  }, [
    selectedMenu,
    pantryCatalog,
    workersMeals,
    effectiveSnackWorkers,
    includeSnacks,
    includeCleaning,
    enabledDays,
    kitchenStockMap,
    customPriceMap,
    customSubtotalMap,
    checkedMap,
  ]);

  const filteredPlannerLines = useMemo(() => {
    const q = plannerSearch.trim().toLowerCase();
    return computedLines.filter((l) => {
      if (plannerCatFilter !== 'all' && l.category !== plannerCatFilter) return false;
      if (q && !l.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [computedLines, plannerSearch, plannerCatFilter]);

  const groupedPlannerLines = useMemo(() => {
    const groups: Array<{ category: PantryCategory; label: string; lines: PantryPurchaseLine[]; subtotal: number }> = [];
    for (const cat of CATEGORY_ORDER) {
      const lines = filteredPlannerLines.filter((l) => l.category === cat);
      if (lines.length === 0) continue;
      const subtotal = lines.reduce((acc, l) => acc + Number(l.actualSubtotal || 0), 0);
      groups.push({
        category: cat,
        label: PANTRY_CATEGORY_META[cat].label,
        lines,
        subtotal: Math.round(subtotal * 100) / 100,
      });
    }
    return groups;
  }, [filteredPlannerLines]);

  const plannerTotals = useMemo(() => {
    const totalAmount = computedLines.reduce((acc, l) => acc + Number(l.actualSubtotal || 0), 0);
    const itemsToBuy = computedLines.filter((l) => l.qtyToBuy > 0).length;
    const checkedCount = computedLines.filter((l) => l.checked && l.qtyToBuy > 0).length;
    const costPerWorker = workersMeals > 0 ? totalAmount / workersMeals : 0;
    const categoryTotals: Record<string, number> = {};
    for (const line of computedLines) {
      categoryTotals[line.category] =
        Math.round(((categoryTotals[line.category] || 0) + Number(line.actualSubtotal || 0)) * 100) / 100;
    }
    return {
      totalAmount: Math.round(totalAmount * 100) / 100,
      itemsToBuy,
      checkedCount,
      costPerWorker: Math.round(costPerWorker * 100) / 100,
      categoryTotals,
    };
  }, [computedLines, workersMeals]);

  const showToast = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5500);
  };

  const handleToggleDay = (dayKey: string) => {
    setEnabledDays((prev) =>
      prev.includes(dayKey)
        ? prev.length > 1
          ? prev.filter((d) => d !== dayKey)
          : prev
        : [...prev, dayKey]
    );
  };

  const handleUseActiveEmployees = () => {
    if (activeEmployeesCount <= 0) {
      showToast('error', 'No hay empleados activos registrados en Nómina. Captura el número manualmente.');
      return;
    }
    setWorkersMeals(activeEmployeesCount);
    if (syncSnacksToMeals) {
      setWorkersSnacks(activeEmployeesCount);
    }
    showToast('success', `Cantidad ajustada automáticamente a ${activeEmployeesCount} trabajadores activos.`);
  };

  const handleResetPlannerOverrides = () => {
    setKitchenStockMap({});
    setCustomPriceMap({});
    setCustomSubtotalMap({});
    setCheckedMap({});
    setEditingPurchaseId(undefined);
    setPurchaseNotes('');
    showToast('success', 'Existencias en cocina y ajustes temporales reiniciados.');
  };

  // ==================== EXPORTS (WHATSAPP / EXCEL / PDF) ====================

  const handleCopyWhatsappList = () => {
    if (!selectedMenu) return;
    const header = [
      `LISTA DE DESPENSA — AROMA FLOWER`,
      `${selectedMenu.title} (${weekStartDate} al ${weekEndDate})`,
      `Personal: ${workersMeals} comida/cena · ${effectiveSnackWorkers} refrigerio`,
      ``,
    ];
    const body: string[] = [];
    for (const cat of CATEGORY_ORDER) {
      const catLines = computedLines.filter((l) => l.category === cat && l.qtyToBuy > 0);
      if (catLines.length === 0) continue;
      body.push(`*${PANTRY_CATEGORY_META[cat].label.toUpperCase()}*`);
      for (const item of catLines) {
        body.push(`- ${item.name}: ${formatPantryQty(item.qtyToBuy, item.unit)}`);
      }
      body.push('');
    }
    body.push(`Total estimado: ${fmtMoney(plannerTotals.totalAmount)}`);
    navigator.clipboard.writeText([...header, ...body].join('\n'));
    setCopiedWhatsapp(true);
    setTimeout(() => setCopiedWhatsapp(false), 2600);
    showToast('success', 'Lista de mercado copiada en formato listo para pegar en WhatsApp.');
  };

  const handleExportExcel = () => {
    if (!selectedMenu) return;
    const wb = XLSX.utils.book_new();

    const listRows = computedLines
      .filter((l) => l.qtyToBuy > 0)
      .map((l) => ({
        Departamento: PANTRY_CATEGORY_META[l.category].label,
        Producto: l.name,
        Unidad: l.unit,
        'Base (14p)': l.baseQty,
        [`Calculado (${workersMeals}p)`]: l.scaledQty,
        'En Cocina': l.kitchenStock,
        'Cantidad a Comprar': l.qtyToBuy,
        'Presentación Legible': formatPantryQty(l.qtyToBuy, l.unit),
        'Precio Unit. (MXN)': l.unitPrice,
        'Subtotal (MXN)': l.actualSubtotal,
      }));

    listRows.push({
      Departamento: 'TOTAL SEMANAL',
      Producto: `${plannerTotals.itemsToBuy} artículos`,
      Unidad: '',
      'Base (14p)': 0,
      [`Calculado (${workersMeals}p)`]: 0,
      'En Cocina': 0,
      'Cantidad a Comprar': 0,
      'Presentación Legible': '',
      'Precio Unit. (MXN)': 0,
      'Subtotal (MXN)': plannerTotals.totalAmount,
    });

    const ws1 = XLSX.utils.json_to_sheet(listRows);
    XLSX.utils.book_append_sheet(wb, ws1, 'Lista de Compras');

    const menuRows = selectedMenu.days
      .filter((d) => enabledDays.includes(d.dayKey))
      .map((d) => ({
        Día: d.dayLabel,
        'Plato Fuerte': d.mainDish,
        Entrada: d.starter,
        Guarnición: d.beansNote,
        Refrigerio: includeSnacks ? d.snackTitle : 'No incluido',
      }));
    const ws2 = XLSX.utils.json_to_sheet(menuRows);
    XLSX.utils.book_append_sheet(wb, ws2, `Menú ${selectedMenu.title}`);

    XLSX.writeFile(wb, `AromaFlower_Despensa_${selectedMenu.id}_${weekStartDate}.xlsx`);
    showToast('success', 'Archivo Excel de despensa descargado correctamente.');
  };

  const exportPurchasePdf = (params: {
    title: string;
    weekRange: string;
    mealsCount: number;
    snacksCount: number;
    lines: PantryPurchaseLine[];
    totalAmount: number;
    menu?: PantryWeekMenu;
  }) => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
    doc.setFillColor(92, 17, 37);
    doc.rect(0, 0, 216, 28, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text('AROMA FLOWER — LISTA DE COMPRAS PARA DESPENSA', 14, 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(214, 190, 131);
    doc.text(
      `${params.title}  |  Semana: ${params.weekRange}  |  Personal: ${params.mealsCount} comida/cena · ${params.snacksCount} refrigerio`,
      14,
      20
    );

    const rows: string[][] = [];
    for (const cat of CATEGORY_ORDER) {
      const catLines = params.lines.filter((l) => l.category === cat && l.qtyToBuy > 0);
      if (catLines.length === 0) continue;
      for (const it of catLines) {
        rows.push([
          '[  ]',
          PANTRY_CATEGORY_META[cat].shortLabel,
          it.name,
          formatPantryQty(it.qtyToBuy, it.unit),
          it.kitchenStock > 0 ? formatPantryQty(it.kitchenStock, it.unit) : '-',
          it.unitPrice > 0 ? fmtMoney(it.unitPrice) : '-',
          fmtMoney(it.actualSubtotal),
        ]);
      }
    }

    autoTable(doc, {
      startY: 34,
      head: [['OK', 'Área', 'Producto', 'A Comprar', 'En Cocina', 'P. Unit.', 'Subtotal']],
      body: rows,
      theme: 'grid',
      headStyles: { fillColor: [92, 17, 37], textColor: 255, fontSize: 8.5 },
      styles: { fontSize: 8, cellPadding: 2.2 },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 22 },
        3: { fontStyle: 'bold', halign: 'right' },
        4: { halign: 'right' },
        5: { halign: 'right' },
        6: { halign: 'right', fontStyle: 'bold' },
      },
      foot: [
        [
          '',
          '',
          `TOTAL GENERAL (${rows.length} artículos)`,
          '',
          '',
          '',
          fmtMoney(params.totalAmount),
        ],
      ],
      footStyles: { fillColor: [245, 240, 230], textColor: [0, 0, 0], fontStyle: 'bold', fontSize: 9 },
    });

    if (params.menu) {
      const lastY = (doc as any).lastAutoTable?.finalY || 180;
      const startMenuY = lastY + 10 > 235 ? 20 : lastY + 10;
      if (startMenuY === 20) doc.addPage();
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(92, 17, 37);
      doc.text(`Menú Programado — ${params.menu.title}`, 14, startMenuY);
      autoTable(doc, {
        startY: startMenuY + 4,
        head: [['Día', 'Plato Fuerte', 'Entrada', 'Refrigerio']],
        body: params.menu.days.map((d) => [d.dayLabel, d.mainDish, d.starter, d.snackTitle]),
        theme: 'striped',
        headStyles: { fillColor: [83, 91, 40], textColor: 255, fontSize: 8 },
        styles: { fontSize: 7.8, cellPadding: 2 },
      });
    }

    doc.save(`AromaFlower_Despensa_${params.title.replace(/\s+/g, '_')}.pdf`);
  };

  // ==================== SAVE WEEKLY PURCHASE ====================

  const handleSaveWeeklyPurchase = async () => {
    if (!selectedMenu) return;
    if (computedLines.length === 0) {
      showToast('error', 'No hay ingredientes calculados para guardar.');
      return;
    }
    setIsSaving(true);
    const res = await savePantryWeeklyPurchase(
      {
        purchaseDate,
        weekStartDate,
        weekEndDate,
        menuWeekId: selectedMenu.id,
        menuWeekTitle: selectedMenu.title,
        workersMealsCount: workersMeals,
        workersSnackCount: effectiveSnackWorkers,
        includeSnacks,
        includeCleaning,
        items: computedLines,
        estimatedTotal: plannerTotals.totalAmount,
        actualTotal: plannerTotals.totalAmount,
        categoryTotals: plannerTotals.categoryTotals,
        status: purchaseStatus,
        notes: purchaseNotes.trim() || undefined,
      },
      {
        existingId: editingPurchaseId,
        syncToSupplyPurchases,
        updateCatalogPrices,
      }
    );
    setIsSaving(false);

    if (res.missingTable) {
      setShowSqlBanner(true);
      showToast(
        'error',
        'Guardado localmente. Falta ejecutar el SQL de Despensa en Supabase para guardar en la nube.'
      );
      return;
    }
    if (res.ok) {
      setEditingPurchaseId(undefined);
      showToast(
        'success',
        res.cloudSynced
          ? `Compra semanal guardada en Supabase${
              syncToSupplyPurchases && purchaseStatus === 'comprada'
                ? ' y vinculada a Insumos y Control de Costos.'
                : '.'
            }`
          : 'Compra semanal guardada localmente (se sincronizará al conectar con Supabase).'
      );
    } else {
      showToast('error', res.cloudError || 'No se pudo guardar la compra semanal.');
    }
  };

  const handleLoadPurchaseIntoPlanner = (purchase: PantryWeeklyPurchase) => {
    setSelectedMenuId(purchase.menuWeekId);
    setWorkersMeals(purchase.workersMealsCount);
    setWorkersSnacks(purchase.workersSnackCount);
    setSyncSnacksToMeals(purchase.workersMealsCount === purchase.workersSnackCount);
    setIncludeSnacks(purchase.includeSnacks);
    setIncludeCleaning(purchase.includeCleaning);
    setPurchaseDate(purchase.purchaseDate);
    setWeekStartDate(purchase.weekStartDate);
    setWeekEndDate(purchase.weekEndDate);
    setPurchaseStatus(purchase.status);
    setPurchaseNotes(purchase.notes || '');
    setEditingPurchaseId(purchase.id);

    const nextStock: Record<string, number> = {};
    const nextPrices: Record<string, number> = {};
    const nextSubs: Record<string, number> = {};
    const nextChecked: Record<string, boolean> = {};

    for (const line of purchase.items || []) {
      const key = line.catalogId || `${line.name.toLowerCase()}::${line.unit.toLowerCase()}`;
      if (line.kitchenStock > 0) nextStock[key] = line.kitchenStock;
      nextPrices[key] = line.unitPrice;
      nextSubs[key] = line.actualSubtotal;
      if (line.checked) nextChecked[key] = true;
    }
    setKitchenStockMap(nextStock);
    setCustomPriceMap(nextPrices);
    setCustomSubtotalMap(nextSubs);
    setCheckedMap(nextChecked);
    setActiveTab('planner');
    showToast('success', `Compra "${purchase.menuWeekTitle}" cargada en el planeador para edición.`);
  };

  // ==================== TAB 2: MENU EDITOR & CATALOG ====================

  const activeEditMenu = useMemo(() => {
    if (menuDraft && menuDraft.id === editingMenuId) return menuDraft;
    return pantryWeekMenus.find((m) => m.id === editingMenuId) || pantryWeekMenus[0];
  }, [menuDraft, editingMenuId, pantryWeekMenus]);

  const updateDraft = (updater: (prev: PantryWeekMenu) => PantryWeekMenu) => {
    const base = activeEditMenu;
    if (!base) return;
    setMenuDraft(updater(JSON.parse(JSON.stringify(base))));
  };

  const handleSaveMenuDraft = async () => {
    if (!activeEditMenu) return;
    setIsSaving(true);
    const res = await savePantryWeekMenu(activeEditMenu);
    setIsSaving(false);
    if (res.missingTable) {
      setShowSqlBanner(true);
      showToast('error', 'Menú guardado localmente. Ejecuta el SQL de Despensa en Supabase.');
      return;
    }
    setMenuDraft(null);
    showToast(
      'success',
      res.cloudSynced
        ? `Menú "${activeEditMenu.title}" guardado en Supabase.`
        : `Menú "${activeEditMenu.title}" guardado localmente.`
    );
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.name.trim()) {
      showToast('error', 'Escribe el nombre del producto.');
      return;
    }
    const res = await savePantryProduct(
      {
        name: productForm.name.trim(),
        category: productForm.category,
        unit: productForm.unit,
        unitPrice: Number(productForm.unitPrice || 0),
        roundingMode: productForm.roundingMode,
        notes: productForm.notes.trim(),
        active: true,
      },
      editingProductId || undefined
    );
    if (res.missingTable) {
      setShowSqlBanner(true);
    }
    if (res.ok) {
      setEditingProductId(null);
      setProductForm({
        name: '',
        category: 'verdura',
        unit: 'kg',
        unitPrice: '0',
        roundingMode: 'quarter',
        notes: '',
      });
      showToast(
        'success',
        res.cloudSynced
          ? 'Producto guardado en catálogo y sincronizado en Supabase.'
          : 'Producto guardado localmente.'
      );
    }
  };

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return pantryCatalog
      .filter((p) => {
        if (catalogCatFilter !== 'all' && p.category !== catalogCatFilter) return false;
        if (q && !p.name.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        const ordA = PANTRY_CATEGORY_META[a.category]?.order || 99;
        const ordB = PANTRY_CATEGORY_META[b.category]?.order || 99;
        if (ordA !== ordB) return ordA - ordB;
        return a.name.localeCompare(b.name, 'es');
      });
  }, [pantryCatalog, catalogSearch, catalogCatFilter]);

  // ==================== TAB 3: HISTORY METRICS ====================

  const monthlyHistoryStats = useMemo(() => {
    const inMonth = pantryWeeklyPurchases.filter(
      (p) => (p.purchaseDate || '').slice(0, 7) === historyMonth
    );
    const totalSpent = inMonth.reduce((acc, p) => acc + Number(p.actualTotal || p.estimatedTotal || 0), 0);
    const avgWeekly = inMonth.length > 0 ? totalSpent / inMonth.length : 0;
    const totalWorkerWeeks = inMonth.reduce((acc, p) => acc + Number(p.workersMealsCount || 0), 0);
    const avgPerWorkerWeek = totalWorkerWeeks > 0 ? totalSpent / totalWorkerWeeks : 0;
    const budgetPct = monthlyPantryBudget > 0 ? (totalSpent / monthlyPantryBudget) * 100 : 0;
    return {
      inMonth,
      totalSpent: Math.round(totalSpent * 100) / 100,
      avgWeekly: Math.round(avgWeekly * 100) / 100,
      avgPerWorkerWeek: Math.round(avgPerWorkerWeek * 100) / 100,
      budgetPct,
      remaining: Math.round((monthlyPantryBudget - totalSpent) * 100) / 100,
    };
  }, [pantryWeeklyPurchases, historyMonth, monthlyPantryBudget]);

  const handleCopySql = () => {
    navigator.clipboard.writeText(PANTRY_AND_BUDGET_SQL);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2600);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Institutional Header */}
      <div className="bg-linear-to-r from-[#5C1125] via-[#430c1b] to-[#000000] text-white p-5 sm:p-6 rounded-2xl border border-[#C3A25D]/30">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <AromaFlowersLogo size="lg" className="shrink-0" />
            <div>
              <p className="text-xs font-semibold text-[#C3A25D]">
                Administración · Comedor y Compras Semanales
              </p>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-0.5 text-balance">
                Control de Compras para Despensa
              </h1>
              <p className="text-xs sm:text-sm text-stone-300 mt-1">
                Calcula cantidades automáticamente según el número de trabajadores, descuenta existencias en cocina y vincula el gasto con Control de Costos.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyWhatsappList}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-semibold transition cursor-pointer whitespace-nowrap"
            >
              {copiedWhatsapp ? (
                <Check className="w-4 h-4 text-[#C3A25D]" />
              ) : (
                <Copy className="w-4 h-4 text-[#C3A25D]" />
              )}
              <span>{copiedWhatsapp ? 'Copiado WhatsApp' : 'Copiar WhatsApp'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#535B28] hover:bg-[#3f461e] text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#C3A25D]" />
              <span>Exportar Excel</span>
            </button>
            <button
              type="button"
              onClick={() =>
                exportPurchasePdf({
                  title: selectedMenu?.title || 'Semana 1',
                  weekRange: `${weekStartDate} a ${weekEndDate}`,
                  mealsCount: workersMeals,
                  snacksCount: effectiveSnackWorkers,
                  lines: computedLines,
                  totalAmount: plannerTotals.totalAmount,
                  menu: selectedMenu,
                })
              }
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C3A25D] hover:bg-[#d6be83] text-[#000000] text-xs font-bold transition cursor-pointer whitespace-nowrap"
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
          className={`px-4 py-3 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'bg-[#f7f8f2] border-[#dce4bf] text-[#535B28]'
              : 'bg-[#fbf2f4] border-[#ebccd4] text-[#5C1125]'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 rounded hover:bg-black/5 cursor-pointer"
            aria-label="Cerrar aviso"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Self-healing Supabase SQL Banner */}
      {showSqlBanner && (
        <div className="bg-[#fcfaf4] border border-[#C3A25D] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-sm font-bold text-[#5C1125]">
              Falta crear las tablas de Despensa y Presupuesto en Supabase
            </p>
            <p className="text-xs text-stone-600">
              Copia el script SQL, pégalo en Supabase &rarr; SQL Editor &rarr; Run y vuelve a sincronizar. No borra ningún dato existente.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopySql}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#5C1125] text-white text-xs font-bold hover:bg-[#430c1b] cursor-pointer whitespace-nowrap"
            >
              {copiedSql ? <Check className="w-3.5 h-3.5 text-[#C3A25D]" /> : <Copy className="w-3.5 h-3.5 text-[#C3A25D]" />}
              <span>{copiedSql ? 'SQL Copiado' : 'Copiar SQL Supabase'}</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                const ok = await refreshFromSupabase();
                if (ok) {
                  setShowSqlBanner(false);
                  showToast('success', 'Conexión verificada con Supabase.');
                }
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-stone-300 text-stone-700 text-xs font-semibold hover:bg-stone-50 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reintentar</span>
            </button>
          </div>
        </div>
      )}

      {/* Segmented Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-stone-200/70 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('planner')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer whitespace-nowrap ${
            activeTab === 'planner'
              ? 'bg-[#5C1125] text-white shadow-xs'
              : 'text-stone-700 hover:text-[#5C1125]'
          }`}
        >
          <ShoppingBasket className="w-4 h-4" />
          <span>1. Planeador Semanal</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('menus')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer whitespace-nowrap ${
            activeTab === 'menus'
              ? 'bg-[#5C1125] text-white shadow-xs'
              : 'text-stone-700 hover:text-[#5C1125]'
          }`}
        >
          <UtensilsCrossed className="w-4 h-4" />
          <span>2. Menú Rotativo y Catálogo</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer whitespace-nowrap ${
            activeTab === 'history'
              ? 'bg-[#5C1125] text-white shadow-xs'
              : 'text-stone-700 hover:text-[#5C1125]'
          }`}
        >
          <History className="w-4 h-4" />
          <span>3. Historial y Presupuesto ({pantryWeeklyPurchases.length})</span>
        </button>
      </div>

      {/* ==================== TAB 1: PLANEADOR SEMANAL AUTOMÁTICO ==================== */}
      {activeTab === 'planner' && selectedMenu && (
        <div className="space-y-6">
          {/* Over-Budget Visual Alert Banner */}
          {weeklyBudgetTarget > 0 && plannerTotals.totalAmount > weeklyBudgetTarget && (
            <div
              role="alert"
              className="rounded-2xl border-2 border-rose-500 bg-rose-50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#5C1125] text-white flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5 text-[#C3A25D]" />
                </div>
                <div>
                  <p className="text-sm sm:text-base font-black text-[#5C1125]">
                    ¡Alerta! El pedido semanal supera el presupuesto establecido
                  </p>
                  <p className="text-xs sm:text-sm text-rose-900 mt-0.5 leading-relaxed">
                    Presupuesto semanal: <strong className="tabular-nums">{fmtMoney(weeklyBudgetTarget)}</strong> · Pedido actual:{' '}
                    <strong className="tabular-nums">{fmtMoney(plannerTotals.totalAmount)}</strong> · Excedente:{' '}
                    <strong className="tabular-nums text-rose-700">
                      +{fmtMoney(plannerTotals.totalAmount - weeklyBudgetTarget)} (
                      {(((plannerTotals.totalAmount - weeklyBudgetTarget) / weeklyBudgetTarget) * 100).toFixed(1)}% arriba)
                    </strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleOpenWeeklyBudgetEdit}
                className="h-9 px-3.5 rounded-xl bg-white hover:bg-rose-100 border border-rose-300 text-[#5C1125] text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0"
              >
                Ajustar presupuesto semanal
              </button>
            </div>
          )}

          {/* KPI Strip (Flat single-elevation) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div
              className={`rounded-xl border p-4 ${
                weeklyBudgetTarget > 0 && plannerTotals.totalAmount > weeklyBudgetTarget
                  ? 'bg-rose-50/70 border-rose-400'
                  : 'bg-white border-stone-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-stone-600">Total Estimado / Real Semana</p>
                {weeklyBudgetTarget > 0 && plannerTotals.totalAmount > weeklyBudgetTarget && (
                  <span className="px-2 py-0.5 rounded-md bg-[#5C1125] text-white text-[10px] font-black uppercase">
                    Excedido
                  </span>
                )}
              </div>
              <p className="text-2xl font-black text-[#5C1125] tabular-nums mt-1">
                {fmtMoney(plannerTotals.totalAmount)}
              </p>
              {editingWeeklyBudget ? (
                <div className="mt-2 flex items-center gap-1.5">
                  <input
                    type="number"
                    min={1}
                    step="any"
                    value={weeklyBudgetInput}
                    onChange={(e) => setWeeklyBudgetInput(e.target.value)}
                    placeholder="Ej. 4800"
                    className="w-28 h-8 px-2 rounded-lg border border-[#5C1125] bg-white text-xs font-bold text-[#000000] tabular-nums"
                  />
                  <button
                    type="button"
                    disabled={savingWeeklyBudget}
                    onClick={handleSaveWeeklyBudget}
                    className="h-8 px-2.5 rounded-lg bg-[#535B28] text-white text-[11px] font-bold cursor-pointer disabled:opacity-60"
                  >
                    {savingWeeklyBudget ? '...' : 'Guardar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingWeeklyBudget(false)}
                    className="h-8 px-2 rounded-lg border border-stone-300 bg-white text-stone-600 text-[11px] font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <div className="mt-1 flex items-center justify-between gap-2">
                  <p
                    className={`text-xs tabular-nums font-semibold ${
                      weeklyBudgetTarget > 0 && plannerTotals.totalAmount > weeklyBudgetTarget
                        ? 'text-rose-700'
                        : 'text-stone-500'
                    }`}
                  >
                    Meta: {fmtMoney(weeklyBudgetTarget)} (
                    {weeklyBudgetTarget > 0
                      ? ((plannerTotals.totalAmount / weeklyBudgetTarget) * 100).toFixed(0)
                      : 0}
                    %)
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenWeeklyBudgetEdit}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5C1125] hover:underline cursor-pointer"
                    title="Configurar o modificar presupuesto semanal de despensa"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Editar meta</span>
                  </button>
                </div>
              )}
            </div>

            <div className="bg-white rounded-xl border border-stone-200 p-4">
              <p className="text-xs font-semibold text-stone-500">Costo por Trabajador / Semana</p>
              <p className="text-2xl font-black text-[#000000] tabular-nums mt-1">
                {fmtMoney(plannerTotals.costPerWorker)}
              </p>
              <p className="text-xs text-stone-500 mt-1 tabular-nums">
                {workersMeals} comida/cena · {effectiveSnackWorkers} refrigerio
              </p>
            </div>

            <div className="bg-white rounded-xl border border-stone-200 p-4">
              <p className="text-xs font-semibold text-stone-500">Artículos a Comprar</p>
              <p className="text-2xl font-black text-[#535B28] tabular-nums mt-1">
                {plannerTotals.itemsToBuy}
              </p>
              <p className="text-xs text-stone-500 mt-1 tabular-nums">
                {plannerTotals.checkedCount} palomeados · {enabledDays.length} días activos
              </p>
            </div>

            <div className="bg-white rounded-xl border border-stone-200 p-4">
              <p className="text-xs font-semibold text-stone-500">Presupuesto Mensual Despensa</p>
              <p className="text-2xl font-black text-[#000000] tabular-nums mt-1">
                {fmtMoney(monthlyPantryBudget)}
              </p>
              <p className="text-xs text-stone-500 mt-1">
                4 semanas · Menú {selectedMenu.title}
              </p>
            </div>
          </div>

          {/* Planner Controls Panel */}
          <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-stone-200">
              <div>
                <h2 className="text-base font-extrabold text-[#000000]">
                  Configuración de Cálculo Semanal
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  El recetario base está calibrado para {selectedMenu.baseMealsWorkers} personas (comida/cena) y {selectedMenu.baseSnackWorkers} refrigerios. Al cambiar el personal, todas las cantidades se escalan automáticamente.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {pantryWeekMenus.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setSelectedMenuId(m.id);
                      setCustomSubtotalMap({});
                    }}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition cursor-pointer whitespace-nowrap ${
                      selectedMenu.id === m.id
                        ? 'bg-[#5C1125] text-white border-[#5C1125]'
                        : 'bg-[#FAF8F5] text-stone-700 border-stone-200 hover:border-[#5C1125]/40'
                    }`}
                  >
                    {m.title}
                  </button>
                ))}
              </div>
            </div>

            {/* Workers & Date Inputs */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-stone-700">
                    Trabajadores (Comida y Cena)
                  </label>
                  <button
                    type="button"
                    onClick={handleUseActiveEmployees}
                    className="text-[11px] font-bold text-[#5C1125] hover:underline cursor-pointer"
                  >
                    Usar nómina ({activeEmployeesCount})
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#5C1125] shrink-0" />
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={workersMeals}
                    onChange={(e) => {
                      const v = Math.max(1, parseInt(e.target.value || '1', 10) || 1);
                      setWorkersMeals(v);
                      if (syncSnacksToMeals) setWorkersSnacks(v);
                    }}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm font-black tabular-nums focus:ring-2 focus:ring-[#5C1125] focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-stone-700">
                    Refrigerios (Piezas / Día)
                  </label>
                  <label className="flex items-center gap-1 text-[11px] font-semibold text-stone-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={syncSnacksToMeals}
                      onChange={(e) => {
                        setSyncSnacksToMeals(e.target.checked);
                        if (e.target.checked) setWorkersSnacks(workersMeals);
                      }}
                      className="rounded border-stone-300 text-[#5C1125]"
                    />
                    Igualar
                  </label>
                </div>
                <input
                  type="number"
                  min={0}
                  max={200}
                  disabled={syncSnacksToMeals || !includeSnacks}
                  value={effectiveSnackWorkers}
                  onChange={(e) =>
                    setWorkersSnacks(Math.max(0, parseInt(e.target.value || '0', 10) || 0))
                  }
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm font-black tabular-nums disabled:bg-stone-100 disabled:text-stone-400 focus:ring-2 focus:ring-[#5C1125] focus:outline-hidden"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#535B28]" />
                  <span>Fecha de Compra</span>
                </label>
                <input
                  type="date"
                  value={purchaseDate}
                  onChange={(e) => {
                    setPurchaseDate(e.target.value);
                    const rng = getMondayAndSaturday(e.target.value);
                    setWeekStartDate(rng.start);
                    setWeekEndDate(rng.end);
                  }}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg text-xs sm:text-sm font-semibold tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-stone-700">
                  Semana Cubierta (Lun – Sáb)
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="date"
                    value={weekStartDate}
                    onChange={(e) => setWeekStartDate(e.target.value)}
                    className="w-full px-2 py-2 border border-stone-300 rounded-lg text-xs font-semibold tabular-nums"
                  />
                  <input
                    type="date"
                    value={weekEndDate}
                    onChange={(e) => setWeekEndDate(e.target.value)}
                    className="w-full px-2 py-2 border border-stone-300 rounded-lg text-xs font-semibold tabular-nums"
                  />
                </div>
              </div>
            </div>

            {/* Toggles & Active Days Preview */}
            <div className="pt-4 border-t border-stone-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-stone-700">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeSnacks}
                      onChange={(e) => setIncludeSnacks(e.target.checked)}
                      className="h-4 w-4 rounded border-stone-300 text-[#5C1125]"
                    />
                    <span>Incluir Refrigerios diarios y Tortas del sábado</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeCleaning}
                      onChange={(e) => setIncludeCleaning(e.target.checked)}
                      className="h-4 w-4 rounded border-stone-300 text-[#5C1125]"
                    />
                    <span>Incluir Aseo semanal (Brilosa, Clarasol, Downy, Ariel)</span>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={handleResetPlannerOverrides}
                  className="text-xs font-semibold text-stone-500 hover:text-[#5C1125] flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Limpiar existencias / ajustes</span>
                </button>
              </div>

              {/* 6-Day Menu Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {selectedMenu.days.map((day) => {
                  const active = enabledDays.includes(day.dayKey);
                  return (
                    <button
                      key={day.dayKey}
                      type="button"
                      onClick={() => handleToggleDay(day.dayKey)}
                      className={`text-left p-3 rounded-lg border transition cursor-pointer ${
                        active
                          ? 'bg-[#FAF8F5] border-stone-300 text-[#000000]'
                          : 'bg-stone-50 border-stone-200 text-stone-400 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-extrabold text-[#5C1125]">
                          {day.dayLabel}
                        </span>
                        <span className="text-[10px] font-semibold text-stone-500">
                          {active ? 'Activo' : 'Omitido'}
                        </span>
                      </div>
                      <p className="text-xs font-bold mt-1 leading-snug line-clamp-2">
                        {day.mainDish}
                      </p>
                      <p className="text-[11px] text-stone-500 mt-0.5 truncate">
                        {day.starter} · {day.beansNote}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Consolidated Shopping List */}
          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            {/* Toolbar */}
            <div className="p-4 sm:p-5 border-b border-stone-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-[#000000]">
                  Lista Consolidada de Compras — {selectedMenu.title}
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Captura lo que ya hay en cocina para restarlo automáticamente y ajusta precios reales al comprar.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={plannerSearch}
                    onChange={(e) => setPlannerSearch(e.target.value)}
                    placeholder="Buscar producto..."
                    className="pl-9 pr-3 py-1.5 border border-stone-300 rounded-lg text-xs w-44 sm:w-52 focus:ring-2 focus:ring-[#5C1125] focus:outline-hidden"
                  />
                </div>
                <select
                  value={plannerCatFilter}
                  onChange={(e) => setPlannerCatFilter(e.target.value)}
                  className="px-3 py-1.5 border border-stone-300 rounded-lg text-xs font-semibold bg-white"
                >
                  <option value="all">Todos los departamentos</option>
                  {CATEGORY_ORDER.map((cat) => (
                    <option key={cat} value={cat}>
                      {PANTRY_CATEGORY_META[cat].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Department Tables */}
            <div className="divide-y divide-stone-200">
              {groupedPlannerLines.length === 0 ? (
                <div className="p-10 text-center text-sm text-stone-500">
                  No se encontraron artículos con los filtros actuales.
                </div>
              ) : (
                groupedPlannerLines.map((group) => (
                  <div key={group.category}>
                    <div className="px-4 sm:px-5 py-2.5 bg-[#FAF8F5] flex items-center justify-between">
                      <div className="text-xs font-extrabold text-[#5C1125]">
                        {group.label} · {group.lines.length} artículos
                      </div>
                      <div className="text-xs font-black text-[#000000] tabular-nums">
                        Subtotal: {fmtMoney(group.subtotal)}
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-stone-200 text-[11px] font-bold text-stone-500">
                            <th className="py-2 pl-4 pr-2 w-9 text-center">OK</th>
                            <th className="py-2 px-2">Producto</th>
                            <th className="py-2 px-2 text-right whitespace-nowrap">
                              Base ({selectedMenu.baseMealsWorkers}p)
                            </th>
                            <th className="py-2 px-2 text-right whitespace-nowrap">
                              Requerido ({workersMeals}p)
                            </th>
                            <th className="py-2 px-2 text-right whitespace-nowrap">En Cocina</th>
                            <th className="py-2 px-2 text-right whitespace-nowrap">A Comprar</th>
                            <th className="py-2 px-2 text-right whitespace-nowrap">P. Unit. ($)</th>
                            <th className="py-2 pl-2 pr-4 text-right whitespace-nowrap">Subtotal ($)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100 text-xs">
                          {group.lines.map((line) => {
                            const rowKey =
                              line.catalogId || `${line.name.toLowerCase()}::${line.unit.toLowerCase()}`;
                            return (
                              <tr
                                key={rowKey}
                                className={`hover:bg-[#FAF8F5]/70 transition-colors ${
                                  line.checked ? 'bg-[#f7f8f2]/70' : ''
                                }`}
                              >
                                <td className="py-2 pl-4 pr-2 text-center">
                                  <input
                                    type="checkbox"
                                    checked={line.checked}
                                    onChange={(e) =>
                                      setCheckedMap((prev) => ({
                                        ...prev,
                                        [rowKey]: e.target.checked,
                                      }))
                                    }
                                    className="h-4 w-4 rounded border-stone-300 text-[#535B28] cursor-pointer"
                                  />
                                </td>
                                <td className="py-2 px-2 min-w-[180px]">
                                  <p
                                    className={`font-bold ${
                                      line.checked ? 'line-through text-stone-400' : 'text-[#000000]'
                                    }`}
                                  >
                                    {line.name}
                                  </p>
                                  {line.sources && line.sources.length > 0 && (
                                    <p className="text-[11px] text-stone-400 truncate max-w-xs">
                                      {line.sources.join(' · ')}
                                    </p>
                                  )}
                                </td>
                                <td className="py-2 px-2 text-right text-stone-500 tabular-nums whitespace-nowrap">
                                  {formatPantryQty(line.baseQty, line.unit)}
                                </td>
                                <td className="py-2 px-2 text-right font-semibold text-stone-700 tabular-nums whitespace-nowrap">
                                  {formatPantryQty(line.scaledQty, line.unit)}
                                </td>
                                <td className="py-2 px-2 text-right">
                                  <input
                                    type="number"
                                    min={0}
                                    step={line.unit === 'pza' || line.unit === 'bolsa' ? 1 : 0.25}
                                    value={kitchenStockMap[rowKey] ?? ''}
                                    placeholder="0"
                                    onChange={(e) => {
                                      const val = parseFloat(e.target.value);
                                      setKitchenStockMap((prev) => ({
                                        ...prev,
                                        [rowKey]: Number.isFinite(val) && val >= 0 ? val : 0,
                                      }));
                                      setCustomSubtotalMap((prev) => {
                                        const next = { ...prev };
                                        delete next[rowKey];
                                        return next;
                                      });
                                    }}
                                    className="w-20 text-right px-2 py-1 border border-stone-200 rounded-md text-xs font-semibold tabular-nums bg-white focus:ring-1 focus:ring-[#5C1125]"
                                  />
                                </td>
                                <td className="py-2 px-2 text-right font-black text-[#5C1125] tabular-nums whitespace-nowrap">
                                  {line.qtyToBuy > 0
                                    ? formatPantryQty(line.qtyToBuy, line.unit)
                                    : 'Cubierto'}
                                </td>
                                <td className="py-2 px-2 text-right">
                                  <input
                                    type="number"
                                    min={0}
                                    step="0.5"
                                    value={line.unitPrice}
                                    onChange={(e) => {
                                      const val = parseFloat(e.target.value);
                                      setCustomPriceMap((prev) => ({
                                        ...prev,
                                        [rowKey]: Number.isFinite(val) && val >= 0 ? val : 0,
                                      }));
                                      setCustomSubtotalMap((prev) => {
                                        const next = { ...prev };
                                        delete next[rowKey];
                                        return next;
                                      });
                                    }}
                                    className="w-22 text-right px-2 py-1 border border-stone-200 rounded-md text-xs font-semibold tabular-nums bg-white focus:ring-1 focus:ring-[#5C1125]"
                                  />
                                </td>
                                <td className="py-2 pl-2 pr-4 text-right">
                                  <input
                                    type="number"
                                    min={0}
                                    step="1"
                                    value={line.actualSubtotal}
                                    onChange={(e) => {
                                      const val = parseFloat(e.target.value);
                                      setCustomSubtotalMap((prev) => ({
                                        ...prev,
                                        [rowKey]: Number.isFinite(val) && val >= 0 ? val : 0,
                                      }));
                                    }}
                                    className="w-24 text-right px-2 py-1 border border-stone-300 rounded-md text-xs font-black text-[#000000] tabular-nums bg-[#FAF8F5] focus:ring-1 focus:ring-[#5C1125]"
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Save & Sync Footer */}
            <div className="p-5 bg-[#FAF8F5] border-t border-stone-200 space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-end">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-700">Estado del Registro</label>
                  <select
                    value={purchaseStatus}
                    onChange={(e) => setPurchaseStatus(e.target.value as 'comprada' | 'planeada')}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-xs font-bold bg-white"
                  >
                    <option value="comprada">Compra Realizada (Cargar al gasto)</option>
                    <option value="planeada">Solo Planeada (Borrador para mercado)</option>
                  </select>
                </div>

                <div className="lg:col-span-2 space-y-1">
                  <label className="text-xs font-bold text-stone-700">Observaciones de la semana</label>
                  <input
                    type="text"
                    value={purchaseNotes}
                    onChange={(e) => setPurchaseNotes(e.target.value)}
                    placeholder="Ej. Comprado en mercado de abastos, faltó cilantro..."
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-xs bg-white"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-stone-200">
                <div className="space-y-1.5 text-xs text-stone-700">
                  <label className="flex items-center gap-2 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={syncToSupplyPurchases}
                      onChange={(e) => setSyncToSupplyPurchases(e.target.checked)}
                      className="h-4 w-4 rounded border-stone-300 text-[#5C1125]"
                    />
                    <span>
                      Registrar automáticamente en Insumos y Compras (Comida / Despensa) y Control de Costos
                    </span>
                  </label>
                  <label className="flex items-center gap-2 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={updateCatalogPrices}
                      onChange={(e) => setUpdateCatalogPrices(e.target.checked)}
                      className="h-4 w-4 rounded border-stone-300 text-[#5C1125]"
                    />
                    <span>Actualizar precios unitarios modificados en el catálogo de despensa</span>
                  </label>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <p className="text-[11px] font-semibold text-stone-500">Total a Registrar</p>
                    <p className="text-xl font-black text-[#5C1125] tabular-nums">
                      {fmtMoney(plannerTotals.totalAmount)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={handleSaveWeeklyPurchase}
                    className="flex items-center gap-2 px-5 py-3 rounded-xl bg-[#5C1125] hover:bg-[#430c1b] text-white text-xs sm:text-sm font-bold transition cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    <Save className="w-4 h-4 text-[#C3A25D]" />
                    <span>
                      {isSaving
                        ? 'Guardando...'
                        : editingPurchaseId
                        ? 'Actualizar Compra'
                        : 'Guardar Compra Semanal'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: MENÚ ROTATIVO Y CATÁLOGO ==================== */}
      {activeTab === 'menus' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-stone-200/70 rounded-lg">
              <button
                type="button"
                onClick={() => setConfigSubTab('menus')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition cursor-pointer ${
                  configSubTab === 'menus' ? 'bg-white text-[#5C1125] shadow-xs' : 'text-stone-600'
                }`}
              >
                Menús Rotativos (4 Semanas)
              </button>
              <button
                type="button"
                onClick={() => setConfigSubTab('catalog')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition cursor-pointer ${
                  configSubTab === 'catalog' ? 'bg-white text-[#5C1125] shadow-xs' : 'text-stone-600'
                }`}
              >
                Catálogo de Productos y Precios ({pantryCatalog.length})
              </button>
            </div>

            {!confirmRestoreDefaults ? (
              <button
                type="button"
                onClick={() => setConfirmRestoreDefaults(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-stone-700 hover:text-[#5C1125] text-xs font-semibold cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#C3A25D]" />
                <span>Restaurar Plantilla Base (Excel 4 Semanas)</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 bg-[#fbf2f4] border border-[#ebccd4] px-3 py-1.5 rounded-lg text-xs">
                <span className="font-semibold text-[#5C1125]">¿Restaurar menús y catálogo originales?</span>
                <button
                  type="button"
                  onClick={async () => {
                    setConfirmRestoreDefaults(false);
                    const res = await restoreDefaultPantryData();
                    setMenuDraft(null);
                    if (res.missingTable) setShowSqlBanner(true);
                    showToast(
                      'success',
                      res.cloudSynced
                        ? 'Plantilla base de 4 semanas y catálogo restaurados y subidos a Supabase.'
                        : 'Plantilla base restaurada localmente.'
                    );
                  }}
                  className="px-2.5 py-1 rounded bg-[#5C1125] text-white font-bold cursor-pointer"
                >
                  Confirmar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmRestoreDefaults(false)}
                  className="px-2 py-1 rounded bg-white border border-stone-300 text-stone-700 font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>

          {configSubTab === 'menus' && activeEditMenu && (
            <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-200">
                <div className="flex flex-wrap items-center gap-2">
                  {pantryWeekMenus.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setEditingMenuId(m.id);
                        setMenuDraft(null);
                      }}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition cursor-pointer ${
                        activeEditMenu.id === m.id
                          ? 'bg-[#5C1125] text-white border-[#5C1125]'
                          : 'bg-[#FAF8F5] text-stone-700 border-stone-200'
                      }`}
                    >
                      {m.title}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSaveMenuDraft}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#535B28] hover:bg-[#3f461e] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  <Save className="w-4 h-4 text-[#C3A25D]" />
                  <span>Guardar Cambios de {activeEditMenu.title}</span>
                </button>
              </div>

              {/* Base Worker Calibration */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-stone-700 block mb-1">
                    Base del Recetario (Comida y Cena)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={activeEditMenu.baseMealsWorkers}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        baseMealsWorkers: Math.max(1, parseInt(e.target.value || '14', 10) || 14),
                      }))
                    }
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-700 block mb-1">
                    Base de Refrigerios (Piezas)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={activeEditMenu.baseSnackWorkers}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        baseSnackWorkers: Math.max(1, parseInt(e.target.value || '13', 10) || 13),
                      }))
                    }
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-700 block mb-1">Notas de la Semana</label>
                  <input
                    type="text"
                    value={activeEditMenu.notes || ''}
                    onChange={(e) =>
                      updateDraft((prev) => ({ ...prev, notes: e.target.value }))
                    }
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              {/* Day-by-Day Menu Editor */}
              <div className="divide-y divide-stone-200 border border-stone-200 rounded-xl overflow-hidden">
                {activeEditMenu.days.map((day, dayIdx) => (
                  <div key={day.dayKey} className="p-4 space-y-3 bg-white">
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <span className="text-xs font-extrabold text-[#5C1125] block mb-1">
                          {day.dayLabel} — Plato Fuerte
                        </span>
                        <input
                          type="text"
                          value={day.mainDish}
                          onChange={(e) =>
                            updateDraft((prev) => {
                              prev.days[dayIdx].mainDish = e.target.value;
                              return prev;
                            })
                          }
                          className="w-full px-2.5 py-1.5 border border-stone-300 rounded-lg text-xs font-bold"
                        />
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-stone-600 block mb-1">Entrada</span>
                        <input
                          type="text"
                          value={day.starter}
                          onChange={(e) =>
                            updateDraft((prev) => {
                              prev.days[dayIdx].starter = e.target.value;
                              return prev;
                            })
                          }
                          className="w-full px-2.5 py-1.5 border border-stone-300 rounded-lg text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <span className="text-xs font-semibold text-stone-600 block mb-1">
                          Refrigerio del Día
                        </span>
                        <input
                          type="text"
                          value={day.snackTitle}
                          onChange={(e) =>
                            updateDraft((prev) => {
                              prev.days[dayIdx].snackTitle = e.target.value;
                              return prev;
                            })
                          }
                          className="w-full px-2.5 py-1.5 border border-stone-300 rounded-lg text-xs"
                        />
                      </div>
                    </div>

                    {/* Ingredients Editor for Main + Starter */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-stone-500">
                          Ingredientes Plato Fuerte ({day.mainIngredients.length}) — para {activeEditMenu.baseMealsWorkers} personas
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const firstCat = pantryCatalog[0];
                            updateDraft((prev) => {
                              prev.days[dayIdx].mainIngredients.push({
                                id: `${day.dayKey}-${Date.now()}`,
                                catalogId: firstCat?.id,
                                name: firstCat?.name || 'Nuevo ingrediente',
                                category: firstCat?.category || 'verdura',
                                quantity: 1,
                                unit: firstCat?.unit || 'kg',
                                scaleBasis: 'meals',
                                roundingMode: firstCat?.roundingMode || 'quarter',
                              });
                              return prev;
                            });
                          }}
                          className="text-[11px] font-bold text-[#5C1125] hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          Agregar ingrediente
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {day.mainIngredients.map((ing, ingIdx) => (
                          <div
                            key={ing.id}
                            className="flex items-center gap-2 bg-[#FAF8F5] px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs"
                          >
                            <select
                              value={ing.catalogId || ''}
                              onChange={(e) => {
                                const chosen = pantryCatalog.find((p) => p.id === e.target.value);
                                if (!chosen) return;
                                updateDraft((prev) => {
                                  prev.days[dayIdx].mainIngredients[ingIdx] = {
                                    ...prev.days[dayIdx].mainIngredients[ingIdx],
                                    catalogId: chosen.id,
                                    name: chosen.name,
                                    category: chosen.category,
                                    unit: chosen.unit,
                                    roundingMode: chosen.roundingMode,
                                  };
                                  return prev;
                                });
                              }}
                              className="flex-1 min-w-0 bg-white border border-stone-200 rounded px-2 py-1 text-xs font-semibold"
                            >
                              {!ing.catalogId && <option value="">{ing.name}</option>}
                              {pantryCatalog.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.name} ({p.unit})
                                </option>
                              ))}
                            </select>
                            <input
                              type="number"
                              min={0}
                              step="0.25"
                              value={ing.quantity}
                              onChange={(e) => {
                                const val = parseFloat(e.target.value);
                                updateDraft((prev) => {
                                  prev.days[dayIdx].mainIngredients[ingIdx].quantity =
                                    Number.isFinite(val) && val >= 0 ? val : 0;
                                  return prev;
                                });
                              }}
                              className="w-16 text-right px-2 py-1 border border-stone-200 rounded bg-white font-bold tabular-nums"
                            />
                            <span className="text-[11px] text-stone-500 w-10 truncate">
                              {ing.unit}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft((prev) => {
                                  prev.days[dayIdx].mainIngredients.splice(ingIdx, 1);
                                  return prev;
                                })
                              }
                              className="p-1 text-stone-400 hover:text-rose-600 cursor-pointer"
                              aria-label="Eliminar ingrediente"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Weekly Basics & Cleaning Editor */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="border border-stone-200 rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold text-[#5C1125]">
                      Básicos Semanales (Frijol, Tortilla, Aceite, Cebolla...)
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        const firstCat = pantryCatalog[0];
                        updateDraft((prev) => {
                          prev.weeklyBasics.push({
                            id: `bas-${Date.now()}`,
                            catalogId: firstCat?.id,
                            name: firstCat?.name || 'Nuevo básico',
                            category: firstCat?.category || 'tienda',
                            quantity: 1,
                            unit: firstCat?.unit || 'kg',
                            scaleBasis: 'meals',
                            roundingMode: firstCat?.roundingMode || 'quarter',
                          });
                          return prev;
                        });
                      }}
                      className="text-[11px] font-bold text-[#5C1125] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      Agregar
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {activeEditMenu.weeklyBasics.map((b, idx) => (
                      <div key={b.id} className="flex items-center gap-2 text-xs">
                        <span className="flex-1 font-semibold text-stone-800 truncate">{b.name}</span>
                        <input
                          type="number"
                          min={0}
                          step="0.25"
                          value={b.quantity}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            updateDraft((prev) => {
                              prev.weeklyBasics[idx].quantity = Number.isFinite(val) && val >= 0 ? val : 0;
                              return prev;
                            });
                          }}
                          className="w-18 text-right px-2 py-1 border border-stone-200 rounded font-bold tabular-nums"
                        />
                        <span className="text-[11px] text-stone-500 w-10">{b.unit}</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((prev) => {
                              prev.weeklyBasics.splice(idx, 1);
                              return prev;
                            })
                          }
                          className="p-1 text-stone-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border border-stone-200 rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold text-[#535B28]">
                      Aseo Semanal (Cantidades fijas por semana)
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        const cl = pantryCatalog.find((p) => p.category === 'aseo') || pantryCatalog[0];
                        updateDraft((prev) => {
                          prev.weeklyCleaning.push({
                            id: `aseo-${Date.now()}`,
                            catalogId: cl?.id,
                            name: cl?.name || 'Artículo de aseo',
                            category: 'aseo',
                            quantity: 1,
                            unit: cl?.unit || 'pza',
                            scaleBasis: 'fixed',
                            roundingMode: 'integer',
                          });
                          return prev;
                        });
                      }}
                      className="text-[11px] font-bold text-[#535B28] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      Agregar
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {activeEditMenu.weeklyCleaning.map((cl, idx) => (
                      <div key={cl.id} className="flex items-center gap-2 text-xs">
                        <span className="flex-1 font-semibold text-stone-800 truncate">{cl.name}</span>
                        <input
                          type="number"
                          min={0}
                          step="0.25"
                          value={cl.quantity}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            updateDraft((prev) => {
                              prev.weeklyCleaning[idx].quantity = Number.isFinite(val) && val >= 0 ? val : 0;
                              return prev;
                            });
                          }}
                          className="w-18 text-right px-2 py-1 border border-stone-200 rounded font-bold tabular-nums"
                        />
                        <span className="text-[11px] text-stone-500 w-10">{cl.unit}</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((prev) => {
                              prev.weeklyCleaning.splice(idx, 1);
                              return prev;
                            })
                          }
                          className="p-1 text-stone-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {configSubTab === 'catalog' && (
            <div className="space-y-5">
              {/* Add / Edit Product Form */}
              <form
                onSubmit={handleSaveProduct}
                className="bg-white rounded-xl border border-stone-200 p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-[#000000]">
                    {editingProductId ? 'Editar Producto de Despensa' : 'Agregar Nuevo Producto al Catálogo'}
                  </h3>
                  {editingProductId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProductId(null);
                        setProductForm({
                          name: '',
                          category: 'verdura',
                          unit: 'kg',
                          unitPrice: '0',
                          roundingMode: 'quarter',
                          notes: '',
                        });
                      }}
                      className="text-xs font-semibold text-stone-500 hover:text-[#5C1125] cursor-pointer"
                    >
                      Cancelar edición
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <div className="lg:col-span-2">
                    <label className="text-xs font-bold text-stone-700 block mb-1">Producto</label>
                    <input
                      type="text"
                      required
                      value={productForm.name}
                      onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                      placeholder="Ej. Jitomate, Bistec de cerdo..."
                      className="w-full px-3 py-2 border border-stone-300 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-stone-700 block mb-1">Departamento</label>
                    <select
                      value={productForm.category}
                      onChange={(e) =>
                        setProductForm({ ...productForm, category: e.target.value as PantryCategory })
                      }
                      className="w-full px-3 py-2 border border-stone-300 rounded-lg text-xs bg-white"
                    >
                      {CATEGORY_ORDER.map((c) => (
                        <option key={c} value={c}>
                          {PANTRY_CATEGORY_META[c].label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-stone-700 block mb-1">Unidad</label>
                    <select
                      value={productForm.unit}
                      onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })}
                      className="w-full px-3 py-2 border border-stone-300 rounded-lg text-xs bg-white"
                    >
                      {UNIT_OPTIONS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-stone-700 block mb-1">Precio Ref. ($)</label>
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      value={productForm.unitPrice}
                      onChange={(e) => setProductForm({ ...productForm, unitPrice: e.target.value })}
                      className="w-full px-3 py-2 border border-stone-300 rounded-lg text-xs font-bold tabular-nums"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <label className="text-xs font-semibold text-stone-600">Redondeo:</label>
                    <select
                      value={productForm.roundingMode}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          roundingMode: e.target.value as PantryRoundingMode,
                        })
                      }
                      className="px-2.5 py-1.5 border border-stone-300 rounded-lg text-xs bg-white"
                    >
                      <option value="quarter">Cuartos (0.25 kg / L)</option>
                      <option value="integer">Enteros (piezas / bolsas)</option>
                      <option value="tenth">Décimas (0.1)</option>
                      <option value="exact">Exacto (2 decimales)</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#5C1125] hover:bg-[#430c1b] text-white text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-[#C3A25D]" />
                    <span>{editingProductId ? 'Guardar Producto' : 'Agregar al Catálogo'}</span>
                  </button>
                </div>
              </form>

              {/* Catalog Table */}
              <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
                <div className="p-4 border-b border-stone-200 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-bold text-stone-600">
                    {filteredCatalog.length} productos en catálogo
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={catalogSearch}
                      onChange={(e) => setCatalogSearch(e.target.value)}
                      placeholder="Filtrar producto..."
                      className="px-3 py-1.5 border border-stone-300 rounded-lg text-xs w-44"
                    />
                    <select
                      value={catalogCatFilter}
                      onChange={(e) => setCatalogCatFilter(e.target.value)}
                      className="px-3 py-1.5 border border-stone-300 rounded-lg text-xs bg-white"
                    >
                      <option value="all">Todos los departamentos</option>
                      {CATEGORY_ORDER.map((c) => (
                        <option key={c} value={c}>
                          {PANTRY_CATEGORY_META[c].label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#FAF8F5] border-b border-stone-200 text-[11px] font-bold text-stone-500">
                        <th className="py-2.5 pl-4 pr-2">Producto</th>
                        <th className="py-2.5 px-2">Departamento</th>
                        <th className="py-2.5 px-2">Unidad</th>
                        <th className="py-2.5 px-2 text-right">Precio Ref.</th>
                        <th className="py-2.5 pl-2 pr-4 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {filteredCatalog.map((prod) => (
                        <tr key={prod.id} className="hover:bg-[#FAF8F5]/70">
                          <td className="py-2 pl-4 pr-2 font-bold text-[#000000]">
                            {prod.name}
                            {prod.notes && (
                              <span className="block text-[11px] font-normal text-stone-400">
                                {prod.notes}
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-2 text-stone-600">
                            {PANTRY_CATEGORY_META[prod.category]?.shortLabel}
                          </td>
                          <td className="py-2 px-2 text-stone-600">{prod.unit}</td>
                          <td className="py-2 px-2 text-right font-bold tabular-nums">
                            {fmtMoney(prod.unitPrice)}
                          </td>
                          <td className="py-2 pl-2 pr-4 text-right whitespace-nowrap">
                            {confirmDeleteProdId === prod.id ? (
                              <span className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await deletePantryProduct(prod.id);
                                    setConfirmDeleteProdId(null);
                                    showToast('success', `Producto "${prod.name}" eliminado.`);
                                  }}
                                  className="px-2 py-0.5 rounded bg-rose-700 text-white font-bold cursor-pointer"
                                >
                                  Borrar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteProdId(null)}
                                  className="px-2 py-0.5 rounded border border-stone-300 text-stone-600 cursor-pointer"
                                >
                                  No
                                </button>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingProductId(prod.id);
                                    setProductForm({
                                      name: prod.name,
                                      category: prod.category,
                                      unit: prod.unit,
                                      unitPrice: String(prod.unitPrice),
                                      roundingMode: prod.roundingMode,
                                      notes: prod.notes || '',
                                    });
                                  }}
                                  className="p-1.5 rounded hover:bg-stone-100 text-stone-600 hover:text-[#5C1125] cursor-pointer"
                                  title="Editar"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteProdId(prod.id)}
                                  className="p-1.5 rounded hover:bg-rose-50 text-stone-400 hover:text-rose-700 cursor-pointer"
                                  title="Eliminar"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: HISTORIAL Y PRESUPUESTO ==================== */}
      {activeTab === 'history' && (
        <div className="space-y-6">
          {/* Monthly Budget Filter & KPIs */}
          <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-[#000000]">
                  Seguimiento Mensual de Despensa vs. Presupuesto
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Referencia configurada en Control de Costos: {fmtMoney(monthlyPantryBudget)} / mes.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-stone-600">Mes:</label>
                <input
                  type="month"
                  value={historyMonth}
                  onChange={(e) => setHistoryMonth(e.target.value)}
                  className="px-3 py-1.5 border border-stone-300 rounded-lg text-xs font-bold tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-[#FAF8F5] border border-stone-200">
                <p className="text-xs font-semibold text-stone-500">Gastado en {historyMonth}</p>
                <p className="text-2xl font-black text-[#5C1125] tabular-nums mt-1">
                  {fmtMoney(monthlyHistoryStats.totalSpent)}
                </p>
                <p className="text-xs text-stone-500 mt-1 tabular-nums">
                  {monthlyHistoryStats.inMonth.length} compras registradas
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF8F5] border border-stone-200">
                <p className="text-xs font-semibold text-stone-500">Presupuesto Mensual</p>
                <p className="text-2xl font-black text-[#000000] tabular-nums mt-1">
                  {fmtMoney(monthlyPantryBudget)}
                </p>
                <p
                  className={`text-xs font-bold mt-1 tabular-nums ${
                    monthlyHistoryStats.remaining >= 0 ? 'text-[#535B28]' : 'text-rose-700'
                  }`}
                >
                  {monthlyHistoryStats.remaining >= 0
                    ? `Disponible: ${fmtMoney(monthlyHistoryStats.remaining)}`
                    : `Excedido: ${fmtMoney(Math.abs(monthlyHistoryStats.remaining))}`}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF8F5] border border-stone-200">
                <p className="text-xs font-semibold text-stone-500">Promedio Semanal Real</p>
                <p className="text-2xl font-black text-[#000000] tabular-nums mt-1">
                  {fmtMoney(monthlyHistoryStats.avgWeekly)}
                </p>
                <p className="text-xs text-stone-500 mt-1 tabular-nums">
                  Meta semanal: {fmtMoney(weeklyBudgetTarget)}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF8F5] border border-stone-200">
                <p className="text-xs font-semibold text-stone-500">Costo Prom. / Trabajador</p>
                <p className="text-2xl font-black text-[#535B28] tabular-nums mt-1">
                  {fmtMoney(monthlyHistoryStats.avgPerWorkerWeek)}
                </p>
                <p className="text-xs text-stone-500 mt-1">Por semana en el mes</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-stone-600">Avance del Presupuesto Mensual de Despensa</span>
                <span
                  className={`tabular-nums ${
                    monthlyHistoryStats.budgetPct > 100 ? 'text-rose-700' : 'text-[#535B28]'
                  }`}
                >
                  {monthlyHistoryStats.budgetPct.toFixed(1)}%
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-stone-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    monthlyHistoryStats.budgetPct > 100
                      ? 'bg-rose-600'
                      : monthlyHistoryStats.budgetPct > 85
                      ? 'bg-[#C3A25D]'
                      : 'bg-[#535B28]'
                  }`}
                  style={{ width: `${Math.min(100, monthlyHistoryStats.budgetPct)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Purchases History Table */}
          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#000000]">
                Historial Completo de Compras Semanales ({pantryWeeklyPurchases.length})
              </h3>
            </div>

            {pantryWeeklyPurchases.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <p className="text-sm font-bold text-stone-700">
                  Aún no hay compras semanales guardadas.
                </p>
                <p className="text-xs text-stone-500">
                  Usa la pestaña Planeador Semanal para calcular tu despensa según el número de trabajadores y guardarla aquí.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('planner')}
                  className="mt-2 px-4 py-2 rounded-lg bg-[#5C1125] text-white text-xs font-bold cursor-pointer"
                >
                  Ir al Planeador Semanal
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#FAF8F5] border-b border-stone-200 text-[11px] font-bold text-stone-500">
                      <th className="py-2.5 pl-4 pr-2">Fecha</th>
                      <th className="py-2.5 px-2">Menú y Semana</th>
                      <th className="py-2.5 px-2 text-right">Personal</th>
                      <th className="py-2.5 px-2">Estado / Vínculo</th>
                      <th className="py-2.5 px-2 text-right">Total Pagado</th>
                      <th className="py-2.5 pl-2 pr-4 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {pantryWeeklyPurchases.map((p) => (
                      <tr key={p.id} className="hover:bg-[#FAF8F5]/70">
                        <td className="py-2.5 pl-4 pr-2 font-bold tabular-nums whitespace-nowrap">
                          {p.purchaseDate}
                        </td>
                        <td className="py-2.5 px-2">
                          <p className="font-bold text-[#000000]">{p.menuWeekTitle}</p>
                          <p className="text-[11px] text-stone-500 tabular-nums">
                            {p.weekStartDate} a {p.weekEndDate} · {p.items.filter((i) => i.qtyToBuy > 0).length} artículos
                          </p>
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums whitespace-nowrap">
                          <span className="font-bold">{p.workersMealsCount}</span> comida ·{' '}
                          <span>{p.workersSnackCount}</span> ref.
                        </td>
                        <td className="py-2.5 px-2 text-stone-600">
                          <span className={p.status === 'comprada' ? 'font-bold text-[#535B28]' : 'font-semibold text-amber-700'}>
                            {p.status === 'comprada' ? 'Comprada' : 'Planeada'}
                          </span>
                          {p.linkedSupplyPurchaseId && (
                            <span className="block text-[11px] text-stone-400">
                              Sincronizada en Costos
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-right font-black text-[#5C1125] tabular-nums whitespace-nowrap">
                          {fmtMoney(p.actualTotal || p.estimatedTotal)}
                        </td>
                        <td className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">
                          {confirmDeletePurchaseId === p.id ? (
                            <span className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={async () => {
                                  await deletePantryWeeklyPurchase(p.id);
                                  setConfirmDeletePurchaseId(null);
                                  showToast('success', 'Compra semanal eliminada de Despensa y Control de Costos.');
                                }}
                                className="px-2 py-1 rounded bg-rose-700 text-white font-bold cursor-pointer"
                              >
                                Eliminar
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeletePurchaseId(null)}
                                className="px-2 py-1 rounded border border-stone-300 text-stone-600 cursor-pointer"
                              >
                                Cancelar
                              </button>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleLoadPurchaseIntoPlanner(p)}
                                className="px-2 py-1 rounded border border-stone-200 hover:border-[#5C1125] text-stone-700 hover:text-[#5C1125] font-semibold cursor-pointer"
                              >
                                Abrir
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  exportPurchasePdf({
                                    title: p.menuWeekTitle,
                                    weekRange: `${p.weekStartDate} a ${p.weekEndDate}`,
                                    mealsCount: p.workersMealsCount,
                                    snacksCount: p.workersSnackCount,
                                    lines: p.items,
                                    totalAmount: p.actualTotal || p.estimatedTotal,
                                    menu: pantryWeekMenus.find((m) => m.id === p.menuWeekId),
                                  })
                                }
                                className="p-1.5 rounded hover:bg-stone-100 text-stone-600 hover:text-[#5C1125] cursor-pointer"
                                title="Descargar PDF"
                              >
                                <FileText className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeletePurchaseId(p.id)}
                                className="p-1.5 rounded hover:bg-rose-50 text-stone-400 hover:text-rose-700 cursor-pointer"
                                title="Eliminar"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
