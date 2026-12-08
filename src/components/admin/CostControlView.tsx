import React, { useMemo, useState } from 'react';
import {
  Calculator,
  Flower2,
  Package,
  Truck,
  TrendingUp,
  TrendingDown,
  FileSpreadsheet,
  FileText,
  Wallet,
  Sprout,
  Receipt,
  Calendar,
  Target,
  Edit3,
  Save,
  X,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Plus,
  Trash2,
} from 'lucide-react';
import { useGreenhouse } from '../../context/GreenhouseContext';
import { AromaFlowersLogo } from '../common/AromaFlowersLogo';
import { MonthlyBudgetCategoryItem, MonthlyBudgetConfig } from '../../types/greenhouse';
import { PANTRY_AND_BUDGET_SQL } from './PantryPlannerView';
import {
  CostAnalysisExportData,
  exportCostAnalysisExcel,
  exportCostAnalysisPdf,
} from '../../utils/exportReports';

const parseIntPos = (raw: string): number => {
  const cleaned = raw.replace(/[^0-9]/g, '');
  if (!cleaned) return 0;
  const parsed = parseInt(cleaned, 10);
  return Number.isFinite(parsed) ? parsed : 0;
};

const round2 = (n: number) => Math.round((Number(n) || 0) * 100) / 100;

const fmtMoney = (n: number, decimals = 2) =>
  `$${Number(n || 0).toLocaleString('es-MX', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;

const BASE_BUDGET_KEYS = new Set([
  'mano_obra',
  'insumos_agricolas',
  'materiales_empaque',
  'gastos_directos_despensa',
  'gastos_indirectos',
  'herramienta',
]);

const slugifyPartidaKey = (raw: string): string => {
  const base = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 36);
  return `partida_${base || 'custom'}_${Date.now().toString(36).slice(-4)}`;
};

export const CostControlView: React.FC = () => {
  const {
    dailyProductions,
    payrollWeeks,
    supplyPurchases,
    greenhouseApplications,
    supplierPayments,
    truckLoads,
    remissionNotes,
    dailySales,
    pantryWeeklyPurchases,
    monthlyBudgetConfig,
    saveMonthlyBudgetConfig,
  } = useGreenhouse();

  const [useAllHistory, setUseAllHistory] = useState<boolean>(true);
  const today = new Date().toISOString().slice(0, 10);
  const firstDayOfMonth = `${today.slice(0, 7)}-01`;
  const [dateFrom, setDateFrom] = useState<string>(firstDayOfMonth);
  const [dateTo, setDateTo] = useState<string>(today);
  const [stemsPerPackageStr, setStemsPerPackageStr] = useState<string>('24');

  // Monthly Budget vs Actual state
  const [budgetMonth, setBudgetMonth] = useState<string>(today.slice(0, 7));
  const [isEditingBudget, setIsEditingBudget] = useState<boolean>(false);
  const [budgetDraft, setBudgetDraft] = useState<MonthlyBudgetConfig>(monthlyBudgetConfig);
  const [savingBudget, setSavingBudget] = useState<boolean>(false);
  const [budgetNotice, setBudgetNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showBudgetSqlBanner, setShowBudgetSqlBanner] = useState<boolean>(false);
  const [copiedBudgetSql, setCopiedBudgetSql] = useState<boolean>(false);

  // Add new custom expense partida state
  const [showAddPartidaForm, setShowAddPartidaForm] = useState<boolean>(false);
  const [newPartidaLabel, setNewPartidaLabel] = useState<string>('');
  const [newPartidaDesc, setNewPartidaDesc] = useState<string>('');
  const [newPartidaIsAnnual, setNewPartidaIsAnnual] = useState<boolean>(false);
  const [newPartidaAmount, setNewPartidaAmount] = useState<string>('');
  const [newPartidaExtra, setNewPartidaExtra] = useState<string>('');
  const [confirmRemoveKey, setConfirmRemoveKey] = useState<string | null>(null);

  const stemsPerPackage = Math.max(1, parseIntPos(stemsPerPackageStr) || 24);

  const inRange = (isoDate?: string) => {
    if (useAllHistory) return true;
    if (!isoDate) return false;
    const d = isoDate.slice(0, 10);
    return d >= dateFrom && d <= dateTo;
  };

  const analysis = useMemo(() => {
    const filteredProd = dailyProductions.filter((p) => inRange(p.productionDate));
    const filteredPayroll = payrollWeeks.filter((w) => inRange(w.endDate || w.startDate));
    const filteredPurchases = supplyPurchases.filter((p) => inRange(p.purchaseDate));
    const filteredApps = greenhouseApplications.filter((a) => inRange(a.applicationDate));
    const filteredSuppliers = supplierPayments.filter((s) => inRange(s.paymentDate));
    const filteredLoads = truckLoads.filter((l) => inRange(l.loadDate));
    const filteredNotes = remissionNotes.filter((n) => inRange(n.noteDate));
    const filteredLegacySales = dailySales.filter((s) => inRange(s.saleDate));

    const totalPackagesProduced = filteredProd.reduce((acc, p) => acc + Number(p.grandTotal || 0), 0);
    const totalStemsProduced = totalPackagesProduced * stemsPerPackage;

    const packagesSoldRemissions = filteredNotes.reduce((acc, n) => acc + Number(n.totalPackages || 0), 0);
    const packagesDispatchedLoads = filteredLoads.reduce((acc, l) => acc + Number(l.totalPackages || 0), 0);
    const packagesLegacySales = filteredLegacySales.reduce((acc, s) => acc + Number(s.totalPackages || 0), 0);

    // Avoid double-counting: use Remission Notes when present, fallback to legacy daily sales or dispatched loads
    const totalPackagesSold =
      packagesSoldRemissions > 0
        ? packagesSoldRemissions + packagesLegacySales
        : packagesLegacySales > 0
        ? packagesLegacySales
        : packagesDispatchedLoads;

    const payrollCost = round2(
      filteredPayroll.reduce((acc, w) => acc + Number(w.grandTotalPay || 0), 0)
    );

    const purchasesCost = round2(
      filteredPurchases.reduce((acc, p) => acc + Number(p.totalCost || 0), 0)
    );
    const appsCost = round2(
      filteredApps.reduce((acc, a) => acc + Number(a.totalCost || 0), 0)
    );
    // Use actual supply purchases when recorded; if zero purchases in range, fall back to applied supplies cost
    const suppliesAndAppsCost = purchasesCost > 0 ? purchasesCost : appsCost;
    const suppliesCostSource =
      purchasesCost > 0 ? 'Compras de Insumos Registradas' : 'Aplicaciones en Invernadero';

    const supplierOpsCost = round2(
      filteredSuppliers.reduce((acc, s) => acc + Number(s.paidAmount || s.amount || 0), 0)
    );

    const productionTotalCost = round2(payrollCost + suppliesAndAppsCost + supplierOpsCost);

    const logisticsTripCost = round2(
      filteredLoads.reduce((acc, l) => acc + Number(l.totalExpenses || 0), 0)
    );

    const totalCombinedCost = round2(productionTotalCost + logisticsTripCost);

    const revenueRemissions = round2(
      filteredNotes.reduce((acc, n) => acc + Number(n.totalAmount || 0), 0)
    );
    const revenueLegacy = round2(
      filteredLegacySales.reduce((acc, s) => acc + Number(s.totalAmount || 0), 0)
    );
    const totalRevenue = round2(revenueRemissions + revenueLegacy);

    const costPerPackageGreenhouse =
      totalPackagesProduced > 0 ? productionTotalCost / totalPackagesProduced : 0;
    const costPerStem = totalStemsProduced > 0 ? productionTotalCost / totalStemsProduced : 0;

    const deliveryBasePackages =
      packagesDispatchedLoads > 0
        ? packagesDispatchedLoads
        : totalPackagesSold > 0
        ? totalPackagesSold
        : totalPackagesProduced;
    const deliveryCostPerPackage =
      deliveryBasePackages > 0 ? logisticsTripCost / deliveryBasePackages : 0;

    const totalCostPerPackageDelivered = costPerPackageGreenhouse + deliveryCostPerPackage;
    const avgSalePricePerPackage = totalPackagesSold > 0 ? totalRevenue / totalPackagesSold : 0;

    const netProfit = round2(totalRevenue - totalCombinedCost);
    const profitMarginPct = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;
    const unitProfitPerPackage = avgSalePricePerPackage - totalCostPerPackageDelivered;

    const periodLabel = useAllHistory ? 'Todo el Historial Acumulado' : `${dateFrom} al ${dateTo}`;

    const exportData: CostAnalysisExportData = {
      periodLabel,
      stemsPerPackage,
      totalPackagesProduced,
      totalStemsProduced,
      totalPackagesSold,
      payrollCost,
      suppliesAndAppsCost,
      supplierOpsCost,
      productionTotalCost,
      logisticsTripCost,
      totalCombinedCost,
      totalRevenue,
      costPerStem,
      costPerPackageGreenhouse,
      deliveryCostPerPackage,
      totalCostPerPackageDelivered,
      avgSalePricePerPackage,
      netProfit,
      profitMarginPct,
    };

    return {
      ...exportData,
      suppliesCostSource,
      appsCost,
      purchasesCost,
      unitProfitPerPackage,
      counts: {
        productions: filteredProd.length,
        payrolls: filteredPayroll.length,
        purchases: filteredPurchases.length,
        apps: filteredApps.length,
        suppliers: filteredSuppliers.length,
        loads: filteredLoads.length,
        notes: filteredNotes.length,
      },
      exportData,
    };
  }, [
    dailyProductions,
    payrollWeeks,
    supplyPurchases,
    greenhouseApplications,
    supplierPayments,
    truckLoads,
    remissionNotes,
    dailySales,
    useAllHistory,
    dateFrom,
    dateTo,
    stemsPerPackage,
  ]);

  const costDistribution = [
    { label: 'Nómina y Mano de Obra', amount: analysis.payrollCost, color: 'bg-[#5C1125]' },
    { label: analysis.suppliesCostSource, amount: analysis.suppliesAndAppsCost, color: 'bg-[#535B28]' },
    { label: 'Proveedores y Gastos Operativos', amount: analysis.supplierOpsCost, color: 'bg-[#C3A25D]' },
    { label: 'Gastos de Viaje / Venta (Fletes, Casetas, Piso)', amount: analysis.logisticsTripCost, color: 'bg-[#000000]' },
  ];

  // Monthly Budget vs Actual Expense Analysis (6 Rubros from 3_Gastos.csv)
  const monthlyBudgetAnalysis = useMemo(() => {
    const inMonth = (iso?: string) => (iso || '').slice(0, 7) === budgetMonth;
    const cfg = isEditingBudget ? budgetDraft : monthlyBudgetConfig;

    const mPayroll = round2(
      payrollWeeks
        .filter((w) => inMonth(w.endDate || w.startDate))
        .reduce((acc, w) => acc + Number(w.grandTotalPay || 0), 0)
    );

    const mPurchasesInvernadero = round2(
      supplyPurchases
        .filter((p) => inMonth(p.purchaseDate) && p.area === 'invernadero')
        .reduce((acc, p) => acc + Number(p.totalCost || 0), 0)
    );
    const mSuppliersAgro = round2(
      supplierPayments
        .filter((s) => inMonth(s.paymentDate) && (s.category === 'agroquimicos' || s.category === 'fertilizantes'))
        .reduce((acc, s) => acc + Number(s.paidAmount || s.amount || 0), 0)
    );

    const mPurchasesEmpaque = round2(
      supplyPurchases
        .filter((p) => inMonth(p.purchaseDate) && p.area === 'empaque')
        .reduce((acc, p) => acc + Number(p.totalCost || 0), 0)
    );
    const mSuppliersEmpaque = round2(
      supplierPayments
        .filter((s) => inMonth(s.paymentDate) && s.category === 'empaques')
        .reduce((acc, s) => acc + Number(s.paidAmount || s.amount || 0), 0)
    );

    const mPurchasesDespensa = round2(
      supplyPurchases
        .filter((p) => inMonth(p.purchaseDate) && p.area === 'comida_trabajadores')
        .reduce((acc, p) => acc + Number(p.totalCost || 0), 0)
    );
    const mUnlinkedPantry = round2(
      pantryWeeklyPurchases
        .filter(
          (p) =>
            inMonth(p.purchaseDate) &&
            p.status === 'comprada' &&
            !p.linkedSupplyPurchaseId
        )
        .reduce((acc, p) => acc + Number(p.actualTotal || p.estimatedTotal || 0), 0)
    );

    const mSuppliersIndirect = round2(
      supplierPayments
        .filter(
          (s) =>
            inMonth(s.paymentDate) &&
            (s.category === 'servicios' ||
              s.category === 'fletes_transporte' ||
              s.category === 'renta' ||
              s.category === 'otros')
        )
        .reduce((acc, s) => acc + Number(s.paidAmount || s.amount || 0), 0)
    );
    const mTrips = round2(
      truckLoads
        .filter((l) => inMonth(l.loadDate))
        .reduce((acc, l) => acc + Number(l.totalExpenses || 0), 0)
    );
    const mPurchasesOtros = round2(
      supplyPurchases
        .filter((p) => inMonth(p.purchaseDate) && p.area === 'otros')
        .reduce((acc, p) => acc + Number(p.totalCost || 0), 0)
    );

    const mSuppliersMaint = round2(
      supplierPayments
        .filter((s) => inMonth(s.paymentDate) && s.category === 'mantenimiento')
        .reduce((acc, s) => acc + Number(s.paidAmount || s.amount || 0), 0)
    );

    const autoActualByKey: Record<string, number> = {
      mano_obra: mPayroll,
      insumos_agricolas: round2(mPurchasesInvernadero + mSuppliersAgro),
      materiales_empaque: round2(mPurchasesEmpaque + mSuppliersEmpaque),
      gastos_directos_despensa: round2(mPurchasesDespensa + mUnlinkedPantry),
      gastos_indirectos: round2(mSuppliersIndirect + mTrips + mPurchasesOtros),
      herramienta: mSuppliersMaint,
    };

    // Sumar automáticamente pagos a proveedores capturados bajo cualquier partida personalizada
    cfg.categories.forEach((cat) => {
      if (!BASE_BUDGET_KEYS.has(cat.key)) {
        const customSupSpent = round2(
          supplierPayments
            .filter((s) => inMonth(s.paymentDate) && s.category === cat.key)
            .reduce((acc, s) => acc + Number(s.paidAmount || s.amount || 0), 0)
        );
        autoActualByKey[cat.key] = customSupSpent;
      }
    });

    const rows = cfg.categories.map((cat) => {
      const autoActual = autoActualByKey[cat.key] || 0;
      const manualExtra = Number(cat.manualExtraSpent || 0);
      const totalActual = round2(autoActual + manualExtra);
      const budget = Number(cat.monthlyBudget || 0);
      const variance = round2(budget - totalActual);
      const pct = budget > 0 ? (totalActual / budget) * 100 : 0;
      return {
        ...cat,
        autoActual,
        manualExtra,
        totalActual,
        variance,
        pct,
      };
    });

    const totalBudget = round2(rows.reduce((acc, r) => acc + r.monthlyBudget, 0));
    const totalActual = round2(rows.reduce((acc, r) => acc + r.totalActual, 0));
    const totalVariance = round2(totalBudget - totalActual);
    const totalPct = totalBudget > 0 ? (totalActual / totalBudget) * 100 : 0;

    // Production benchmark in selected month
    const monthProd = dailyProductions.filter((p) => inMonth(p.productionDate));
    const monthPackages = monthProd.reduce((acc, p) => acc + Number(p.grandTotal || 0), 0);
    const monthStems = monthPackages * stemsPerPackage;
    const weeklyPackagesAvg = round2(monthPackages / 4);
    const weeklyStemsAvg = Math.round(monthStems / 4);
    const monthlyPackagesTarget = Number(cfg.weeklyPackagesTarget || 1306) * 4;
    const monthlyStemsTarget = Number(cfg.weeklyStemsTarget || 31344) * 4;
    const targetCostPerPackage =
      monthlyPackagesTarget > 0 ? totalBudget / monthlyPackagesTarget : 0;
    const targetCostPerStem = monthlyStemsTarget > 0 ? totalBudget / monthlyStemsTarget : 0;

    return {
      rows,
      totalBudget,
      totalActual,
      totalVariance,
      totalPct,
      monthPackages,
      monthStems,
      weeklyPackagesAvg,
      weeklyStemsAvg,
      weeklyPackagesTarget: Number(cfg.weeklyPackagesTarget || 1306),
      weeklyStemsTarget: Number(cfg.weeklyStemsTarget || 31344),
      monthlyPackagesTarget,
      monthlyStemsTarget,
      targetCostPerPackage,
      targetCostPerStem,
    };
  }, [
    budgetMonth,
    isEditingBudget,
    budgetDraft,
    monthlyBudgetConfig,
    payrollWeeks,
    supplyPurchases,
    supplierPayments,
    pantryWeeklyPurchases,
    truckLoads,
    dailyProductions,
    stemsPerPackage,
  ]);

  // ==================== COSTO POR TALLO POR RUBRO + PROMEDIO GENERAL HISTÓRICO ====================
  const stemCostAnalytics = useMemo(() => {
    const monthStemsReal = monthlyBudgetAnalysis.monthStems;
    const monthStemsTarget = monthlyBudgetAnalysis.monthlyStemsTarget;

    // 1. Aportación por cada rubro al costo de 1 tallo (Objetivo vs. Real del mes seleccionado)
    const categoryRows = monthlyBudgetAnalysis.rows.map((r) => {
      const targetCostPerStem = monthStemsTarget > 0 ? r.monthlyBudget / monthStemsTarget : 0;
      const realCostPerStem = monthStemsReal > 0 ? r.totalActual / monthStemsReal : 0;
      const sharePct =
        monthlyBudgetAnalysis.totalActual > 0
          ? (r.totalActual / monthlyBudgetAnalysis.totalActual) * 100
          : monthlyBudgetAnalysis.totalBudget > 0
          ? (r.monthlyBudget / monthlyBudgetAnalysis.totalBudget) * 100
          : 0;
      return {
        key: r.key,
        label: r.label,
        description: r.description,
        isAnnual: r.isAnnual,
        annualBudget: r.annualBudget,
        monthlyBudget: r.monthlyBudget,
        actualSpent: r.totalActual,
        targetCostPerStem,
        realCostPerStem,
        sharePct,
      };
    });

    const realMonthCostPerStem =
      monthStemsReal > 0 ? monthlyBudgetAnalysis.totalActual / monthStemsReal : 0;
    const realMonthCostPerPackage =
      monthlyBudgetAnalysis.monthPackages > 0
        ? monthlyBudgetAnalysis.totalActual / monthlyBudgetAnalysis.monthPackages
        : 0;

    // 2. Histórico mensual de costo por tallo y Promedio General Acumulado
    const monthsSet = new Set<string>();
    dailyProductions.forEach((p) => {
      if (p.productionDate) monthsSet.add(p.productionDate.slice(0, 7));
    });
    payrollWeeks.forEach((w) => {
      const d = w.endDate || w.startDate;
      if (d) monthsSet.add(d.slice(0, 7));
    });
    supplyPurchases.forEach((p) => {
      if (p.purchaseDate) monthsSet.add(p.purchaseDate.slice(0, 7));
    });
    supplierPayments.forEach((s) => {
      if (s.paymentDate) monthsSet.add(s.paymentDate.slice(0, 7));
    });
    pantryWeeklyPurchases.forEach((p) => {
      if (p.purchaseDate && p.status === 'comprada') monthsSet.add(p.purchaseDate.slice(0, 7));
    });
    truckLoads.forEach((l) => {
      if (l.loadDate) monthsSet.add(l.loadDate.slice(0, 7));
    });

    const sortedMonths = Array.from(monthsSet).filter(Boolean).sort((a, b) => b.localeCompare(a));

    const monthlyHistory = sortedMonths.map((mk) => {
      const match = (iso?: string) => (iso || '').slice(0, 7) === mk;
      const pkgs = dailyProductions
        .filter((p) => match(p.productionDate))
        .reduce((a, p) => a + Number(p.grandTotal || 0), 0);
      const stems = pkgs * stemsPerPackage;

      const pay = payrollWeeks
        .filter((w) => match(w.endDate || w.startDate))
        .reduce((a, w) => a + Number(w.grandTotalPay || 0), 0);
      const pur = supplyPurchases
        .filter((p) => match(p.purchaseDate))
        .reduce((a, p) => a + Number(p.totalCost || 0), 0);
      const app = greenhouseApplications
        .filter((g) => match(g.applicationDate))
        .reduce((a, g) => a + Number(g.totalCost || 0), 0);
      const unlinkedPan = pantryWeeklyPurchases
        .filter((p) => match(p.purchaseDate) && p.status === 'comprada' && !p.linkedSupplyPurchaseId)
        .reduce((a, p) => a + Number(p.actualTotal || p.estimatedTotal || 0), 0);
      const sup = supplierPayments
        .filter((s) => match(s.paymentDate))
        .reduce((a, s) => a + Number(s.paidAmount || s.amount || 0), 0);
      const trips = truckLoads
        .filter((l) => match(l.loadDate))
        .reduce((a, l) => a + Number(l.totalExpenses || 0), 0);

      const suppliesPart = pur > 0 ? pur : app;
      const productionCost = round2(pay + suppliesPart + unlinkedPan + sup);
      const totalCost = round2(productionCost + trips);

      const remRev = remissionNotes
        .filter((n) => match(n.noteDate))
        .reduce((a, n) => a + Number(n.totalAmount || 0), 0);
      const remPkgs = remissionNotes
        .filter((n) => match(n.noteDate))
        .reduce((a, n) => a + Number(n.totalPackages || 0), 0);
      const legRev = dailySales
        .filter((s) => match(s.saleDate))
        .reduce((a, s) => a + Number(s.totalAmount || 0), 0);
      const legPkgs = dailySales
        .filter((s) => match(s.saleDate))
        .reduce((a, s) => a + Number(s.totalPackages || 0), 0);

      const totalRev = round2(remRev + legRev);
      const soldPkgs = remPkgs + legPkgs;
      const soldStems = soldPkgs * stemsPerPackage;

      const costPerStem = stems > 0 ? productionCost / stems : 0;
      const costPerPackage = pkgs > 0 ? productionCost / pkgs : 0;
      const avgSalePricePerStem = soldStems > 0 ? totalRev / soldStems : 0;
      const marginPerStem = avgSalePricePerStem > 0 && costPerStem > 0 ? avgSalePricePerStem - costPerStem : 0;

      return {
        monthKey: mk,
        packages: pkgs,
        stems,
        productionCost,
        totalCost,
        costPerStem,
        costPerPackage,
        avgSalePricePerStem,
        marginPerStem,
      };
    });

    const totalHistPackages = monthlyHistory.reduce((a, m) => a + m.packages, 0);
    const totalHistStems = monthlyHistory.reduce((a, m) => a + m.stems, 0);
    const totalHistProdCost = round2(monthlyHistory.reduce((a, m) => a + m.productionCost, 0));
    const totalHistAllCost = round2(monthlyHistory.reduce((a, m) => a + m.totalCost, 0));

    // Promedio general ponderado (Total Costos Históricos ÷ Total Tallos Históricos)
    const generalAvgCostPerStem = totalHistStems > 0 ? totalHistProdCost / totalHistStems : 0;
    const generalAvgDeliveredCostPerStem = totalHistStems > 0 ? totalHistAllCost / totalHistStems : 0;
    const generalAvgCostPerPackage =
      totalHistPackages > 0 ? totalHistProdCost / totalHistPackages : 0;

    const monthsWithProd = monthlyHistory.filter((m) => m.stems > 0);
    const simpleMonthlyAvgCostPerStem =
      monthsWithProd.length > 0
        ? monthsWithProd.reduce((a, m) => a + m.costPerStem, 0) / monthsWithProd.length
        : 0;

    return {
      categoryRows,
      realMonthCostPerStem,
      realMonthCostPerPackage,
      monthlyHistory,
      totalHistPackages,
      totalHistStems,
      totalHistProdCost,
      totalHistAllCost,
      generalAvgCostPerStem,
      generalAvgDeliveredCostPerStem,
      generalAvgCostPerPackage,
      simpleMonthlyAvgCostPerStem,
      activeMonthsCount: monthsWithProd.length,
    };
  }, [
    monthlyBudgetAnalysis,
    dailyProductions,
    payrollWeeks,
    supplyPurchases,
    greenhouseApplications,
    pantryWeeklyPurchases,
    supplierPayments,
    truckLoads,
    remissionNotes,
    dailySales,
    stemsPerPackage,
  ]);

  const enrichedExportData: CostAnalysisExportData = useMemo(
    () => ({
      ...analysis.exportData,
      generalAvgCostPerStem: stemCostAnalytics.generalAvgCostPerStem,
      targetCostPerStem: monthlyBudgetAnalysis.targetCostPerStem,
      budgetMonthLabel: budgetMonth,
      stemCategoryRows: stemCostAnalytics.categoryRows,
      monthlyStemHistory: stemCostAnalytics.monthlyHistory,
    }),
    [analysis.exportData, stemCostAnalytics, monthlyBudgetAnalysis.targetCostPerStem, budgetMonth]
  );

  const handleStartEditBudget = () => {
    setBudgetDraft(JSON.parse(JSON.stringify(monthlyBudgetConfig)));
    setIsEditingBudget(true);
  };

  const handleSaveBudget = async () => {
    setSavingBudget(true);
    const res = await saveMonthlyBudgetConfig(budgetDraft);
    setSavingBudget(false);
    if (res.missingTable) {
      setShowBudgetSqlBanner(true);
      setBudgetNotice({
        type: 'error',
        text: 'Guardado localmente. Falta ejecutar el SQL de Presupuesto en Supabase para respaldar en la nube.',
      });
      setIsEditingBudget(false);
      return;
    }
    setIsEditingBudget(false);
    setBudgetNotice({
      type: 'success',
      text: res.cloudSynced
        ? 'Presupuesto mensual guardado y sincronizado en Supabase.'
        : 'Presupuesto mensual guardado localmente.',
    });
    setTimeout(() => setBudgetNotice(null), 5000);
  };

  const handleCreateCustomPartida = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLabel = newPartidaLabel.trim();
    if (!cleanLabel) return;
    const rawAmount = Math.max(0, parseFloat(newPartidaAmount || '0') || 0);
    const rawExtra = Math.max(0, parseFloat(newPartidaExtra || '0') || 0);
    const monthlyBudget = newPartidaIsAnnual ? round2(rawAmount / 12) : round2(rawAmount);

    const newItem: MonthlyBudgetCategoryItem = {
      key: slugifyPartidaKey(cleanLabel),
      label: cleanLabel,
      description:
        newPartidaDesc.trim() ||
        (newPartidaIsAnnual
          ? `Partida personalizada anual (${fmtMoney(rawAmount)}/año ÷ 12 meses)`
          : 'Partida personalizada de gastos operativos'),
      monthlyBudget,
      isAnnual: newPartidaIsAnnual || undefined,
      annualBudget: newPartidaIsAnnual ? round2(rawAmount) : undefined,
      manualExtraSpent: rawExtra,
      isCustom: true,
    };

    const baseConfig = isEditingBudget ? budgetDraft : monthlyBudgetConfig;
    const nextConfig: MonthlyBudgetConfig = {
      ...baseConfig,
      categories: [...baseConfig.categories, newItem],
    };

    setBudgetDraft(nextConfig);
    setSavingBudget(true);
    const res = await saveMonthlyBudgetConfig(nextConfig);
    setSavingBudget(false);

    setNewPartidaLabel('');
    setNewPartidaDesc('');
    setNewPartidaIsAnnual(false);
    setNewPartidaAmount('');
    setNewPartidaExtra('');
    setShowAddPartidaForm(false);

    if (res.missingTable) {
      setShowBudgetSqlBanner(true);
    }
    setBudgetNotice({
      type: 'success',
      text: `Partida "${cleanLabel}" agregada correctamente. Ya aparece en Presupuesto, Costo por Tallo y Proveedores.`,
    });
    setTimeout(() => setBudgetNotice(null), 5000);
  };

  const handleDeleteCustomPartida = async (key: string) => {
    if (BASE_BUDGET_KEYS.has(key)) return;
    const baseConfig = isEditingBudget ? budgetDraft : monthlyBudgetConfig;
    const removed = baseConfig.categories.find((c) => c.key === key);
    const nextConfig: MonthlyBudgetConfig = {
      ...baseConfig,
      categories: baseConfig.categories.filter((c) => c.key !== key),
    };
    setBudgetDraft(nextConfig);
    setConfirmRemoveKey(null);
    if (!isEditingBudget) {
      setSavingBudget(true);
      await saveMonthlyBudgetConfig(nextConfig);
      setSavingBudget(false);
      setBudgetNotice({
        type: 'success',
        text: `Partida "${removed?.label || key}" eliminada del presupuesto.`,
      });
      setTimeout(() => setBudgetNotice(null), 4000);
    }
  };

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
                  Inteligencia Financiera &bull; Aroma Flower
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#535B28] text-white">
                  Cruce Automático en Tiempo Real
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight mt-0.5">
                Control de Costos de Producción y Utilidad Real
              </h1>
              <p className="text-xs sm:text-sm text-[#d6be83] mt-0.5">
                Cruza nómina, insumos, proveedores y gastos de viaje contra producción y ventas para saber exactamente cuánto cuesta cada tallo y paquete.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => exportCostAnalysisExcel(enrichedExportData)}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#535B28] hover:bg-[#3b411c] text-white text-xs font-bold transition cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#C3A25D]" />
              <span>Exportar Excel</span>
            </button>
            <button
              type="button"
              onClick={() => exportCostAnalysisPdf(enrichedExportData)}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#C3A25D] hover:bg-[#d6be83] text-[#000000] text-xs font-bold transition cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>Exportar PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* Period & Stems-per-Package Controls */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-xs p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#5C1125]">
            <Calendar className="w-4 h-4" />
            <span>Periodo:</span>
          </div>
          <button
            type="button"
            onClick={() => setUseAllHistory(true)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
              useAllHistory
                ? 'bg-[#5C1125] text-white border-[#5C1125]'
                : 'bg-[#FAF8F5] text-stone-700 border-stone-300'
            }`}
          >
            Todo el Historial
          </button>
          <button
            type="button"
            onClick={() => setUseAllHistory(false)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
              !useAllHistory
                ? 'bg-[#5C1125] text-white border-[#5C1125]'
                : 'bg-[#FAF8F5] text-stone-700 border-stone-300'
            }`}
          >
            Rango de Fechas
          </button>

          {!useAllHistory && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="px-2.5 py-1.5 border border-stone-300 rounded-xl text-xs font-bold"
              />
              <span className="text-xs text-stone-500 font-bold">a</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="px-2.5 py-1.5 border border-stone-300 rounded-xl text-xs font-bold"
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5 bg-[#FAF8F5] px-3.5 py-2 rounded-xl border border-[#C3A25D]/40">
          <Flower2 className="w-4 h-4 text-[#5C1125]" />
          <label className="text-xs font-bold text-stone-700 whitespace-nowrap">
            Tallos por Paquete:
          </label>
          <input
            type="text"
            inputMode="numeric"
            value={stemsPerPackageStr}
            onChange={(e) => setStemsPerPackageStr(e.target.value.replace(/[^0-9]/g, ''))}
            className="no-spinner w-16 text-center px-2 py-1 border border-stone-300 rounded-lg text-xs font-black bg-white focus:ring-2 focus:ring-[#5C1125]"
          />
        </div>
      </div>

      {/* HERO UNIT ECONOMICS CARDS (The 4 core questions the client asked) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white border-2 border-[#5C1125]/25 shadow-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C1125]">
              Costo Real por 1 Tallo
            </span>
            <Flower2 className="w-5 h-5 text-[#5C1125]" />
          </div>
          <p className="text-3xl font-black text-[#000000] tabular-nums">
            {fmtMoney(analysis.costPerStem, 3)}
          </p>
          <p className="text-[11px] text-stone-500 tabular-nums">
            Sobre {analysis.totalStemsProduced.toLocaleString('es-MX')} tallos producidos ({stemsPerPackage}/paq.)
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white border-2 border-[#535B28]/30 shadow-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#535B28]">
              Costo Paquete en Invernadero
            </span>
            <Package className="w-5 h-5 text-[#535B28]" />
          </div>
          <p className="text-3xl font-black text-[#535B28] tabular-nums">
            {fmtMoney(analysis.costPerPackageGreenhouse)}
          </p>
          <p className="text-[11px] text-stone-500 tabular-nums">
            Sobre {analysis.totalPackagesProduced.toLocaleString('es-MX')} paquetes cortados
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white border-2 border-[#C3A25D]/50 shadow-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8a6d2b]">
              Costo Puesto en Punto de Venta
            </span>
            <Truck className="w-5 h-5 text-[#8a6d2b]" />
          </div>
          <p className="text-3xl font-black text-[#000000] tabular-nums">
            {fmtMoney(analysis.totalCostPerPackageDelivered)}
          </p>
          <p className="text-[11px] text-stone-500 tabular-nums">
            Invernadero ({fmtMoney(analysis.costPerPackageGreenhouse)}) + Traslado ({fmtMoney(analysis.deliveryCostPerPackage)})
          </p>
        </div>

        <div
          className={`p-5 rounded-2xl shadow-sm space-y-1 border ${
            analysis.netProfit >= 0
              ? 'bg-[#5C1125] text-white border-[#C3A25D]/50'
              : 'bg-rose-950 text-white border-rose-500/50'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#C3A25D]">
              Utilidad Neta Real
            </span>
            {analysis.netProfit >= 0 ? (
              <TrendingUp className="w-5 h-5 text-[#C3A25D]" />
            ) : (
              <TrendingDown className="w-5 h-5 text-rose-300" />
            )}
          </div>
          <p className="text-3xl font-black tabular-nums">{fmtMoney(analysis.netProfit)}</p>
          <p className="text-[11px] text-[#d6be83]">
            Margen Real: <strong className="text-white">{analysis.profitMarginPct.toFixed(1)}%</strong> &bull; Precio Prom.: {fmtMoney(analysis.avgSalePricePerPackage)}/paq.
          </p>
        </div>
      </div>

      {/* ==================== COSTO DE PRODUCCIÓN POR TALLO Y PROMEDIO GENERAL ==================== */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
        <div className="px-5 py-4 bg-[#FAF8F5] border-b border-stone-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Flower2 className="w-5 h-5 text-[#5C1125] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-[#000000]">
                Costo de Producción por Tallo y Promedio General
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Desglose exacto de cuánto cuesta producir 1 tallo de rosa (base {stemsPerPackage} tallos/paquete) por rubro y tendencia mensual histórica.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-bold text-stone-600">Mes de desglose:</span>
            <input
              type="month"
              value={budgetMonth}
              onChange={(e) => setBudgetMonth(e.target.value)}
              className="px-2.5 py-1.5 border border-stone-300 rounded-lg text-xs font-bold bg-white tabular-nums"
            />
          </div>
        </div>

        <div className="p-5 space-y-5">
          {/* 3 Executive Stem Cost KPIs */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div className="p-4 rounded-xl bg-[#FAF8F5] border border-stone-200">
              <p className="text-xs font-bold text-[#5C1125] uppercase tracking-wide">
                Costo Real por Tallo ({budgetMonth})
              </p>
              <p className="text-2xl sm:text-3xl font-black text-[#000000] tabular-nums mt-1">
                {stemCostAnalytics.realMonthCostPerStem > 0
                  ? `${fmtMoney(stemCostAnalytics.realMonthCostPerStem, 3)} / tallo`
                  : 'Sin producción en mes'}
              </p>
              <p className="text-[11px] text-stone-600 mt-1 tabular-nums">
                {monthlyBudgetAnalysis.monthPackages > 0
                  ? `${fmtMoney(stemCostAnalytics.realMonthCostPerPackage)}/paq. · ${monthlyBudgetAnalysis.monthStems.toLocaleString('es-MX')} tallos (${monthlyBudgetAnalysis.monthPackages.toLocaleString('es-MX')} paq.)`
                  : 'Registra producción diaria en este mes para calcular el costo real mensual.'}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#FAF8F5] border border-stone-200">
              <p className="text-xs font-bold text-[#535B28] uppercase tracking-wide">
                Costo Promedio General Histórico
              </p>
              <p className="text-2xl sm:text-3xl font-black text-[#535B28] tabular-nums mt-1">
                {stemCostAnalytics.generalAvgCostPerStem > 0
                  ? `${fmtMoney(stemCostAnalytics.generalAvgCostPerStem, 3)} / tallo`
                  : '$0.000 / tallo'}
              </p>
              <p className="text-[11px] text-stone-600 mt-1 tabular-nums">
                {stemCostAnalytics.activeMonthsCount > 0
                  ? `Ponderado sobre ${stemCostAnalytics.totalHistStems.toLocaleString('es-MX')} tallos en ${stemCostAnalytics.activeMonthsCount} mes(es) · ${fmtMoney(stemCostAnalytics.generalAvgCostPerPackage)}/paq.`
                  : 'Se calculará automáticamente conforme registres producción y gastos.'}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#FAF8F5] border border-stone-200">
              <p className="text-xs font-bold text-[#8a6d2b] uppercase tracking-wide">
                Costo Objetivo por Tallo (Presupuesto)
              </p>
              <p className="text-2xl sm:text-3xl font-black text-[#000000] tabular-nums mt-1">
                {fmtMoney(monthlyBudgetAnalysis.targetCostPerStem, 3)} / tallo
              </p>
              <p className="text-[11px] text-stone-600 mt-1 tabular-nums">
                {fmtMoney(monthlyBudgetAnalysis.totalBudget)}/mes ÷ {monthlyBudgetAnalysis.monthlyStemsTarget.toLocaleString('es-MX')} tallos ({fmtMoney(monthlyBudgetAnalysis.targetCostPerPackage)}/paq.)
              </p>
            </div>
          </div>

          {/* Per-Category Stem Cost Breakdown Table */}
          <div className="overflow-x-auto border border-stone-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF8F5] border-b border-stone-200 text-[11px] font-bold text-stone-500">
                  <th className="py-2.5 pl-4 pr-2">Rubro que Interviene en el Costo</th>
                  <th className="py-2.5 px-2 text-right whitespace-nowrap">Presupuesto / Mes</th>
                  <th className="py-2.5 px-2 text-right whitespace-nowrap">Costo Objetivo / Tallo</th>
                  <th className="py-2.5 px-2 text-right whitespace-nowrap">Gasto Real ({budgetMonth})</th>
                  <th className="py-2.5 px-2 text-right whitespace-nowrap">Costo Real / Tallo</th>
                  <th className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">% del Costo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {stemCostAnalytics.categoryRows.map((row) => (
                  <tr key={row.key} className="hover:bg-[#FAF8F5]/70">
                    <td className="py-2.5 pl-4 pr-2 min-w-[200px]">
                      <p className="font-bold text-[#000000]">{row.label}</p>
                      {row.isAnnual && (
                        <p className="text-[11px] text-[#8a6d2b] font-semibold">
                          Presupuesto anual {fmtMoney(row.annualBudget || 0)} ÷ 12 meses
                        </p>
                      )}
                    </td>
                    <td className="py-2.5 px-2 text-right font-semibold text-stone-700 tabular-nums whitespace-nowrap">
                      {fmtMoney(row.monthlyBudget)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-bold text-[#535B28] tabular-nums whitespace-nowrap">
                      {fmtMoney(row.targetCostPerStem, 3)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-semibold text-stone-700 tabular-nums whitespace-nowrap">
                      {fmtMoney(row.actualSpent)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-black text-[#5C1125] tabular-nums whitespace-nowrap">
                      {monthlyBudgetAnalysis.monthStems > 0
                        ? fmtMoney(row.realCostPerStem, 3)
                        : '—'}
                    </td>
                    <td className="py-2.5 pl-2 pr-4 text-right font-bold text-stone-600 tabular-nums whitespace-nowrap">
                      {row.sharePct.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-[#000000] text-white font-black text-xs">
                  <td className="py-3 pl-4 pr-2 text-[#C3A25D]">
                    TOTAL COSTO DE PRODUCCIÓN POR TALLO ({stemsPerPackage} tallos/paq.)
                  </td>
                  <td className="py-3 px-2 text-right tabular-nums">
                    {fmtMoney(monthlyBudgetAnalysis.totalBudget)}
                  </td>
                  <td className="py-3 px-2 text-right tabular-nums text-[#C3A25D]">
                    {fmtMoney(monthlyBudgetAnalysis.targetCostPerStem, 3)} / tallo
                  </td>
                  <td className="py-3 px-2 text-right tabular-nums">
                    {fmtMoney(monthlyBudgetAnalysis.totalActual)}
                  </td>
                  <td className="py-3 px-2 text-right tabular-nums text-[#C3A25D]">
                    {monthlyBudgetAnalysis.monthStems > 0
                      ? `${fmtMoney(stemCostAnalytics.realMonthCostPerStem, 3)} / tallo`
                      : '—'}
                  </td>
                  <td className="py-3 pl-2 pr-4 text-right tabular-nums">100.0%</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Historical Monthly General Average Table */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
              <div>
                <h3 className="text-xs sm:text-sm font-extrabold text-[#000000]">
                  Histórico Mensual y Costo Promedio General de Producción
                </h3>
                <p className="text-[11px] text-stone-500">
                  Evolución mes a mes del costo por tallo y promedio ponderado general acumulado.
                </p>
              </div>
              {stemCostAnalytics.activeMonthsCount > 0 && (
                <span className="text-xs font-bold text-[#535B28] tabular-nums">
                  Promedio mensual simple: {fmtMoney(stemCostAnalytics.simpleMonthlyAvgCostPerStem, 3)}/tallo
                </span>
              )}
            </div>

            {stemCostAnalytics.monthlyHistory.length === 0 ? (
              <div className="p-4 rounded-xl bg-[#FAF8F5] border border-stone-200 text-xs text-stone-600 text-center">
                Aún no hay registros históricos de producción o gastos. Conforme captures producción diaria, nómina, compras y despensa, aquí aparecerá la tabla mensual y el promedio general automático.
              </div>
            ) : (
              <div className="overflow-x-auto border border-stone-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#FAF8F5] border-b border-stone-200 text-[11px] font-bold text-stone-500">
                      <th className="py-2.5 pl-4 pr-2">Mes</th>
                      <th className="py-2.5 px-2 text-right whitespace-nowrap">Paquetes</th>
                      <th className="py-2.5 px-2 text-right whitespace-nowrap">Tallos (×{stemsPerPackage})</th>
                      <th className="py-2.5 px-2 text-right whitespace-nowrap">Costo Producción</th>
                      <th className="py-2.5 px-2 text-right whitespace-nowrap">Costo / Tallo</th>
                      <th className="py-2.5 px-2 text-right whitespace-nowrap">Costo / Paq.</th>
                      <th className="py-2.5 px-2 text-right whitespace-nowrap">Precio Prom. / Tallo</th>
                      <th className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">Margen / Tallo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {stemCostAnalytics.monthlyHistory.map((m) => (
                      <tr key={m.monthKey} className="hover:bg-[#FAF8F5]/70">
                        <td className="py-2 pl-4 pr-2 font-bold text-[#000000] tabular-nums">
                          {m.monthKey}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums text-stone-700">
                          {m.packages.toLocaleString('es-MX')}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums text-stone-700">
                          {m.stems.toLocaleString('es-MX')}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums font-semibold text-stone-800">
                          {fmtMoney(m.productionCost)}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums font-black text-[#5C1125]">
                          {m.stems > 0 ? fmtMoney(m.costPerStem, 3) : '—'}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums font-semibold text-stone-700">
                          {m.packages > 0 ? fmtMoney(m.costPerPackage) : '—'}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums text-[#535B28] font-semibold">
                          {m.avgSalePricePerStem > 0 ? fmtMoney(m.avgSalePricePerStem, 3) : '—'}
                        </td>
                        <td
                          className={`py-2 pl-2 pr-4 text-right tabular-nums font-bold ${
                            m.marginPerStem >= 0 ? 'text-[#535B28]' : 'text-rose-700'
                          }`}
                        >
                          {m.avgSalePricePerStem > 0 && m.stems > 0
                            ? `${m.marginPerStem >= 0 ? '+' : ''}${fmtMoney(m.marginPerStem, 3)}`
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#FAF8F5] border-t-2 border-stone-200 font-black text-xs">
                      <td className="py-2.5 pl-4 pr-2 text-[#5C1125]">PROMEDIO GENERAL ACUMULADO</td>
                      <td className="py-2.5 px-2 text-right tabular-nums">
                        {stemCostAnalytics.totalHistPackages.toLocaleString('es-MX')}
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums">
                        {stemCostAnalytics.totalHistStems.toLocaleString('es-MX')}
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums">
                        {fmtMoney(stemCostAnalytics.totalHistProdCost)}
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums text-[#5C1125]">
                        {stemCostAnalytics.totalHistStems > 0
                          ? fmtMoney(stemCostAnalytics.generalAvgCostPerStem, 3)
                          : '—'}
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums">
                        {stemCostAnalytics.totalHistPackages > 0
                          ? fmtMoney(stemCostAnalytics.generalAvgCostPerPackage)
                          : '—'}
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums text-stone-500">—</td>
                      <td className="py-2.5 pl-2 pr-4 text-right tabular-nums text-stone-500">—</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Detailed P&L + Cost Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Operating P&L */}
        <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 bg-[#FAF8F5] border-b border-stone-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calculator className="w-5 h-5 text-[#5C1125]" />
              <h2 className="text-sm sm:text-base font-extrabold text-[#000000]">
                Estado de Resultados Operativo
              </h2>
            </div>
            <span className="text-[11px] font-bold text-stone-500">{analysis.periodLabel}</span>
          </div>

          <div className="p-5 space-y-3 text-xs sm:text-sm">
            <div className="flex items-center justify-between py-2 border-b border-stone-100">
              <span className="font-extrabold text-[#535B28] flex items-center gap-2">
                <Receipt className="w-4 h-4" />
                Ingresos Totales por Ventas ({analysis.totalPackagesSold.toLocaleString()} paq.)
              </span>
              <span className="font-black text-[#535B28] text-base">
                {fmtMoney(analysis.totalRevenue)}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5">
              <span className="text-stone-700 flex items-center gap-2">
                <Wallet className="w-4 h-4 text-[#5C1125]" />
                (-) Nómina de Trabajadores ({analysis.counts.payrolls} sem.)
              </span>
              <span className="font-bold text-rose-700">- {fmtMoney(analysis.payrollCost)}</span>
            </div>

            <div className="flex items-center justify-between py-1.5">
              <span className="text-stone-700 flex items-center gap-2">
                <Sprout className="w-4 h-4 text-[#535B28]" />
                (-) {analysis.suppliesCostSource}
              </span>
              <span className="font-bold text-rose-700">- {fmtMoney(analysis.suppliesAndAppsCost)}</span>
            </div>

            <div className="flex items-center justify-between py-1.5">
              <span className="text-stone-700 flex items-center gap-2">
                <Package className="w-4 h-4 text-[#8a6d2b]" />
                (-) Proveedores y Gastos Operativos ({analysis.counts.suppliers} mov.)
              </span>
              <span className="font-bold text-rose-700">- {fmtMoney(analysis.supplierOpsCost)}</span>
            </div>

            <div className="flex items-center justify-between py-2 px-3 rounded-xl bg-[#FAF8F5] border border-stone-200">
              <span className="font-extrabold text-stone-800">Subtotal Costo de Producción (Invernadero)</span>
              <span className="font-black text-[#000000]">{fmtMoney(analysis.productionTotalCost)}</span>
            </div>

            <div className="flex items-center justify-between py-1.5">
              <span className="text-stone-700 flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#000000]" />
                (-) Gastos de Viaje / Traslado a Puntos de Venta ({analysis.counts.loads} viajes)
              </span>
              <span className="font-bold text-rose-700">- {fmtMoney(analysis.logisticsTripCost)}</span>
            </div>

            <div className="flex items-center justify-between py-2.5 px-3 rounded-xl bg-[#000000] text-[#C3A25D]">
              <span className="font-extrabold uppercase text-xs">Costo Total Integrado</span>
              <span className="font-black text-base text-white">{fmtMoney(analysis.totalCombinedCost)}</span>
            </div>

            <div className="flex items-center justify-between py-3 px-4 rounded-xl bg-[#5C1125] text-white">
              <div>
                <span className="font-extrabold uppercase text-xs text-[#C3A25D] block">
                  Utilidad Neta Real del Periodo
                </span>
                <span className="text-[11px] text-[#d6be83]">
                  Utilidad promedio por paquete vendido: {fmtMoney(analysis.unitProfitPerPackage)}
                </span>
              </div>
              <span className="font-black text-xl">{fmtMoney(analysis.netProfit)}</span>
            </div>
          </div>
        </div>

        {/* Visual Distribution & Unit Benchmarks */}
        <div className="bg-white rounded-2xl border border-stone-200 shadow-xs p-5 space-y-5">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-[#000000]">
              Estructura de Costos (% de Participación)
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Identifica qué rubro consume mayor presupuesto en tu operación florícola.
            </p>
          </div>

          <div className="space-y-3.5">
            {costDistribution.map((item) => {
              const pct =
                analysis.totalCombinedCost > 0
                  ? (item.amount / analysis.totalCombinedCost) * 100
                  : 0;
              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-stone-700">{item.label}</span>
                    <span className="font-black text-[#000000]">
                      {fmtMoney(item.amount)}{' '}
                      <span className="text-stone-500 font-semibold">({pct.toFixed(1)}%)</span>
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-stone-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${item.color} transition-all duration-500`}
                      style={{ width: `${Math.min(100, Math.max(pct > 0 ? 3 : 0, pct))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-stone-200 grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-stone-200">
              <span className="text-[10px] font-bold uppercase text-stone-500">
                Precio Promedio de Venta
              </span>
              <p className="text-lg font-black text-[#535B28] mt-0.5">
                {fmtMoney(analysis.avgSalePricePerPackage)} / paq.
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-stone-200">
              <span className="text-[10px] font-bold uppercase text-stone-500">
                Ganancia Neta / Paquete
              </span>
              <p
                className={`text-lg font-black mt-0.5 ${
                  analysis.unitProfitPerPackage >= 0 ? 'text-[#5C1125]' : 'text-rose-700'
                }`}
              >
                {fmtMoney(analysis.unitProfitPerPackage)} / paq.
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-stone-200">
              <span className="text-[10px] font-bold uppercase text-stone-500">
                Paquetes Producidos
              </span>
              <p className="text-lg font-black text-[#000000] mt-0.5">
                {analysis.totalPackagesProduced.toLocaleString()}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-stone-200">
              <span className="text-[10px] font-bold uppercase text-stone-500">
                Aplicaciones Registradas
              </span>
              <p className="text-lg font-black text-[#000000] mt-0.5 tabular-nums">
                {fmtMoney(analysis.appsCost)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ==================== PRESUPUESTO MENSUAL VS. GASTO REAL (3_GASTOS) ==================== */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
        <div className="px-5 py-4 bg-[#FAF8F5] border-b border-stone-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Target className="w-5 h-5 text-[#5C1125] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-[#000000]">
                Presupuesto Mensual vs. Gasto Real ({monthlyBudgetAnalysis.rows.length} Partidas Operativas)
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Compara el presupuesto mensual contra los gastos reales de Nómina, Insumos, Despensa, Proveedores, Viajes y tus partidas personalizadas.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label className="text-xs font-bold text-stone-600">Mes:</label>
            <input
              type="month"
              value={budgetMonth}
              onChange={(e) => setBudgetMonth(e.target.value)}
              className="px-2.5 py-1.5 border border-stone-300 rounded-lg text-xs font-bold bg-white tabular-nums"
            />
            <button
              type="button"
              onClick={() => setShowAddPartidaForm((v) => !v)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#535B28] hover:bg-[#3f461e] text-white text-xs font-bold transition cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 text-[#C3A25D]" />
              <span>Nueva Partida</span>
            </button>
            {!isEditingBudget ? (
              <button
                type="button"
                onClick={handleStartEditBudget}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5C1125] hover:bg-[#430c1b] text-white text-xs font-bold transition cursor-pointer whitespace-nowrap"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#C3A25D]" />
                <span>Editar Presupuesto</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={savingBudget}
                  onClick={handleSaveBudget}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#535B28] hover:bg-[#3f461e] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5 text-[#C3A25D]" />
                  <span>{savingBudget ? 'Guardando...' : 'Guardar'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingBudget(false)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-stone-700 text-xs font-semibold cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Cancelar</span>
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="p-5 space-y-5">
          {showAddPartidaForm && (
            <form
              onSubmit={handleCreateCustomPartida}
              className="p-4 rounded-xl bg-[#FAF8F5] border-2 border-[#C3A25D]/60 space-y-3"
            >
              <div className="flex items-center justify-between border-b border-stone-200 pb-2">
                <div>
                  <h3 className="text-xs sm:text-sm font-extrabold text-[#5C1125]">
                    Agregar Nueva Partida / Concepto de Gasto
                  </h3>
                  <p className="text-[11px] text-stone-500">
                    La partida se integrará automáticamente al Presupuesto, al Costo por Tallo y al catálogo de categorías de Proveedores.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddPartidaForm(false)}
                  className="p-1 text-stone-500 hover:text-stone-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div className="lg:col-span-2">
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Nombre de la Partida / Concepto *
                  </label>
                  <input
                    type="text"
                    required
                    value={newPartidaLabel}
                    onChange={(e) => setNewPartidaLabel(e.target.value)}
                    placeholder="Ej. Seguridad y Vigilancia, Certificaciones, Seguros..."
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg bg-white focus:outline-none focus:border-[#5C1125]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Tipo de Presupuesto
                  </label>
                  <select
                    value={newPartidaIsAnnual ? 'anual' : 'mensual'}
                    onChange={(e) => setNewPartidaIsAnnual(e.target.value === 'anual')}
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg bg-white font-semibold focus:outline-none focus:border-[#5C1125]"
                  >
                    <option value="mensual">Mensual</option>
                    <option value="anual">Anual (÷ 12 meses)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    {newPartidaIsAnnual ? 'Presupuesto Anual ($)' : 'Presupuesto Mensual ($)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={newPartidaAmount}
                    onChange={(e) => setNewPartidaAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg bg-white font-bold tabular-nums focus:outline-none focus:border-[#5C1125]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Gasto Extra Manual ($)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={newPartidaExtra}
                    onChange={(e) => setNewPartidaExtra(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg bg-white font-bold tabular-nums focus:outline-none focus:border-[#5C1125]"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="flex-1">
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Descripción / Detalle (opcional)
                  </label>
                  <input
                    type="text"
                    value={newPartidaDesc}
                    onChange={(e) => setNewPartidaDesc(e.target.value)}
                    placeholder="Ej. Gastos que correspondan a esta partida..."
                    className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg bg-white focus:outline-none focus:border-[#5C1125]"
                  />
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowAddPartidaForm(false)}
                    className="px-3.5 py-2 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-stone-700 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={savingBudget}
                    className="px-4 py-2 rounded-lg bg-[#5C1125] hover:bg-[#430c1b] text-white text-xs font-bold cursor-pointer"
                  >
                    {savingBudget ? 'Guardando...' : 'Agregar Partida'}
                  </button>
                </div>
              </div>
            </form>
          )}
          {budgetNotice && (
            <div
              className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
                budgetNotice.type === 'success'
                  ? 'bg-[#f7f8f2] border-[#dce4bf] text-[#535B28]'
                  : 'bg-[#fbf2f4] border-[#ebccd4] text-[#5C1125]'
              }`}
            >
              <span className="flex items-center gap-2">
                {budgetNotice.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                {budgetNotice.text}
              </span>
              <button
                type="button"
                onClick={() => setBudgetNotice(null)}
                className="p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {showBudgetSqlBanner && (
            <div className="bg-[#fcfaf4] border border-[#C3A25D] rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div>
                <p className="font-bold text-[#5C1125]">
                  Tabla "monthly_budget_configs" pendiente en Supabase
                </p>
                <p className="text-stone-600 mt-0.5">
                  Copia el SQL y ejecútalo en Supabase &rarr; SQL Editor para guardar tu presupuesto mensual en la nube.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(PANTRY_AND_BUDGET_SQL);
                  setCopiedBudgetSql(true);
                  setTimeout(() => setCopiedBudgetSql(false), 2600);
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#5C1125] text-white font-bold cursor-pointer shrink-0"
              >
                {copiedBudgetSql ? (
                  <Check className="w-3.5 h-3.5 text-[#C3A25D]" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#C3A25D]" />
                )}
                <span>{copiedBudgetSql ? 'SQL Copiado' : 'Copiar SQL'}</span>
              </button>
            </div>
          )}

          {/* Budget & Production Benchmark Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-stone-200">
              <p className="text-xs font-semibold text-stone-500">Presupuesto Mensual Total</p>
              <p className="text-xl font-black text-[#000000] tabular-nums mt-1">
                {fmtMoney(monthlyBudgetAnalysis.totalBudget)}
              </p>
              <p className="text-[11px] text-stone-500 mt-0.5 tabular-nums">
                Costo objetivo: {fmtMoney(monthlyBudgetAnalysis.targetCostPerPackage)}/paq · {fmtMoney(monthlyBudgetAnalysis.targetCostPerStem)}/tallo
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-stone-200">
              <p className="text-xs font-semibold text-stone-500">Gasto Real en {budgetMonth}</p>
              <p className="text-xl font-black text-[#5C1125] tabular-nums mt-1">
                {fmtMoney(monthlyBudgetAnalysis.totalActual)}
              </p>
              <p
                className={`text-[11px] font-bold mt-0.5 tabular-nums ${
                  monthlyBudgetAnalysis.totalVariance >= 0 ? 'text-[#535B28]' : 'text-rose-700'
                }`}
              >
                {monthlyBudgetAnalysis.totalVariance >= 0
                  ? `Disponible: ${fmtMoney(monthlyBudgetAnalysis.totalVariance)} (${monthlyBudgetAnalysis.totalPct.toFixed(1)}%)`
                  : `Excedido: ${fmtMoney(Math.abs(monthlyBudgetAnalysis.totalVariance))} (${monthlyBudgetAnalysis.totalPct.toFixed(1)}%)`}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-stone-200">
              <p className="text-xs font-semibold text-stone-500">Meta Semanal de Paquetes</p>
              {isEditingBudget ? (
                <input
                  type="number"
                  min={0}
                  value={budgetDraft.weeklyPackagesTarget}
                  onChange={(e) => {
                    const pkgs = Math.max(0, parseInt(e.target.value || '0', 10) || 0);
                    setBudgetDraft((prev) => ({
                      ...prev,
                      weeklyPackagesTarget: pkgs,
                      weeklyStemsTarget: pkgs * stemsPerPackage,
                    }));
                  }}
                  className="mt-1 w-full px-2.5 py-1 border border-stone-300 rounded-lg text-base font-black bg-white tabular-nums"
                />
              ) : (
                <p className="text-xl font-black text-[#535B28] tabular-nums mt-1">
                  {monthlyBudgetAnalysis.weeklyPackagesTarget.toLocaleString('es-MX')} paq/sem
                </p>
              )}
              <p className="text-[11px] text-stone-500 mt-0.5 tabular-nums">
                Real mes: {monthlyBudgetAnalysis.monthPackages.toLocaleString('es-MX')} paq ({monthlyBudgetAnalysis.weeklyPackagesAvg}/sem)
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-stone-200">
              <p className="text-xs font-semibold text-stone-500">Meta Semanal de Tallos</p>
              {isEditingBudget ? (
                <input
                  type="number"
                  min={0}
                  value={budgetDraft.weeklyStemsTarget}
                  onChange={(e) =>
                    setBudgetDraft((prev) => ({
                      ...prev,
                      weeklyStemsTarget: Math.max(0, parseInt(e.target.value || '0', 10) || 0),
                    }))
                  }
                  className="mt-1 w-full px-2.5 py-1 border border-stone-300 rounded-lg text-base font-black bg-white tabular-nums"
                />
              ) : (
                <p className="text-xl font-black text-[#000000] tabular-nums mt-1">
                  {monthlyBudgetAnalysis.weeklyStemsTarget.toLocaleString('es-MX')} tallos/sem
                </p>
              )}
              <p className="text-[11px] text-stone-500 mt-0.5 tabular-nums">
                Real mes: {monthlyBudgetAnalysis.monthStems.toLocaleString('es-MX')} tallos ({monthlyBudgetAnalysis.weeklyStemsAvg.toLocaleString('es-MX')}/sem)
              </p>
            </div>
          </div>

          {/* 6-Category Comparison Table */}
          <div className="overflow-x-auto border border-stone-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF8F5] border-b border-stone-200 text-[11px] font-bold text-stone-500">
                  <th className="py-2.5 pl-4 pr-2">Rubro de Gasto</th>
                  <th className="py-2.5 px-2 text-right whitespace-nowrap">Presupuesto / Mes</th>
                  <th className="py-2.5 px-2 text-right whitespace-nowrap">Registrado Auto</th>
                  <th className="py-2.5 px-2 text-right whitespace-nowrap">Extra Manual</th>
                  <th className="py-2.5 px-2 text-right whitespace-nowrap">Total Real</th>
                  <th className="py-2.5 px-2 text-right whitespace-nowrap">Diferencia</th>
                  <th className="py-2.5 pl-2 pr-4 w-36 text-right whitespace-nowrap">Avance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {monthlyBudgetAnalysis.rows.map((row, idx) => {
                  const isOver = row.totalActual > row.monthlyBudget && row.monthlyBudget > 0;
                  const draftCat = budgetDraft.categories[idx];
                  const isCustomRow = !BASE_BUDGET_KEYS.has(row.key);
                  return (
                    <tr key={row.key} className="hover:bg-[#FAF8F5]/70">
                      <td className="py-2.5 pl-4 pr-2 min-w-[220px]">
                        {isEditingBudget && isCustomRow ? (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={draftCat?.label ?? row.label}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setBudgetDraft((prev) => {
                                    const nextCats = [...prev.categories];
                                    nextCats[idx] = { ...nextCats[idx], label: val };
                                    return { ...prev, categories: nextCats };
                                  });
                                }}
                                className="w-full px-2 py-1 text-xs font-bold border border-stone-300 rounded-md bg-white"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  setBudgetDraft((prev) => {
                                    const nextCats = [...prev.categories];
                                    const cur = nextCats[idx];
                                    const nextAnnual = !cur.isAnnual;
                                    nextCats[idx] = {
                                      ...cur,
                                      isAnnual: nextAnnual,
                                      annualBudget: nextAnnual
                                        ? Math.round((cur.monthlyBudget || 0) * 12)
                                        : undefined,
                                    };
                                    return { ...prev, categories: nextCats };
                                  });
                                }}
                                title="Alternar Mensual / Anual"
                                className="px-2 py-1 text-[10px] font-bold rounded border border-[#C3A25D] text-[#5C1125] bg-[#FAF8F5] whitespace-nowrap cursor-pointer"
                              >
                                {draftCat?.isAnnual ? 'Anual' : 'Mensual'}
                              </button>
                            </div>
                            <input
                              type="text"
                              value={draftCat?.description ?? row.description}
                              onChange={(e) => {
                                const val = e.target.value;
                                setBudgetDraft((prev) => {
                                  const nextCats = [...prev.categories];
                                  nextCats[idx] = { ...nextCats[idx], description: val };
                                  return { ...prev, categories: nextCats };
                                });
                              }}
                              placeholder="Descripción"
                              className="w-full px-2 py-1 text-[11px] border border-stone-200 rounded-md bg-white text-stone-600"
                            />
                          </div>
                        ) : (
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-bold text-[#000000]">{row.label}</p>
                              {isCustomRow && (
                                <span className="text-[10px] font-bold text-[#8a6d2b] uppercase">
                                  Personalizada
                                </span>
                              )}
                              {isCustomRow &&
                                (confirmRemoveKey === row.key ? (
                                  <span className="inline-flex items-center gap-1 text-[10px]">
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteCustomPartida(row.key)}
                                      className="px-1.5 py-0.5 rounded bg-rose-700 text-white font-bold cursor-pointer"
                                    >
                                      Confirmar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmRemoveKey(null)}
                                      className="px-1.5 py-0.5 rounded border border-stone-300 bg-white text-stone-600 font-semibold cursor-pointer"
                                    >
                                      No
                                    </button>
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmRemoveKey(row.key)}
                                    title="Eliminar partida personalizada"
                                    className="p-0.5 text-stone-400 hover:text-rose-700 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                ))}
                            </div>
                            <p className="text-[11px] text-stone-500">{row.description}</p>
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-right font-bold tabular-nums whitespace-nowrap">
                        {isEditingBudget ? (
                          row.isAnnual ? (
                            <div className="inline-flex flex-col items-end gap-0.5">
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] font-bold text-[#8a6d2b]">Anual $</span>
                                <input
                                  type="number"
                                  min={0}
                                  step="1000"
                                  value={draftCat?.annualBudget ?? Math.round((draftCat?.monthlyBudget || 0) * 12)}
                                  onChange={(e) => {
                                    const annVal = parseFloat(e.target.value);
                                    const safeAnn = Number.isFinite(annVal) && annVal >= 0 ? annVal : 0;
                                    setBudgetDraft((prev) => {
                                      const nextCats = [...prev.categories];
                                      nextCats[idx] = {
                                        ...nextCats[idx],
                                        isAnnual: true,
                                        annualBudget: safeAnn,
                                        monthlyBudget: Math.round((safeAnn / 12) * 100) / 100,
                                      };
                                      return { ...prev, categories: nextCats };
                                    });
                                  }}
                                  className="w-24 text-right px-2 py-1 border border-[#C3A25D] rounded-md font-bold bg-white tabular-nums"
                                />
                              </div>
                              <span className="text-[10px] text-stone-500 font-semibold">
                                ÷ 12 = {fmtMoney(draftCat?.monthlyBudget ?? 0)}/mes
                              </span>
                            </div>
                          ) : (
                            <input
                              type="number"
                              min={0}
                              step="100"
                              value={draftCat?.monthlyBudget ?? 0}
                              onChange={(e) => {
                                const val = parseFloat(e.target.value);
                                setBudgetDraft((prev) => {
                                  const nextCats = [...prev.categories];
                                  nextCats[idx] = {
                                    ...nextCats[idx],
                                    monthlyBudget: Number.isFinite(val) && val >= 0 ? val : 0,
                                  };
                                  return { ...prev, categories: nextCats };
                                });
                              }}
                              className="w-28 text-right px-2 py-1 border border-stone-300 rounded-md font-bold bg-white tabular-nums"
                            />
                          )
                        ) : (
                          <div>
                            <span>{fmtMoney(row.monthlyBudget)}</span>
                            {row.isAnnual && (
                              <span className="block text-[10px] font-semibold text-[#8a6d2b]">
                                Anual: {fmtMoney(row.annualBudget || row.monthlyBudget * 12)} ÷ 12
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-right text-stone-600 tabular-nums whitespace-nowrap">
                        {fmtMoney(row.autoActual)}
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums whitespace-nowrap">
                        {isEditingBudget ? (
                          <input
                            type="number"
                            min={0}
                            step="50"
                            value={budgetDraft.categories[idx]?.manualExtraSpent ?? 0}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value);
                              setBudgetDraft((prev) => {
                                const nextCats = [...prev.categories];
                                nextCats[idx] = {
                                  ...nextCats[idx],
                                  manualExtraSpent: Number.isFinite(val) && val >= 0 ? val : 0,
                                };
                                return { ...prev, categories: nextCats };
                              });
                            }}
                            className="w-24 text-right px-2 py-1 border border-stone-300 rounded-md font-semibold bg-white tabular-nums"
                          />
                        ) : (
                          <span className="text-stone-500">{fmtMoney(row.manualExtra)}</span>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-right font-black text-[#000000] tabular-nums whitespace-nowrap">
                        {fmtMoney(row.totalActual)}
                      </td>
                      <td
                        className={`py-2.5 px-2 text-right font-bold tabular-nums whitespace-nowrap ${
                          isOver ? 'text-rose-700' : 'text-[#535B28]'
                        }`}
                      >
                        {isOver
                          ? `-${fmtMoney(Math.abs(row.variance))}`
                          : `+${fmtMoney(row.variance)}`}
                      </td>
                      <td className="py-2.5 pl-2 pr-4">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-16 h-2 rounded-full bg-stone-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                isOver
                                  ? 'bg-rose-600'
                                  : row.pct > 85
                                  ? 'bg-[#C3A25D]'
                                  : 'bg-[#535B28]'
                              }`}
                              style={{ width: `${Math.min(100, row.pct)}%` }}
                            />
                          </div>
                          <span
                            className={`text-[11px] font-bold tabular-nums w-11 text-right ${
                              isOver ? 'text-rose-700' : 'text-stone-700'
                            }`}
                          >
                            {row.pct.toFixed(0)}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-[#FAF8F5] border-t-2 border-stone-200 font-black text-xs">
                  <td className="py-3 pl-4 pr-2 text-[#5C1125]">TOTAL MENSUAL OPERATIVO</td>
                  <td className="py-3 px-2 text-right tabular-nums">
                    {fmtMoney(monthlyBudgetAnalysis.totalBudget)}
                  </td>
                  <td className="py-3 px-2 text-right tabular-nums text-stone-600">—</td>
                  <td className="py-3 px-2 text-right tabular-nums text-stone-600">—</td>
                  <td className="py-3 px-2 text-right tabular-nums text-[#5C1125]">
                    {fmtMoney(monthlyBudgetAnalysis.totalActual)}
                  </td>
                  <td
                    className={`py-3 px-2 text-right tabular-nums ${
                      monthlyBudgetAnalysis.totalVariance < 0 ? 'text-rose-700' : 'text-[#535B28]'
                    }`}
                  >
                    {monthlyBudgetAnalysis.totalVariance < 0
                      ? `-${fmtMoney(Math.abs(monthlyBudgetAnalysis.totalVariance))}`
                      : `+${fmtMoney(monthlyBudgetAnalysis.totalVariance)}`}
                  </td>
                  <td className="py-3 pl-2 pr-4 text-right tabular-nums">
                    {monthlyBudgetAnalysis.totalPct.toFixed(1)}%
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
