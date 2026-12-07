import {
  MonthlyBudgetConfig,
  PantryCategory,
  PantryIngredientLine,
  PantryProductItem,
  PantryPurchaseLine,
  PantryRoundingMode,
  PantryWeekMenu,
} from '../types/greenhouse';

const SEED_DATE = '2026-01-01T00:00:00.000Z';

// Catálogo base limpio y depurado desde "1. Menu.csv" y "2. Desglose de menu.csv"
export const DEFAULT_PANTRY_CATALOG: PantryProductItem[] = [
  // VERDURA Y FRUTA
  { id: 'pan-cilantro', name: 'Cilantro', category: 'verdura', unit: 'mxn', unitPrice: 1, roundingMode: 'integer', notes: 'Se compra por monto ($10 base para 14 personas)', active: true, createdAt: SEED_DATE },
  { id: 'pan-ajo', name: 'Ajo', category: 'verdura', unit: 'kg', unitPrice: 95, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-calabaza', name: 'Calabaza', category: 'verdura', unit: 'kg', unitPrice: 28, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-cebolla', name: 'Cebolla', category: 'verdura', unit: 'kg', unitPrice: 24, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-chile-serrano', name: 'Chile serrano', category: 'verdura', unit: 'kg', unitPrice: 48, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-chile-jalapeno', name: 'Chile jalapeño', category: 'verdura', unit: 'kg', unitPrice: 36, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-chile-tampico', name: 'Chile tampico', category: 'verdura', unit: 'kg', unitPrice: 44, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-chile-pasilla', name: 'Chile pasilla', category: 'verdura', unit: 'kg', unitPrice: 180, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-chile-chipotle', name: 'Chile chipotle', category: 'verdura', unit: 'g', unitPrice: 0.28, roundingMode: 'integer', notes: 'Precio por gramo ($28 / 100g)', active: true, createdAt: SEED_DATE },
  { id: 'pan-elote', name: 'Elote', category: 'verdura', unit: 'pza', unitPrice: 8, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-epazote', name: 'Epazote', category: 'verdura', unit: 'manojo', unitPrice: 10, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-hierbabuena', name: 'Hierbabuena', category: 'verdura', unit: 'manojo', unitPrice: 10, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-jitomate', name: 'Jitomate', category: 'verdura', unit: 'kg', unitPrice: 26, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-tomate', name: 'Tomate verde', category: 'verdura', unit: 'kg', unitPrice: 28, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-lechuga', name: 'Lechuga grande', category: 'verdura', unit: 'pza', unitPrice: 22, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-limones', name: 'Limones', category: 'verdura', unit: 'kg', unitPrice: 34, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-nopales', name: 'Nopales', category: 'verdura', unit: 'kg', unitPrice: 28, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-papa', name: 'Papa', category: 'verdura', unit: 'kg', unitPrice: 28, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-perejil', name: 'Perejil', category: 'verdura', unit: 'manojo', unitPrice: 10, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-bolsa-verdura', name: 'Bolsa de verdura para caldo', category: 'verdura', unit: 'bolsa', unitPrice: 35, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-ejote', name: 'Ejote', category: 'verdura', unit: 'kg', unitPrice: 38, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-aguacate', name: 'Aguacate', category: 'verdura', unit: 'pza', unitPrice: 18, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-zanahoria', name: 'Zanahoria', category: 'verdura', unit: 'kg', unitPrice: 20, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-poblanos', name: 'Chile poblano', category: 'verdura', unit: 'kg', unitPrice: 42, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-manzana', name: 'Manzana (refrigerio)', category: 'verdura', unit: 'pza', unitPrice: 8, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-platano', name: 'Plátano (refrigerio)', category: 'verdura', unit: 'pza', unitPrice: 5, roundingMode: 'integer', active: true, createdAt: SEED_DATE },

  // CARNICERÍA Y POLLO
  { id: 'pan-pollo-piezas', name: 'Pollo en piezas (pierna y muslo)', category: 'carne', unit: 'pza', unitPrice: 18, roundingMode: 'integer', notes: '2 piezas por trabajador (28 pzas base)', active: true, createdAt: SEED_DATE },
  { id: 'pan-milanesa-pollo', name: 'Milanesa de pollo', category: 'carne', unit: 'pza', unitPrice: 22, roundingMode: 'integer', notes: '2 piezas por trabajador (28 pzas base)', active: true, createdAt: SEED_DATE },
  { id: 'pan-pechuga-entera', name: 'Pechuga de pollo entera', category: 'carne', unit: 'pza', unitPrice: 95, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-pechuga-aplanada', name: 'Pechuga aplanada', category: 'carne', unit: 'kg', unitPrice: 135, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-bistec-pzas', name: 'Bistec de puerco (piezas)', category: 'carne', unit: 'pza', unitPrice: 22, roundingMode: 'integer', notes: '2 piezas por trabajador (28 pzas base)', active: true, createdAt: SEED_DATE },
  { id: 'pan-bistec-kg', name: 'Bistec de cerdo / res (kg)', category: 'carne', unit: 'kg', unitPrice: 145, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-carne-molida', name: 'Carne molida mixta / cerdo', category: 'carne', unit: 'kg', unitPrice: 130, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-carne-puerco-pzas', name: 'Carne de puerco (trozos/piezas)', category: 'carne', unit: 'pza', unitPrice: 22, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-chuleta-pzas', name: 'Chuleta de puerco (piezas)', category: 'carne', unit: 'pza', unitPrice: 24, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-manitas-puerco', name: 'Manita de puerco (trozos)', category: 'carne', unit: 'pza', unitPrice: 16, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-chicharron', name: 'Chicharrón', category: 'carne', unit: 'kg', unitPrice: 190, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-longaniza', name: 'Longaniza', category: 'carne', unit: 'kg', unitPrice: 135, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-codillo', name: 'Codillo de puerco', category: 'carne', unit: 'kg', unitPrice: 115, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-espinazo', name: 'Espinazo de puerco', category: 'carne', unit: 'kg', unitPrice: 110, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-manteca', name: 'Manteca', category: 'carne', unit: 'kg', unitPrice: 68, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-tlales', name: 'Tlales / Chicharrón prensado', category: 'carne', unit: 'kg', unitPrice: 140, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },

  // CREMERÍA Y LÁCTEOS
  { id: 'pan-crema', name: 'Crema', category: 'cremeria', unit: 'L', unitPrice: 68, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-jamon', name: 'Jamón', category: 'cremeria', unit: 'kg', unitPrice: 125, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-quesillo', name: 'Quesillo', category: 'cremeria', unit: 'kg', unitPrice: 135, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-queso-margarita', name: 'Queso margarita / rallado', category: 'cremeria', unit: 'kg', unitPrice: 120, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-queso-philadelphia', name: 'Queso Philadelphia', category: 'cremeria', unit: 'pza', unitPrice: 42, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-queso-redondo', name: 'Queso redondo / panela', category: 'cremeria', unit: 'pza', unitPrice: 65, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-salchicha', name: 'Salchicha', category: 'cremeria', unit: 'kg', unitPrice: 78, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-mantequilla', name: 'Mantequilla', category: 'cremeria', unit: 'pza', unitPrice: 28, roundingMode: 'integer', active: true, createdAt: SEED_DATE },

  // TIENDA Y ABARROTES
  { id: 'pan-huevo', name: 'Huevo', category: 'tienda', unit: 'kg', unitPrice: 44, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-aceite', name: 'Aceite vegetal', category: 'tienda', unit: 'L', unitPrice: 42, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-arroz', name: 'Arroz', category: 'tienda', unit: 'kg', unitPrice: 28, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-azucar', name: 'Azúcar', category: 'tienda', unit: 'kg', unitPrice: 32, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-frijol', name: 'Frijol', category: 'tienda', unit: 'kg', unitPrice: 38, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-sopa-pasta', name: 'Sopa de pasta (codo/fideo)', category: 'tienda', unit: 'bolsa', unitPrice: 11, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-espagueti', name: 'Espagueti (sobres/paquetes)', category: 'tienda', unit: 'sobre', unitPrice: 12, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-knorr-caja', name: 'Knorr Suiza (caja)', category: 'tienda', unit: 'caja', unitPrice: 42, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-sobres-agua', name: 'Sobres para agua (Tang)', category: 'tienda', unit: 'sobre', unitPrice: 6, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-ajonjoli', name: 'Ajonjolí', category: 'tienda', unit: 'kg', unitPrice: 95, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-pan-molido', name: 'Pan molido', category: 'tienda', unit: 'kg', unitPrice: 65, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-vinagre', name: 'Vinagre', category: 'tienda', unit: 'L', unitPrice: 24, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-elote-lata', name: 'Elote enlatado', category: 'tienda', unit: 'pza', unitPrice: 22, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-lentejas', name: 'Lentejas', category: 'tienda', unit: 'kg', unitPrice: 45, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-nescafe', name: 'Nescafé', category: 'tienda', unit: 'pza', unitPrice: 120, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-harina', name: 'Harina', category: 'tienda', unit: 'kg', unitPrice: 24, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-maruchan', name: 'Sopa Maruchan', category: 'tienda', unit: 'pza', unitPrice: 16, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-mayonesa', name: 'Mayonesa', category: 'tienda', unit: 'pza', unitPrice: 65, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-chiles-vinagre', name: 'Chiles en vinagre (lata)', category: 'tienda', unit: 'pza', unitPrice: 28, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-sal', name: 'Sal', category: 'tienda', unit: 'kg', unitPrice: 18, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-habas', name: 'Habas', category: 'tienda', unit: 'kg', unitPrice: 55, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },

  // TORTILLERÍA Y MASA
  { id: 'pan-tortilla', name: 'Tortilla de maíz', category: 'tortilleria', unit: 'kg', unitPrice: 22, roundingMode: 'integer', notes: '30 kg semanales base (5 kg/día aprox.)', active: true, createdAt: SEED_DATE },
  { id: 'pan-masa', name: 'Masa de maíz', category: 'tortilleria', unit: 'kg', unitPrice: 20, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-tlacoyos', name: 'Tlacoyos', category: 'tortilleria', unit: 'docena', unitPrice: 48, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-tortas-pan', name: 'Pan para tortas / Telera (sábado)', category: 'tortilleria', unit: 'pza', unitPrice: 5, roundingMode: 'integer', active: true, createdAt: SEED_DATE },

  // REFRIGERIOS Y BEBIDAS
  { id: 'pan-cocacola', name: 'Coca-Cola 3 L', category: 'refrigerio', unit: 'pza', unitPrice: 44, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-empanadas', name: 'Empanadas (refrigerio)', category: 'refrigerio', unit: 'pza', unitPrice: 14, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-pan-dulce', name: 'Pan dulce (refrigerio)', category: 'refrigerio', unit: 'pza', unitPrice: 10, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-gelatina-sobre', name: 'Sobres de gelatina', category: 'refrigerio', unit: 'sobre', unitPrice: 16, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-vasos-paq', name: 'Paquete de vasos desechables', category: 'refrigerio', unit: 'paq', unitPrice: 35, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-bolsas-papel', name: 'Bolsas de papel para refrigerio', category: 'refrigerio', unit: 'pza', unitPrice: 1.5, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-valentina', name: 'Salsa Valentina 1 L', category: 'refrigerio', unit: 'L', unitPrice: 36, roundingMode: 'integer', active: true, createdAt: SEED_DATE },

  // OTROS / BOTANAS
  { id: 'pan-fritura', name: 'Chicharrín / Frituras a granel', category: 'otros', unit: 'kg', unitPrice: 85, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-semillas', name: 'Semillas / Pepitas', category: 'otros', unit: 'kg', unitPrice: 90, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-maiz-palomero', name: 'Maíz palomero', category: 'otros', unit: 'kg', unitPrice: 42, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },

  // ARTÍCULOS DE ASEO
  { id: 'pan-brilosa', name: 'Jabón Brilosa', category: 'aseo', unit: 'kg', unitPrice: 38, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
  { id: 'pan-clarasol', name: 'Cloro Clarasol', category: 'aseo', unit: 'pza', unitPrice: 22, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-downy', name: 'Suavizante Downy', category: 'aseo', unit: 'L', unitPrice: 46, roundingMode: 'integer', active: true, createdAt: SEED_DATE },
  { id: 'pan-ariel', name: 'Detergente Ariel', category: 'aseo', unit: 'kg', unitPrice: 54, roundingMode: 'quarter', active: true, createdAt: SEED_DATE },
];

const ing = (
  id: string,
  catalogId: string,
  name: string,
  category: PantryCategory,
  quantity: number,
  unit: string,
  scaleBasis: 'meals' | 'snacks' | 'fixed' = 'meals',
  roundingMode: PantryRoundingMode = 'quarter'
): PantryIngredientLine => ({
  id,
  catalogId,
  name,
  category,
  quantity,
  unit,
  scaleBasis,
  roundingMode,
});

const WEEKLY_BASICS_STANDARD = (prefix: string): PantryIngredientLine[] => [
  ing(`${prefix}-b-frijol`, 'pan-frijol', 'Frijol', 'tienda', 2, 'kg', 'meals', 'quarter'),
  ing(`${prefix}-b-cebolla`, 'pan-cebolla', 'Cebolla', 'verdura', 2, 'kg', 'meals', 'quarter'),
  ing(`${prefix}-b-ajo`, 'pan-ajo', 'Ajo', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
  ing(`${prefix}-b-aceite`, 'pan-aceite', 'Aceite vegetal', 'tienda', 5, 'L', 'meals', 'integer'),
  ing(`${prefix}-b-cilantro`, 'pan-cilantro', 'Cilantro', 'verdura', 10, 'mxn', 'meals', 'integer'),
  ing(`${prefix}-b-tortilla`, 'pan-tortilla', 'Tortilla de maíz', 'tortilleria', 30, 'kg', 'meals', 'integer'),
  ing(`${prefix}-b-agua`, 'pan-sobres-agua', 'Sobres para agua (Tang)', 'tienda', 12, 'sobre', 'meals', 'integer'),
  ing(`${prefix}-b-knorr`, 'pan-knorr-caja', 'Knorr Suiza (caja)', 'tienda', 1, 'caja', 'meals', 'integer'),
  ing(`${prefix}-b-vasos`, 'pan-vasos-paq', 'Paquete de vasos desechables', 'refrigerio', 1, 'paq', 'snacks', 'integer'),
  ing(`${prefix}-b-bolsas`, 'pan-bolsas-papel', 'Bolsas de papel para refrigerio', 'refrigerio', 13, 'pza', 'snacks', 'integer'),
  ing(`${prefix}-b-valentina`, 'pan-valentina', 'Salsa Valentina 1 L', 'refrigerio', 1, 'L', 'fixed', 'integer'),
];

const WEEKLY_CLEANING_STANDARD = (prefix: string): PantryIngredientLine[] => [
  ing(`${prefix}-a-brilosa`, 'pan-brilosa', 'Jabón Brilosa', 'aseo', 2, 'kg', 'fixed', 'quarter'),
  ing(`${prefix}-a-clarasol`, 'pan-clarasol', 'Cloro Clarasol', 'aseo', 3, 'pza', 'fixed', 'integer'),
  ing(`${prefix}-a-downy`, 'pan-downy', 'Suavizante Downy', 'aseo', 1, 'L', 'fixed', 'integer'),
  ing(`${prefix}-a-ariel`, 'pan-ariel', 'Detergente Ariel', 'aseo', 1, 'kg', 'fixed', 'quarter'),
];

const SATURDAY_TORTAS_SNACK = (prefix: string): PantryIngredientLine[] => [
  ing(`${prefix}-sab-coca`, 'pan-cocacola', 'Coca-Cola 3 L', 'refrigerio', 1, 'pza', 'snacks', 'integer'),
  ing(`${prefix}-sab-torta`, 'pan-tortas-pan', 'Pan para tortas / Telera (sábado)', 'tortilleria', 13, 'pza', 'snacks', 'integer'),
  ing(`${prefix}-sab-jamon`, 'pan-jamon', 'Jamón', 'cremeria', 0.5, 'kg', 'snacks', 'quarter'),
  ing(`${prefix}-sab-quesillo`, 'pan-quesillo', 'Quesillo', 'cremeria', 0.5, 'kg', 'snacks', 'quarter'),
  ing(`${prefix}-sab-aguacate`, 'pan-aguacate', 'Aguacate', 'verdura', 2, 'pza', 'snacks', 'integer'),
  ing(`${prefix}-sab-jalapeno`, 'pan-chile-jalapeno', 'Chile jalapeño', 'verdura', 2, 'kg', 'snacks', 'quarter'),
  ing(`${prefix}-sab-vinagre`, 'pan-vinagre', 'Vinagre', 'tienda', 1, 'L', 'snacks', 'integer'),
  ing(`${prefix}-sab-zanahoria`, 'pan-zanahoria', 'Zanahoria', 'verdura', 1, 'kg', 'snacks', 'quarter'),
];

export const DEFAULT_PANTRY_WEEK_MENUS: PantryWeekMenu[] = [
  // ==================== SEMANA 1 ====================
  {
    id: 'semana-1',
    weekNumber: 1,
    title: 'Semana 1',
    baseMealsWorkers: 14,
    baseSnackWorkers: 13,
    notes: 'Base original del desglose: 14 personas para comida/cena y 13 refrigerios diarios. Sábado con tortas preparadas.',
    weeklyBasics: WEEKLY_BASICS_STANDARD('s1'),
    weeklyCleaning: WEEKLY_CLEANING_STANDARD('s1'),
    days: [
      {
        dayKey: 'lunes',
        dayLabel: 'Lunes',
        mainDish: 'Huevo a la mexicana',
        starter: 'Sopa',
        beansNote: 'Frijoles',
        snackTitle: 'Coca-Cola 3L, empanadas y manzana',
        mainIngredients: [
          ing('s1-l-huevo', 'pan-huevo', 'Huevo', 'tienda', 5, 'kg', 'meals', 'quarter'),
          ing('s1-l-jamon', 'pan-jamon', 'Jamón', 'cremeria', 1, 'kg', 'meals', 'quarter'),
          ing('s1-l-jit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
          ing('s1-l-tamp', 'pan-chile-tampico', 'Chile tampico', 'verdura', 0.25, 'kg', 'meals', 'quarter'),
        ],
        starterIngredients: [
          ing('s1-l-sopa', 'pan-sopa-pasta', 'Sopa de pasta (codo/fideo)', 'tienda', 2, 'bolsa', 'meals', 'integer'),
          ing('s1-l-sjit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
        ],
        snackIngredients: [
          ing('s1-l-coca', 'pan-cocacola', 'Coca-Cola 3 L', 'refrigerio', 1, 'pza', 'snacks', 'integer'),
          ing('s1-l-emp', 'pan-empanadas', 'Empanadas (refrigerio)', 'refrigerio', 13, 'pza', 'snacks', 'integer'),
          ing('s1-l-manz', 'pan-manzana', 'Manzana (refrigerio)', 'verdura', 13, 'pza', 'snacks', 'integer'),
        ],
      },
      {
        dayKey: 'martes',
        dayLabel: 'Martes',
        mainDish: 'Pollo en salsa verde',
        starter: 'Arroz blanco',
        beansNote: 'Frijoles',
        snackTitle: 'Coca-Cola 3L, gelatinas y pan dulce',
        mainIngredients: [
          ing('s1-m-pollo', 'pan-pollo-piezas', 'Pollo en piezas (pierna y muslo)', 'carne', 28, 'pza', 'meals', 'integer'),
          ing('s1-m-jit', 'pan-jitomate', 'Jitomate', 'verdura', 2, 'kg', 'meals', 'quarter'),
          ing('s1-m-verd', 'pan-bolsa-verdura', 'Bolsa de verdura para caldo', 'verdura', 1, 'bolsa', 'meals', 'integer'),
          ing('s1-m-tamp', 'pan-chile-tampico', 'Chile tampico', 'verdura', 0.25, 'kg', 'meals', 'quarter'),
        ],
        starterIngredients: [
          ing('s1-m-arroz', 'pan-arroz', 'Arroz', 'tienda', 0.5, 'kg', 'meals', 'quarter'),
        ],
        snackIngredients: [
          ing('s1-m-coca', 'pan-cocacola', 'Coca-Cola 3 L', 'refrigerio', 1, 'pza', 'snacks', 'integer'),
          ing('s1-m-gel', 'pan-gelatina-sobre', 'Sobres de gelatina', 'refrigerio', 3, 'sobre', 'snacks', 'integer'),
          ing('s1-m-pan', 'pan-pan-dulce', 'Pan dulce (refrigerio)', 'refrigerio', 13, 'pza', 'snacks', 'integer'),
        ],
      },
      {
        dayKey: 'miercoles',
        dayLabel: 'Miércoles',
        mainDish: 'Albóndigas en salsa',
        starter: 'Espagueti',
        beansNote: 'Frijoles',
        snackTitle: 'Coca-Cola 3L, pan dulce y chicharrín',
        mainIngredients: [
          ing('s1-mi-mol', 'pan-carne-molida', 'Carne molida mixta / cerdo', 'carne', 2.5, 'kg', 'meals', 'quarter'),
          ing('s1-mi-jit', 'pan-jitomate', 'Jitomate', 'verdura', 2, 'kg', 'meals', 'quarter'),
          ing('s1-mi-chip', 'pan-chile-chipotle', 'Chile chipotle', 'verdura', 100, 'g', 'meals', 'integer'),
        ],
        starterIngredients: [
          ing('s1-mi-esp', 'pan-espagueti', 'Espagueti (sobres/paquetes)', 'tienda', 3, 'sobre', 'meals', 'integer'),
          ing('s1-mi-ejit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
          ing('s1-mi-crem', 'pan-crema', 'Crema', 'cremeria', 0.5, 'L', 'meals', 'quarter'),
        ],
        snackIngredients: [
          ing('s1-mi-coca', 'pan-cocacola', 'Coca-Cola 3 L', 'refrigerio', 1, 'pza', 'snacks', 'integer'),
          ing('s1-mi-pan', 'pan-pan-dulce', 'Pan dulce (refrigerio)', 'refrigerio', 13, 'pza', 'snacks', 'integer'),
          ing('s1-mi-frit', 'pan-fritura', 'Chicharrín / Frituras a granel', 'otros', 0.5, 'kg', 'snacks', 'quarter'),
        ],
      },
      {
        dayKey: 'jueves',
        dayLabel: 'Jueves',
        mainDish: 'Chilaquiles verdes',
        starter: 'Sopa',
        beansNote: 'Frijoles',
        snackTitle: 'Coca-Cola 3L, empanadas y semillas',
        mainIngredients: [
          ing('s1-j-jit', 'pan-jitomate', 'Jitomate', 'verdura', 2, 'kg', 'meals', 'quarter'),
          ing('s1-j-crem', 'pan-crema', 'Crema', 'cremeria', 0.5, 'L', 'meals', 'quarter'),
          ing('s1-j-tamp', 'pan-chile-tampico', 'Chile tampico', 'verdura', 0.25, 'kg', 'meals', 'quarter'),
          ing('s1-j-qmar', 'pan-queso-margarita', 'Queso margarita / rallado', 'cremeria', 0.5, 'kg', 'meals', 'quarter'),
          ing('s1-j-lech', 'pan-lechuga', 'Lechuga grande', 'verdura', 1, 'pza', 'meals', 'integer'),
        ],
        starterIngredients: [
          ing('s1-j-sopa', 'pan-sopa-pasta', 'Sopa de pasta (codo/fideo)', 'tienda', 2, 'bolsa', 'meals', 'integer'),
          ing('s1-j-sjit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
        ],
        snackIngredients: [
          ing('s1-j-coca', 'pan-cocacola', 'Coca-Cola 3 L', 'refrigerio', 1, 'pza', 'snacks', 'integer'),
          ing('s1-j-emp', 'pan-empanadas', 'Empanadas (refrigerio)', 'refrigerio', 13, 'pza', 'snacks', 'integer'),
          ing('s1-j-sem', 'pan-semillas', 'Semillas / Pepitas', 'otros', 0.5, 'kg', 'snacks', 'quarter'),
        ],
      },
      {
        dayKey: 'viernes',
        dayLabel: 'Viernes',
        mainDish: 'Bistec de puerco en salsa roja',
        starter: 'Arroz rojo',
        beansNote: 'Frijoles',
        snackTitle: 'Coca-Cola 3L, pan dulce y plátano',
        mainIngredients: [
          ing('s1-v-bis', 'pan-bistec-pzas', 'Bistec de puerco (piezas)', 'carne', 28, 'pza', 'meals', 'integer'),
          ing('s1-v-jit', 'pan-jitomate', 'Jitomate', 'verdura', 1.5, 'kg', 'meals', 'quarter'),
          ing('s1-v-chip', 'pan-chile-chipotle', 'Chile chipotle', 'verdura', 100, 'g', 'meals', 'integer'),
        ],
        starterIngredients: [
          ing('s1-v-arroz', 'pan-arroz', 'Arroz', 'tienda', 0.5, 'kg', 'meals', 'quarter'),
          ing('s1-v-ajit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
        ],
        snackIngredients: [
          ing('s1-v-coca', 'pan-cocacola', 'Coca-Cola 3 L', 'refrigerio', 1, 'pza', 'snacks', 'integer'),
          ing('s1-v-pan', 'pan-pan-dulce', 'Pan dulce (refrigerio)', 'refrigerio', 13, 'pza', 'snacks', 'integer'),
          ing('s1-v-plat', 'pan-platano', 'Plátano (refrigerio)', 'verdura', 13, 'pza', 'snacks', 'integer'),
        ],
      },
      {
        dayKey: 'sabado',
        dayLabel: 'Sábado',
        mainDish: 'Quesadillas',
        starter: 'Sopa',
        beansNote: 'Frijoles',
        snackTitle: 'Tortas preparadas de jamón y quesillo + Coca-Cola 3L',
        mainIngredients: [
          ing('s1-s-ques', 'pan-quesillo', 'Quesillo', 'cremeria', 1, 'kg', 'meals', 'quarter'),
          ing('s1-s-pech', 'pan-pechuga-entera', 'Pechuga de pollo entera', 'carne', 2, 'pza', 'meals', 'integer'),
          ing('s1-s-jit', 'pan-jitomate', 'Jitomate', 'verdura', 1.5, 'kg', 'meals', 'quarter'),
          ing('s1-s-tamp', 'pan-chile-tampico', 'Chile tampico', 'verdura', 0.25, 'kg', 'meals', 'quarter'),
        ],
        starterIngredients: [
          ing('s1-s-sopa', 'pan-sopa-pasta', 'Sopa de pasta (codo/fideo)', 'tienda', 2, 'bolsa', 'meals', 'integer'),
          ing('s1-s-sjit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
        ],
        snackIngredients: SATURDAY_TORTAS_SNACK('s1'),
      },
    ],
  },

  // ==================== SEMANA 2 ====================
  {
    id: 'semana-2',
    weekNumber: 2,
    title: 'Semana 2',
    baseMealsWorkers: 14,
    baseSnackWorkers: 13,
    notes: 'Menú rotativo Semana 2 con pollo en pipián, milanesa, chicharrón con habas, tacos dorados y taquitos.',
    weeklyBasics: WEEKLY_BASICS_STANDARD('s2'),
    weeklyCleaning: WEEKLY_CLEANING_STANDARD('s2'),
    days: [
      {
        dayKey: 'lunes',
        dayLabel: 'Lunes',
        mainDish: 'Huevo con jamón',
        starter: 'Sopa',
        beansNote: 'Frijoles',
        snackTitle: 'Coca-Cola 3L, empanadas y manzana',
        mainIngredients: [
          ing('s2-l-huevo', 'pan-huevo', 'Huevo', 'tienda', 5, 'kg', 'meals', 'quarter'),
          ing('s2-l-jamon', 'pan-jamon', 'Jamón', 'cremeria', 1, 'kg', 'meals', 'quarter'),
          ing('s2-l-jit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
          ing('s2-l-tamp', 'pan-chile-tampico', 'Chile tampico', 'verdura', 0.25, 'kg', 'meals', 'quarter'),
        ],
        starterIngredients: [
          ing('s2-l-sopa', 'pan-sopa-pasta', 'Sopa de pasta (codo/fideo)', 'tienda', 2, 'bolsa', 'meals', 'integer'),
          ing('s2-l-sjit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
        ],
        snackIngredients: [
          ing('s2-l-coca', 'pan-cocacola', 'Coca-Cola 3 L', 'refrigerio', 1, 'pza', 'snacks', 'integer'),
          ing('s2-l-emp', 'pan-empanadas', 'Empanadas (refrigerio)', 'refrigerio', 13, 'pza', 'snacks', 'integer'),
          ing('s2-l-manz', 'pan-manzana', 'Manzana (refrigerio)', 'verdura', 13, 'pza', 'snacks', 'integer'),
        ],
      },
      {
        dayKey: 'martes',
        dayLabel: 'Martes',
        mainDish: 'Pollo en pipián',
        starter: 'Arroz blanco',
        beansNote: 'Frijoles',
        snackTitle: 'Coca-Cola 3L, gelatinas y pan dulce',
        mainIngredients: [
          ing('s2-m-pollo', 'pan-pollo-piezas', 'Pollo en piezas (pierna y muslo)', 'carne', 28, 'pza', 'meals', 'integer'),
          ing('s2-m-ajonj', 'pan-ajonjoli', 'Ajonjolí', 'tienda', 0.25, 'kg', 'meals', 'quarter'),
          ing('s2-m-chip', 'pan-chile-chipotle', 'Chile chipotle', 'verdura', 100, 'g', 'meals', 'integer'),
        ],
        starterIngredients: [
          ing('s2-m-arroz', 'pan-arroz', 'Arroz', 'tienda', 0.5, 'kg', 'meals', 'quarter'),
        ],
        snackIngredients: [
          ing('s2-m-coca', 'pan-cocacola', 'Coca-Cola 3 L', 'refrigerio', 1, 'pza', 'snacks', 'integer'),
          ing('s2-m-gel', 'pan-gelatina-sobre', 'Sobres de gelatina', 'refrigerio', 3, 'sobre', 'snacks', 'integer'),
          ing('s2-m-pan', 'pan-pan-dulce', 'Pan dulce (refrigerio)', 'refrigerio', 13, 'pza', 'snacks', 'integer'),
        ],
      },
      {
        dayKey: 'miercoles',
        dayLabel: 'Miércoles',
        mainDish: 'Milanesa de pollo',
        starter: 'Sopa',
        beansNote: 'Frijoles',
        snackTitle: 'Coca-Cola 3L, pan dulce y chicharrín',
        mainIngredients: [
          ing('s2-mi-mil', 'pan-milanesa-pollo', 'Milanesa de pollo', 'carne', 28, 'pza', 'meals', 'integer'),
          ing('s2-mi-pmol', 'pan-pan-molido', 'Pan molido', 'tienda', 0.5, 'kg', 'meals', 'quarter'),
          ing('s2-mi-lech', 'pan-lechuga', 'Lechuga grande', 'verdura', 1, 'pza', 'meals', 'integer'),
          ing('s2-mi-huevo', 'pan-huevo', 'Huevo', 'tienda', 0.5, 'kg', 'meals', 'quarter'),
          ing('s2-mi-jit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
          ing('s2-mi-tamp', 'pan-chile-tampico', 'Chile tampico', 'verdura', 0.25, 'kg', 'meals', 'quarter'),
        ],
        starterIngredients: [
          ing('s2-mi-sopa', 'pan-sopa-pasta', 'Sopa de pasta (codo/fideo)', 'tienda', 2, 'bolsa', 'meals', 'integer'),
          ing('s2-mi-sjit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
        ],
        snackIngredients: [
          ing('s2-mi-coca', 'pan-cocacola', 'Coca-Cola 3 L', 'refrigerio', 1, 'pza', 'snacks', 'integer'),
          ing('s2-mi-pan', 'pan-pan-dulce', 'Pan dulce (refrigerio)', 'refrigerio', 13, 'pza', 'snacks', 'integer'),
          ing('s2-mi-frit', 'pan-fritura', 'Chicharrín / Frituras a granel', 'otros', 0.5, 'kg', 'snacks', 'quarter'),
        ],
      },
      {
        dayKey: 'jueves',
        dayLabel: 'Jueves',
        mainDish: 'Chicharrón con habas',
        starter: 'Arroz rojo',
        beansNote: 'Frijoles',
        snackTitle: 'Coca-Cola 3L, empanadas y semillas',
        mainIngredients: [
          ing('s2-j-chich', 'pan-chicharron', 'Chicharrón', 'carne', 0.75, 'kg', 'meals', 'quarter'),
          ing('s2-j-habas', 'pan-habas', 'Habas', 'tienda', 1, 'kg', 'meals', 'quarter'),
          ing('s2-j-jit', 'pan-jitomate', 'Jitomate', 'verdura', 2, 'kg', 'meals', 'quarter'),
          ing('s2-j-tamp', 'pan-chile-tampico', 'Chile tampico', 'verdura', 0.25, 'kg', 'meals', 'quarter'),
        ],
        starterIngredients: [
          ing('s2-j-arroz', 'pan-arroz', 'Arroz', 'tienda', 0.5, 'kg', 'meals', 'quarter'),
          ing('s2-j-ajit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
        ],
        snackIngredients: [
          ing('s2-j-coca', 'pan-cocacola', 'Coca-Cola 3 L', 'refrigerio', 1, 'pza', 'snacks', 'integer'),
          ing('s2-j-emp', 'pan-empanadas', 'Empanadas (refrigerio)', 'refrigerio', 13, 'pza', 'snacks', 'integer'),
          ing('s2-j-sem', 'pan-semillas', 'Semillas / Pepitas', 'otros', 0.5, 'kg', 'snacks', 'quarter'),
        ],
      },
      {
        dayKey: 'viernes',
        dayLabel: 'Viernes',
        mainDish: 'Tacos dorados',
        starter: 'Espagueti',
        beansNote: 'Frijoles',
        snackTitle: 'Coca-Cola 3L, pan dulce y plátano',
        mainIngredients: [
          ing('s2-v-ques', 'pan-quesillo', 'Quesillo', 'cremeria', 1, 'kg', 'meals', 'quarter'),
          ing('s2-v-lech', 'pan-lechuga', 'Lechuga grande', 'verdura', 1, 'pza', 'meals', 'integer'),
          ing('s2-v-crem', 'pan-crema', 'Crema', 'cremeria', 0.5, 'L', 'meals', 'quarter'),
        ],
        starterIngredients: [
          ing('s2-v-esp', 'pan-espagueti', 'Espagueti (sobres/paquetes)', 'tienda', 3, 'sobre', 'meals', 'integer'),
          ing('s2-v-ejit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
          ing('s2-v-ecrem', 'pan-crema', 'Crema', 'cremeria', 0.5, 'L', 'meals', 'quarter'),
        ],
        snackIngredients: [
          ing('s2-v-coca', 'pan-cocacola', 'Coca-Cola 3 L', 'refrigerio', 1, 'pza', 'snacks', 'integer'),
          ing('s2-v-pan', 'pan-pan-dulce', 'Pan dulce (refrigerio)', 'refrigerio', 13, 'pza', 'snacks', 'integer'),
          ing('s2-v-plat', 'pan-platano', 'Plátano (refrigerio)', 'verdura', 13, 'pza', 'snacks', 'integer'),
        ],
      },
      {
        dayKey: 'sabado',
        dayLabel: 'Sábado',
        mainDish: 'Taquitos de bistec',
        starter: 'Sopa',
        beansNote: 'Frijoles',
        snackTitle: 'Tortas preparadas de jamón y quesillo + Coca-Cola 3L',
        mainIngredients: [
          ing('s2-s-bis', 'pan-bistec-kg', 'Bistec de cerdo / res (kg)', 'carne', 3, 'kg', 'meals', 'quarter'),
          ing('s2-s-jit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
          ing('s2-s-tamp', 'pan-chile-tampico', 'Chile tampico', 'verdura', 0.25, 'kg', 'meals', 'quarter'),
        ],
        starterIngredients: [
          ing('s2-s-sopa', 'pan-sopa-pasta', 'Sopa de pasta (codo/fideo)', 'tienda', 1, 'bolsa', 'meals', 'integer'),
          ing('s2-s-sjit', 'pan-jitomate', 'Jitomate', 'verdura', 0.25, 'kg', 'meals', 'quarter'),
        ],
        snackIngredients: SATURDAY_TORTAS_SNACK('s2'),
      },
    ],
  },

  // ==================== SEMANA 3 ====================
  {
    id: 'semana-3',
    weekNumber: 3,
    title: 'Semana 3',
    baseMealsWorkers: 14,
    baseSnackWorkers: 13,
    notes: 'Menú rotativo Semana 3 con huevo en salsa verde, caldo de pollo, puerco en pasilla, chilaquiles, manita de puerco y gorditas.',
    weeklyBasics: WEEKLY_BASICS_STANDARD('s3'),
    weeklyCleaning: WEEKLY_CLEANING_STANDARD('s3'),
    days: [
      {
        dayKey: 'lunes',
        dayLabel: 'Lunes',
        mainDish: 'Huevo en salsa verde',
        starter: 'Sopa',
        beansNote: 'Frijoles',
        snackTitle: 'Coca-Cola 3L, empanadas y manzana',
        mainIngredients: [
          ing('s3-l-huevo', 'pan-huevo', 'Huevo', 'tienda', 5, 'kg', 'meals', 'quarter'),
          ing('s3-l-pas', 'pan-chile-pasilla', 'Chile pasilla', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
          ing('s3-l-jit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
        ],
        starterIngredients: [
          ing('s3-l-sopa', 'pan-sopa-pasta', 'Sopa de pasta (codo/fideo)', 'tienda', 2, 'bolsa', 'meals', 'integer'),
          ing('s3-l-sjit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
        ],
        snackIngredients: [
          ing('s3-l-coca', 'pan-cocacola', 'Coca-Cola 3 L', 'refrigerio', 1, 'pza', 'snacks', 'integer'),
          ing('s3-l-emp', 'pan-empanadas', 'Empanadas (refrigerio)', 'refrigerio', 13, 'pza', 'snacks', 'integer'),
          ing('s3-l-manz', 'pan-manzana', 'Manzana (refrigerio)', 'verdura', 13, 'pza', 'snacks', 'integer'),
        ],
      },
      {
        dayKey: 'martes',
        dayLabel: 'Martes',
        mainDish: 'Caldo de pollo con verduras',
        starter: 'Arroz blanco',
        beansNote: 'Frijoles',
        snackTitle: 'Coca-Cola 3L, gelatinas y pan dulce',
        mainIngredients: [
          ing('s3-m-pollo', 'pan-pollo-piezas', 'Pollo en piezas (pierna y muslo)', 'carne', 28, 'pza', 'meals', 'integer'),
          ing('s3-m-verd', 'pan-bolsa-verdura', 'Bolsa de verdura para caldo', 'verdura', 1, 'bolsa', 'meals', 'integer'),
        ],
        starterIngredients: [
          ing('s3-m-arroz', 'pan-arroz', 'Arroz', 'tienda', 0.5, 'kg', 'meals', 'quarter'),
        ],
        snackIngredients: [
          ing('s3-m-coca', 'pan-cocacola', 'Coca-Cola 3 L', 'refrigerio', 1, 'pza', 'snacks', 'integer'),
          ing('s3-m-gel', 'pan-gelatina-sobre', 'Sobres de gelatina', 'refrigerio', 3, 'sobre', 'snacks', 'integer'),
          ing('s3-m-pan', 'pan-pan-dulce', 'Pan dulce (refrigerio)', 'refrigerio', 13, 'pza', 'snacks', 'integer'),
        ],
      },
      {
        dayKey: 'miercoles',
        dayLabel: 'Miércoles',
        mainDish: 'Puerco en chile pasilla',
        starter: 'Espagueti',
        beansNote: 'Frijoles',
        snackTitle: 'Coca-Cola 3L, pan dulce y chicharrín',
        mainIngredients: [
          ing('s3-mi-puerco', 'pan-carne-puerco-pzas', 'Carne de puerco (trozos/piezas)', 'carne', 28, 'pza', 'meals', 'integer'),
          ing('s3-mi-pas', 'pan-chile-pasilla', 'Chile pasilla', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
          ing('s3-mi-jit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
        ],
        starterIngredients: [
          ing('s3-mi-esp', 'pan-espagueti', 'Espagueti (sobres/paquetes)', 'tienda', 3, 'sobre', 'meals', 'integer'),
          ing('s3-mi-ejit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
          ing('s3-mi-crem', 'pan-crema', 'Crema', 'cremeria', 0.5, 'L', 'meals', 'quarter'),
        ],
        snackIngredients: [
          ing('s3-mi-coca', 'pan-cocacola', 'Coca-Cola 3 L', 'refrigerio', 1, 'pza', 'snacks', 'integer'),
          ing('s3-mi-pan', 'pan-pan-dulce', 'Pan dulce (refrigerio)', 'refrigerio', 13, 'pza', 'snacks', 'integer'),
          ing('s3-mi-frit', 'pan-fritura', 'Chicharrín / Frituras a granel', 'otros', 0.5, 'kg', 'snacks', 'quarter'),
        ],
      },
      {
        dayKey: 'jueves',
        dayLabel: 'Jueves',
        mainDish: 'Chilaquiles',
        starter: 'Sopa',
        beansNote: 'Frijoles',
        snackTitle: 'Coca-Cola 3L, empanadas y semillas',
        mainIngredients: [
          ing('s3-j-jit', 'pan-jitomate', 'Jitomate', 'verdura', 2, 'kg', 'meals', 'quarter'),
          ing('s3-j-tamp', 'pan-chile-tampico', 'Chile tampico', 'verdura', 0.25, 'kg', 'meals', 'quarter'),
          ing('s3-j-qmar', 'pan-queso-margarita', 'Queso margarita / rallado', 'cremeria', 0.5, 'kg', 'meals', 'quarter'),
          ing('s3-j-lech', 'pan-lechuga', 'Lechuga grande', 'verdura', 1, 'pza', 'meals', 'integer'),
          ing('s3-j-crem', 'pan-crema', 'Crema', 'cremeria', 0.5, 'L', 'meals', 'quarter'),
        ],
        starterIngredients: [
          ing('s3-j-sopa', 'pan-sopa-pasta', 'Sopa de pasta (codo/fideo)', 'tienda', 2, 'bolsa', 'meals', 'integer'),
          ing('s3-j-sjit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
        ],
        snackIngredients: [
          ing('s3-j-coca', 'pan-cocacola', 'Coca-Cola 3 L', 'refrigerio', 1, 'pza', 'snacks', 'integer'),
          ing('s3-j-emp', 'pan-empanadas', 'Empanadas (refrigerio)', 'refrigerio', 13, 'pza', 'snacks', 'integer'),
          ing('s3-j-sem', 'pan-semillas', 'Semillas / Pepitas', 'otros', 0.5, 'kg', 'snacks', 'quarter'),
        ],
      },
      {
        dayKey: 'viernes',
        dayLabel: 'Viernes',
        mainDish: 'Manita de puerco en salsa',
        starter: 'Arroz rojo',
        beansNote: 'Frijoles',
        snackTitle: 'Coca-Cola 3L, pan dulce y plátano',
        mainIngredients: [
          ing('s3-v-man', 'pan-manitas-puerco', 'Manita de puerco (trozos)', 'carne', 30, 'pza', 'meals', 'integer'),
          ing('s3-v-tom', 'pan-tomate', 'Tomate verde', 'verdura', 2, 'kg', 'meals', 'quarter'),
          ing('s3-v-tamp', 'pan-chile-tampico', 'Chile tampico', 'verdura', 0.25, 'kg', 'meals', 'quarter'),
        ],
        starterIngredients: [
          ing('s3-v-arroz', 'pan-arroz', 'Arroz', 'tienda', 0.5, 'kg', 'meals', 'quarter'),
          ing('s3-v-ajit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
        ],
        snackIngredients: [
          ing('s3-v-coca', 'pan-cocacola', 'Coca-Cola 3 L', 'refrigerio', 1, 'pza', 'snacks', 'integer'),
          ing('s3-v-pan', 'pan-pan-dulce', 'Pan dulce (refrigerio)', 'refrigerio', 13, 'pza', 'snacks', 'integer'),
          ing('s3-v-plat', 'pan-platano', 'Plátano (refrigerio)', 'verdura', 13, 'pza', 'snacks', 'integer'),
        ],
      },
      {
        dayKey: 'sabado',
        dayLabel: 'Sábado',
        mainDish: 'Gorditas',
        starter: 'Sopa',
        beansNote: 'Frijoles',
        snackTitle: 'Tortas preparadas de jamón y quesillo + Coca-Cola 3L',
        mainIngredients: [
          ing('s3-s-masa', 'pan-masa', 'Masa de maíz', 'tortilleria', 4, 'kg', 'meals', 'quarter'),
          ing('s3-s-tlales', 'pan-tlales', 'Tlales / Chicharrón prensado', 'carne', 1, 'kg', 'meals', 'quarter'),
          ing('s3-s-qmar', 'pan-queso-margarita', 'Queso margarita / rallado', 'cremeria', 0.5, 'kg', 'meals', 'quarter'),
          ing('s3-s-jit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
          ing('s3-s-tamp', 'pan-chile-tampico', 'Chile tampico', 'verdura', 0.25, 'kg', 'meals', 'quarter'),
        ],
        starterIngredients: [
          ing('s3-s-sopa', 'pan-sopa-pasta', 'Sopa de pasta (codo/fideo)', 'tienda', 2, 'bolsa', 'meals', 'integer'),
          ing('s3-s-sjit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
        ],
        snackIngredients: SATURDAY_TORTAS_SNACK('s3'),
      },
    ],
  },

  // ==================== SEMANA 4 ====================
  {
    id: 'semana-4',
    weekNumber: 4,
    title: 'Semana 4',
    baseMealsWorkers: 14,
    baseSnackWorkers: 13,
    notes: 'Menú rotativo Semana 4 con huevo con salchicha, pollo en salsa roja, papas con rajas y longaniza, chuleta, tacos dorados y tlacoyos.',
    weeklyBasics: WEEKLY_BASICS_STANDARD('s4'),
    weeklyCleaning: WEEKLY_CLEANING_STANDARD('s4'),
    days: [
      {
        dayKey: 'lunes',
        dayLabel: 'Lunes',
        mainDish: 'Huevo con salchicha',
        starter: 'Sopa',
        beansNote: 'Frijoles',
        snackTitle: 'Coca-Cola 3L, empanadas y manzana',
        mainIngredients: [
          ing('s4-l-huevo', 'pan-huevo', 'Huevo', 'tienda', 5, 'kg', 'meals', 'quarter'),
          ing('s4-l-salch', 'pan-salchicha', 'Salchicha', 'cremeria', 1.5, 'kg', 'meals', 'quarter'),
          ing('s4-l-jit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
          ing('s4-l-tamp', 'pan-chile-tampico', 'Chile tampico', 'verdura', 0.25, 'kg', 'meals', 'quarter'),
        ],
        starterIngredients: [
          ing('s4-l-sopa', 'pan-sopa-pasta', 'Sopa de pasta (codo/fideo)', 'tienda', 2, 'bolsa', 'meals', 'integer'),
          ing('s4-l-sjit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
        ],
        snackIngredients: [
          ing('s4-l-coca', 'pan-cocacola', 'Coca-Cola 3 L', 'refrigerio', 1, 'pza', 'snacks', 'integer'),
          ing('s4-l-emp', 'pan-empanadas', 'Empanadas (refrigerio)', 'refrigerio', 13, 'pza', 'snacks', 'integer'),
          ing('s4-l-manz', 'pan-manzana', 'Manzana (refrigerio)', 'verdura', 13, 'pza', 'snacks', 'integer'),
        ],
      },
      {
        dayKey: 'martes',
        dayLabel: 'Martes',
        mainDish: 'Pollo en salsa roja',
        starter: 'Arroz blanco',
        beansNote: 'Frijoles',
        snackTitle: 'Coca-Cola 3L, gelatinas y pan dulce',
        mainIngredients: [
          ing('s4-m-pollo', 'pan-pollo-piezas', 'Pollo en piezas (pierna y muslo)', 'carne', 28, 'pza', 'meals', 'integer'),
          ing('s4-m-jit', 'pan-jitomate', 'Jitomate', 'verdura', 2, 'kg', 'meals', 'quarter'),
          ing('s4-m-tamp', 'pan-chile-tampico', 'Chile tampico', 'verdura', 0.25, 'kg', 'meals', 'quarter'),
        ],
        starterIngredients: [
          ing('s4-m-arroz', 'pan-arroz', 'Arroz', 'tienda', 0.5, 'kg', 'meals', 'quarter'),
        ],
        snackIngredients: [
          ing('s4-m-coca', 'pan-cocacola', 'Coca-Cola 3 L', 'refrigerio', 1, 'pza', 'snacks', 'integer'),
          ing('s4-m-gel', 'pan-gelatina-sobre', 'Sobres de gelatina', 'refrigerio', 3, 'sobre', 'snacks', 'integer'),
          ing('s4-m-pan', 'pan-pan-dulce', 'Pan dulce (refrigerio)', 'refrigerio', 13, 'pza', 'snacks', 'integer'),
        ],
      },
      {
        dayKey: 'miercoles',
        dayLabel: 'Miércoles',
        mainDish: 'Papas con rajas y longaniza',
        starter: 'Espagueti',
        beansNote: 'Frijoles',
        snackTitle: 'Coca-Cola 3L, pan dulce y chicharrín',
        mainIngredients: [
          ing('s4-mi-papa', 'pan-papa', 'Papa', 'verdura', 5, 'kg', 'meals', 'quarter'),
          ing('s4-mi-jal', 'pan-chile-jalapeno', 'Chile jalapeño', 'verdura', 2, 'kg', 'meals', 'quarter'),
          ing('s4-mi-long', 'pan-longaniza', 'Longaniza', 'carne', 3, 'kg', 'meals', 'quarter'),
        ],
        starterIngredients: [
          ing('s4-mi-esp', 'pan-espagueti', 'Espagueti (sobres/paquetes)', 'tienda', 3, 'sobre', 'meals', 'integer'),
          ing('s4-mi-ejit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
          ing('s4-mi-crem', 'pan-crema', 'Crema', 'cremeria', 0.5, 'L', 'meals', 'quarter'),
        ],
        snackIngredients: [
          ing('s4-mi-coca', 'pan-cocacola', 'Coca-Cola 3 L', 'refrigerio', 1, 'pza', 'snacks', 'integer'),
          ing('s4-mi-pan', 'pan-pan-dulce', 'Pan dulce (refrigerio)', 'refrigerio', 13, 'pza', 'snacks', 'integer'),
          ing('s4-mi-frit', 'pan-fritura', 'Chicharrín / Frituras a granel', 'otros', 0.5, 'kg', 'snacks', 'quarter'),
        ],
      },
      {
        dayKey: 'jueves',
        dayLabel: 'Jueves',
        mainDish: 'Chuleta de puerco en salsa verde',
        starter: 'Arroz rojo',
        beansNote: 'Frijoles',
        snackTitle: 'Coca-Cola 3L, empanadas y semillas',
        mainIngredients: [
          ing('s4-j-chul', 'pan-chuleta-pzas', 'Chuleta de puerco (piezas)', 'carne', 28, 'pza', 'meals', 'integer'),
          ing('s4-j-tom', 'pan-tomate', 'Tomate verde', 'verdura', 2, 'kg', 'meals', 'quarter'),
          ing('s4-j-tamp', 'pan-chile-tampico', 'Chile tampico', 'verdura', 0.25, 'kg', 'meals', 'quarter'),
        ],
        starterIngredients: [
          ing('s4-j-arroz', 'pan-arroz', 'Arroz', 'tienda', 0.5, 'kg', 'meals', 'quarter'),
          ing('s4-j-ajit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
        ],
        snackIngredients: [
          ing('s4-j-coca', 'pan-cocacola', 'Coca-Cola 3 L', 'refrigerio', 1, 'pza', 'snacks', 'integer'),
          ing('s4-j-emp', 'pan-empanadas', 'Empanadas (refrigerio)', 'refrigerio', 13, 'pza', 'snacks', 'integer'),
          ing('s4-j-sem', 'pan-semillas', 'Semillas / Pepitas', 'otros', 0.5, 'kg', 'snacks', 'quarter'),
        ],
      },
      {
        dayKey: 'viernes',
        dayLabel: 'Viernes',
        mainDish: 'Tacos dorados',
        starter: 'Sopa',
        beansNote: 'Frijoles',
        snackTitle: 'Coca-Cola 3L, pan dulce y plátano',
        mainIngredients: [
          ing('s4-v-ques', 'pan-quesillo', 'Quesillo', 'cremeria', 1, 'kg', 'meals', 'quarter'),
          ing('s4-v-crem', 'pan-crema', 'Crema', 'cremeria', 0.5, 'L', 'meals', 'quarter'),
          ing('s4-v-qmar', 'pan-queso-margarita', 'Queso margarita / rallado', 'cremeria', 0.5, 'kg', 'meals', 'quarter'),
          ing('s4-v-lech', 'pan-lechuga', 'Lechuga grande', 'verdura', 1, 'pza', 'meals', 'integer'),
          ing('s4-v-jit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
          ing('s4-v-tamp', 'pan-chile-tampico', 'Chile tampico', 'verdura', 0.25, 'kg', 'meals', 'quarter'),
        ],
        starterIngredients: [
          ing('s4-v-sopa', 'pan-sopa-pasta', 'Sopa de pasta (codo/fideo)', 'tienda', 2, 'bolsa', 'meals', 'integer'),
          ing('s4-v-sjit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
        ],
        snackIngredients: [
          ing('s4-v-coca', 'pan-cocacola', 'Coca-Cola 3 L', 'refrigerio', 1, 'pza', 'snacks', 'integer'),
          ing('s4-v-pan', 'pan-pan-dulce', 'Pan dulce (refrigerio)', 'refrigerio', 13, 'pza', 'snacks', 'integer'),
          ing('s4-v-plat', 'pan-platano', 'Plátano (refrigerio)', 'verdura', 13, 'pza', 'snacks', 'integer'),
        ],
      },
      {
        dayKey: 'sabado',
        dayLabel: 'Sábado',
        mainDish: 'Tlacoyos',
        starter: 'Sopa',
        beansNote: 'Frijoles',
        snackTitle: 'Tortas preparadas de jamón y quesillo + Coca-Cola 3L',
        mainIngredients: [
          ing('s4-s-tlac', 'pan-tlacoyos', 'Tlacoyos', 'tortilleria', 5, 'docena', 'meals', 'integer'),
          ing('s4-s-qmar', 'pan-queso-margarita', 'Queso margarita / rallado', 'cremeria', 0.5, 'kg', 'meals', 'quarter'),
          ing('s4-s-jit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
          ing('s4-s-tamp', 'pan-chile-tampico', 'Chile tampico', 'verdura', 0.25, 'kg', 'meals', 'quarter'),
        ],
        starterIngredients: [
          ing('s4-s-sopa', 'pan-sopa-pasta', 'Sopa de pasta (codo/fideo)', 'tienda', 2, 'bolsa', 'meals', 'integer'),
          ing('s4-s-sjit', 'pan-jitomate', 'Jitomate', 'verdura', 0.5, 'kg', 'meals', 'quarter'),
        ],
        snackIngredients: SATURDAY_TORTAS_SNACK('s4'),
      },
    ],
  },
];

// Presupuesto mensual de referencia tomado directamente de "3. Gastos.csv"
// Confirmado por el cliente: 24 tallos/paquete y Herramienta ($80,000) es presupuesto ANUAL (÷ 12 = $6,666.67/mes)
export const DEFAULT_MONTHLY_BUDGET_CONFIG: MonthlyBudgetConfig = {
  id: 'presupuesto-mensual-aroma',
  periodKey: 'general',
  title: 'Presupuesto Mensual Operativo — Aroma Flower',
  weeklyPackagesTarget: 1306,
  weeklyStemsTarget: 31344,
  categories: [
    {
      key: 'mano_obra',
      label: 'Mano de Obra',
      description: 'Nómina semanal, bonos de asistencia, fumigadas y trabajos extra',
      monthlyBudget: 29000,
      manualExtraSpent: 0,
    },
    {
      key: 'insumos_agricolas',
      label: 'Insumos Agrícolas',
      description: 'Agroquímicos, fertilizantes y productos fitosanitarios para invernadero',
      monthlyBudget: 50000,
      manualExtraSpent: 0,
    },
    {
      key: 'materiales_empaque',
      label: 'Materiales de Corte y Empaque',
      description: 'Capuchones, cartón, ligas, hidratantes y materiales de poscosecha',
      monthlyBudget: 19000,
      manualExtraSpent: 0,
    },
    {
      key: 'gastos_directos_despensa',
      label: 'Gastos Directos (Despensa y Comedor)',
      description: 'Despensa semanal, tortillas, refrigerio, cremería, carnicería y tienda',
      monthlyBudget: 19200,
      manualExtraSpent: 0,
    },
    {
      key: 'gastos_indirectos',
      label: 'Gastos Indirectos y Servicios',
      description: 'Luz, agua, internet, meteorología, análisis de suelo, gas, combustible y diésel',
      monthlyBudget: 32321,
      manualExtraSpent: 0,
    },
    {
      key: 'herramienta',
      label: 'Herramienta y Mantenimiento (Anual ÷ 12)',
      description: 'Presupuesto anual de herramienta, refacciones y mantenimiento ($80,000/año prorrateado a 12 meses)',
      monthlyBudget: 6666.67,
      isAnnual: true,
      annualBudget: 80000,
      manualExtraSpent: 0,
    },
  ],
  notes:
    'Presupuesto operativo base de 3. Gastos.csv: $149,521.00/mes en rubros mensuales + $80,000.00/año de Herramienta ($6,666.67/mes) = $156,187.67/mes. Base 24 tallos/paquete.',
  createdAt: SEED_DATE,
};

/**
 * Normaliza configuraciones previas de presupuesto mensual para asegurar que Herramienta
 * se prorratee como presupuesto anual (÷ 12 meses) cuando viene del formato anterior.
 */
export function normalizeMonthlyBudgetConfig(cfg: MonthlyBudgetConfig): MonthlyBudgetConfig {
  if (!cfg || !Array.isArray(cfg.categories) || cfg.categories.length === 0) {
    return DEFAULT_MONTHLY_BUDGET_CONFIG;
  }
  return {
    ...cfg,
    categories: cfg.categories.map((cat) => {
      if (cat.key === 'herramienta') {
        if (cat.isAnnual) {
          const annual = Number(cat.annualBudget ?? cat.monthlyBudget * 12);
          const monthly = Math.round((annual / 12) * 100) / 100;
          return {
            ...cat,
            isAnnual: true,
            annualBudget: Math.round(annual * 100) / 100,
            monthlyBudget: monthly,
          };
        }
        // Migrate legacy flat $80,000 monthly value to annual $80,000 ÷ 12 = $6,666.67/mes
        if (Math.abs(Number(cat.monthlyBudget || 0) - 80000) < 0.01) {
          return {
            ...cat,
            label: 'Herramienta y Mantenimiento (Anual ÷ 12)',
            description:
              'Presupuesto anual de herramienta, refacciones y mantenimiento ($80,000/año prorrateado a 12 meses)',
            isAnnual: true,
            annualBudget: 80000,
            monthlyBudget: 6666.67,
          };
        }
      }
      return cat;
    }),
  };
}

// Redondeo práctico para lista de mercado
export function roundPantryQty(value: number, mode: PantryRoundingMode, unit: string): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  const u = (unit || '').toLowerCase();
  if (u === 'g') {
    // Redondear a múltiplos de 50g hacia arriba
    return Math.ceil(value / 50) * 50;
  }
  if (u === 'mxn') {
    // Redondear a múltiplos de $5
    return Math.max(5, Math.ceil(value / 5) * 5);
  }
  switch (mode) {
    case 'integer':
      return Math.ceil(value);
    case 'quarter':
      return Math.ceil(value * 4) / 4;
    case 'tenth':
      return Math.ceil(value * 10) / 10;
    case 'exact':
    default:
      return Math.round(value * 100) / 100;
  }
}

export function formatPantryQty(qty: number, unit: string): string {
  const n = Number(qty || 0);
  const u = (unit || '').toLowerCase();
  if (u === 'mxn') {
    return `$${n.toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  }
  if (Number.isInteger(n)) {
    return `${n} ${unit}`;
  }
  // Display common kitchen fractions nicely alongside clean decimals
  const whole = Math.floor(n);
  const frac = Math.round((n - whole) * 100) / 100;
  if (frac === 0.25) return `${whole > 0 ? `${whole} ` : ''}1/4 ${unit}`;
  if (frac === 0.5) return `${whole > 0 ? `${whole} ` : ''}1/2 ${unit}`;
  if (frac === 0.75) return `${whole > 0 ? `${whole} ` : ''}3/4 ${unit}`;
  return `${Number(n.toFixed(2))} ${unit}`;
}

export interface CalculateWeeklyListParams {
  weekMenu: PantryWeekMenu;
  catalog: PantryProductItem[];
  workersMealsCount: number;
  workersSnackCount: number;
  includeSnacks: boolean;
  includeCleaning: boolean;
  enabledDayKeys?: string[];
  existingStockMap?: Record<string, number>;
  customPriceMap?: Record<string, number>;
}

export function calculateScaledWeeklyList({
  weekMenu,
  catalog,
  workersMealsCount,
  workersSnackCount,
  includeSnacks,
  includeCleaning,
  enabledDayKeys,
  existingStockMap = {},
  customPriceMap = {},
}: CalculateWeeklyListParams): PantryPurchaseLine[] {
  const baseMeals = Math.max(1, Number(weekMenu.baseMealsWorkers || 14));
  const baseSnacks = Math.max(1, Number(weekMenu.baseSnackWorkers || 13));
  const mealRatio = Math.max(0, Number(workersMealsCount || 0)) / baseMeals;
  const snackRatio = Math.max(0, Number(workersSnackCount || 0)) / baseSnacks;

  const catalogById = new Map<string, PantryProductItem>();
  const catalogByName = new Map<string, PantryProductItem>();
  for (const item of catalog) {
    catalogById.set(item.id, item);
    catalogByName.set(item.name.trim().toLowerCase(), item);
  }

  type AccEntry = {
    key: string;
    catalogId?: string;
    name: string;
    category: PantryCategory;
    unit: string;
    roundingMode: PantryRoundingMode;
    baseQty: number;
    rawScaledQty: number;
    unitPrice: number;
    sources: Set<string>;
  };

  const acc = new Map<string, AccEntry>();

  const addLine = (line: PantryIngredientLine, sourceLabel: string) => {
    const qty = Number(line.quantity || 0);
    if (qty <= 0) return;
    const catItem =
      (line.catalogId ? catalogById.get(line.catalogId) : undefined) ||
      catalogByName.get((line.name || '').trim().toLowerCase());

    const unit = catItem?.unit || line.unit || 'kg';
    const key = catItem
      ? `${catItem.id}::${unit.toLowerCase()}`
      : `${(line.name || '').trim().toLowerCase()}::${unit.toLowerCase()}`;

    const basis = line.scaleBasis || 'meals';
    const ratio = basis === 'fixed' ? 1 : basis === 'snacks' ? snackRatio : mealRatio;
    const scaled = qty * ratio;

    const existing = acc.get(key);
    if (existing) {
      existing.baseQty += qty;
      existing.rawScaledQty += scaled;
      existing.sources.add(sourceLabel);
    } else {
      acc.set(key, {
        key,
        catalogId: catItem?.id || line.catalogId,
        name: catItem?.name || line.name,
        category: catItem?.category || line.category || 'tienda',
        unit,
        roundingMode: catItem?.roundingMode || line.roundingMode || 'quarter',
        baseQty: qty,
        rawScaledQty: scaled,
        unitPrice:
          customPriceMap[key] !== undefined
            ? Number(customPriceMap[key])
            : Number(catItem?.unitPrice || 0),
        sources: new Set([sourceLabel]),
      });
    }
  };

  const activeDaysSet = enabledDayKeys ? new Set(enabledDayKeys) : null;

  for (const day of weekMenu.days) {
    if (activeDaysSet && !activeDaysSet.has(day.dayKey)) continue;
    for (const item of day.mainIngredients || []) {
      addLine(item, `${day.dayLabel}: ${day.mainDish}`);
    }
    for (const item of day.starterIngredients || []) {
      addLine(item, `${day.dayLabel}: ${day.starter}`);
    }
    if (includeSnacks) {
      for (const item of day.snackIngredients || []) {
        addLine(item, `${day.dayLabel} (Refrigerio)`);
      }
    }
  }

  for (const basic of weekMenu.weeklyBasics || []) {
    if (!includeSnacks && basic.scaleBasis === 'snacks') continue;
    addLine(basic, 'Básicos de semana');
  }

  if (includeCleaning) {
    for (const cl of weekMenu.weeklyCleaning || []) {
      addLine(cl, 'Aseo semanal');
    }
  }

  const lines: PantryPurchaseLine[] = [];
  for (const entry of acc.values()) {
    const scaledQty = roundPantryQty(entry.rawScaledQty, entry.roundingMode, entry.unit);
    const stockKey = entry.catalogId || entry.key;
    const kitchenStock = Math.max(0, Number(existingStockMap[stockKey] || 0));
    const qtyToBuy = Math.max(0, Math.round((scaledQty - kitchenStock) * 100) / 100);
    const unitPrice = Number(entry.unitPrice || 0);
    const actualSubtotal =
      entry.unit.toLowerCase() === 'mxn'
        ? Math.round(qtyToBuy * (unitPrice > 0 ? unitPrice : 1) * 100) / 100
        : Math.round(qtyToBuy * unitPrice * 100) / 100;

    lines.push({
      catalogId: entry.catalogId,
      name: entry.name,
      category: entry.category,
      unit: entry.unit,
      baseQty: Math.round(entry.baseQty * 100) / 100,
      scaledQty,
      kitchenStock,
      qtyToBuy,
      unitPrice,
      actualSubtotal,
      checked: false,
      sources: Array.from(entry.sources),
    });
  }

  return lines.sort((a, b) => {
    if (a.category !== b.category) return a.category.localeCompare(b.category);
    return a.name.localeCompare(b.name, 'es');
  });
}
