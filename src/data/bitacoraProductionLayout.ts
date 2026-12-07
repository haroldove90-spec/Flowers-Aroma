import {
  BitacoraProductionSlot,
  BitacoraProductionUnitId,
} from '../types/greenhouse';

/**
 * Distribución exacta de productividad por Unidad, Módulo, Sección y Variedad
 * basada en "4. Productividad.csv" y verificada contra el croquis oficial de Aroma Flower:
 * - Santa Cruz: Módulo 1 (9 casillas, con Hermosa separada en Sec. A y Sec. B) y Módulo 2 (6 casillas incluyendo Deep Purple).
 * - Saúl: Módulo 1 (Freedom) y Módulo 2 (6 variedades).
 * - Tlapizaco: Módulos 1, 2 y 3 (Sec. A y Sec. B).
 */
export const BITACORA_PRODUCTION_SLOTS: BitacoraProductionSlot[] = [
  // ==================== SANTA CRUZ — MÓDULO 1 (SEC. A Y B) ====================
  {
    key: 'sc-m1-freedom',
    unitId: 'santa_cruz',
    unitName: 'Santa Cruz',
    moduleNumber: 1,
    moduleLabel: 'Módulo 1',
    sectionLabel: 'Sec. A y B',
    variety: 'Freedom',
    displayLabel: 'Freedom',
  },
  {
    key: 'sc-m1-hermosa-a',
    unitId: 'santa_cruz',
    unitName: 'Santa Cruz',
    moduleNumber: 1,
    moduleLabel: 'Módulo 1',
    sectionLabel: 'Sec. A',
    variety: 'Hermosa',
    displayLabel: 'Hermosa (Sec. A)',
  },
  {
    key: 'sc-m1-proud',
    unitId: 'santa_cruz',
    unitName: 'Santa Cruz',
    moduleNumber: 1,
    moduleLabel: 'Módulo 1',
    sectionLabel: 'Sec. A y B',
    variety: 'Proud',
    displayLabel: 'Proud',
  },
  {
    key: 'sc-m1-mundial',
    unitId: 'santa_cruz',
    unitName: 'Santa Cruz',
    moduleNumber: 1,
    moduleLabel: 'Módulo 1',
    sectionLabel: 'Sec. A y B',
    variety: 'Mundial',
    displayLabel: 'Mundial',
  },
  {
    key: 'sc-m1-cool-water',
    unitId: 'santa_cruz',
    unitName: 'Santa Cruz',
    moduleNumber: 1,
    moduleLabel: 'Módulo 1',
    sectionLabel: 'Sec. A y B',
    variety: 'Cool Water',
    displayLabel: 'Cool Water',
  },
  {
    key: 'sc-m1-topaz',
    unitId: 'santa_cruz',
    unitName: 'Santa Cruz',
    moduleNumber: 1,
    moduleLabel: 'Módulo 1',
    sectionLabel: 'Sec. A y B',
    variety: 'Topaz',
    displayLabel: 'Topaz',
  },
  {
    key: 'sc-m1-boulevard',
    unitId: 'santa_cruz',
    unitName: 'Santa Cruz',
    moduleNumber: 1,
    moduleLabel: 'Módulo 1',
    sectionLabel: 'Sec. A y B',
    variety: 'Boulevard',
    displayLabel: 'Boulevard',
  },
  {
    key: 'sc-m1-hermosa-b',
    unitId: 'santa_cruz',
    unitName: 'Santa Cruz',
    moduleNumber: 1,
    moduleLabel: 'Módulo 1',
    sectionLabel: 'Sec. B',
    variety: 'Hermosa',
    displayLabel: 'Hermosa (Sec. B)',
  },
  {
    key: 'sc-m1-homer',
    unitId: 'santa_cruz',
    unitName: 'Santa Cruz',
    moduleNumber: 1,
    moduleLabel: 'Módulo 1',
    sectionLabel: 'Sec. A y B',
    variety: 'Homer',
    displayLabel: 'Homer',
  },

  // ==================== SANTA CRUZ — MÓDULO 2 (SEC. A Y B) ====================
  {
    key: 'sc-m2-deep-purple',
    unitId: 'santa_cruz',
    unitName: 'Santa Cruz',
    moduleNumber: 2,
    moduleLabel: 'Módulo 2',
    sectionLabel: 'Sec. A y B',
    variety: 'Deep Purple',
    displayLabel: 'Deep Purple',
  },
  {
    key: 'sc-m2-hermosa',
    unitId: 'santa_cruz',
    unitName: 'Santa Cruz',
    moduleNumber: 2,
    moduleLabel: 'Módulo 2',
    sectionLabel: 'Sec. A y B',
    variety: 'Hermosa',
    displayLabel: 'Hermosa',
  },
  {
    key: 'sc-m2-mundial',
    unitId: 'santa_cruz',
    unitName: 'Santa Cruz',
    moduleNumber: 2,
    moduleLabel: 'Módulo 2',
    sectionLabel: 'Sec. A y B',
    variety: 'Mundial',
    displayLabel: 'Mundial',
  },
  {
    key: 'sc-m2-freedom',
    unitId: 'santa_cruz',
    unitName: 'Santa Cruz',
    moduleNumber: 2,
    moduleLabel: 'Módulo 2',
    sectionLabel: 'Sec. A y B',
    variety: 'Freedom',
    displayLabel: 'Freedom',
  },
  {
    key: 'sc-m2-caricia',
    unitId: 'santa_cruz',
    unitName: 'Santa Cruz',
    moduleNumber: 2,
    moduleLabel: 'Módulo 2',
    sectionLabel: 'Sec. A y B',
    variety: 'Caricia',
    displayLabel: 'Caricia',
  },
  {
    key: 'sc-m2-cool-water',
    unitId: 'santa_cruz',
    unitName: 'Santa Cruz',
    moduleNumber: 2,
    moduleLabel: 'Módulo 2',
    sectionLabel: 'Sec. A y B',
    variety: 'Cool Water',
    displayLabel: 'Cool Water',
  },

  // ==================== SAÚL — MÓDULO 1 (SEC. A Y B) ====================
  {
    key: 'saul-m1-freedom',
    unitId: 'saul',
    unitName: 'Saúl',
    moduleNumber: 1,
    moduleLabel: 'Módulo 1',
    sectionLabel: 'Sec. A y B',
    variety: 'Freedom',
    displayLabel: 'Freedom',
  },

  // ==================== SAÚL — MÓDULO 2 (SEC. A Y B) ====================
  {
    key: 'saul-m2-homer',
    unitId: 'saul',
    unitName: 'Saúl',
    moduleNumber: 2,
    moduleLabel: 'Módulo 2',
    sectionLabel: 'Sec. A y B',
    variety: 'Homer',
    displayLabel: 'Homer',
  },
  {
    key: 'saul-m2-topaz',
    unitId: 'saul',
    unitName: 'Saúl',
    moduleNumber: 2,
    moduleLabel: 'Módulo 2',
    sectionLabel: 'Sec. A y B',
    variety: 'Topaz',
    displayLabel: 'Topaz',
  },
  {
    key: 'saul-m2-mundial',
    unitId: 'saul',
    unitName: 'Saúl',
    moduleNumber: 2,
    moduleLabel: 'Módulo 2',
    sectionLabel: 'Sec. A y B',
    variety: 'Mundial',
    displayLabel: 'Mundial',
  },
  {
    key: 'saul-m2-hermosa',
    unitId: 'saul',
    unitName: 'Saúl',
    moduleNumber: 2,
    moduleLabel: 'Módulo 2',
    sectionLabel: 'Sec. A y B',
    variety: 'Hermosa',
    displayLabel: 'Hermosa',
  },
  {
    key: 'saul-m2-proud',
    unitId: 'saul',
    unitName: 'Saúl',
    moduleNumber: 2,
    moduleLabel: 'Módulo 2',
    sectionLabel: 'Sec. A y B',
    variety: 'Proud',
    displayLabel: 'Proud',
  },
  {
    key: 'saul-m2-novia',
    unitId: 'saul',
    unitName: 'Saúl',
    moduleNumber: 2,
    moduleLabel: 'Módulo 2',
    sectionLabel: 'Sec. A y B',
    variety: 'Novia',
    displayLabel: 'Novia',
  },

  // ==================== TLAPIZACO — MÓDULOS 1, 2 Y 3 ====================
  {
    key: 'tlap-m1-a-hermosa',
    unitId: 'tlapizaco',
    unitName: 'Tlapizaco',
    moduleNumber: 1,
    moduleLabel: 'Módulo 1',
    sectionLabel: 'Sec. A',
    variety: 'Hermosa',
    displayLabel: 'Hermosa (Sec. A)',
  },
  {
    key: 'tlap-m1-b-bee-sweet',
    unitId: 'tlapizaco',
    unitName: 'Tlapizaco',
    moduleNumber: 1,
    moduleLabel: 'Módulo 1',
    sectionLabel: 'Sec. B',
    variety: 'Bee Sweet',
    displayLabel: 'Bee Sweet (Sec. B)',
  },
  {
    key: 'tlap-m2-a-novia',
    unitId: 'tlapizaco',
    unitName: 'Tlapizaco',
    moduleNumber: 2,
    moduleLabel: 'Módulo 2',
    sectionLabel: 'Sec. A',
    variety: 'Novia',
    displayLabel: 'Novia (Sec. A)',
  },
  {
    key: 'tlap-m2-b-mandala',
    unitId: 'tlapizaco',
    unitName: 'Tlapizaco',
    moduleNumber: 2,
    moduleLabel: 'Módulo 2',
    sectionLabel: 'Sec. B',
    variety: 'Mandala',
    displayLabel: 'Mandala (Sec. B)',
  },
  {
    key: 'tlap-m3-a-shimmer',
    unitId: 'tlapizaco',
    unitName: 'Tlapizaco',
    moduleNumber: 3,
    moduleLabel: 'Módulo 3',
    sectionLabel: 'Sec. A',
    variety: 'Shimmer',
    displayLabel: 'Shimmer (Sec. A)',
  },
  {
    key: 'tlap-m3-b-caricia',
    unitId: 'tlapizaco',
    unitName: 'Tlapizaco',
    moduleNumber: 3,
    moduleLabel: 'Módulo 3',
    sectionLabel: 'Sec. B',
    variety: 'Caricia',
    displayLabel: 'Caricia (Sec. B)',
  },
];

export const BITACORA_PRODUCTION_UNITS: Array<{
  id: BitacoraProductionUnitId;
  name: string;
  modules: Array<{ moduleNumber: number; label: string; fullName: string }>;
}> = [
  {
    id: 'santa_cruz',
    name: 'Santa Cruz',
    modules: [
      { moduleNumber: 1, label: 'Módulo 1', fullName: 'Santa Cruz — Módulo 1' },
      { moduleNumber: 2, label: 'Módulo 2', fullName: 'Santa Cruz — Módulo 2' },
    ],
  },
  {
    id: 'saul',
    name: 'Saúl',
    modules: [
      { moduleNumber: 1, label: 'Módulo 1', fullName: 'Saúl — Módulo 1' },
      { moduleNumber: 2, label: 'Módulo 2', fullName: 'Saúl — Módulo 2' },
    ],
  },
  {
    id: 'tlapizaco',
    name: 'Tlapizaco',
    modules: [
      { moduleNumber: 1, label: 'Módulo 1', fullName: 'Tlapizaco — Módulo 1' },
      { moduleNumber: 2, label: 'Módulo 2', fullName: 'Tlapizaco — Módulo 2' },
      { moduleNumber: 3, label: 'Módulo 3', fullName: 'Tlapizaco — Módulo 3' },
    ],
  },
];

/** Las 14 variedades oficiales del reporte de productividad en campo */
export const BITACORA_PRODUCTION_VARIETIES: string[] = [
  'Freedom',
  'Hermosa',
  'Proud',
  'Mundial',
  'Cool Water',
  'Topaz',
  'Boulevard',
  'Homer',
  'Deep Purple',
  'Caricia',
  'Novia',
  'Bee Sweet',
  'Mandala',
  'Shimmer',
];

const round2 = (n: number) => Math.round((Number(n) || 0) * 100) / 100;

/** Devuelve clave de semana ISO (ej. "2026-W49") para agrupar cortes semanalmente */
export function getIsoWeekKey(isoDate: string): string {
  const parts = (isoDate || '').slice(0, 10).split('-').map((p) => parseInt(p, 10));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return '';
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/** Devuelve el lunes y sábado/domingo de la semana de una fecha dada para etiquetas legibles */
export function getWeekRangeLabel(isoDate: string): string {
  const parts = (isoDate || '').slice(0, 10).split('-').map((p) => parseInt(p, 10));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return isoDate;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  const dayNum = d.getUTCDay() || 7; // 1 = lun .. 7 = dom
  const mon = new Date(d);
  mon.setUTCDate(d.getUTCDate() - (dayNum - 1));
  const sun = new Date(mon);
  sun.setUTCDate(mon.getUTCDate() + 6);
  const fmt = (dt: Date) =>
    `${String(dt.getUTCDate()).padStart(2, '0')}/${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
  return `${fmt(mon)} al ${fmt(sun)}`;
}

export function formatSacks(n: number): string {
  const val = round2(n);
  if (Number.isInteger(val)) return val.toLocaleString('es-MX');
  return val.toLocaleString('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
}

export function computeBitacoraCutTotals(entries: Record<string, number>): {
  cleanEntries: Record<string, number>;
  totalSacks: number;
  unitTotals: Record<string, number>;
  varietyTotals: Record<string, number>;
} {
  const cleanEntries: Record<string, number> = {};
  const unitTotals: Record<string, number> = {
    santa_cruz: 0,
    saul: 0,
    tlapizaco: 0,
  };
  const varietyTotals: Record<string, number> = {};
  BITACORA_PRODUCTION_VARIETIES.forEach((v) => {
    varietyTotals[v] = 0;
  });

  let totalSacks = 0;
  for (const slot of BITACORA_PRODUCTION_SLOTS) {
    const raw = Number(entries[slot.key] || 0);
    const qty = Number.isFinite(raw) && raw > 0 ? round2(raw) : 0;
    if (qty > 0) {
      cleanEntries[slot.key] = qty;
      totalSacks = round2(totalSacks + qty);
      unitTotals[slot.unitId] = round2((unitTotals[slot.unitId] || 0) + qty);
      varietyTotals[slot.variety] = round2((varietyTotals[slot.variety] || 0) + qty);
    }
  }

  return { cleanEntries, totalSacks, unitTotals, varietyTotals };
}

export const BITACORA_PRODUCTION_SQL = `-- ================================================================
-- AROMA FLOWER — TABLA NUEVA: BITÁCORA CONTROL DE PRODUCCIÓN (SACOS POR MÓDULO Y VARIEDAD)
-- Ejecuta este script en Supabase -> SQL Editor -> New Query -> Run
-- Es 100% seguro: usa IF NOT EXISTS y NO afecta tus tablas existentes.
-- ================================================================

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

ALTER TABLE bitacora_production_cuts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "aroma_flower_full_access" ON bitacora_production_cuts;
CREATE POLICY "aroma_flower_full_access" ON bitacora_production_cuts
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);`;
