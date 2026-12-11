import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Tags,
  Upload,
  FileSpreadsheet,
  FileText,
  Download,
  Plus,
  Search,
  X,
  Edit3,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Building2,
  FlaskConical,
  Copy,
  RefreshCw,
  ArrowDownUp,
  BadgeDollarSign,
} from 'lucide-react';
import { useGreenhouse } from '../../context/GreenhouseContext';
import { SupplyPriceListItem } from '../../types/greenhouse';
import { AromaFlowersLogo } from '../common/AromaFlowersLogo';

const SUPPLY_PRICE_LIST_SQL = `-- Tabla Lista de Precios de Insumos (Aroma Flower)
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

CREATE INDEX IF NOT EXISTS idx_supply_price_list_supplier
    ON supply_price_list (supplier_name, product_name);

ALTER TABLE supply_price_list ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "aroma_flower_full_access" ON supply_price_list;
CREATE POLICY "aroma_flower_full_access"
    ON supply_price_list
    FOR ALL
    TO anon, authenticated
    USING (true)
    WITH CHECK (true);`;

type ParsedPriceRow = Omit<SupplyPriceListItem, 'id' | 'createdAt' | 'updatedAt'>;

// Repair classic MacRoman-saved-as-UTF-8/Latin1 mojibake found in Excel Mac CSV exports
// e.g. Presentaci—n -> Presentación, Pl‡stico -> Plástico, benŽficos -> benéficos, Bœfalo -> Búfalo
const fixSpanishEncoding = (raw: string): string => {
  if (!raw) return '';
  let text = String(raw).trim();
  const replacements: Array<[RegExp, string]> = [
    [/\u2014/g, 'ó'], // — (MacRoman 0x97 -> ó)
    [/\u2021/g, 'á'], // ‡ (MacRoman 0x87 -> á)
    [/\u017d/g, 'é'], // Ž (MacRoman 0x8E -> é)
    [/\u0153/g, 'ú'], // œ (MacRoman 0x9C -> ú)
    [/\u2019/g, 'í'], // ’ (MacRoman 0x92 -> í)
    [/\u2013/g, 'ñ'], // – (MacRoman 0x96 -> ñ)
    [/\u0087/g, 'á'],
    [/\u008e/g, 'é'],
    [/\u0092/g, 'í'],
    [/\u0097/g, 'ó'],
    [/\u009c/g, 'ú'],
    [/\u0096/g, 'ñ'],
    [/Ã¡/g, 'á'],
    [/Ã©/g, 'é'],
    [/Ã­/g, 'í'],
    [/Ã³/g, 'ó'],
    [/Ãº/g, 'ú'],
    [/Ã±/g, 'ñ'],
    [/Ã/g, 'Á'],
    [/Ã‰/g, 'É'],
    [/Ã/g, 'Í'],
    [/Ã“/g, 'Ó'],
    [/Ãš/g, 'Ú'],
    [/Ã‘/g, 'Ñ'],
  ];
  for (const [pattern, target] of replacements) {
    text = text.replace(pattern, target);
  }
  return text.replace(/\s+/g, ' ').trim();
};

const normalizeHeaderKey = (header: string): string =>
  fixSpanishEncoding(header)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const parsePriceCell = (raw: unknown): number | null => {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw >= 0 ? Number(raw.toFixed(2)) : null;
  }
  const str = String(raw).trim();
  if (!str) return null;
  const cleaned = str.replace(/[$,\sMXNmxn]/g, '');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) && num >= 0 ? Number(num.toFixed(2)) : null;
};

// Lightweight RFC-4180 CSV parser handling quotes, commas inside "$1,095.00", and CRLF/CR/LF
const parseCsvTextToMatrix = (text: string): string[][] => {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(field);
      field = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(field);
      rows.push(currentRow);
      currentRow = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(field);
      rows.push(currentRow);
      currentRow = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || currentRow.length > 0) {
    currentRow.push(field);
    rows.push(currentRow);
  }
  return rows.filter((r) => r.some((cell) => String(cell || '').trim().length > 0));
};

const mapMatrixToPriceRows = (matrix: unknown[][]): ParsedPriceRow[] => {
  if (matrix.length < 2) return [];
  const headerRow = matrix[0].map((h) => normalizeHeaderKey(String(h ?? '')));

  const findCol = (matchers: string[], fallbackIndex: number): number => {
    const idx = headerRow.findIndex((h) => matchers.some((m) => h.includes(m)));
    return idx >= 0 ? idx : fallbackIndex;
  };

  const supplierIdx = findCol(['proveedor', 'supplier', 'distribuidor'], 0);
  const productIdx = findCol(['producto', 'insumo', 'nombre', 'articulo'], 1);
  const presIdx = findCol(['presentacion', 'empaque', 'unidad', 'medida'], 2);
  const priceIdx = findCol(['precio', 'costo', 'mxn', 'importe'], 3);
  const obsIdx = findCol(['observacion', 'nota', 'comentario'], 4);
  const ingIdx = findCol(['ingrediente', 'composicion', 'activo', 'formula'], 5);
  const objIdx = findCol(['objetivo', 'plaga', 'enfermedad', 'blanco', 'para que sirve'], 6);

  const parsed: ParsedPriceRow[] = [];
  for (let i = 1; i < matrix.length; i++) {
    const row = matrix[i];
    if (!row || row.every((c) => String(c ?? '').trim() === '')) continue;

    const productName = fixSpanishEncoding(String(row[productIdx] ?? ''));
    if (!productName) continue;

    const supplierName =
      fixSpanishEncoding(String(row[supplierIdx] ?? '')) || 'Proveedor no especificado';
    const presentation =
      fixSpanishEncoding(String(row[presIdx] ?? '')) || 'No especificada';
    const priceMxn = parsePriceCell(row[priceIdx]);
    const observations = fixSpanishEncoding(String(row[obsIdx] ?? ''));
    const activeIngredient = fixSpanishEncoding(String(row[ingIdx] ?? ''));
    const objective = fixSpanishEncoding(String(row[objIdx] ?? ''));

    parsed.push({
      supplierName,
      productName,
      presentation,
      priceMxn,
      observations,
      activeIngredient,
      objective,
    });
  }
  return parsed;
};

const fmtMoney = (n: number | null) =>
  n === null || !Number.isFinite(n)
    ? 'Por confirmar'
    : `$${n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const PriceListView: React.FC = () => {
  const {
    supplyPriceList,
    saveSupplyPriceListItem,
    importSupplyPriceList,
    deleteSupplyPriceListItem,
    clearSupplyPriceList,
    refreshFromSupabase,
  } = useGreenhouse();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [supplierFilter, setSupplierFilter] = useState<string>('ALL');
  const [onlyPendingPrice, setOnlyPendingPrice] = useState(false);
  const [onlyComparable, setOnlyComparable] = useState(false);
  const [sortBy, setSortBy] = useState<'supplier' | 'product' | 'price_asc' | 'price_desc'>('supplier');

  // Form / Edit Modal state
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [supplierName, setSupplierName] = useState('');
  const [productName, setProductName] = useState('');
  const [presentation, setPresentation] = useState('');
  const [priceText, setPriceText] = useState('');
  const [observations, setObservations] = useState('');
  const [activeIngredient, setActiveIngredient] = useState('');
  const [objective, setObjective] = useState('');
  const [isSavingItem, setIsSavingItem] = useState(false);

  // Import Preview Modal state
  const [importPreviewRows, setImportPreviewRows] = useState<ParsedPriceRow[] | null>(null);
  const [importFileName, setImportFileName] = useState('');
  const [importMode, setImportMode] = useState<'replace' | 'append'>('replace');
  const [isImporting, setIsImporting] = useState(false);

  // Delete / Clear confirmations (never window.confirm)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [isClearingAll, setIsClearingAll] = useState(false);

  // Feedback & SQL Helper
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'warn' | 'err'; text: string } | null>(null);
  const [needsSqlTable, setNeedsSqlTable] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const showToast = (type: 'ok' | 'warn' | 'err', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 5500);
  };

  // Unique suppliers list
  const supplierOptions = useMemo(() => {
    const counts = new Map<string, number>();
    supplyPriceList.forEach((item) => {
      const key = item.supplierName || 'Proveedor no especificado';
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0], 'es'));
  }, [supplyPriceList]);

  // Detect duplicate products across suppliers/presentations and lowest price per product name
  const productPriceStats = useMemo(() => {
    const byName = new Map<string, { count: number; minPrice: number | null }>();
    supplyPriceList.forEach((item) => {
      const key = item.productName.trim().toLowerCase();
      const prev = byName.get(key) || { count: 0, minPrice: null };
      prev.count += 1;
      if (item.priceMxn !== null && item.priceMxn > 0) {
        if (prev.minPrice === null || item.priceMxn < prev.minPrice) {
          prev.minPrice = item.priceMxn;
        }
      }
      byName.set(key, prev);
    });
    return byName;
  }, [supplyPriceList]);

  // KPIs
  const kpis = useMemo(() => {
    const priced = supplyPriceList.filter((i) => i.priceMxn !== null && i.priceMxn > 0);
    const pending = supplyPriceList.filter((i) => i.priceMxn === null);
    const avgPrice =
      priced.length > 0
        ? priced.reduce((acc, i) => acc + (i.priceMxn || 0), 0) / priced.length
        : 0;
    const comparableCount = Array.from(productPriceStats.values()).filter((s) => s.count > 1).length;
    return {
      total: supplyPriceList.length,
      suppliers: supplierOptions.length,
      avgPrice,
      pending: pending.length,
      comparableCount,
    };
  }, [supplyPriceList, supplierOptions, productPriceStats]);

  // Filtered & sorted rows
  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = supplyPriceList.filter((item) => {
      if (supplierFilter !== 'ALL' && item.supplierName !== supplierFilter) return false;
      if (onlyPendingPrice && item.priceMxn !== null) return false;
      if (onlyComparable) {
        const stats = productPriceStats.get(item.productName.trim().toLowerCase());
        if (!stats || stats.count < 2) return false;
      }
      if (!q) return true;
      return (
        item.productName.toLowerCase().includes(q) ||
        item.supplierName.toLowerCase().includes(q) ||
        item.activeIngredient.toLowerCase().includes(q) ||
        (item.objective || '').toLowerCase().includes(q) ||
        item.presentation.toLowerCase().includes(q) ||
        item.observations.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'product') {
        return a.productName.localeCompare(b.productName, 'es');
      }
      if (sortBy === 'price_asc') {
        const pa = a.priceMxn ?? Number.MAX_SAFE_INTEGER;
        const pb = b.priceMxn ?? Number.MAX_SAFE_INTEGER;
        return pa - pb;
      }
      if (sortBy === 'price_desc') {
        const pa = a.priceMxn ?? -1;
        const pb = b.priceMxn ?? -1;
        return pb - pa;
      }
      const supCmp = a.supplierName.localeCompare(b.supplierName, 'es');
      return supCmp !== 0 ? supCmp : a.productName.localeCompare(b.productName, 'es');
    });
  }, [supplyPriceList, supplierFilter, onlyPendingPrice, onlyComparable, searchQuery, sortBy, productPriceStats]);

  // Open add/edit modal
  const openCreateModal = () => {
    setEditingId(null);
    setSupplierName(supplierFilter !== 'ALL' ? supplierFilter : '');
    setProductName('');
    setPresentation('');
    setPriceText('');
    setObservations('');
    setActiveIngredient('');
    setObjective('');
    setShowFormModal(true);
  };

  const openEditModal = (item: SupplyPriceListItem) => {
    setEditingId(item.id);
    setSupplierName(item.supplierName);
    setProductName(item.productName);
    setPresentation(item.presentation);
    setPriceText(item.priceMxn !== null ? String(item.priceMxn) : '');
    setObservations(item.observations);
    setActiveIngredient(item.activeIngredient);
    setObjective(item.objective || '');
    setShowFormModal(true);
  };

  const handleSaveManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productName.trim()) {
      showToast('err', 'Escribe el nombre del producto.');
      return;
    }
    setIsSavingItem(true);
    const parsedPrice = parsePriceCell(priceText);
    const res = await saveSupplyPriceListItem(
      {
        supplierName: supplierName.trim() || 'Proveedor no especificado',
        productName: productName.trim(),
        presentation: presentation.trim() || 'No especificada',
        priceMxn: parsedPrice,
        observations: observations.trim(),
        activeIngredient: activeIngredient.trim(),
        objective: objective.trim(),
      },
      editingId || undefined
    );
    setIsSavingItem(false);
    if (!res.ok) {
      showToast('err', res.cloudError || 'No se pudo guardar el registro.');
      return;
    }
    setShowFormModal(false);
    if (res.missingTable) {
      setNeedsSqlTable(true);
      showToast(
        'warn',
        'Guardado localmente. Falta crear la tabla supply_price_list en Supabase (usa el botón Copiar SQL abajo).'
      );
    } else if (res.cloudSynced) {
      setNeedsSqlTable(false);
      showToast('ok', `${editingId ? 'Registro actualizado' : 'Producto agregado'} y guardado en Supabase.`);
    } else {
      showToast('warn', 'Guardado localmente (pendiente de sincronizar con Supabase).');
    }
  };

  // Handle Excel (.xlsx, .xls) or CSV file selection
  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const lower = file.name.toLowerCase();
      let matrix: unknown[][] = [];

      if (lower.endsWith('.csv') || lower.endsWith('.txt')) {
        const buffer = await file.arrayBuffer();
        let text = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
        // If UTF-8 produced replacement chars (), fall back to Windows-1252 / Latin1
        if (text.includes('\uFFFD')) {
          text = new TextDecoder('windows-1252').decode(buffer);
        }
        matrix = parseCsvTextToMatrix(text);
      } else {
        const buffer = await file.arrayBuffer();
        const wb = XLSX.read(buffer, { type: 'array' });
        const firstSheet = wb.Sheets[wb.SheetNames[0]];
        matrix = XLSX.utils.sheet_to_json(firstSheet, {
          header: 1,
          defval: '',
          raw: true,
        }) as unknown[][];
      }

      const parsed = mapMatrixToPriceRows(matrix);
      if (parsed.length === 0) {
        showToast(
          'err',
          'No se encontraron filas válidas. Verifica que el archivo tenga columnas Proveedor, Producto, Presentación, Precio (MXN), Observaciones e Ingrediente activo.'
        );
        return;
      }

      setImportFileName(file.name);
      setImportPreviewRows(parsed);
      setImportMode(supplyPriceList.length > 0 ? 'replace' : 'append');
    } catch (err: any) {
      showToast('err', `Error al leer el archivo: ${err?.message || 'formato no compatible'}`);
    }
  };

  const handleConfirmImport = async () => {
    if (!importPreviewRows || importPreviewRows.length === 0) return;
    setIsImporting(true);
    const res = await importSupplyPriceList(importPreviewRows, importMode);
    setIsImporting(false);
    setImportPreviewRows(null);

    if (!res.ok) {
      showToast('err', res.cloudError || 'No se pudo completar la importación.');
      return;
    }

    if (res.missingTable) {
      setNeedsSqlTable(true);
      showToast(
        'warn',
        `Se cargaron ${res.importedCount} productos en pantalla, pero falta crear la tabla supply_price_list en Supabase. Copia y ejecuta el SQL de arriba y luego sincroniza.`
      );
    } else if (res.cloudSynced) {
      setNeedsSqlTable(false);
      showToast(
        'ok',
        `¡Importación exitosa! ${res.importedCount} registros guardados permanentemente en Supabase.`
      );
    } else {
      showToast(
        'warn',
        `Se importaron ${res.importedCount} registros localmente (${res.cloudError || 'sin conexión a Supabase'}).`
      );
    }
  };

  // Export exact 6-column Excel (.xlsx)
  const handleExportExcel = (onlyFiltered = false) => {
    const source = onlyFiltered ? filteredRows : supplyPriceList;
    if (source.length === 0) {
      showToast('warn', 'No hay registros en la lista de precios para exportar.');
      return;
    }

    const rows = source.map((item) => ({
      Proveedor: item.supplierName,
      Producto: item.productName,
      Presentación: item.presentation,
      'Precio (MXN)': item.priceMxn !== null ? item.priceMxn : '',
      Observaciones: item.observations,
      'Ingrediente activo / composición': item.activeIngredient,
      Objetivo: item.objective || '',
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [
      { wch: 24 },
      { wch: 28 },
      { wch: 24 },
      { wch: 15 },
      { wch: 24 },
      { wch: 42 },
      { wch: 28 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Lista de Precios');
    const dateTag = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(wb, `AromaFlower_Lista_Precios_Insumos_${dateTag}.xlsx`);
    showToast('ok', `Excel exportado con ${source.length} insumos.`);
  };

  // Download blank template (.xlsx) with exact columns
  const handleDownloadTemplate = () => {
    const sample = [
      {
        Proveedor: 'Innovagro Puebla',
        Producto: 'Tocat',
        Presentación: '1 L',
        'Precio (MXN)': 1650.0,
        Observaciones: '',
        'Ingrediente activo / composición': 'Metalaxil + Clorotalonil',
        Objetivo: 'Peronospora',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    ws['!cols'] = [
      { wch: 24 },
      { wch: 28 },
      { wch: 24 },
      { wch: 15 },
      { wch: 24 },
      { wch: 42 },
      { wch: 28 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Plantilla Precios');
    XLSX.writeFile(wb, 'Plantilla_Lista_Precios_Insumos_AromaFlower.xlsx');
    showToast('ok', 'Plantilla Excel descargada.');
  };

  // Export PDF report
  const handleExportPdf = () => {
    if (filteredRows.length === 0) {
      showToast('warn', 'No hay registros visibles para exportar en PDF.');
      return;
    }

    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'letter' });
    doc.setFillColor(92, 17, 37);
    doc.rect(0, 0, 279.4, 22, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('AROMA FLOWER • LISTA DE PRECIOS DE INSUMOS', 14, 10.5);
    doc.setFontSize(9);
    doc.setTextColor(214, 190, 131);
    doc.text(
      `Fecha: ${new Date().toLocaleDateString('es-MX')}   |   Registros: ${filteredRows.length}   |   Proveedores: ${
        supplierFilter === 'ALL' ? kpis.suppliers : supplierFilter
      }`,
      14,
      16.5
    );

    autoTable(doc, {
      startY: 27,
      head: [
        [
          'Proveedor',
          'Producto',
          'Presentación',
          'Precio (MXN)',
          'Ingrediente activo / composición',
          'Objetivo',
          'Observaciones',
        ],
      ],
      body: filteredRows.map((item) => [
        item.supplierName,
        item.productName,
        item.presentation,
        fmtMoney(item.priceMxn),
        item.activeIngredient || '—',
        item.objective || '—',
        item.observations || '—',
      ]),
      styles: { fontSize: 8, cellPadding: 2.2 },
      headStyles: { fillColor: [92, 17, 37], textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [250, 248, 245] },
      columnStyles: {
        3: { halign: 'right', fontStyle: 'bold' },
      },
    });

    const dateTag = new Date().toISOString().slice(0, 10);
    doc.save(`AromaFlower_Lista_Precios_${dateTag}.pdf`);
    showToast('ok', `PDF generado con ${filteredRows.length} registros.`);
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPPLY_PRICE_LIST_SQL);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 3000);
      showToast('ok', 'SQL copiado. Pégalo en Supabase → SQL Editor y presiona Run.');
    } catch {
      showToast('err', 'No se pudo copiar al portapapeles.');
    }
  };

  const handleRetrySyncToSupabase = async () => {
    setIsSyncing(true);
    if (supplyPriceList.length > 0) {
      const payload = supplyPriceList.map((i) => ({
        supplierName: i.supplierName,
        productName: i.productName,
        presentation: i.presentation,
        priceMxn: i.priceMxn,
        observations: i.observations,
        activeIngredient: i.activeIngredient,
        objective: i.objective || '',
      }));
      const res = await importSupplyPriceList(payload, 'replace');
      setIsSyncing(false);
      if (res.cloudSynced) {
        setNeedsSqlTable(false);
        showToast('ok', `Sincronizados ${res.importedCount} registros con Supabase.`);
      } else if (res.missingTable) {
        setNeedsSqlTable(true);
        showToast('warn', 'La tabla supply_price_list aún no existe en Supabase. Ejecuta el SQL primero.');
      } else {
        showToast('err', res.cloudError || 'No se pudo sincronizar con Supabase.');
      }
      return;
    }
    const ok = await refreshFromSupabase();
    setIsSyncing(false);
    if (ok) {
      setNeedsSqlTable(false);
      showToast('ok', 'Lista actualizada desde Supabase.');
    } else {
      showToast('warn', 'No se pudo leer desde Supabase.');
    }
  };

  const handleDeleteConfirmed = async (id: string) => {
    await deleteSupplyPriceListItem(id);
    setConfirmDeleteId(null);
    showToast('ok', 'Registro eliminado de la lista y de Supabase.');
  };

  const handleClearAllConfirmed = async () => {
    setIsClearingAll(true);
    const res = await clearSupplyPriceList();
    setIsClearingAll(false);
    setConfirmClearAll(false);
    showToast(
      res.cloudSynced ? 'ok' : 'warn',
      res.cloudSynced
        ? 'Lista de precios vaciada en el navegador y en Supabase.'
        : 'Lista vaciada localmente.'
    );
  };

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Hidden File Input for Excel & CSV */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
        onChange={handleFileSelected}
        className="hidden"
      />

      {/* Hero Banner */}
      <div className="bg-linear-to-r from-[#5C1125] via-[#430c1b] to-[#000000] text-white p-5 sm:p-6 rounded-2xl shadow-sm border border-[#C3A25D]/30">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <AromaFlowersLogo size="lg" className="shrink-0" />
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#C3A25D]">
                Rol Admin &bull; Comparativa de Proveedores
              </span>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight mt-0.5">
                Lista de Precios de Insumos
              </h1>
              <p className="text-xs sm:text-sm text-[#d6be83] mt-0.5">
                Importa y exporta tu catálogo en Excel/CSV con sincronización directa a Supabase y comparativa de ingredientes activos.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C3A25D] hover:bg-[#d6be83] text-[#000000] text-xs sm:text-sm font-black shadow-md transition cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Importar Excel / CSV</span>
            </button>

            <button
              type="button"
              onClick={() => handleExportExcel(false)}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#535B28] hover:bg-[#3b411c] text-white text-xs sm:text-sm font-bold border border-[#C3A25D]/40 transition cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#C3A25D]" />
              <span>Exportar Excel</span>
            </button>

            <button
              type="button"
              onClick={handleExportPdf}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-bold border border-white/15 transition cursor-pointer"
            >
              <FileText className="w-4 h-4 text-[#C3A25D]" />
              <span>PDF</span>
            </button>

            <button
              type="button"
              onClick={openCreateModal}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white text-[#5C1125] hover:bg-[#FAF8F5] text-xs sm:text-sm font-black shadow-xs transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nuevo</span>
            </button>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-between gap-3 ${
            feedback.type === 'ok'
              ? 'bg-[#f7f8f2] border-[#dce4bf] text-[#535B28]'
              : feedback.type === 'warn'
              ? 'bg-[#fcfaf4] border-[#C3A25D] text-[#7c5f1f]'
              : 'bg-[#fbf2f4] border-[#ebccd4] text-[#5C1125]'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 rounded-lg hover:bg-black/5 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Missing Supabase Table Helper Banner (only shown if table hasn't been created yet) */}
      {needsSqlTable && (
        <div className="bg-[#fcfaf4] border-2 border-[#C3A25D] rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-black text-[#5C1125]">
                Paso único requerido en Supabase: crear tabla supply_price_list
              </h2>
              <p className="text-xs text-stone-700 mt-0.5">
                Copia este SQL, ejecútalo en <strong>Supabase → SQL Editor (Run)</strong> y luego haz clic en <strong>Sincronizar con Supabase</strong>.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopySql}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5C1125] hover:bg-[#3f0918] text-white text-xs font-bold cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-[#C3A25D]" />
                <span>{copiedSql ? '¡SQL Copiado!' : 'Copiar SQL'}</span>
              </button>
              <button
                type="button"
                onClick={handleRetrySyncToSupabase}
                disabled={isSyncing}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#535B28] hover:bg-[#3b411c] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#C3A25D] ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'Sincronizando...' : 'Sincronizar con Supabase'}</span>
              </button>
            </div>
          </div>
          <pre className="text-[11px] bg-[#171717] text-[#f8f2e2] p-3 rounded-xl overflow-x-auto font-mono leading-relaxed">
            {SUPPLY_PRICE_LIST_SQL}
          </pre>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-xs">
          <span className="text-[11px] font-bold text-[#5C1125] uppercase tracking-wider">
            Productos en Lista
          </span>
          <p className="mt-1 text-2xl font-black text-[#000000] tabular-nums">
            {kpis.total.toLocaleString()}
          </p>
          <span className="text-[10px] text-stone-500">
            {kpis.comparableCount} variedad(es) con múltiples precios
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-xs">
          <span className="text-[11px] font-bold text-[#535B28] uppercase tracking-wider">
            Proveedores
          </span>
          <p className="mt-1 text-2xl font-black text-[#000000] tabular-nums">
            {kpis.suppliers}
          </p>
          <span className="text-[10px] text-stone-500">
            Filtra y compara por casa comercial
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-xs">
          <span className="text-[11px] font-bold text-[#8a6d2b] uppercase tracking-wider">
            Precio Promedio
          </span>
          <p className="mt-1 text-2xl font-black text-[#000000] tabular-nums">
            {fmtMoney(kpis.avgPrice)}
          </p>
          <span className="text-[10px] text-stone-500">
            MXN sobre insumos con precio
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-xs">
          <span className="text-[11px] font-bold text-stone-600 uppercase tracking-wider">
            Por Confirmar
          </span>
          <p className="mt-1 text-2xl font-black text-[#000000] tabular-nums">
            {kpis.pending}
          </p>
          <span className="text-[10px] text-stone-500">
            Sin precio asignado todavía
          </span>
        </div>
      </div>

      {/* Filters & Utility Bar */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-xs p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center gap-2.5">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por producto, ingrediente activo, proveedor o presentación..."
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-[#FAF8F5] border border-stone-200 text-xs sm:text-sm font-semibold text-[#000000] focus:outline-none focus:ring-2 focus:ring-[#5C1125]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-[#5C1125] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Supplier dropdown */}
          <div className="flex items-center gap-1.5 bg-[#FAF8F5] border border-stone-200 rounded-xl px-3 py-2">
            <Building2 className="w-4 h-4 text-[#5C1125] shrink-0" />
            <select
              value={supplierFilter}
              onChange={(e) => setSupplierFilter(e.target.value)}
              aria-label="Filtrar por proveedor"
              className="bg-transparent text-xs sm:text-sm font-bold text-[#000000] focus:outline-none cursor-pointer"
            >
              <option value="ALL">Todos los proveedores ({supplyPriceList.length})</option>
              {supplierOptions.map(([sup, count]) => (
                <option key={sup} value={sup}>
                  {sup} ({count})
                </option>
              ))}
            </select>
          </div>

          {/* Sort dropdown */}
          <div className="flex items-center gap-1.5 bg-[#FAF8F5] border border-stone-200 rounded-xl px-3 py-2">
            <ArrowDownUp className="w-4 h-4 text-[#535B28] shrink-0" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              aria-label="Ordenar por"
              className="bg-transparent text-xs sm:text-sm font-bold text-[#000000] focus:outline-none cursor-pointer"
            >
              <option value="supplier">Orden: Proveedor (A-Z)</option>
              <option value="product">Orden: Producto (A-Z)</option>
              <option value="price_asc">Precio: Menor a Mayor</option>
              <option value="price_desc">Precio: Mayor a Menor</option>
            </select>
          </div>
        </div>

        {/* Secondary filter toggles & template/sync tools */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOnlyPendingPrice((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                onlyPendingPrice
                  ? 'bg-[#5C1125] text-white border-[#5C1125]'
                  : 'bg-[#FAF8F5] text-stone-700 border-stone-200 hover:border-[#C3A25D]'
              }`}
            >
              Sin precio ({kpis.pending})
            </button>

            <button
              type="button"
              onClick={() => setOnlyComparable((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                onlyComparable
                  ? 'bg-[#535B28] text-white border-[#535B28]'
                  : 'bg-[#FAF8F5] text-stone-700 border-stone-200 hover:border-[#C3A25D]'
              }`}
            >
              Comparar repetidos ({kpis.comparableCount})
            </button>

            <span className="text-xs font-semibold text-stone-500">
              Mostrando <strong className="text-[#000000]">{filteredRows.length}</strong> de{' '}
              {supplyPriceList.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-[#FAF8F5] text-stone-700 text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#535B28]" />
              <span>Plantilla Excel</span>
            </button>

            <button
              type="button"
              onClick={handleRetrySyncToSupabase}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-[#FAF8F5] text-stone-700 text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#5C1125] ${isSyncing ? 'animate-spin' : ''}`} />
              <span>Sincronizar</span>
            </button>

            {supplyPriceList.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#ebccd4] bg-[#fbf2f4] hover:bg-[#f5e4e8] text-[#5C1125] text-xs font-bold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Vaciar lista</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Price List Table / Empty State */}
      {supplyPriceList.length === 0 ? (
        <div className="bg-white rounded-2xl border-2 border-dashed border-[#C3A25D]/60 p-8 sm:p-12 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#f8f2e2] text-[#5C1125] mx-auto flex items-center justify-center border border-[#C3A25D]/50">
            <Tags className="w-7 h-7" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h2 className="text-base sm:text-lg font-black text-[#000000]">
              Tu Lista de Precios está vacía
            </h2>
            <p className="text-xs sm:text-sm text-stone-600">
              Importa tu archivo de Excel (<code>.xlsx</code>) o <code>.csv</code> con las columnas{' '}
              <strong>Proveedor, Producto, Presentación, Precio (MXN), Observaciones e Ingrediente activo</strong> y todos los registros se guardarán automáticamente en Supabase.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5C1125] hover:bg-[#3f0918] text-white text-xs sm:text-sm font-black shadow-md cursor-pointer"
            >
              <Upload className="w-4 h-4 text-[#C3A25D]" />
              <span>Importar Archivo Excel / CSV</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FAF8F5] hover:bg-[#f8f2e2] text-[#000000] border border-[#C3A25D]/60 text-xs sm:text-sm font-bold cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#535B28]" />
              <span>Descargar Plantilla</span>
            </button>
          </div>
        </div>
      ) : filteredRows.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-sm font-semibold text-stone-500">
          No hay insumos que coincidan con los filtros seleccionados.
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF8F5] border-b border-stone-200 text-[11px] font-extrabold uppercase tracking-wider text-stone-600">
                    <th className="py-3 px-4">Proveedor</th>
                    <th className="py-3 px-4">Producto</th>
                    <th className="py-3 px-4">Presentación</th>
                    <th className="py-3 px-4 text-right">Precio (MXN)</th>
                    <th className="py-3 px-4">Ingrediente activo / composición</th>
                    <th className="py-3 px-4">Objetivo</th>
                    <th className="py-3 px-4">Observaciones</th>
                    <th className="py-3 px-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-xs sm:text-sm">
                  {filteredRows.map((item) => {
                    const stats = productPriceStats.get(item.productName.trim().toLowerCase());
                    const isBestComparable =
                      stats &&
                      stats.count > 1 &&
                      item.priceMxn !== null &&
                      stats.minPrice !== null &&
                      item.priceMxn === stats.minPrice;

                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-[#FAF8F5]/80 transition-colors align-top"
                      >
                        <td className="py-3 px-4 font-bold text-stone-700 whitespace-nowrap">
                          {item.supplierName}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-extrabold text-[#000000]">{item.productName}</div>
                          {isBestComparable && (
                            <span className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded bg-[#edf1df] text-[#535B28] text-[10px] font-extrabold">
                              <BadgeDollarSign className="w-3 h-3" />
                              Mejor precio ({stats.count} opciones)
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-stone-600 font-medium">
                          {item.presentation}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {item.priceMxn !== null ? (
                            <span className="font-black text-[#5C1125] tabular-nums">
                              {fmtMoney(item.priceMxn)}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md bg-[#f8f2e2] text-[#8a6d2b] text-[11px] font-bold border border-[#C3A25D]/40">
                              Por confirmar
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-stone-700 max-w-xs">
                          <div className="flex items-start gap-1.5">
                            <FlaskConical className="w-3.5 h-3.5 text-[#535B28] shrink-0 mt-0.5" />
                            <span>{item.activeIngredient || '—'}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[#5C1125] font-semibold text-xs max-w-[180px]">
                          {item.objective || <span className="text-stone-400 font-normal">—</span>}
                        </td>
                        <td className="py-3 px-4 text-stone-500 text-xs max-w-[160px]">
                          {item.observations || '—'}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              title="Editar registro"
                              className="p-1.5 rounded-lg bg-[#FAF8F5] hover:bg-[#f8f2e2] text-stone-700 hover:text-[#5C1125] border border-stone-200 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              title="Eliminar registro"
                              className="p-1.5 rounded-lg bg-[#fbf2f4] hover:bg-[#ebccd4] text-[#5C1125] border border-[#ebccd4] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden space-y-2.5">
            {filteredRows.map((item) => {
              const stats = productPriceStats.get(item.productName.trim().toLowerCase());
              const isBestComparable =
                stats &&
                stats.count > 1 &&
                item.priceMxn !== null &&
                stats.minPrice !== null &&
                item.priceMxn === stats.minPrice;

              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-stone-200 p-3.5 shadow-2xs space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold text-[#8a6d2b] block truncate">
                        {item.supplierName}
                      </span>
                      <h3 className="text-sm font-black text-[#000000] leading-snug">
                        {item.productName}
                      </h3>
                      <span className="text-xs text-stone-500 font-medium">
                        {item.presentation}
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      {item.priceMxn !== null ? (
                        <span className="text-base font-black text-[#5C1125] tabular-nums">
                          {fmtMoney(item.priceMxn)}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-[#f8f2e2] text-[#8a6d2b] text-[10px] font-bold border border-[#C3A25D]/40">
                          Por confirmar
                        </span>
                      )}
                      {isBestComparable && (
                        <span className="block mt-1 text-[10px] font-extrabold text-[#535B28]">
                          Mejor precio
                        </span>
                      )}
                    </div>
                  </div>

                  {item.activeIngredient && (
                    <div className="text-xs text-stone-700 bg-[#FAF8F5] rounded-xl px-2.5 py-1.5 flex items-start gap-1.5">
                      <FlaskConical className="w-3.5 h-3.5 text-[#535B28] shrink-0 mt-0.5" />
                      <span>{item.activeIngredient}</span>
                    </div>
                  )}

                  {item.objective && (
                    <div className="text-xs font-semibold text-[#5C1125] bg-[#fbf2f4] border border-[#ebccd4]/60 rounded-xl px-2.5 py-1.5">
                      Objetivo: {item.objective}
                    </div>
                  )}

                  {item.observations && (
                    <p className="text-[11px] text-stone-500 italic">{item.observations}</p>
                  )}

                  <div className="pt-2 border-t border-stone-100 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FAF8F5] border border-stone-200 text-xs font-bold text-stone-700 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#fbf2f4] border border-[#ebccd4] text-xs font-bold text-[#5C1125] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Eliminar</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* MODAL 1: IMPORT PREVIEW */}
      {importPreviewRows && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl border border-[#C3A25D]/60 shadow-2xl w-full max-w-3xl max-h-[92dvh] flex flex-col overflow-hidden">
            <div className="shrink-0 px-5 py-3.5 bg-[#5C1125] text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-black">
                  Vista Previa de Importación ({importPreviewRows.length} registros)
                </h3>
                <p className="text-[11px] text-[#d6be83] truncate">
                  Archivo: {importFileName} &bull; Acentos y formatos de moneda limpiados automáticamente
                </p>
              </div>
              <button
                type="button"
                onClick={() => setImportPreviewRows(null)}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
              {/* Mode selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setImportMode('replace')}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    importMode === 'replace'
                      ? 'bg-[#fbf2f4] border-[#5C1125] ring-2 ring-[#5C1125]/15'
                      : 'bg-[#FAF8F5] border-stone-200 hover:border-[#C3A25D]'
                  }`}
                >
                  <span className="block text-xs font-black text-[#5C1125]">
                    Reemplazar lista completa (Recomendado)
                  </span>
                  <span className="block text-[11px] text-stone-600 mt-0.5">
                    Sustituye los {supplyPriceList.length} registros actuales en Supabase por estos {importPreviewRows.length} del archivo.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setImportMode('append')}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    importMode === 'append'
                      ? 'bg-[#f7f8f2] border-[#535B28] ring-2 ring-[#535B28]/15'
                      : 'bg-[#FAF8F5] border-stone-200 hover:border-[#C3A25D]'
                  }`}
                >
                  <span className="block text-xs font-black text-[#535B28]">
                    Agregar a la lista actual
                  </span>
                  <span className="block text-[11px] text-stone-600 mt-0.5">
                    Conserva los registros existentes y suma estos {importPreviewRows.length} nuevos registros a Supabase.
                  </span>
                </button>
              </div>

              {/* Sample Preview Table */}
              <div className="border border-stone-200 rounded-xl overflow-hidden">
                <div className="px-3.5 py-2 bg-[#FAF8F5] border-b border-stone-200 text-xs font-extrabold text-stone-700">
                  Muestra de los primeros {Math.min(12, importPreviewRows.length)} registros detectados
                </div>
                <div className="overflow-x-auto max-h-64">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-stone-50 border-b border-stone-200 text-[10px] font-extrabold uppercase text-stone-500">
                        <th className="py-2 px-3">Proveedor</th>
                        <th className="py-2 px-3">Producto</th>
                        <th className="py-2 px-3">Presentación</th>
                        <th className="py-2 px-3 text-right">Precio</th>
                        <th className="py-2 px-3">Ingrediente activo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {importPreviewRows.slice(0, 12).map((row, idx) => (
                        <tr key={idx}>
                          <td className="py-2 px-3 font-bold text-stone-700 whitespace-nowrap">
                            {row.supplierName}
                          </td>
                          <td className="py-2 px-3 font-extrabold text-[#000000]">
                            {row.productName}
                          </td>
                          <td className="py-2 px-3 text-stone-600">{row.presentation}</td>
                          <td className="py-2 px-3 text-right font-black text-[#5C1125] tabular-nums whitespace-nowrap">
                            {fmtMoney(row.priceMxn)}
                          </td>
                          <td className="py-2 px-3 text-stone-600">
                            {row.activeIngredient || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="shrink-0 px-5 py-3.5 bg-[#FAF8F5] border-t border-stone-200 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setImportPreviewRows(null)}
                disabled={isImporting}
                className="px-4 py-2 rounded-xl border border-stone-300 bg-white text-stone-700 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                disabled={isImporting}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5C1125] hover:bg-[#3f0918] text-white text-xs sm:text-sm font-black shadow-md transition cursor-pointer disabled:opacity-60"
              >
                <Upload className="w-4 h-4 text-[#C3A25D]" />
                <span>
                  {isImporting
                    ? 'Guardando en Supabase...'
                    : `Importar y Guardar ${importPreviewRows.length} Registros`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: ADD / EDIT MANUAL RECORD */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <form
            onSubmit={handleSaveManual}
            className="bg-white rounded-2xl border border-[#C3A25D]/60 shadow-2xl w-full max-w-lg max-h-[92dvh] flex flex-col overflow-hidden"
          >
            <div className="shrink-0 px-5 py-3.5 bg-[#5C1125] text-white flex items-center justify-between">
              <h3 className="text-sm sm:text-base font-black">
                {editingId ? 'Editar Registro de Lista de Precios' : 'Nuevo Insumo en Lista de Precios'}
              </h3>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5 text-xs sm:text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold text-stone-700 mb-1">
                    Proveedor
                  </label>
                  <input
                    type="text"
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    placeholder="Ej. Innovagro Puebla, HEMSA..."
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 font-semibold text-[#000000] focus:outline-none focus:ring-2 focus:ring-[#5C1125]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-stone-700 mb-1">
                    Producto *
                  </label>
                  <input
                    type="text"
                    required
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    placeholder="Ej. Consist Max, Aliette..."
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 font-semibold text-[#000000] focus:outline-none focus:ring-2 focus:ring-[#5C1125]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold text-stone-700 mb-1">
                    Presentación
                  </label>
                  <input
                    type="text"
                    value={presentation}
                    onChange={(e) => setPresentation(e.target.value)}
                    placeholder="Ej. 1 L, 25 kg, 500 g..."
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 font-semibold text-[#000000] focus:outline-none focus:ring-2 focus:ring-[#5C1125]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-stone-700 mb-1">
                    Precio (MXN) — dejar vacío si es por confirmar
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={priceText}
                    onChange={(e) => setPriceText(e.target.value.replace(/[^0-9.,]/g, ''))}
                    placeholder="Ej. 1095.00"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 font-black tabular-nums text-[#000000] focus:outline-none focus:ring-2 focus:ring-[#5C1125]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-stone-700 mb-1">
                  Ingrediente activo / composición
                </label>
                <input
                  type="text"
                  value={activeIngredient}
                  onChange={(e) => setActiveIngredient(e.target.value)}
                  placeholder="Ej. Metalaxil + Clorotalonil"
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 font-semibold text-[#000000] focus:outline-none focus:ring-2 focus:ring-[#5C1125]"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-stone-700 mb-1">
                  Objetivo (plaga o enfermedad a tratar)
                </label>
                <input
                  type="text"
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  placeholder="Ej. Peronospora, Cenicilla, Botrytis..."
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 font-semibold text-[#000000] focus:outline-none focus:ring-2 focus:ring-[#5C1125]"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-stone-700 mb-1">
                  Observaciones
                </label>
                <input
                  type="text"
                  value={observations}
                  onChange={(e) => setObservations(e.target.value)}
                  placeholder="Ej. Precio por confirmar, promoción..."
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 font-semibold text-[#000000] focus:outline-none focus:ring-2 focus:ring-[#5C1125]"
                />
              </div>
            </div>

            <div className="shrink-0 px-5 py-3.5 bg-[#FAF8F5] border-t border-stone-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="px-4 py-2 rounded-xl border border-stone-300 bg-white text-stone-700 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSavingItem}
                className="px-5 py-2 rounded-xl bg-[#5C1125] hover:bg-[#3f0918] text-white text-xs sm:text-sm font-black cursor-pointer disabled:opacity-60"
              >
                {isSavingItem ? 'Guardando...' : 'Guardar en Supabase'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 3: DELETE SINGLE ITEM CONFIRMATION */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#C3A25D]/60 shadow-2xl w-full max-w-sm p-5 space-y-4">
            <h3 className="text-base font-black text-[#5C1125]">¿Eliminar este registro?</h3>
            <p className="text-xs text-stone-600">
              Se eliminará permanentemente de la lista de precios y de Supabase.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 rounded-xl border border-stone-300 bg-white text-stone-700 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => handleDeleteConfirmed(confirmDeleteId)}
                className="px-4 py-2 rounded-xl bg-[#5C1125] hover:bg-[#3f0918] text-white text-xs font-black cursor-pointer"
              >
                Sí, eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: CLEAR ALL CONFIRMATION */}
      {confirmClearAll && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#C3A25D]/60 shadow-2xl w-full max-w-sm p-5 space-y-4">
            <h3 className="text-base font-black text-[#5C1125]">
              ¿Vaciar toda la Lista de Precios?
            </h3>
            <p className="text-xs text-stone-600">
              Se eliminarán los <strong>{supplyPriceList.length} registros</strong> del navegador y de Supabase. Podrás volver a importar tu Excel cuando lo necesites.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                disabled={isClearingAll}
                className="px-4 py-2 rounded-xl border border-stone-300 bg-white text-stone-700 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleClearAllConfirmed}
                disabled={isClearingAll}
                className="px-4 py-2 rounded-xl bg-[#5C1125] hover:bg-[#3f0918] text-white text-xs font-black cursor-pointer disabled:opacity-60"
              >
                {isClearingAll ? 'Vaciando...' : 'Sí, vaciar lista'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
