import {
  FoliarDoseUnit,
  FoliarProductPresentation,
  SupplyItem,
  SupplyPriceListItem,
  SupplyPurchase,
} from '../types/greenhouse';

export const round2 = (n: number): number => Math.round((Number(n) || 0) * 100) / 100;
export const round4 = (n: number): number => Math.round((Number(n) || 0) * 10000) / 10000;

export function normalizeFoliarUnit(raw?: string): FoliarDoseUnit {
  const lower = (raw || '').trim().toLowerCase();
  if (lower === 'l' || lower === 'lt' || lower === 'lts' || lower === 'litro' || lower === 'litros') {
    return 'L';
  }
  if (lower === 'kg' || lower === 'kgs' || lower === 'kilo' || lower === 'kilos') {
    return 'kg';
  }
  if (lower === 'g' || lower === 'gr' || lower === 'grs' || lower === 'gramo' || lower === 'gramos') {
    return 'g';
  }
  return 'ml';
}

export function inferPresentation(item: Pick<SupplyItem, 'presentation' | 'unit'>): FoliarProductPresentation {
  if (item.presentation === 'polvo' || item.presentation === 'liquido') {
    return item.presentation;
  }
  const u = normalizeFoliarUnit(item.unit);
  return u === 'kg' || u === 'g' ? 'polvo' : 'liquido';
}

/**
 * Obtiene el costo unitario vigente de un producto agroquímico, priorizando
 * el catálogo (que Compras actualiza automáticamente) o la compra más reciente en Compras.
 */
export function resolveEffectivePurchaseCost(
  item: SupplyItem,
  purchases: SupplyPurchase[]
): { unitCost: number; unit: FoliarDoseUnit; fromPurchaseDate?: string } {
  const catalogUnit = normalizeFoliarUnit(item.unit);
  const matchingPurchases = purchases
    .filter(
      (p) =>
        (p.supplyItemId && p.supplyItemId === item.id) ||
        p.supplyName.trim().toLowerCase() === item.name.trim().toLowerCase()
    )
    .sort((a, b) => (b.purchaseDate || '').localeCompare(a.purchaseDate || ''));

  const latest = matchingPurchases[0];
  if (Number(item.unitCost || 0) > 0) {
    return {
      unitCost: Number(item.unitCost),
      unit: catalogUnit,
      fromPurchaseDate: latest?.purchaseDate,
    };
  }
  if (latest && Number(latest.unitCost || 0) > 0) {
    return {
      unitCost: Number(latest.unitCost),
      unit: normalizeFoliarUnit(latest.unit || item.unit),
      fromPurchaseDate: latest.purchaseDate,
    };
  }
  return { unitCost: 0, unit: catalogUnit };
}

/**
 * Devuelve el costo convertido a la unidad mínima (ml para líquido, g para polvo)
 * para mostrar referencia clara al usuario (ej. "$2.00 / ml" o "$0.50 / g").
 */
export function getMinimumUnitCost(
  unitCost: number,
  storedUnit: FoliarDoseUnit,
  presentation?: FoliarProductPresentation
): { costPerMinUnit: number; minUnit: 'ml' | 'g' } {
  const isPowder = presentation === 'polvo' || storedUnit === 'kg' || storedUnit === 'g';
  const minUnit: 'ml' | 'g' = isPowder ? 'g' : 'ml';
  const cleanCost = Math.max(0, Number(unitCost || 0));

  if (storedUnit === 'L' || storedUnit === 'kg') {
    return { costPerMinUnit: round4(cleanCost / 1000), minUnit };
  }
  return { costPerMinUnit: round4(cleanCost), minUnit };
}

/**
 * Convierte una dosis capturada (dose + doseUnit) a la unidad almacenada del producto (storedUnit).
 * Ejemplos:
 * - 1.25 kg -> 1250 g (cuando el producto está en g)
 * - 100 ml -> 0.1 L (cuando el producto está en L)
 * - 250 g -> 0.25 kg (cuando el producto está en kg)
 */
export function convertDoseToStoredUnit(
  dose: number,
  doseUnit: FoliarDoseUnit,
  storedUnit: FoliarDoseUnit
): number {
  const qty = Math.max(0, Number(dose || 0));
  if (qty === 0) return 0;

  // Normalizar ambos a escala mínima (ml o g; 1 ml ≈ 1 g si se cruzan por captura manual)
  const doseInMin = doseUnit === 'L' || doseUnit === 'kg' ? qty * 1000 : qty;
  if (storedUnit === 'L' || storedUnit === 'kg') {
    return doseInMin / 1000;
  }
  return doseInMin;
}

/**
 * Calcula el costo en MXN de una dosis específica usando el costo unitario del producto.
 */
export function calculateDoseCost(
  dose: number,
  doseUnit: FoliarDoseUnit,
  item: SupplyItem | undefined,
  purchases: SupplyPurchase[]
): { cost: number; costPerDoseUnit: number; conversionNote?: string } {
  if (!item || !dose || dose <= 0) {
    return { cost: 0, costPerDoseUnit: 0 };
  }
  const { unitCost, unit: storedUnit } = resolveEffectivePurchaseCost(item, purchases);
  if (unitCost <= 0) {
    return { cost: 0, costPerDoseUnit: 0 };
  }

  const convertedQty = convertDoseToStoredUnit(dose, doseUnit, storedUnit);
  const cost = round2(convertedQty * unitCost);
  const unitFactor = convertDoseToStoredUnit(1, doseUnit, storedUnit);
  const costPerDoseUnit = round4(unitFactor * unitCost);

  let conversionNote: string | undefined;
  if (doseUnit === 'kg' && dose > 0) {
    const grams = Math.round(dose * 1000);
    conversionNote = `${grams.toLocaleString('es-MX')} g`;
  } else if (doseUnit === 'L' && dose > 0 && storedUnit === 'ml') {
    const ml = Math.round(dose * 1000);
    conversionNote = `${ml.toLocaleString('es-MX')} ml`;
  } else if (doseUnit !== storedUnit) {
    conversionNote = `${round4(convertedQty)} ${storedUnit}`;
  }

  return { cost, costPerDoseUnit, conversionNote };
}

/**
 * Calculadora de Regla de Tres para Parchoneo:
 * Dosis real = (Volumen de agua utilizado * Cantidad base) / Litros base
 */
export function calculateParchoneoRuleOfThree(params: {
  waterLiters: number;
  baseDoseAmount: number;
  baseWaterLiters: number;
  baseDoseUnit: FoliarDoseUnit;
  product: SupplyItem | undefined;
  purchases: SupplyPurchase[];
}): {
  calculatedDose: number;
  calculatedCost: number;
  costPerDoseUnit: number;
} {
  const water = Math.max(0, Number(params.waterLiters || 0));
  const baseDose = Math.max(0, Number(params.baseDoseAmount || 0));
  const baseWater = Math.max(0, Number(params.baseWaterLiters || 0));

  if (water <= 0 || baseDose <= 0 || baseWater <= 0) {
    return { calculatedDose: 0, calculatedCost: 0, costPerDoseUnit: 0 };
  }

  const calculatedDose = round4((water * baseDose) / baseWater);
  const { cost, costPerDoseUnit } = calculateDoseCost(
    calculatedDose,
    params.baseDoseUnit,
    params.product,
    params.purchases
  );

  return {
    calculatedDose,
    calculatedCost: cost,
    costPerDoseUnit,
  };
}

export function formatMoneyMXN(amount: number): string {
  return `$${(Number(amount) || 0).toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function getTodayLocalISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Estima el costo de la dosis de referencia escrita en el catálogo
 * (ej. "50 ml por 200L" o "250 g por 200L"). Si no incluye cantidad,
 * devuelve null para mostrar el costo por unidad mínima.
 */
export function calculateReferenceDoseCost(
  item: SupplyItem,
  purchases: SupplyPurchase[]
): { doseLabel: string; cost: number } | null {
  const raw = (item.recommendedDose || '').trim();
  if (!raw) return null;
  const match = raw.match(/(\d+(?:[.,]\d+)?)\s*(ml|l|lt|lts|g|gr|grs|kg|kgs)\b/i);
  if (!match) return null;
  const qty = parseFloat(match[1].replace(',', '.'));
  if (!Number.isFinite(qty) || qty <= 0) return null;
  const unit = normalizeFoliarUnit(match[2]);
  const { cost } = calculateDoseCost(qty, unit, item, purchases);
  return {
    doseLabel: `${qty} ${unit}`,
    cost,
  };
}

/**
 * Extrae dosis recomendada y litros de agua base desde el texto del catálogo
 * (ej. "50 ml / 200 L", "250 g por 200L", "1.5 ml / L").
 */
export function parseRecommendedDoseFromText(
  raw?: string
): { amount: number; unit: FoliarDoseUnit; waterLiters: number } | null {
  const text = (raw || '').trim();
  if (!text) return null;
  const doseMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(ml|l|lt|lts|g|gr|grs|kg|kgs)\b/i);
  if (!doseMatch) return null;
  const amount = parseFloat(doseMatch[1].replace(',', '.'));
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const unit = normalizeFoliarUnit(doseMatch[2]);

  // Buscar volumen base (ej. "/ 200 L", "por 200L", "en 100 litros", "/ L")
  const afterDose = text.slice((doseMatch.index || 0) + doseMatch[0].length);
  const waterNumMatch = afterDose.match(/(?:\/|por|en|cada)\s*(\d+(?:[.,]\d+)?)\s*(?:l|lt|lts|litro|litros)\b/i);
  let waterLiters = 200;
  if (waterNumMatch) {
    const parsedWater = parseFloat(waterNumMatch[1].replace(',', '.'));
    if (Number.isFinite(parsedWater) && parsedWater > 0) {
      waterLiters = parsedWater;
    }
  } else if (/(?:\/|por|en|cada)\s*(?:l|lt|litro)\b/i.test(afterDose)) {
    waterLiters = 1;
  }

  return { amount, unit, waterLiters };
}

/**
 * Calcula la cantidad exacta de producto a utilizar en Aplicación General
 * a partir de la dosis recomendada, el agua base y el volumen total de la unidad,
 * devolviendo también una equivalencia amigable (ej. 1,250 ml = 1.25 L).
 */
export function calculateGeneralAutoDose(params: {
  recommendedDose: number;
  recommendedWaterLiters: number;
  targetWaterLiters: number;
  unit: FoliarDoseUnit;
}): { calculatedDose: number; equivalentLabel?: string } {
  const rec = Math.max(0, Number(params.recommendedDose || 0));
  const baseWater = Math.max(0, Number(params.recommendedWaterLiters || 0));
  const targetWater = Math.max(0, Number(params.targetWaterLiters || 0));

  if (rec <= 0 || baseWater <= 0 || targetWater <= 0) {
    return { calculatedDose: 0 };
  }

  const calculatedDose = round2((rec * targetWater) / baseWater);
  let equivalentLabel: string | undefined;

  if (params.unit === 'ml' && calculatedDose >= 1000) {
    equivalentLabel = `${round2(calculatedDose / 1000)} L`;
  } else if (params.unit === 'g' && calculatedDose >= 1000) {
    equivalentLabel = `${round2(calculatedDose / 1000)} kg`;
  } else if (params.unit === 'L' && calculatedDose > 0 && calculatedDose < 1) {
    equivalentLabel = `${Math.round(calculatedDose * 1000).toLocaleString('es-MX')} ml`;
  } else if (params.unit === 'kg' && calculatedDose > 0 && calculatedDose < 1) {
    equivalentLabel = `${Math.round(calculatedDose * 1000).toLocaleString('es-MX')} g`;
  }

  return { calculatedDose, equivalentLabel };
}

/**
 * Normaliza nombres históricos mal escritos ("Lapisaco" / "Tlapisaco") a "Tlapizaco".
 */
export function normalizeTlapizacoName(raw: string): string {
  if (!raw) return raw;
  return raw
    .replace(/\bTlapisaco\b/gi, 'Tlapizaco')
    .replace(/\bLapisaco\b/gi, 'Tlapizaco');
}

const normalizeProductKey = (raw: string): string =>
  (raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

/**
 * Interpreta la presentación de un artículo de Lista de Precios (ej. "1 L", "250 ml",
 * "500 g", "25 kg", "Garrafa 20 L", "Bolsa 1 kg") y calcula el costo equivalente
 * por 1 L (líquidos) o por 1 kg (polvos/sólidos) para cálculo exacto en Bitácora.
 */
export function parsePriceListPresentation(
  presentationRaw: string,
  totalPriceMxn: number | null
): {
  unit: FoliarDoseUnit;
  presentation: FoliarProductPresentation;
  unitCost: number;
} {
  const text = (presentationRaw || '').trim();
  const price = totalPriceMxn !== null && Number.isFinite(Number(totalPriceMxn))
    ? Math.max(0, Number(totalPriceMxn))
    : 0;

  // Match patterns like "250 ml", "1.5 L", "500 g", "25 kg", "100cc", "1lt"
  const match = text.match(/(\d+(?:[.,]\d+)?)\s*(ml|cc|l|lt|lts|litro|litros|g|gr|grs|gramo|gramos|kg|kgs|kilo|kilos)\b/i);
  if (match) {
    const qty = parseFloat(match[1].replace(',', '.'));
    const rawUnit = match[2].toLowerCase();
    if (Number.isFinite(qty) && qty > 0) {
      if (rawUnit === 'ml' || rawUnit === 'cc') {
        const liters = qty / 1000;
        return {
          unit: 'L',
          presentation: 'liquido',
          unitCost: price > 0 ? round2(price / liters) : 0,
        };
      }
      if (rawUnit === 'l' || rawUnit === 'lt' || rawUnit === 'lts' || rawUnit === 'litro' || rawUnit === 'litros') {
        return {
          unit: 'L',
          presentation: 'liquido',
          unitCost: price > 0 ? round2(price / qty) : 0,
        };
      }
      if (rawUnit === 'g' || rawUnit === 'gr' || rawUnit === 'grs' || rawUnit === 'gramo' || rawUnit === 'gramos') {
        const kilos = qty / 1000;
        return {
          unit: 'kg',
          presentation: 'polvo',
          unitCost: price > 0 ? round2(price / kilos) : 0,
        };
      }
      if (rawUnit === 'kg' || rawUnit === 'kgs' || rawUnit === 'kilo' || rawUnit === 'kilos') {
        return {
          unit: 'kg',
          presentation: 'polvo',
          unitCost: price > 0 ? round2(price / qty) : 0,
        };
      }
    }
  }

  // Fallback heuristics if no explicit numeric volume/weight appears
  const lower = text.toLowerCase();
  const isPowder = /\b(kg|kilo|g|gr|gramo|polvo|saco|bolsa|sobre|granul|bulto)\b/.test(lower);
  return {
    unit: isPowder ? 'kg' : 'L',
    presentation: isPowder ? 'polvo' : 'liquido',
    unitCost: round2(price),
  };
}

/**
 * Unifica el catálogo de Insumos (supply_items) con los productos registrados en
 * Lista de Precios (supply_price_list) para que todos aparezcan directamente en
 * Bitácora (Labores Culturales, Aplicaciones Foliares, Parchoneo y Riego).
 * - Si un producto existe en ambos y en Insumos no tiene costo, hereda el mejor precio de Lista de Precios.
 * - Si un producto se cotiza con varios proveedores en Lista de Precios, selecciona la mejor cotización vigente.
 */
export function buildUnifiedBitacoraProducts(
  supplyItems: SupplyItem[],
  supplyPriceList: SupplyPriceListItem[],
  options?: { includeAllAreas?: boolean }
): SupplyItem[] {
  const includeAllAreas = options?.includeAllAreas === true;

  const baseSupplies = supplyItems.filter(
    (s) => s.active !== false && (includeAllAreas || s.area === 'invernadero')
  );

  // Pick best (lowest confirmed price, or first) entry per normalized product name in Lista de Precios
  const bestPriceByKey = new Map<
    string,
    { best: SupplyPriceListItem; suppliers: Set<string> }
  >();

  for (const row of supplyPriceList) {
    const key = normalizeProductKey(row.productName);
    if (!key) continue;
    const existing = bestPriceByKey.get(key);
    if (!existing) {
      const suppliers = new Set<string>();
      if (row.supplierName?.trim()) suppliers.add(row.supplierName.trim());
      bestPriceByKey.set(key, { best: row, suppliers });
    } else {
      if (row.supplierName?.trim()) existing.suppliers.add(row.supplierName.trim());
      const curPrice = existing.best.priceMxn;
      const nextPrice = row.priceMxn;
      const curHasPrice = curPrice !== null && Number(curPrice) > 0;
      const nextHasPrice = nextPrice !== null && Number(nextPrice) > 0;
      if (nextHasPrice && (!curHasPrice || Number(nextPrice) < Number(curPrice))) {
        existing.best = row;
      }
    }
  }

  const seenKeys = new Set<string>();
  const unified: SupplyItem[] = [];

  for (const item of baseSupplies) {
    const key = normalizeProductKey(item.name);
    seenKeys.add(key);
    const priceMatch = bestPriceByKey.get(key);
    if (priceMatch) {
      const parsed = parsePriceListPresentation(
        priceMatch.best.presentation,
        priceMatch.best.priceMxn
      );
      const priceObjClean = (priceMatch.best.objective || '').trim();
      const priceObsClean = (priceMatch.best.observations || '').trim();
      const fallbackPricePurpose =
        priceObjClean ||
        (priceObsClean && priceObsClean.toLowerCase() !== 'por confirmar' ? priceObsClean : '');

      unified.push({
        ...item,
        unitCost: Number(item.unitCost || 0) > 0 ? item.unitCost : parsed.unitCost,
        activeIngredient: (item.activeIngredient || '').trim() || (priceMatch.best.activeIngredient || '').trim(),
        purpose: (item.purpose || '').trim() || fallbackPricePurpose,
        supplier: item.supplier || priceMatch.best.supplierName || '',
      });
    } else {
      unified.push(item);
    }
  }

  for (const [key, entry] of bestPriceByKey.entries()) {
    if (seenKeys.has(key)) continue;
    const { best, suppliers } = entry;
    const parsed = parsePriceListPresentation(best.presentation, best.priceMxn);
    const supplierSummary = Array.from(suppliers).join(', ');
    const objClean = (best.objective || '').trim();
    const obsClean = (best.observations || '').trim();
    const ingClean = (best.activeIngredient || '').trim();
    // Objetivo is kept strictly separate from Ingrediente activo
    const purposeText =
      objClean ||
      (obsClean && obsClean.toLowerCase() !== 'por confirmar' ? obsClean : '');

    unified.push({
      id: `pricelist:${best.id}`,
      name: best.productName.trim(),
      area: 'invernadero',
      category: 'Lista de Precios',
      unit: parsed.unit,
      presentation: parsed.presentation,
      purpose: purposeText,
      activeIngredient: ingClean,
      recommendedDose: best.presentation ? `Presentación: ${best.presentation}` : '',
      stock: 0,
      minStock: 0,
      unitCost: parsed.unitCost,
      supplier: supplierSummary || best.supplierName || '',
      active: true,
      createdAt: best.createdAt,
      updatedAt: best.updatedAt,
    });
  }

  return unified.sort((a, b) => a.name.localeCompare(b.name, 'es'));
}



