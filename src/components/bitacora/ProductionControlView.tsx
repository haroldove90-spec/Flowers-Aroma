import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  BarChart3,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  FileSpreadsheet,
  FileText,
  Flower2,
  Layers,
  RotateCcw,
  Save,
  Trash2,
  AlertCircle,
  X,
  Table2,
  ClipboardCheck,
} from 'lucide-react';
import { useGreenhouse } from '../../context/GreenhouseContext';
import {
  BitacoraProductionCut,
  BitacoraProductionUnitId,
} from '../../types/greenhouse';
import {
  BITACORA_PRODUCTION_SLOTS,
  BITACORA_PRODUCTION_SQL,
  BITACORA_PRODUCTION_UNITS,
  BITACORA_PRODUCTION_VARIETIES,
  computeBitacoraCutTotals,
  formatSacks,
  getIsoWeekKey,
  getWeekRangeLabel,
} from '../../data/bitacoraProductionLayout';

const getTodayISO = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const round2 = (n: number) => Math.round((Number(n) || 0) * 100) / 100;

const parseDecimalPos = (raw: string): number => {
  const cleaned = raw.replace(',', '.').replace(/[^0-9.]/g, '');
  if (!cleaned) return 0;
  const val = parseFloat(cleaned);
  return Number.isFinite(val) && val >= 0 ? round2(val) : 0;
};

type SubTab = 'captura' | 'matriz' | 'consulta';

export const ProductionControlView: React.FC = () => {
  const {
    currentUser,
    bitacoraProductionCuts,
    saveBitacoraProductionCut,
    deleteBitacoraProductionCut,
  } = useGreenhouse();

  const today = getTodayISO();
  const [subTab, setSubTab] = useState<SubTab>('captura');

  // ==================== CAPTURA STATE ====================
  const [cutDate, setCutDate] = useState<string>(today);
  const [editingCutId, setEditingCutId] = useState<string | null>(() => {
    const found = bitacoraProductionCuts.find((c) => c.cutDate === today);
    return found ? found.id : null;
  });
  const [responsibleName, setResponsibleName] = useState<string>(
    currentUser?.fullName || ''
  );
  const [notes, setNotes] = useState<string>('');
  const [draftInputs, setDraftInputs] = useState<Record<string, string>>(() => {
    const found = bitacoraProductionCuts.find((c) => c.cutDate === today);
    if (!found) return {};
    const map: Record<string, string> = {};
    Object.entries(found.entries || {}).forEach(([k, v]) => {
      if (Number(v) > 0) map[k] = String(v);
    });
    return map;
  });
  const [unitFilterCaptura, setUnitFilterCaptura] = useState<'todas' | BitacoraProductionUnitId>(
    'todas'
  );
  const [saving, setSaving] = useState<boolean>(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showSqlBanner, setShowSqlBanner] = useState<boolean>(false);
  const [copiedSql, setCopiedSql] = useState<boolean>(false);

  // ==================== MATRIZ & CONSULTA FILTERS ====================
  const [selectedMonth, setSelectedMonth] = useState<string>(today.slice(0, 7));
  const [queryScope, setQueryScope] = useState<'mes' | 'todo'>('mes');
  const [queryUnit, setQueryUnit] = useState<'todas' | BitacoraProductionUnitId>('todas');
  const [queryVariety, setQueryVariety] = useState<string>('todas');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadCutIntoForm = (cut: BitacoraProductionCut) => {
    setCutDate(cut.cutDate);
    setEditingCutId(cut.id);
    setResponsibleName(cut.responsibleName || currentUser?.fullName || '');
    setNotes(cut.notes || '');
    const map: Record<string, string> = {};
    Object.entries(cut.entries || {}).forEach(([k, v]) => {
      if (Number(v) > 0) map[k] = String(v);
    });
    setDraftInputs(map);
    setSubTab('captura');
  };

  const handleDateChange = (nextDate: string) => {
    setCutDate(nextDate);
    const existing = bitacoraProductionCuts.find((c) => c.cutDate === nextDate);
    if (existing) {
      setEditingCutId(existing.id);
      setResponsibleName(existing.responsibleName || currentUser?.fullName || '');
      setNotes(existing.notes || '');
      const map: Record<string, string> = {};
      Object.entries(existing.entries || {}).forEach(([k, v]) => {
        if (Number(v) > 0) map[k] = String(v);
      });
      setDraftInputs(map);
    } else {
      setEditingCutId(null);
      setNotes('');
      setDraftInputs({});
    }
  };

  const handleResetForm = () => {
    setDraftInputs({});
    setNotes('');
    setNotice(null);
  };

  const draftNumericEntries = useMemo(() => {
    const out: Record<string, number> = {};
    Object.entries(draftInputs).forEach(([k, raw]) => {
      const val = parseDecimalPos(raw);
      if (val > 0) out[k] = val;
    });
    return out;
  }, [draftInputs]);

  const draftSummary = useMemo(
    () => computeBitacoraCutTotals(draftNumericEntries),
    [draftNumericEntries]
  );

  const handleSaveCut = async () => {
    if (!cutDate) {
      setNotice({ type: 'error', text: 'Selecciona una fecha de corte válida.' });
      return;
    }
    if (draftSummary.totalSacks <= 0) {
      setNotice({
        type: 'error',
        text: 'Captura al menos un valor de No. de Sacos antes de guardar el corte.',
      });
      return;
    }
    setSaving(true);
    setNotice(null);
    const res = await saveBitacoraProductionCut(
      {
        cutDate,
        entries: draftNumericEntries,
        responsibleName,
        notes,
      },
      editingCutId || undefined
    );
    setSaving(false);

    if (res.entry) {
      setEditingCutId(res.entry.id);
    }

    if (res.missingTable) {
      setShowSqlBanner(true);
      setNotice({
        type: 'error',
        text: 'Corte guardado localmente. Falta ejecutar el SQL de Control de Producción en Supabase para sincronizar en la nube.',
      });
      return;
    }

    setNotice({
      type: 'success',
      text: res.cloudSynced
        ? `Corte del ${cutDate} guardado y sincronizado en Supabase (${formatSacks(draftSummary.totalSacks)} sacos).`
        : `Corte del ${cutDate} guardado localmente (${formatSacks(draftSummary.totalSacks)} sacos).`,
    });
    setTimeout(() => setNotice(null), 5000);
  };

  const handleDeleteCut = async (id: string) => {
    await deleteBitacoraProductionCut(id);
    if (editingCutId === id) {
      setEditingCutId(null);
      setDraftInputs({});
      setNotes('');
    }
    setConfirmDeleteId(null);
    setNotice({ type: 'success', text: 'Registro de corte eliminado correctamente.' });
    setTimeout(() => setNotice(null), 4000);
  };

  // ==================== MONTHLY MATRIX DATA (4_Productividad.csv layout) ====================
  const monthMatrix = useMemo(() => {
    const cutsInMonth = bitacoraProductionCuts
      .filter((c) => (c.cutDate || '').slice(0, 7) === selectedMonth)
      .sort((a, b) => a.cutDate.localeCompare(b.cutDate));

    // Group by ISO week
    const weekMap = new Map<
      string,
      {
        weekKey: string;
        rangeLabel: string;
        cuts: BitacoraProductionCut[];
        slotTotals: Record<string, number>;
        varietyTotals: Record<string, number>;
        totalSacks: number;
      }
    >();

    for (const cut of cutsInMonth) {
      const wk = cut.weekKey || getIsoWeekKey(cut.cutDate);
      let group = weekMap.get(wk);
      if (!group) {
        group = {
          weekKey: wk,
          rangeLabel: getWeekRangeLabel(cut.cutDate),
          cuts: [],
          slotTotals: {},
          varietyTotals: {},
          totalSacks: 0,
        };
        weekMap.set(wk, group);
      }
      group.cuts.push(cut);
      group.totalSacks = round2(group.totalSacks + Number(cut.totalSacks || 0));
      for (const slot of BITACORA_PRODUCTION_SLOTS) {
        const val = Number(cut.entries?.[slot.key] || 0);
        if (val > 0) {
          group.slotTotals[slot.key] = round2((group.slotTotals[slot.key] || 0) + val);
          group.varietyTotals[slot.variety] = round2(
            (group.varietyTotals[slot.variety] || 0) + val
          );
        }
      }
    }

    const weeks = Array.from(weekMap.values()).sort((a, b) =>
      a.weekKey.localeCompare(b.weekKey)
    );

    const monthSlotTotals: Record<string, number> = {};
    const monthVarietyTotals: Record<string, number> = {};
    const monthUnitTotals: Record<string, number> = {
      santa_cruz: 0,
      saul: 0,
      tlapizaco: 0,
    };
    let monthGrandTotal = 0;

    for (const w of weeks) {
      monthGrandTotal = round2(monthGrandTotal + w.totalSacks);
      for (const slot of BITACORA_PRODUCTION_SLOTS) {
        const val = Number(w.slotTotals[slot.key] || 0);
        if (val > 0) {
          monthSlotTotals[slot.key] = round2((monthSlotTotals[slot.key] || 0) + val);
          monthUnitTotals[slot.unitId] = round2((monthUnitTotals[slot.unitId] || 0) + val);
          monthVarietyTotals[slot.variety] = round2(
            (monthVarietyTotals[slot.variety] || 0) + val
          );
        }
      }
    }

    return {
      cutsInMonth,
      weeks,
      monthSlotTotals,
      monthVarietyTotals,
      monthUnitTotals,
      monthGrandTotal,
    };
  }, [bitacoraProductionCuts, selectedMonth]);

  // ==================== QUERY & RANKING ANALYTICS ====================
  const queryAnalytics = useMemo(() => {
    const filteredCuts = bitacoraProductionCuts
      .filter((c) => {
        if (queryScope === 'mes' && (c.cutDate || '').slice(0, 7) !== selectedMonth) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.cutDate.localeCompare(a.cutDate));

    const moduleTotals = new Map<
      string,
      {
        key: string;
        unitId: BitacoraProductionUnitId;
        unitName: string;
        moduleLabel: string;
        fullName: string;
        sacks: number;
      }
    >();

    BITACORA_PRODUCTION_UNITS.forEach((u) => {
      u.modules.forEach((m) => {
        const k = `${u.id}-m${m.moduleNumber}`;
        moduleTotals.set(k, {
          key: k,
          unitId: u.id,
          unitName: u.name,
          moduleLabel: m.label,
          fullName: m.fullName,
          sacks: 0,
        });
      });
    });

    const varietyTotals = new Map<string, number>();
    BITACORA_PRODUCTION_VARIETIES.forEach((v) => varietyTotals.set(v, 0));

    let totalSacks = 0;
    const activeCutIds = new Set<string>();

    for (const cut of filteredCuts) {
      for (const slot of BITACORA_PRODUCTION_SLOTS) {
        if (queryUnit !== 'todas' && slot.unitId !== queryUnit) continue;
        if (queryVariety !== 'todas' && slot.variety !== queryVariety) continue;
        const val = Number(cut.entries?.[slot.key] || 0);
        if (val > 0) {
          totalSacks = round2(totalSacks + val);
          activeCutIds.add(cut.id);
          const mk = `${slot.unitId}-m${slot.moduleNumber}`;
          const mItem = moduleTotals.get(mk);
          if (mItem) mItem.sacks = round2(mItem.sacks + val);
          varietyTotals.set(slot.variety, round2((varietyTotals.get(slot.variety) || 0) + val));
        }
      }
    }

    const moduleRanking = Array.from(moduleTotals.values())
      .filter((m) => queryUnit === 'todas' || m.unitId === queryUnit)
      .sort((a, b) => b.sacks - a.sacks);

    const varietyRanking = Array.from(varietyTotals.entries())
      .map(([variety, sacks]) => ({ variety, sacks }))
      .filter((v) => queryVariety === 'todas' || v.variety === queryVariety)
      .sort((a, b) => b.sacks - a.sacks);

    const avgPerCut = activeCutIds.size > 0 ? round2(totalSacks / activeCutIds.size) : 0;
    const topVariety = varietyRanking[0]?.sacks > 0 ? varietyRanking[0] : null;
    const topModule = moduleRanking[0]?.sacks > 0 ? moduleRanking[0] : null;

    return {
      filteredCuts,
      totalSacks,
      cutsCount: filteredCuts.length,
      avgPerCut,
      topVariety,
      topModule,
      moduleRanking,
      varietyRanking,
    };
  }, [bitacoraProductionCuts, queryScope, selectedMonth, queryUnit, queryVariety]);

  // ==================== EXPORT EXCEL (Exact 4_Productividad structure) ====================
  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();

    const headerUnitRow = [
      'FECHA',
      'CONCEPTO',
      ...BITACORA_PRODUCTION_SLOTS.map((s) => s.unitName.toUpperCase()),
      'TOTAL SACOS',
    ];
    const headerModuleRow = [
      '',
      '',
      ...BITACORA_PRODUCTION_SLOTS.map((s) => s.moduleLabel.toUpperCase()),
      '',
    ];
    const headerSectionRow = [
      '',
      '',
      ...BITACORA_PRODUCTION_SLOTS.map((s) => s.sectionLabel.toUpperCase()),
      '',
    ];
    const headerVarietyRow = [
      '',
      '',
      ...BITACORA_PRODUCTION_SLOTS.map((s) => s.displayLabel.toUpperCase()),
      '',
    ];

    const bodyRows: any[][] = [
      [`PRODUCTIVIDAD POR UNIDAD, MÓDULO Y VARIEDAD — AROMA FLOWER (${selectedMonth})`],
      [],
      headerUnitRow,
      headerModuleRow,
      headerSectionRow,
      headerVarietyRow,
    ];

    monthMatrix.weeks.forEach((week, idx) => {
      week.cuts.forEach((cut) => {
        bodyRows.push([
          cut.cutDate,
          'No. DE SACOS',
          ...BITACORA_PRODUCTION_SLOTS.map((s) => Number(cut.entries?.[s.key] || 0)),
          Number(cut.totalSacks || 0),
        ]);
      });
      bodyRows.push([
        `Semana ${idx + 1} (${week.rangeLabel})`,
        'No. de sacos por semana',
        ...BITACORA_PRODUCTION_SLOTS.map((s) => Number(week.slotTotals[s.key] || 0)),
        Number(week.totalSacks || 0),
      ]);
    });

    bodyRows.push([
      `TOTAL MES ${selectedMonth}`,
      'No. de sacos por corte mes',
      ...BITACORA_PRODUCTION_SLOTS.map((s) => Number(monthMatrix.monthSlotTotals[s.key] || 0)),
      Number(monthMatrix.monthGrandTotal || 0),
    ]);

    const wsMatrix = XLSX.utils.aoa_to_sheet(bodyRows);
    XLSX.utils.book_append_sheet(wb, wsMatrix, 'Matriz Productividad');

    // Sheet 2: Resumen por Variedad y Semana
    const varHeaders = [
      'VARIEDAD',
      ...monthMatrix.weeks.map((w, i) => `Sem ${i + 1} (${w.rangeLabel})`),
      `TOTAL MES (${selectedMonth})`,
      '% PARTICIPACIÓN',
    ];
    const varRows: any[][] = [
      [`TOTAL DE SACOS POR VARIEDAD Y SEMANA — ${selectedMonth}`],
      [],
      varHeaders,
      ...BITACORA_PRODUCTION_VARIETIES.map((v) => {
        const mTotal = Number(monthMatrix.monthVarietyTotals[v] || 0);
        const pct =
          monthMatrix.monthGrandTotal > 0 ? (mTotal / monthMatrix.monthGrandTotal) * 100 : 0;
        return [
          v.toUpperCase(),
          ...monthMatrix.weeks.map((w) => Number(w.varietyTotals[v] || 0)),
          mTotal,
          `${pct.toFixed(1)}%`,
        ];
      }),
      [
        'GRAN TOTAL SACOS',
        ...monthMatrix.weeks.map((w) => Number(w.totalSacks || 0)),
        Number(monthMatrix.monthGrandTotal || 0),
        '100.0%',
      ],
    ];
    const wsVar = XLSX.utils.aoa_to_sheet(varRows);
    XLSX.utils.book_append_sheet(wb, wsVar, 'Resumen Variedades');

    XLSX.writeFile(wb, `AromaFlower_Productividad_Bitacora_${selectedMonth}.xlsx`);
  };

  // ==================== EXPORT PDF ====================
  const handleExportPdf = () => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'letter' });
    doc.setFillColor(92, 17, 37);
    doc.rect(0, 0, 279.4, 22, 'F');
    doc.setTextColor(195, 162, 93);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('AROMA FLOWER • BITÁCORA — CONTROL DE PRODUCCIÓN EN CAMPO', 12, 9);
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(13);
    doc.text(`Productividad por Unidad, Módulo y Variedad (${selectedMonth})`, 12, 16.5);
    doc.setFontSize(8.5);
    doc.text(
      `Total Mes: ${formatSacks(monthMatrix.monthGrandTotal)} sacos · ${monthMatrix.cutsInMonth.length} corte(s)`,
      267,
      16.5,
      { align: 'right' }
    );

    // Table 1: Summary by Variety & Week
    autoTable(doc, {
      startY: 27,
      head: [[
        'VARIEDAD',
        ...monthMatrix.weeks.map((w, i) => `Sem ${i + 1}\n${w.rangeLabel}`),
        'TOTAL MES',
        '%',
      ]],
      body: BITACORA_PRODUCTION_VARIETIES.map((v) => {
        const tot = Number(monthMatrix.monthVarietyTotals[v] || 0);
        const pct = monthMatrix.monthGrandTotal > 0 ? (tot / monthMatrix.monthGrandTotal) * 100 : 0;
        return [
          v,
          ...monthMatrix.weeks.map((w) => formatSacks(w.varietyTotals[v] || 0)),
          formatSacks(tot),
          `${pct.toFixed(1)}%`,
        ];
      }),
      foot: [[
        'TOTAL SACOS',
        ...monthMatrix.weeks.map((w) => formatSacks(w.totalSacks)),
        formatSacks(monthMatrix.monthGrandTotal),
        '100%',
      ]],
      theme: 'grid',
      headStyles: { fillColor: [92, 17, 37], textColor: 255, fontSize: 8 },
      footStyles: { fillColor: [0, 0, 0], textColor: [195, 162, 93], fontSize: 8.5 },
      styles: { fontSize: 7.8, cellPadding: 1.8 },
    });

    // Table 2: Breakdown by Unit & Module
    const yAfter = ((doc as any).lastAutoTable?.finalY || 110) + 8;
    const modRows = BITACORA_PRODUCTION_UNITS.flatMap((u) =>
      u.modules.map((m) => {
        const modSlots = BITACORA_PRODUCTION_SLOTS.filter(
          (s) => s.unitId === u.id && s.moduleNumber === m.moduleNumber
        );
        const modTotal = modSlots.reduce(
          (acc, s) => round2(acc + Number(monthMatrix.monthSlotTotals[s.key] || 0)),
          0
        );
        const detail = modSlots
          .map((s) => `${s.displayLabel}: ${formatSacks(monthMatrix.monthSlotTotals[s.key] || 0)}`)
          .join(' · ');
        return [u.name, m.label, formatSacks(modTotal), detail];
      })
    );

    autoTable(doc, {
      startY: yAfter > 165 ? 20 : yAfter,
      head: [['Unidad', 'Módulo', 'Sacos Mes', 'Desglose por Variedad (Sacos)']],
      body: modRows,
      theme: 'grid',
      headStyles: { fillColor: [83, 91, 40], textColor: 255, fontSize: 8 },
      styles: { fontSize: 7.5, cellPadding: 2 },
      columnStyles: { 2: { halign: 'right', fontStyle: 'bold' } },
    });

    doc.save(`AromaFlower_Productividad_Bitacora_${selectedMonth}.pdf`);
  };

  const visibleUnitsCaptura =
    unitFilterCaptura === 'todas'
      ? BITACORA_PRODUCTION_UNITS
      : BITACORA_PRODUCTION_UNITS.filter((u) => u.id === unitFilterCaptura);

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Sub-navigation bar & Quick Actions */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold text-[#000000]">
            Control de Producción por Módulo y Variedad (No. de Sacos)
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Registra el corte diario en sacos por unidad (Santa Cruz, Saúl y Tlapizaco) con acumulados semanales y mensuales automáticos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-[#FAF8F5] p-1 rounded-xl border border-stone-200">
          <button
            type="button"
            onClick={() => setSubTab('captura')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
              subTab === 'captura'
                ? 'bg-[#5C1125] text-white'
                : 'text-stone-700 hover:bg-stone-100'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5 text-[#C3A25D]" />
            <span>Captura de Corte</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('matriz')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
              subTab === 'matriz'
                ? 'bg-[#5C1125] text-white'
                : 'text-stone-700 hover:bg-stone-100'
            }`}
          >
            <Table2 className="w-3.5 h-3.5 text-[#C3A25D]" />
            <span>Matriz Semanal / Mes</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('consulta')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
              subTab === 'consulta'
                ? 'bg-[#5C1125] text-white'
                : 'text-stone-700 hover:bg-stone-100'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 text-[#C3A25D]" />
            <span>Consulta e Historial</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {notice && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
            notice.type === 'success'
              ? 'bg-[#f7f8f2] border-[#dce4bf] text-[#535B28]'
              : 'bg-[#fbf2f4] border-[#ebccd4] text-[#5C1125]'
          }`}
        >
          <span className="flex items-center gap-2">
            {notice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            {notice.text}
          </span>
          <button type="button" onClick={() => setNotice(null)} className="p-0.5 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Self-healing SQL Banner if table missing in Supabase */}
      {showSqlBanner && (
        <div className="bg-[#fcfaf4] border border-[#C3A25D] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div>
            <p className="font-bold text-[#5C1125]">
              Tabla "bitacora_production_cuts" pendiente en Supabase
            </p>
            <p className="text-stone-600 mt-0.5">
              Copia este SQL y ejecútalo en Supabase &rarr; SQL Editor &rarr; Run para respaldar tus cortes en la nube.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(BITACORA_PRODUCTION_SQL);
              setCopiedSql(true);
              setTimeout(() => setCopiedSql(false), 2600);
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#5C1125] text-white font-bold cursor-pointer shrink-0"
          >
            {copiedSql ? (
              <Check className="w-3.5 h-3.5 text-[#C3A25D]" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#C3A25D]" />
            )}
            <span>{copiedSql ? 'SQL Copiado' : 'Copiar SQL'}</span>
          </button>
        </div>
      )}

      {/* ==================== TAB 1: CAPTURA DE CORTE ==================== */}
      {subTab === 'captura' && (
        <div className="space-y-4">
          {/* Cut Metadata & Live Summary */}
          <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Fecha de Corte
                </label>
                <input
                  type="date"
                  value={cutDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs sm:text-sm font-bold bg-white tabular-nums"
                />
                {editingCutId && (
                  <p className="text-[11px] font-semibold text-[#535B28] mt-1">
                    Editando corte guardado de esta fecha
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Responsable del Corte
                </label>
                <input
                  type="text"
                  value={responsibleName}
                  onChange={(e) => setResponsibleName(e.target.value)}
                  placeholder="Nombre del encargado"
                  className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs sm:text-sm bg-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Observaciones del Corte (opcional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ej. Corte de mañana, clima nublado, pico de floración..."
                  className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs sm:text-sm bg-white"
                />
              </div>
            </div>

            {/* Live Unit Totals Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 pt-3 border-t border-stone-100">
              <div className="p-3 rounded-xl bg-[#FAF8F5] border border-stone-200">
                <span className="text-[11px] font-bold text-stone-500 uppercase">Santa Cruz</span>
                <p className="text-xl font-black text-[#000000] tabular-nums mt-0.5">
                  {formatSacks(draftSummary.unitTotals.santa_cruz || 0)}{' '}
                  <span className="text-xs font-semibold text-stone-500">sacos</span>
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#FAF8F5] border border-stone-200">
                <span className="text-[11px] font-bold text-stone-500 uppercase">Saúl</span>
                <p className="text-xl font-black text-[#000000] tabular-nums mt-0.5">
                  {formatSacks(draftSummary.unitTotals.saul || 0)}{' '}
                  <span className="text-xs font-semibold text-stone-500">sacos</span>
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#FAF8F5] border border-stone-200">
                <span className="text-[11px] font-bold text-stone-500 uppercase">Tlapizaco</span>
                <p className="text-xl font-black text-[#000000] tabular-nums mt-0.5">
                  {formatSacks(draftSummary.unitTotals.tlapizaco || 0)}{' '}
                  <span className="text-xs font-semibold text-stone-500">sacos</span>
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#5C1125] text-white border border-[#C3A25D]/40">
                <span className="text-[11px] font-bold text-[#C3A25D] uppercase">
                  Total Corte ({cutDate})
                </span>
                <p className="text-xl font-black tabular-nums mt-0.5">
                  {formatSacks(draftSummary.totalSacks)}{' '}
                  <span className="text-xs font-semibold text-[#d6be83]">sacos</span>
                </p>
              </div>
            </div>

            {/* Unit filter & Save Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'todas', label: 'Todas las Unidades' },
                    { id: 'santa_cruz', label: 'Santa Cruz' },
                    { id: 'saul', label: 'Saúl' },
                    { id: 'tlapizaco', label: 'Tlapizaco' },
                  ] as const
                ).map((btn) => (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => setUnitFilterCaptura(btn.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                      unitFilterCaptura === btn.id
                        ? 'bg-[#000000] text-[#C3A25D] border-[#000000]'
                        : 'bg-[#FAF8F5] text-stone-700 border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetForm}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 text-xs font-bold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Limpiar</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveCut}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5C1125] hover:bg-[#430c1b] text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-4 h-4 text-[#C3A25D]" />
                  <span>
                    {saving
                      ? 'Guardando...'
                      : editingCutId
                      ? 'Actualizar Corte'
                      : 'Guardar Corte del Día'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Unit -> Module -> Variety Input Cards */}
          <div className="space-y-4">
            {visibleUnitsCaptura.map((unit) => {
              const unitTotal = draftSummary.unitTotals[unit.id] || 0;
              return (
                <div
                  key={unit.id}
                  className="bg-white rounded-2xl border border-stone-200 overflow-hidden"
                >
                  <div className="px-5 py-3.5 bg-[#FAF8F5] border-b border-stone-200 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Layers className="w-4 h-4 text-[#5C1125]" />
                      <h3 className="text-sm font-extrabold text-[#000000] uppercase tracking-wide">
                        Unidad {unit.name}
                      </h3>
                    </div>
                    <span className="text-xs font-black text-[#5C1125] tabular-nums">
                      Subtotal: {formatSacks(unitTotal)} sacos
                    </span>
                  </div>

                  <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {unit.modules.map((mod) => {
                      const modSlots = BITACORA_PRODUCTION_SLOTS.filter(
                        (s) => s.unitId === unit.id && s.moduleNumber === mod.moduleNumber
                      );
                      const modTotal = modSlots.reduce(
                        (acc, s) => round2(acc + Number(draftNumericEntries[s.key] || 0)),
                        0
                      );
                      return (
                        <div
                          key={`${unit.id}-m${mod.moduleNumber}`}
                          className="rounded-xl border border-stone-200 bg-[#FAF8F5]/60 p-3.5 space-y-3"
                        >
                          <div className="flex items-center justify-between border-b border-stone-200 pb-2">
                            <span className="text-xs font-extrabold text-[#535B28] uppercase">
                              {unit.name} · {mod.label}
                            </span>
                            <span className="text-xs font-black text-[#000000] tabular-nums">
                              {formatSacks(modTotal)} sacos
                            </span>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                            {modSlots.map((slot) => {
                              const rawVal = draftInputs[slot.key] ?? '';
                              const hasValue = parseDecimalPos(rawVal) > 0;
                              return (
                                <label
                                  key={slot.key}
                                  className={`block p-2.5 rounded-xl border transition ${
                                    hasValue
                                      ? 'bg-white border-[#5C1125]/50 shadow-2xs'
                                      : 'bg-white border-stone-200'
                                  }`}
                                >
                                  <span className="block text-[11px] font-extrabold text-[#000000] truncate">
                                    {slot.displayLabel}
                                  </span>
                                  <span className="block text-[10px] text-stone-400 mb-1">
                                    {slot.sectionLabel} · Sacos
                                  </span>
                                  <input
                                    type="text"
                                    inputMode="decimal"
                                    placeholder="0"
                                    value={rawVal}
                                    onChange={(e) => {
                                      const cleaned = e.target.value
                                        .replace(',', '.')
                                        .replace(/[^0-9.]/g, '');
                                      setDraftInputs((prev) => ({
                                        ...prev,
                                        [slot.key]: cleaned,
                                      }));
                                    }}
                                    className="no-spinner w-full px-2.5 py-1.5 border border-stone-300 rounded-lg text-sm font-black text-right text-[#5C1125] bg-[#FAF8F5] focus:bg-white focus:ring-2 focus:ring-[#5C1125] focus:outline-hidden tabular-nums"
                                  />
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live Variety Summary Strip for Current Cut */}
          {draftSummary.totalSacks > 0 && (
            <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5">
              <h3 className="text-xs sm:text-sm font-extrabold text-[#000000] mb-3 flex items-center gap-2">
                <Flower2 className="w-4 h-4 text-[#5C1125]" />
                <span>Resumen de Sacos por Variedad en este Corte ({cutDate})</span>
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                {BITACORA_PRODUCTION_VARIETIES.map((v) => {
                  const qty = draftSummary.varietyTotals[v] || 0;
                  return (
                    <div
                      key={v}
                      className={`p-2.5 rounded-xl border text-center ${
                        qty > 0
                          ? 'bg-[#fbf2f4] border-[#ebccd4]'
                          : 'bg-[#FAF8F5] border-stone-200 opacity-60'
                      }`}
                    >
                      <span className="block text-[10px] font-bold text-stone-600 truncate">
                        {v}
                      </span>
                      <span
                        className={`text-sm font-black tabular-nums ${
                          qty > 0 ? 'text-[#5C1125]' : 'text-stone-400'
                        }`}
                      >
                        {formatSacks(qty)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: MATRIZ SEMANAL Y MENSUAL ==================== */}
      {subTab === 'matriz' && (
        <div className="space-y-5">
          {/* Controls & Export */}
          <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <Calendar className="w-4 h-4 text-[#5C1125]" />
              <label className="text-xs font-bold text-stone-700">Mes de Consulta:</label>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-3 py-1.5 border border-stone-300 rounded-lg text-xs font-bold bg-white tabular-nums"
              />
              <span className="text-xs text-stone-500 font-semibold tabular-nums">
                {monthMatrix.cutsInMonth.length} corte(s) ·{' '}
                <strong className="text-[#5C1125]">
                  {formatSacks(monthMatrix.monthGrandTotal)} sacos
                </strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportExcel}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#535B28] hover:bg-[#3f461e] text-white text-xs font-bold cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#C3A25D]" />
                <span>Exportar Excel</span>
              </button>
              <button
                type="button"
                onClick={handleExportPdf}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#C3A25D] hover:bg-[#d6be83] text-[#000000] text-xs font-bold cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                <span>Exportar PDF</span>
              </button>
            </div>
          </div>

          {monthMatrix.cutsInMonth.length === 0 ? (
            <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center space-y-2">
              <p className="text-sm font-bold text-[#000000]">
                Sin cortes registrados en {selectedMonth}
              </p>
              <p className="text-xs text-stone-500">
                Captura tu primer corte en la pestaña "Captura de Corte" para generar automáticamente la matriz semanal y mensual.
              </p>
            </div>
          ) : (
            <>
              {/* Full Matrix Table mirroring 4_Productividad.csv */}
              <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
                <div className="px-4 py-3 bg-[#FAF8F5] border-b border-stone-200 flex items-center justify-between">
                  <h3 className="text-xs sm:text-sm font-extrabold text-[#000000]">
                    Productividad por Unidad, Módulo y Variedad ({selectedMonth})
                  </h3>
                  <span className="text-[11px] text-stone-500">
                    Desliza horizontalmente para ver las 3 unidades
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead>
                      {/* Row 1: Units */}
                      <tr className="bg-[#000000] text-[#C3A25D] font-extrabold text-center">
                        <th
                          rowSpan={3}
                          className="sticky left-0 z-20 bg-[#000000] text-left px-3 py-2 border-r border-stone-700 min-w-[130px]"
                        >
                          FECHA / SEMANA
                        </th>
                        <th colSpan={15} className="py-1.5 px-2 border-r border-stone-700">
                          SANTA CRUZ
                        </th>
                        <th colSpan={7} className="py-1.5 px-2 border-r border-stone-700">
                          SAÚL
                        </th>
                        <th colSpan={6} className="py-1.5 px-2 border-r border-stone-700">
                          TLAPIZACO
                        </th>
                        <th rowSpan={3} className="px-3 py-2 min-w-[82px]">
                          TOTAL
                        </th>
                      </tr>
                      {/* Row 2: Modules */}
                      <tr className="bg-[#5C1125] text-white font-bold text-center">
                        <th colSpan={9} className="py-1 px-1.5 border-r border-[#7c1d35]">
                          Módulo 1 (Sec. A y B)
                        </th>
                        <th colSpan={6} className="py-1 px-1.5 border-r border-[#7c1d35]">
                          Módulo 2 (Sec. A y B)
                        </th>
                        <th colSpan={1} className="py-1 px-1.5 border-r border-[#7c1d35]">
                          Mód. 1
                        </th>
                        <th colSpan={6} className="py-1 px-1.5 border-r border-[#7c1d35]">
                          Módulo 2 (Sec. A y B)
                        </th>
                        <th colSpan={2} className="py-1 px-1.5 border-r border-[#7c1d35]">
                          Mód. 1
                        </th>
                        <th colSpan={2} className="py-1 px-1.5 border-r border-[#7c1d35]">
                          Mód. 2
                        </th>
                        <th colSpan={2} className="py-1 px-1.5 border-r border-[#7c1d35]">
                          Mód. 3
                        </th>
                      </tr>
                      {/* Row 3: Varieties */}
                      <tr className="bg-[#FAF8F5] text-stone-700 font-bold border-b border-stone-200 text-center">
                        {BITACORA_PRODUCTION_SLOTS.map((slot) => (
                          <th
                            key={slot.key}
                            className="py-2 px-1.5 border-r border-stone-200 whitespace-nowrap min-w-[68px]"
                          >
                            {slot.displayLabel}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {monthMatrix.weeks.map((week, wIdx) => (
                        <React.Fragment key={week.weekKey}>
                          {week.cuts.map((cut) => (
                            <tr key={cut.id} className="hover:bg-[#FAF8F5]">
                              <td className="sticky left-0 z-10 bg-white px-3 py-2 font-bold text-[#000000] border-r border-stone-200 whitespace-nowrap tabular-nums">
                                <button
                                  type="button"
                                  onClick={() => loadCutIntoForm(cut)}
                                  className="hover:text-[#5C1125] hover:underline cursor-pointer"
                                  title="Clic para editar este corte"
                                >
                                  {cut.cutDate}
                                </button>
                              </td>
                              {BITACORA_PRODUCTION_SLOTS.map((slot) => {
                                const val = Number(cut.entries?.[slot.key] || 0);
                                return (
                                  <td
                                    key={slot.key}
                                    className={`px-1.5 py-2 text-center border-r border-stone-100 tabular-nums ${
                                      val > 0 ? 'font-bold text-[#000000]' : 'text-stone-300'
                                    }`}
                                  >
                                    {val > 0 ? formatSacks(val) : '0'}
                                  </td>
                                );
                              })}
                              <td className="px-3 py-2 text-right font-black text-[#5C1125] tabular-nums">
                                {formatSacks(cut.totalSacks)}
                              </td>
                            </tr>
                          ))}

                          {/* Weekly subtotal row */}
                          <tr className="bg-[#f7f8f2] border-y border-[#dce4bf] font-extrabold">
                            <td className="sticky left-0 z-10 bg-[#f7f8f2] px-3 py-2 text-[#535B28] border-r border-[#dce4bf] whitespace-nowrap">
                              Sem {wIdx + 1} ({week.rangeLabel})
                            </td>
                            {BITACORA_PRODUCTION_SLOTS.map((slot) => {
                              const val = Number(week.slotTotals[slot.key] || 0);
                              return (
                                <td
                                  key={slot.key}
                                  className={`px-1.5 py-2 text-center border-r border-[#dce4bf]/70 tabular-nums ${
                                    val > 0 ? 'text-[#535B28]' : 'text-stone-400'
                                  }`}
                                >
                                  {formatSacks(val)}
                                </td>
                              );
                            })}
                            <td className="px-3 py-2 text-right text-[#535B28] tabular-nums">
                              {formatSacks(week.totalSacks)}
                            </td>
                          </tr>
                        </React.Fragment>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-[#000000] text-white font-black">
                        <td className="sticky left-0 z-10 bg-[#000000] px-3 py-2.5 text-[#C3A25D] border-r border-stone-700 whitespace-nowrap">
                          TOTAL MES ({selectedMonth})
                        </td>
                        {BITACORA_PRODUCTION_SLOTS.map((slot) => (
                          <td
                            key={slot.key}
                            className="px-1.5 py-2.5 text-center border-r border-stone-800 tabular-nums"
                          >
                            {formatSacks(monthMatrix.monthSlotTotals[slot.key] || 0)}
                          </td>
                        ))}
                        <td className="px-3 py-2.5 text-right text-[#C3A25D] tabular-nums">
                          {formatSacks(monthMatrix.monthGrandTotal)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Right-side Summary from Excel: Total de sacos por variedad y semana */}
              <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
                <div className="px-4 py-3 bg-[#FAF8F5] border-b border-stone-200">
                  <h3 className="text-xs sm:text-sm font-extrabold text-[#000000]">
                    Total de Sacos por Variedad y Semana ({selectedMonth})
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#FAF8F5] border-b border-stone-200 text-[11px] font-bold text-stone-500">
                        <th className="py-2.5 pl-4 pr-2">Variedad</th>
                        {monthMatrix.weeks.map((w, i) => (
                          <th key={w.weekKey} className="py-2.5 px-2 text-right whitespace-nowrap">
                            Sem {i + 1} ({w.rangeLabel})
                          </th>
                        ))}
                        <th className="py-2.5 px-2 text-right whitespace-nowrap">Total Mes</th>
                        <th className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">% Mes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {BITACORA_PRODUCTION_VARIETIES.map((v) => {
                        const mTot = Number(monthMatrix.monthVarietyTotals[v] || 0);
                        const pct =
                          monthMatrix.monthGrandTotal > 0
                            ? (mTot / monthMatrix.monthGrandTotal) * 100
                            : 0;
                        return (
                          <tr key={v} className="hover:bg-[#FAF8F5]/70">
                            <td className="py-2 pl-4 pr-2 font-bold text-[#000000]">{v}</td>
                            {monthMatrix.weeks.map((w) => {
                              const wt = Number(w.varietyTotals[v] || 0);
                              return (
                                <td
                                  key={w.weekKey}
                                  className={`py-2 px-2 text-right tabular-nums ${
                                    wt > 0 ? 'font-semibold text-stone-800' : 'text-stone-300'
                                  }`}
                                >
                                  {formatSacks(wt)}
                                </td>
                              );
                            })}
                            <td className="py-2 px-2 text-right font-black text-[#5C1125] tabular-nums">
                              {formatSacks(mTot)}
                            </td>
                            <td className="py-2 pl-2 pr-4 text-right text-stone-600 font-semibold tabular-nums">
                              {pct.toFixed(1)}%
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="bg-[#FAF8F5] border-t-2 border-stone-200 font-black">
                        <td className="py-2.5 pl-4 pr-2 text-[#5C1125]">GRAN TOTAL SACOS</td>
                        {monthMatrix.weeks.map((w) => (
                          <td key={w.weekKey} className="py-2.5 px-2 text-right tabular-nums">
                            {formatSacks(w.totalSacks)}
                          </td>
                        ))}
                        <td className="py-2.5 px-2 text-right text-[#5C1125] tabular-nums">
                          {formatSacks(monthMatrix.monthGrandTotal)}
                        </td>
                        <td className="py-2.5 pl-2 pr-4 text-right tabular-nums">100.0%</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ==================== TAB 3: CONSULTA POR MÓDULO, VARIEDAD E HISTORIAL ==================== */}
      {subTab === 'consulta' && (
        <div className="space-y-5">
          {/* Filters Bar */}
          <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 bg-[#FAF8F5] p-1 rounded-xl border border-stone-200">
              <button
                type="button"
                onClick={() => setQueryScope('mes')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  queryScope === 'mes' ? 'bg-[#5C1125] text-white' : 'text-stone-600'
                }`}
              >
                Por Mes
              </button>
              <button
                type="button"
                onClick={() => setQueryScope('todo')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  queryScope === 'todo' ? 'bg-[#5C1125] text-white' : 'text-stone-600'
                }`}
              >
                Todo el Historial
              </button>
            </div>

            {queryScope === 'mes' && (
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-2.5 py-1.5 border border-stone-300 rounded-lg text-xs font-bold bg-white tabular-nums"
              />
            )}

            <select
              value={queryUnit}
              onChange={(e) => setQueryUnit(e.target.value as any)}
              className="px-3 py-1.5 border border-stone-300 rounded-lg text-xs font-bold bg-white"
            >
              <option value="todas">Todas las Unidades</option>
              <option value="santa_cruz">Santa Cruz</option>
              <option value="saul">Saúl</option>
              <option value="tlapizaco">Tlapizaco</option>
            </select>

            <select
              value={queryVariety}
              onChange={(e) => setQueryVariety(e.target.value)}
              className="px-3 py-1.5 border border-stone-300 rounded-lg text-xs font-bold bg-white"
            >
              <option value="todas">Todas las Variedades</option>
              {BITACORA_PRODUCTION_VARIETIES.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-white border border-stone-200">
              <p className="text-[11px] font-bold text-stone-500 uppercase">Total Sacos</p>
              <p className="text-2xl font-black text-[#5C1125] tabular-nums mt-1">
                {formatSacks(queryAnalytics.totalSacks)}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-stone-200">
              <p className="text-[11px] font-bold text-stone-500 uppercase">Cortes Registrados</p>
              <p className="text-2xl font-black text-[#000000] tabular-nums mt-1">
                {queryAnalytics.cutsCount}
              </p>
              <p className="text-[11px] text-stone-500 mt-0.5 tabular-nums">
                Promedio: {formatSacks(queryAnalytics.avgPerCut)} sacos/corte
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-stone-200">
              <p className="text-[11px] font-bold text-stone-500 uppercase">Módulo Más Productivo</p>
              <p className="text-base font-black text-[#535B28] mt-1 truncate">
                {queryAnalytics.topModule ? queryAnalytics.topModule.fullName : '—'}
              </p>
              <p className="text-[11px] text-stone-500 tabular-nums">
                {queryAnalytics.topModule
                  ? `${formatSacks(queryAnalytics.topModule.sacks)} sacos`
                  : 'Sin datos'}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-stone-200">
              <p className="text-[11px] font-bold text-stone-500 uppercase">Variedad Líder</p>
              <p className="text-base font-black text-[#000000] mt-1 truncate">
                {queryAnalytics.topVariety ? queryAnalytics.topVariety.variety : '—'}
              </p>
              <p className="text-[11px] text-stone-500 tabular-nums">
                {queryAnalytics.topVariety
                  ? `${formatSacks(queryAnalytics.topVariety.sacks)} sacos`
                  : 'Sin datos'}
              </p>
            </div>
          </div>

          {/* Module & Variety Rankings */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 space-y-3">
              <h3 className="text-sm font-extrabold text-[#000000]">
                Producción por Módulo (Sacos)
              </h3>
              <div className="space-y-2.5">
                {queryAnalytics.moduleRanking.map((m) => {
                  const pct =
                    queryAnalytics.totalSacks > 0
                      ? (m.sacks / queryAnalytics.totalSacks) * 100
                      : 0;
                  return (
                    <div key={m.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-stone-800">{m.fullName}</span>
                        <span className="font-black text-[#5C1125] tabular-nums">
                          {formatSacks(m.sacks)} sacos{' '}
                          <span className="text-stone-400 font-semibold">({pct.toFixed(1)}%)</span>
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-stone-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#5C1125]"
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 space-y-3">
              <h3 className="text-sm font-extrabold text-[#000000]">
                Producción por Variedad (Sacos)
              </h3>
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {queryAnalytics.varietyRanking.map((v) => {
                  const pct =
                    queryAnalytics.totalSacks > 0
                      ? (v.sacks / queryAnalytics.totalSacks) * 100
                      : 0;
                  return (
                    <div key={v.variety} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-stone-800">{v.variety}</span>
                        <span className="font-black text-[#535B28] tabular-nums">
                          {formatSacks(v.sacks)} sacos{' '}
                          <span className="text-stone-400 font-semibold">({pct.toFixed(1)}%)</span>
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-stone-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#535B28]"
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* History Table */}
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
            <div className="px-4 py-3 bg-[#FAF8F5] border-b border-stone-200">
              <h3 className="text-xs sm:text-sm font-extrabold text-[#000000]">
                Historial de Cortes Registrados
              </h3>
            </div>
            {queryAnalytics.filteredCuts.length === 0 ? (
              <div className="p-6 text-center text-xs text-stone-500">
                No hay cortes registrados para el filtro seleccionado.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#FAF8F5] border-b border-stone-200 text-[11px] font-bold text-stone-500">
                      <th className="py-2.5 pl-4 pr-2">Fecha</th>
                      <th className="py-2.5 px-2 text-right">Santa Cruz</th>
                      <th className="py-2.5 px-2 text-right">Saúl</th>
                      <th className="py-2.5 px-2 text-right">Tlapizaco</th>
                      <th className="py-2.5 px-2 text-right">Total Sacos</th>
                      <th className="py-2.5 px-2">Responsable</th>
                      <th className="py-2.5 pl-2 pr-4 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {queryAnalytics.filteredCuts.map((cut) => (
                      <tr key={cut.id} className="hover:bg-[#FAF8F5]/70">
                        <td className="py-2.5 pl-4 pr-2 font-bold text-[#000000] tabular-nums whitespace-nowrap">
                          {cut.cutDate}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-stone-700">
                          {formatSacks(cut.unitTotals?.santa_cruz || 0)}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-stone-700">
                          {formatSacks(cut.unitTotals?.saul || 0)}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-stone-700">
                          {formatSacks(cut.unitTotals?.tlapizaco || 0)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-black text-[#5C1125] tabular-nums">
                          {formatSacks(cut.totalSacks)}
                        </td>
                        <td className="py-2.5 px-2 text-stone-600 max-w-[160px] truncate">
                          {cut.responsibleName || cut.createdBy || '—'}
                        </td>
                        <td className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">
                          {confirmDeleteId === cut.id ? (
                            <span className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleDeleteCut(cut.id)}
                                className="px-2 py-1 rounded bg-[#5C1125] text-white text-[11px] font-bold cursor-pointer"
                              >
                                Confirmar
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded bg-stone-200 text-stone-700 text-[11px] font-semibold cursor-pointer"
                              >
                                Cancelar
                              </button>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => loadCutIntoForm(cut)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 font-semibold text-[11px] cursor-pointer"
                              >
                                <Edit3 className="w-3 h-3 text-[#5C1125]" />
                                <span>Editar</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(cut.id)}
                                className="p-1.5 rounded-lg text-stone-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                                title="Eliminar corte"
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
