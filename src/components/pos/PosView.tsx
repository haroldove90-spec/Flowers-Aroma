import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  X,
  Plus,
  Minus,
  Trash2,
  Receipt,
  Printer,
  Copy,
  CheckCircle2,
  Banknote,
  CreditCard,
  Clock,
  MapPin,
  LogOut,
  Camera,
  SlidersHorizontal,
  GripVertical,
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Store,
  RotateCcw,
  AlertCircle,
  BarChart3,
  Calculator,
  LayoutDashboard,
  Wallet,
  FileText,
  MessageCircle,
  Delete,
  Type,
  Menu,
  Edit3,
} from 'lucide-react';
import { useGreenhouse } from '../../context/GreenhouseContext';
import {
  AromaProduct,
  ClientPayment,
  ClientPaymentMethod,
  ClientPaymentType,
  RemissionNote,
  RemissionNoteRow,
  RemissionPaymentMethod,
} from '../../types/greenhouse';
import {
  getPosProductMeta,
  compressProductImage,
} from '../../data/posProductImages';
import { PWAInstallButton } from '../common/PWAInstallButton';
import { exportClientPaymentReceiptPdf } from '../../utils/exportReports';
import {
  POS_INSTANCE_CONFIG,
  getPosInstanceForUser,
  noteBelongsToPosInstance,
  resolveSalesPointForPosInstance,
} from '../../utils/posPortal';

type PosCaliber = 'lar' | 'med' | 'chi' | 'direct';
type PosColorFilter = 'all' | 'rojas' | 'blancas' | 'rosas' | 'especiales' | 'combinados';

interface PosCartItem {
  key: string; // `${productId}__${caliber}`
  productId: string;
  productName: string;
  caliber: PosCaliber;
  quantity: number;
  unitPrice: number;
  priceText?: string;
  imageSrc: string;
  captureMode: AromaProduct['captureMode'];
}

interface LastSaleReceipt {
  note: RemissionNote;
  cashReceived: number;
  changeDue: number;
  createdTimeLabel: string;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

const fmtMoney = (n: number) =>
  `$${Number(n || 0).toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const CALIBER_LABELS: Record<PosCaliber, { short: string; full: string }> = {
  lar: { short: 'LAR', full: 'Largo' },
  med: { short: 'MED', full: 'Mediano' },
  chi: { short: 'CHI', full: 'Chico' },
  direct: { short: 'ÚNICO', full: 'Directo' },
};

const QUICK_BILLS = [50, 100, 200, 500, 1000];

export const PosView: React.FC = () => {
  const {
    currentUser,
    isPosPortal,
    posPortalInstance,
    aromaProducts,
    saveAromaProduct,
    generalInventory,
    salesPoints,
    salesClients,
    saveSalesClient,
    remissionNotes,
    saveRemissionNote,
    addClientPayment,
    setActiveRole,
    setActiveView,
    hasFullAccess,
    canAccessModule,
    logout,
  } = useGreenhouse();

  const isFullAdmin = hasFullAccess(currentUser);
  const isPosKioskMode = isPosPortal && !currentUser;

  // Determine whether this tablet/session is strictly locked to POS 1 (Mercado México) or POS 2 (Mercado Puebla)
  const lockedPosInstance: 'pos-1' | 'pos-2' | null = useMemo(() => {
    if (posPortalInstance === 'pos-1' || posPortalInstance === 'pos-2') {
      return posPortalInstance;
    }
    return getPosInstanceForUser(currentUser);
  }, [posPortalInstance, currentUser]);

  const lockedPosConfig = lockedPosInstance ? POS_INSTANCE_CONFIG[lockedPosInstance] : null;
  const lockedSalesPoint = useMemo(
    () =>
      lockedPosInstance
        ? resolveSalesPointForPosInstance(lockedPosInstance, salesPoints)
        : undefined,
    [lockedPosInstance, salesPoints]
  );

  const operatorDisplayName =
    currentUser?.fullName ||
    (lockedPosConfig ? lockedPosConfig.label : isPosKioskMode ? 'Caja POS (Tablet)' : 'Caja POS');

  // Extra-large text preference for older adults (persisted locally on tablet)
  const [largeText, setLargeText] = useState<boolean>(() => {
    try {
      return localStorage.getItem('aroma_pos_large_text') === '1';
    } catch {
      return false;
    }
  });

  const toggleLargeText = () => {
    setLargeText((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('aroma_pos_large_text', next ? '1' : '0');
      } catch {
        // ignore storage restrictions
      }
      return next;
    });
  };

  // Determine dashboard destination ONLY for authenticated users (never in passwordless kiosk mode)
  const returnViewId = useMemo(() => {
    if (isPosKioskMode || !currentUser) return null;
    if (isFullAdmin) return 'admin_panel';
    if (canAccessModule('ventas_operacion')) return 'ventas_operacion';
    if (canAccessModule('produccion_dia')) return 'produccion_dia';
    if (canAccessModule('resumen_ventas')) return 'resumen_ventas';
    if (canAccessModule('bitacora')) return 'bitacora';
    return 'mi_perfil';
  }, [isPosKioskMode, currentUser, isFullAdmin, canAccessModule]);

  // Active filters & catalog state
  const [activeCaliber, setActiveCaliber] = useState<'lar' | 'med' | 'chi'>('lar');
  const [colorFilter, setColorFilter] = useState<PosColorFilter>('all');
  const [showPosMenu, setShowPosMenu] = useState(false);
  const [selectedSalesPointId, setSelectedSalesPointId] = useState<string>(
    () => lockedSalesPoint?.id || lockedPosConfig?.defaultSalesPointId || salesPoints[0]?.id || ''
  );
  const [adminEditMode, setAdminEditMode] = useState(false);
  const [draggedProductId, setDraggedProductId] = useState<string | null>(null);

  // Ticket / Cart state
  const [cart, setCart] = useState<PosCartItem[]>([]);
  const [confirmClearCart, setConfirmClearCart] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [customClientName, setCustomClientName] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<RemissionPaymentMethod>('contado');
  const [cashInput, setCashInput] = useState<string>('');
  const [showCreditAdvance, setShowCreditAdvance] = useState<boolean>(false);
  const [autoPrint80mm, setAutoPrint80mm] = useState<boolean>(false);
  const [isCheckingOut, setIsCheckingOut] = useState<boolean>(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'error'; msg: string } | null>(null);
  const [mobilePanel, setMobilePanel] = useState<'catalog' | 'ticket'>('catalog');

  // Quick Client Payment / Abonos Modal state inside POS
  const [showAbonoModal, setShowAbonoModal] = useState(false);
  const [abonoClientId, setAbonoClientId] = useState('');
  const [abonoNoteId, setAbonoNoteId] = useState('');
  const [abonoType, setAbonoType] = useState<ClientPaymentType>('abono');
  const [abonoMethod, setAbonoMethod] = useState<ClientPaymentMethod>('efectivo');
  const [abonoAmountStr, setAbonoAmountStr] = useState('');
  const [abonoRef, setAbonoRef] = useState('');
  const [isSavingAbono, setIsSavingAbono] = useState(false);
  const [lastAbonoReceipt, setLastAbonoReceipt] = useState<ClientPayment | null>(null);

  // Strict POS-scoped RemissionNotes so POS 1 (Mercado México) and POS 2 (Mercado Puebla) never mix sales
  const scopedRemissionNotes = useMemo(() => {
    if (!lockedPosInstance) return remissionNotes;
    return remissionNotes.filter((n) =>
      noteBelongsToPosInstance(n, lockedPosInstance, lockedSalesPoint?.id || selectedSalesPointId)
    );
  }, [remissionNotes, lockedPosInstance, lockedSalesPoint, selectedSalesPointId]);

  // Live pending balances per client computed directly from scoped notes so new credit sales appear immediately
  const liveClientPendingMap = useMemo(() => {
    const map = new Map<string, number>();
    scopedRemissionNotes.forEach((n) => {
      if (!n.clientId) return;
      const due =
        n.paymentMethod === 'credito'
          ? Math.max(0, Number((Number(n.totalAmount || 0) - Number(n.paidAmount || 0)).toFixed(2)))
          : Math.max(0, Number(n.balanceDue || 0));
      if (due > 0.01) {
        map.set(n.clientId, Number(((map.get(n.clientId) || 0) + due).toFixed(2)));
      }
    });
    return map;
  }, [scopedRemissionNotes]);

  // Scoped client list for POS 1 / POS 2 (keeps each market's customers separate while allowing unlinked clients)
  const posScopedClients = useMemo(() => {
    if (!lockedPosInstance || !lockedPosConfig) return salesClients;
    const otherCfg = POS_INSTANCE_CONFIG[lockedPosInstance === 'pos-1' ? 'pos-2' : 'pos-1'];
    const norm = (s: string) =>
      (s || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();

    return salesClients.filter((c) => {
      if (liveClientPendingMap.has(c.id)) return true;
      const spId = c.defaultSalesPointId || '';
      const spName = norm(c.defaultSalesPointName || '');
      if (spId && (spId === lockedSalesPoint?.id || spId === lockedPosConfig.defaultSalesPointId)) {
        return true;
      }
      if (lockedPosConfig.matchKeywords.some((kw) => spName.includes(norm(kw)))) {
        return true;
      }
      if (
        spId === otherCfg.defaultSalesPointId ||
        otherCfg.matchKeywords.some((kw) => spName.includes(norm(kw)))
      ) {
        return false;
      }
      return !spId && !spName;
    });
  }, [salesClients, lockedPosInstance, lockedPosConfig, lockedSalesPoint, liveClientPendingMap]);

  const getClientDisplayBalance = (clientId: string, fallbackBalance?: number): number => {
    if (lockedPosInstance) {
      return liveClientPendingMap.get(clientId) || 0;
    }
    const fromNotes = liveClientPendingMap.get(clientId) || 0;
    return Math.max(fromNotes, Number(fallbackBalance || 0));
  };

  const clientsWithBalanceCount = useMemo(
    () =>
      posScopedClients.filter((c) => getClientDisplayBalance(c.id, c.balance) > 0.01).length,
    [posScopedClients, liveClientPendingMap, lockedPosInstance]
  );

  const selectedAbonoClient = useMemo(
    () => posScopedClients.find((c) => c.id === abonoClientId) || null,
    [posScopedClients, abonoClientId]
  );

  const selectedAbonoClientPendingNotes = useMemo(
    () =>
      selectedAbonoClient
        ? scopedRemissionNotes
            .filter((n) => {
              if (n.clientId !== selectedAbonoClient.id) return false;
              const due =
                n.paymentMethod === 'credito'
                  ? Math.max(
                      0,
                      Number((Number(n.totalAmount || 0) - Number(n.paidAmount || 0)).toFixed(2))
                    )
                  : Number(n.balanceDue || 0);
              return due > 0.01;
            })
            .sort((a, b) => a.noteDate.localeCompare(b.noteDate))
        : [],
    [scopedRemissionNotes, selectedAbonoClient]
  );

  // Options & Admin Editor Modal state
  const [optionsProduct, setOptionsProduct] = useState<AromaProduct | null>(null);
  const [optCaliber, setOptCaliber] = useState<PosCaliber>('lar');
  const [optQty, setOptQty] = useState<number>(1);
  const [optUnitPrice, setOptUnitPrice] = useState<string>('180');
  const [optTab, setOptTab] = useState<'sell' | 'edit'>('sell');
  const [editPriceLar, setEditPriceLar] = useState<string>('');
  const [editPriceMed, setEditPriceMed] = useState<string>('');
  const [editPriceChi, setEditPriceChi] = useState<string>('');
  const [editImageData, setEditImageData] = useState<string>('');
  const [isSavingCatalog, setIsSavingCatalog] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Post-sale & Corte de Caja modals
  const [lastSale, setLastSale] = useState<LastSaleReceipt | null>(null);
  const [copiedWa, setCopiedWa] = useState(false);
  const [showCorteModal, setShowCorteModal] = useState(false);
  const [corteDate, setCorteDate] = useState<string>(todayIso());

  // Print mode state (rendered in hidden-on-screen 80mm thermal receipt DOM)
  const [printMode, setPrintMode] = useState<'none' | 'ticket' | 'corte'>('none');
  const [printReceiptData, setPrintReceiptData] = useState<LastSaleReceipt | null>(null);

  const showToast = (msg: string, type: 'ok' | 'error' = 'ok') => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 3500);
  };

  // Sync & lock sales point for POS 1 / POS 2 or fallback default when loaded asynchronously
  useEffect(() => {
    if (lockedPosInstance && lockedPosConfig) {
      const targetId = lockedSalesPoint?.id || lockedPosConfig.defaultSalesPointId;
      if (targetId && selectedSalesPointId !== targetId) {
        setSelectedSalesPointId(targetId);
      }
      return;
    }
    if (!selectedSalesPointId && salesPoints.length > 0) {
      setSelectedSalesPointId(salesPoints[0].id);
    }
  }, [lockedPosInstance, lockedPosConfig, lockedSalesPoint, salesPoints, selectedSalesPointId]);

  const activeProducts = useMemo(
    () =>
      [...aromaProducts]
        .filter((p) => p.active !== false)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [aromaProducts]
  );

  // Live stock lookup from generalInventory
  const stockByProductId = useMemo(() => {
    const map = new Map<string, { lar: number; med: number; chi: number; total: number }>();
    generalInventory.forEach((inv) => {
      map.set(inv.productId, {
        lar: Number(inv.availableLar || 0),
        med: Number(inv.availableMed || 0),
        chi: Number(inv.availableChi || 0),
        total: Number(inv.availableTotal || 0),
      });
    });
    return map;
  }, [generalInventory]);

  // Filtered products by color category
  const filteredProducts = useMemo(() => {
    if (colorFilter === 'all') return activeProducts;
    return activeProducts.filter((prod) => {
      const meta = getPosProductMeta(prod);
      return meta.categoryTag === colorFilter;
    });
  }, [activeProducts, colorFilter]);

  // Cart quantities per product & per exact product+caliber key for instant +/- buttons on cards
  const cartQtyByProduct = useMemo(() => {
    const map = new Map<string, number>();
    cart.forEach((item) => {
      map.set(item.productId, (map.get(item.productId) || 0) + item.quantity);
    });
    return map;
  }, [cart]);

  const cartQtyByKey = useMemo(() => {
    const map = new Map<string, number>();
    cart.forEach((item) => {
      map.set(item.key, item.quantity);
    });
    return map;
  }, [cart]);

  // Ticket totals
  const ticketTotal = useMemo(
    () =>
      Number(
        cart
          .reduce((sum, item) => sum + item.quantity * item.unitPrice, 0)
          .toFixed(2)
      ),
    [cart]
  );
  const ticketTotalPackages = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cashReceivedNum = useMemo(() => {
    const parsed = parseFloat(cashInput);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  }, [cashInput]);

  const changeDue = useMemo(
    () => Number((cashReceivedNum - ticketTotal).toFixed(2)),
    [cashReceivedNum, ticketTotal]
  );

  // Today's sales notes for Corte de Caja badge & modal (strictly isolated per POS 1 / POS 2)
  const corteNotes = useMemo(() => {
    return scopedRemissionNotes
      .filter((n) => n.noteDate === corteDate)
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }, [scopedRemissionNotes, corteDate]);

  const todayNotesCount = useMemo(() => {
    const today = todayIso();
    return scopedRemissionNotes.filter((n) => n.noteDate === today).length;
  }, [scopedRemissionNotes]);

  const corteSummary = useMemo(() => {
    let totalAmount = 0;
    let cashAmount = 0;
    let cardAmount = 0;
    let creditAmount = 0;
    let totalPackages = 0;
    corteNotes.forEach((n) => {
      const amt = Number(n.totalAmount || 0);
      totalAmount += amt;
      totalPackages += Number(n.totalPackages || 0);
      if (n.paymentMethod === 'contado') cashAmount += amt;
      else if (n.paymentMethod === 'deposito') cardAmount += amt;
      else creditAmount += amt;
    });
    return {
      totalAmount,
      cashAmount,
      cardAmount,
      creditAmount,
      totalPackages,
      ticketCount: corteNotes.length,
    };
  }, [corteNotes]);

  // Price helper for a product + caliber
  const getPriceForProduct = (prod: AromaProduct, cal: PosCaliber): number => {
    const meta = getPosProductMeta(prod);
    if (prod.captureMode === 'direct_total' || cal === 'direct') return meta.priceLar;
    if (cal === 'lar') return meta.priceLar;
    if (cal === 'med') return meta.priceMed;
    return meta.priceChi;
  };

  // Add item to cart
  const addToCart = (
    prod: AromaProduct,
    cal: PosCaliber,
    qty = 1,
    overridePrice?: number
  ) => {
    const effectiveCal: PosCaliber =
      prod.captureMode === 'direct_total' ? 'direct' : cal;
    const meta = getPosProductMeta(prod);
    const unitPrice =
      overridePrice !== undefined && Number.isFinite(overridePrice) && overridePrice >= 0
        ? overridePrice
        : getPriceForProduct(prod, effectiveCal);
    const key = `${prod.id}__${effectiveCal}`;

    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) =>
          i.key === key
            ? {
                ...i,
                quantity: i.quantity + qty,
                unitPrice: overridePrice !== undefined ? unitPrice : i.unitPrice,
                priceText: overridePrice !== undefined ? String(unitPrice) : i.priceText,
              }
            : i
        );
      }
      return [
        ...prev,
        {
          key,
          productId: prod.id,
          productName: prod.name,
          caliber: effectiveCal,
          quantity: qty,
          unitPrice,
          priceText: String(unitPrice),
          imageSrc: meta.imageSrc,
          captureMode: prod.captureMode,
        },
      ];
    });
  };

  const updateCartItemQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const updateCartItemPrice = (key: string, rawVal: string) => {
    const cleaned = rawVal.replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    const normalized = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;
    const parsed = parseFloat(normalized);
    setCart((prev) =>
      prev.map((item) =>
        item.key === key
          ? {
              ...item,
              priceText: normalized,
              unitPrice: normalized !== '' && Number.isFinite(parsed) && parsed >= 0 ? parsed : 0,
            }
          : item
      )
    );
  };

  const removeCartItem = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const clearCart = () => {
    setCart([]);
    setConfirmClearCart(false);
    setCashInput('');
    setShowCreditAdvance(false);
    setSelectedClientId('');
    setCustomClientName('');
    setPaymentMethod('contado');
  };

  // Touch numeric keypad handler (also allows entering Anticipo / Pago Parcial in Crédito mode)
  const handleKeypadPress = (key: string) => {
    if (paymentMethod === 'deposito') {
      setPaymentMethod('contado');
    }
    if (key === 'C') {
      setCashInput('');
      return;
    }
    if (key === 'BACKSPACE') {
      setCashInput((prev) => prev.slice(0, -1));
      return;
    }
    if (key === '.') {
      setCashInput((prev) => {
        if (prev.includes('.')) return prev;
        return prev === '' ? '0.' : `${prev}.`;
      });
      return;
    }
    setCashInput((prev) => {
      if (prev.length >= 9) return prev;
      if (prev.includes('.')) {
        const [, dec] = prev.split('.');
        if (dec && dec.length >= 2) return prev;
      }
      if (prev === '0') return key;
      return `${prev}${key}`;
    });
  };

  // Drag-and-drop reordering & touch reorder
  const persistProductOrder = async (reordered: AromaProduct[]) => {
    const updates = reordered.map((prod, idx) => ({
      prod,
      newOrder: idx + 1,
    }));
    const changed = updates.filter((u) => u.prod.sortOrder !== u.newOrder);
    for (const item of changed) {
      await saveAromaProduct(
        {
          name: item.prod.name,
          captureMode: item.prod.captureMode,
          sortOrder: item.newOrder,
          active: item.prod.active,
          imageUrl: item.prod.imageUrl,
          priceLar: item.prod.priceLar,
          priceMed: item.prod.priceMed,
          priceChi: item.prod.priceChi,
        },
        item.prod.id
      );
    }
  };

  const handleDropProduct = async (targetId: string) => {
    if (!draggedProductId || draggedProductId === targetId) {
      setDraggedProductId(null);
      return;
    }
    const list = [...activeProducts];
    const fromIdx = list.findIndex((p) => p.id === draggedProductId);
    const toIdx = list.findIndex((p) => p.id === targetId);
    if (fromIdx < 0 || toIdx < 0) {
      setDraggedProductId(null);
      return;
    }
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    setDraggedProductId(null);
    await persistProductOrder(list);
    showToast(`Orden actualizado: ${moved.name} movido a la posición #${toIdx + 1}.`);
  };

  const handleMoveProductStep = async (productId: string, dir: -1 | 1) => {
    const list = [...activeProducts];
    const idx = list.findIndex((p) => p.id === productId);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= list.length) return;
    const [moved] = list.splice(idx, 1);
    list.splice(targetIdx, 0, moved);
    await persistProductOrder(list);
  };

  // Open +Opciones / Admin Edit modal
  const openOptionsModal = (prod: AromaProduct, initialTab: 'sell' | 'edit' = 'sell') => {
    const meta = getPosProductMeta(prod);
    const initialCal: PosCaliber =
      prod.captureMode === 'direct_total' ? 'direct' : activeCaliber;
    setOptionsProduct(prod);
    setOptCaliber(initialCal);
    setOptQty(1);
    setOptUnitPrice(String(getPriceForProduct(prod, initialCal)));
    setOptTab(initialTab);
    setEditPriceLar(String(meta.priceLar));
    setEditPriceMed(String(meta.priceMed));
    setEditPriceChi(String(meta.priceChi));
    setEditImageData(prod.imageUrl || '');
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressProductImage(file);
      setEditImageData(compressed);
      showToast('Foto lista. Presiona "Guardar cambios" para aplicarla.');
    } catch {
      showToast('No se pudo procesar la imagen seleccionada.', 'error');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveCatalogEdits = async () => {
    if (!optionsProduct) return;
    setIsSavingCatalog(true);
    const pLar = parseFloat(editPriceLar);
    const pMed = parseFloat(editPriceMed);
    const pChi = parseFloat(editPriceChi);
    const res = await saveAromaProduct(
      {
        name: optionsProduct.name,
        captureMode: optionsProduct.captureMode,
        sortOrder: optionsProduct.sortOrder,
        active: optionsProduct.active,
        imageUrl: editImageData || '',
        priceLar: Number.isFinite(pLar) && pLar > 0 ? pLar : undefined,
        priceMed: Number.isFinite(pMed) && pMed > 0 ? pMed : undefined,
        priceChi: Number.isFinite(pChi) && pChi > 0 ? pChi : undefined,
      },
      optionsProduct.id
    );
    setIsSavingCatalog(false);
    if (!res.ok) {
      showToast(res.error || 'No se pudo actualizar el producto.', 'error');
      return;
    }
    showToast(`Foto y precios de ${optionsProduct.name} actualizados.`);
    setOptionsProduct(null);
  };

  // Trigger thermal 80mm print via @media print (never window.open)
  const triggerThermalPrint = (mode: 'ticket' | 'corte', receipt?: LastSaleReceipt) => {
    if (mode === 'ticket' && receipt) {
      setPrintReceiptData(receipt);
    }
    setPrintMode(mode);
    setTimeout(() => {
      window.print();
    }, 120);
  };

  // Generate next POS folio (distinct POS1- / POS2- prefix per market tablet)
  const generateNextPosFolio = (): string => {
    const year = new Date().getFullYear();
    const code = lockedPosConfig ? lockedPosConfig.folioPrefix : 'POS';
    const prefix = `${code}-${year}-`;
    let maxNum = 0;
    remissionNotes.forEach((n) => {
      if (n.folio?.startsWith(prefix)) {
        const tail = parseInt(n.folio.slice(prefix.length), 10);
        if (Number.isFinite(tail) && tail > maxNum) maxNum = tail;
      }
    });
    return `${prefix}${String(maxNum + 1).padStart(3, '0')}`;
  };

  // Checkout / Save real RemissionNote synced to Supabase & Inventory
  const handleCheckout = async () => {
    if (cart.length === 0) {
      showToast('Agrega al menos un producto al ticket.', 'error');
      return;
    }

    let selectedClient = salesClients.find((c) => c.id === selectedClientId);
    const resolvedClientName =
      selectedClient?.name || customClientName.trim() || 'Público General';

    if (paymentMethod === 'credito' && !selectedClient && !customClientName.trim()) {
      showToast('Para venta a Crédito, selecciona o escribe el nombre del cliente.', 'error');
      return;
    }

    if (paymentMethod === 'contado' && cashReceivedNum > 0 && cashReceivedNum < ticketTotal) {
      showToast(
        `El efectivo recibido (${fmtMoney(cashReceivedNum)}) es menor al total (${fmtMoney(ticketTotal)}). Si es abono parcial, elige Crédito.`,
        'error'
      );
      return;
    }

    // Resolve active sales point (locked to POS 1 Mercado México or POS 2 Mercado Puebla when applicable)
    const salesPoint =
      lockedSalesPoint || salesPoints.find((sp) => sp.id === selectedSalesPointId);
    const resolvedSalesPointId =
      salesPoint?.id || lockedPosConfig?.defaultSalesPointId || '';
    const resolvedSalesPointName =
      salesPoint?.name || lockedPosConfig?.defaultSalesPointName || 'Punto de Venta POS';

    // If credit sale with a new typed client name, auto-register client so debt is linked to Cuentas por Cobrar
    if (paymentMethod === 'credito' && !selectedClient && customClientName.trim()) {
      const existingByName = salesClients.find(
        (c) => c.name.trim().toLowerCase() === customClientName.trim().toLowerCase()
      );
      if (existingByName) {
        selectedClient = existingByName;
      } else {
        const createdCli = await saveSalesClient({
          name: customClientName.trim(),
          phone: '',
          defaultSalesPointId: resolvedSalesPointId,
          defaultSalesPointName: resolvedSalesPointName,
          creditLimit: 50000,
          balance: 0,
          notes: `Registrado automáticamente desde ${lockedPosConfig ? lockedPosConfig.label : 'POS'}`,
          active: true,
        });
        if (createdCli.ok && createdCli.entry) {
          selectedClient = createdCli.entry;
        }
      }
    }

    // Group cart items by productId into RemissionNoteRow[] preserving independent prices per size
    const rowsByProduct = new Map<string, RemissionNoteRow>();
    cart.forEach((item) => {
      const existing = rowsByProduct.get(item.productId);
      const lineSub = Number((item.quantity * item.unitPrice).toFixed(2));
      if (!existing) {
        rowsByProduct.set(item.productId, {
          productId: item.productId,
          productName: item.productName,
          lar: item.caliber === 'lar' ? item.quantity : 0,
          med: item.caliber === 'med' ? item.quantity : 0,
          chi: item.caliber === 'chi' ? item.quantity : 0,
          totalPackages: item.quantity,
          unitPrice: item.unitPrice,
          priceLar: item.caliber === 'lar' || item.caliber === 'direct' ? item.unitPrice : 0,
          priceMed: item.caliber === 'med' ? item.unitPrice : 0,
          priceChi: item.caliber === 'chi' ? item.unitPrice : 0,
          subtotal: lineSub,
        });
      } else {
        const lar = existing.lar + (item.caliber === 'lar' ? item.quantity : 0);
        const med = existing.med + (item.caliber === 'med' ? item.quantity : 0);
        const chi = existing.chi + (item.caliber === 'chi' ? item.quantity : 0);
        const totalPackages = existing.totalPackages + item.quantity;
        const subtotal = Number((existing.subtotal + lineSub).toFixed(2));
        rowsByProduct.set(item.productId, {
          ...existing,
          lar,
          med,
          chi,
          totalPackages,
          priceLar:
            item.caliber === 'lar' || item.caliber === 'direct'
              ? item.unitPrice
              : existing.priceLar,
          priceMed: item.caliber === 'med' ? item.unitPrice : existing.priceMed,
          priceChi: item.caliber === 'chi' ? item.unitPrice : existing.priceChi,
          unitPrice:
            totalPackages > 0
              ? Number((subtotal / totalPackages).toFixed(2))
              : existing.unitPrice,
          subtotal,
        });
      }
    });

    const rows = Array.from(rowsByProduct.values());
    const folio = generateNextPosFolio();

    // Credit sales default to $0 anticipo (100% pendiente) unless operator explicitly toggled & typed an anticipo
    const creditAdvance =
      paymentMethod === 'credito' && showCreditAdvance
        ? Math.min(ticketTotal, Math.max(0, Number(cashReceivedNum.toFixed(2))))
        : 0;

    const effectiveCashReceived =
      paymentMethod === 'contado'
        ? cashReceivedNum > 0
          ? cashReceivedNum
          : ticketTotal
        : paymentMethod === 'deposito'
        ? ticketTotal
        : creditAdvance;
    const effectiveChange =
      paymentMethod === 'contado'
        ? Math.max(0, Number((effectiveCashReceived - ticketTotal).toFixed(2)))
        : 0;

    const paidAmount = paymentMethod === 'credito' ? creditAdvance : ticketTotal;
    const balanceDue = Math.max(0, Number((ticketTotal - paidAmount).toFixed(2)));
    const paymentStatus: RemissionNote['paymentStatus'] =
      balanceDue <= 0.01 ? 'pagado' : paidAmount > 0 ? 'parcial' : 'pendiente';

    setIsCheckingOut(true);
    const res = await saveRemissionNote({
      folio,
      noteDate: todayIso(),
      salesPointId: resolvedSalesPointId,
      salesPointName: resolvedSalesPointName,
      clientId: selectedClient?.id || '',
      clientName: resolvedClientName,
      clientPhone: selectedClient?.phone || '',
      sellerUserId: currentUser?.id,
      sellerName: operatorDisplayName,
      ownerName: 'Aroma Flower',
      rows,
      totalPackages: ticketTotalPackages,
      totalAmount: ticketTotal,
      paymentMethod,
      paymentStatus,
      paidAmount,
      balanceDue,
      deductsInventory: true,
      notes:
        paymentMethod === 'contado'
          ? `Venta ${lockedPosConfig ? lockedPosConfig.shortLabel : 'POS'} Efectivo · Recibido ${fmtMoney(effectiveCashReceived)} · Cambio ${fmtMoney(effectiveChange)}`
          : paymentMethod === 'deposito'
          ? `Venta ${lockedPosConfig ? lockedPosConfig.shortLabel : 'POS'} Transferencia`
          : paidAmount > 0
          ? `Venta ${lockedPosConfig ? lockedPosConfig.shortLabel : 'POS'} Crédito con Anticipo ${fmtMoney(paidAmount)} · Saldo pendiente ${fmtMoney(balanceDue)}`
          : `Venta ${lockedPosConfig ? lockedPosConfig.shortLabel : 'POS'} a Crédito (100% pendiente)`,
    });
    setIsCheckingOut(false);

    if (!res?.entry) {
      showToast('No se pudo registrar el cobro.', 'error');
      return;
    }

    const receipt: LastSaleReceipt = {
      note: res.entry,
      cashReceived: effectiveCashReceived,
      changeDue: effectiveChange,
      createdTimeLabel: new Date().toLocaleTimeString('es-MX', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setLastSale(receipt);
    setCopiedWa(false);
    clearCart();
    setMobilePanel('catalog');

    if (autoPrint80mm) {
      triggerThermalPrint('ticket', receipt);
    }
  };

  // Build WhatsApp summary text
  const buildWhatsappText = (receipt: LastSaleReceipt): string => {
    const n = receipt.note;
    const methodLabel =
      n.paymentMethod === 'contado'
        ? 'Efectivo'
        : n.paymentMethod === 'deposito'
        ? 'Transferencia'
        : 'Crédito';
    const lines = n.rows.map((r) => {
      const parts: string[] = [];
      if (r.lar > 0) parts.push(`${r.lar} LAR`);
      if (r.med > 0) parts.push(`${r.med} MED`);
      if (r.chi > 0) parts.push(`${r.chi} CHI`);
      const detail = parts.length > 0 ? ` (${parts.join(', ')})` : '';
      return `• ${r.productName}${detail} x${r.totalPackages} paq — ${fmtMoney(r.subtotal)}`;
    });

    return [
      `🌹 *AROMA FLOWER — TICKET DE VENTA*`,
      `Folio: *${n.folio}*`,
      `Fecha: ${n.noteDate} ${receipt.createdTimeLabel}`,
      `Punto: ${n.salesPointName}`,
      `Cliente: ${n.clientName}`,
      `------------------------------`,
      ...lines,
      `------------------------------`,
      `Paquetes: *${n.totalPackages}*`,
      `*TOTAL: ${fmtMoney(n.totalAmount)} MXN*`,
      `Pago: ${methodLabel}`,
      n.paymentMethod === 'contado'
        ? `Recibido: ${fmtMoney(receipt.cashReceived)} · Cambio: ${fmtMoney(receipt.changeDue)}`
        : '',
      `¡Gracias por su preferencia!`,
    ]
      .filter(Boolean)
      .join('\n');
  };

  const handleCopyWhatsapp = async (receipt: LastSaleReceipt) => {
    try {
      await navigator.clipboard.writeText(buildWhatsappText(receipt));
      setCopiedWa(true);
      setTimeout(() => setCopiedWa(false), 2500);
    } catch {
      showToast('No se pudo copiar al portapapeles.', 'error');
    }
  };

  const colorCategories: Array<{
    id: PosColorFilter;
    label: string;
    dotClass: string;
  }> = [
    {
      id: 'all',
      label: 'Todas',
      dotClass: 'bg-linear-to-tr from-[#5C1125] via-[#C3A25D] to-[#535B28]',
    },
    { id: 'rojas', label: 'Rojas', dotClass: 'bg-[#C81E2B]' },
    { id: 'blancas', label: 'Blancas', dotClass: 'bg-white border border-stone-400' },
    { id: 'rosas', label: 'Rosas', dotClass: 'bg-[#EC4899]' },
    { id: 'especiales', label: 'Especiales', dotClass: 'bg-[#C3A25D]' },
    {
      id: 'combinados',
      label: 'Combinados',
      dotClass: 'bg-linear-to-r from-[#C81E2B] via-[#F472B6] to-[#FACC15]',
    },
  ];

  const activeSalesPointName =
    lockedSalesPoint?.name ||
    lockedPosConfig?.defaultSalesPointName ||
    salesPoints.find((sp) => sp.id === selectedSalesPointId)?.name ||
    'Punto de Venta';

  return (
    <>
      {/* MAIN MINIMALIST FULL-SCREEN POS WORKSPACE (TABLET & MOBILE FIRST FOR SENIORS) */}
      <div className="pos-hide-on-print h-dvh w-full max-w-full overflow-hidden flex flex-col bg-[#FAF8F5] text-[#000000] select-none">
        {/* High-visibility Toast feedback */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`fixed top-14 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-1.5rem)] px-5 py-3.5 rounded-2xl shadow-2xl border-2 text-sm sm:text-base font-extrabold flex items-center gap-3 ${
              toast.type === 'error'
                ? 'bg-[#5C1125] text-white border-[#C3A25D]'
                : 'bg-[#535B28] text-white border-[#C3A25D]'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-6 h-6 text-[#C3A25D] shrink-0" />
            ) : (
              <CheckCircle2 className="w-6 h-6 text-[#C3A25D] shrink-0" />
            )}
            <span>{toast.msg}</span>
          </div>
        )}

        {/* ULTRA-CLEAN SINGLE-LINE UTILITY STRIP (NO HEAVY HEADER, ZERO OVERFLOW) */}
        <div className="shrink-0 px-3 sm:px-4 pt-2.5 pb-1.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {!isPosKioskMode && returnViewId && (
              <button
                type="button"
                onClick={() => {
                  if (isFullAdmin) setActiveRole('admin');
                  setActiveView(returnViewId);
                }}
                className="min-h-[44px] flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5C1125] hover:bg-[#3f0918] text-white text-sm font-extrabold shadow-xs transition cursor-pointer whitespace-nowrap shrink-0 touch-manipulation"
              >
                {isFullAdmin ? (
                  <ArrowLeft className="w-4 h-4 text-[#C3A25D] shrink-0" />
                ) : (
                  <LayoutDashboard className="w-4 h-4 text-[#C3A25D] shrink-0" />
                )}
                <span>{isFullAdmin ? 'Volver al Panel' : 'Mi Panel'}</span>
              </button>
            )}
            {lockedPosConfig && (
              <span className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#C3A25D]/70 text-[#5C1125] text-xs sm:text-sm font-black shadow-2xs truncate">
                <MapPin className="w-4 h-4 text-[#535B28] shrink-0" />
                <span className="truncate">{lockedPosConfig.label}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Auto-hides once installed on the tablet */}
            <PWAInstallButton posMode />

            {/* Discreet menu for secondary tools (Abonos, Corte, Punto de Venta, A+ Letra) */}
            <button
              type="button"
              onClick={() => setShowPosMenu(true)}
              aria-label="Abrir opciones de caja"
              className="min-h-[44px] flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-[#f8f2e2] text-[#000000] text-sm font-extrabold border border-stone-300 shadow-2xs transition cursor-pointer whitespace-nowrap shrink-0 touch-manipulation"
            >
              <Menu className="w-5 h-5 text-[#5C1125] shrink-0" />
              <span>Menú</span>
            </button>
          </div>
        </div>

        {/* SPLIT POS WORKSPACE: LEFT CATALOG + RIGHT ACCOUNT & CALCULATOR */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* LEFT PANE: CLEAN VISUAL CATALOG */}
          <section
            className={`${
              mobilePanel === 'ticket' ? 'hidden lg:flex' : 'flex'
            } flex-1 min-w-0 min-h-0 flex-col overflow-hidden px-3 sm:px-4 pt-1 pb-0 lg:pb-3 gap-2.5`}
          >
            {/* CLEAN, FLAT CATEGORY CONTROLS — NO BOX-INSIDE-BOX, NO SEARCH */}
            <div className="shrink-0 space-y-2">
              {/* Row 1: 3 Equal-Width Size Buttons */}
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'lar', label: 'Largo' },
                    { id: 'med', label: 'Mediano' },
                    { id: 'chi', label: 'Chico' },
                  ] as const
                ).map((cal) => {
                  const isActive = activeCaliber === cal.id;
                  return (
                    <button
                      key={cal.id}
                      type="button"
                      onClick={() => setActiveCaliber(cal.id)}
                      className={`min-h-[48px] px-2 py-2 rounded-xl font-black transition cursor-pointer border-2 touch-manipulation ${
                        largeText ? 'text-lg' : 'text-base'
                      } ${
                        isActive
                          ? 'bg-[#5C1125] text-white border-[#5C1125] shadow-xs'
                          : 'bg-white text-[#000000] border-stone-300 hover:border-[#5C1125]'
                      }`}
                    >
                      {cal.label}
                    </button>
                  );
                })}
              </div>

              {/* Row 2: Visual Color Category Bar with Swatch Dots */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                {colorCategories.map((cat) => {
                  const isActive = colorFilter === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setColorFilter(cat.id)}
                      className={`min-h-[44px] px-3.5 py-1.5 rounded-xl font-extrabold flex items-center gap-2 transition cursor-pointer whitespace-nowrap shrink-0 border-2 touch-manipulation ${
                        largeText ? 'text-base' : 'text-sm sm:text-base'
                      } ${
                        isActive
                          ? 'bg-[#535B28] text-white border-[#535B28] shadow-2xs'
                          : 'bg-white text-[#000000] border-stone-300 hover:border-[#535B28]'
                      }`}
                    >
                      <span
                        className={`w-3.5 h-3.5 rounded-full shrink-0 ${cat.dotClass} ${
                          isActive ? 'ring-2 ring-white/80' : ''
                        }`}
                      />
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Admin-only reorder tip (only when Admin explicitly turns on Edit Mode in Menu) */}
            {isFullAdmin && adminEditMode && (
              <div className="shrink-0 bg-[#fcfaf4] border border-[#C3A25D]/70 rounded-xl px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-bold text-[#6d5726]">
                <div className="flex items-center gap-2 min-w-0">
                  <ArrowLeftRight className="w-4 h-4 text-[#C3A25D] shrink-0" />
                  <span className="truncate">
                    <strong className="text-[#5C1125]">Modo Edición Admin:</strong> Cambia fotos, precios o el orden de las flores.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAdminEditMode(false)}
                  className="px-2.5 py-1 rounded-lg bg-[#5C1125] text-white text-xs font-bold cursor-pointer shrink-0"
                >
                  Terminar
                </button>
              </div>
            )}

            {/* CLEAN, SPACIOUS FLOWER PHOTO GRID */}
            <div className="flex-1 min-h-0 overflow-y-auto pb-3">
              {filteredProducts.length === 0 ? (
                <div className="h-52 flex flex-col items-center justify-center bg-white rounded-2xl border border-stone-200 text-stone-700 text-base font-bold p-6 text-center gap-3">
                  <Store className="w-10 h-10 text-[#C3A25D]" />
                  <span>No hay flores en esta categoría.</span>
                  <button
                    type="button"
                    onClick={() => setColorFilter('all')}
                    className="min-h-[46px] px-5 py-2 rounded-xl bg-[#5C1125] text-white text-sm font-black cursor-pointer"
                  >
                    Ver todas
                  </button>
                </div>
              ) : (
                <div
                  className={`grid gap-2.5 sm:gap-3.5 ${
                    largeText
                      ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
                      : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4'
                  }`}
                >
                  {filteredProducts.map((prod) => {
                    const meta = getPosProductMeta(prod);
                    const effCal: PosCaliber =
                      prod.captureMode === 'direct_total' ? 'direct' : activeCaliber;
                    const price = getPriceForProduct(prod, effCal);
                    const inCartQty = cartQtyByProduct.get(prod.id) || 0;
                    const activeItemKey = `${prod.id}__${effCal}`;
                    const activeKeyQty = cartQtyByKey.get(activeItemKey) || 0;
                    const canDrag = isFullAdmin && adminEditMode;

                    return (
                      <div
                        key={prod.id}
                        draggable={canDrag}
                        onDragStart={canDrag ? () => setDraggedProductId(prod.id) : undefined}
                        onDragOver={canDrag ? (e) => e.preventDefault() : undefined}
                        onDrop={canDrag ? () => handleDropProduct(prod.id) : undefined}
                        onDragEnd={canDrag ? () => setDraggedProductId(null) : undefined}
                        onClick={() => addToCart(prod, effCal, 1)}
                        className={`group bg-white rounded-2xl border-2 transition-all duration-150 overflow-hidden flex flex-col cursor-pointer touch-manipulation ${
                          draggedProductId === prod.id
                            ? 'opacity-50 border-[#5C1125] scale-[0.98]'
                            : inCartQty > 0
                            ? 'border-[#535B28] ring-2 ring-[#535B28]/20 shadow-md'
                            : 'border-stone-200 hover:border-[#5C1125] shadow-2xs'
                        }`}
                      >
                        {/* Clean Unobstructed 4:3 Rose Photo */}
                        <div className="relative aspect-[4/3] w-full bg-[#f8f2e2] overflow-hidden">
                          <img
                            src={meta.imageSrc}
                            alt={prod.name}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />

                          {/* Admin-only photo edit / drag indicator */}
                          {adminEditMode && isFullAdmin && (
                            <div className="absolute top-2 right-2 flex items-center gap-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openOptionsModal(prod, 'edit');
                                }}
                                title="Cambiar foto o precios"
                                className="p-2 rounded-xl bg-[#5C1125] hover:bg-[#3f0918] text-[#C3A25D] shadow-sm cursor-pointer"
                              >
                                <Camera className="w-4 h-4" />
                              </button>
                              <span
                                title="Arrastrar para reordenar"
                                className="p-1.5 rounded-xl bg-black/55 text-white"
                              >
                                <GripVertical className="w-4 h-4" />
                              </span>
                            </div>
                          )}

                          {/* Clean Selected Counter Badge (only when already in cart) */}
                          {inCartQty > 0 && !adminEditMode && (
                            <span className="absolute top-2 right-2 min-w-[30px] h-[30px] px-2 rounded-full bg-[#535B28] text-white text-sm font-black tabular-nums flex items-center justify-center shadow-md border-2 border-white">
                              {inCartQty}
                            </span>
                          )}

                          {/* Clickable High-contrast Price Tag — Tap to customize price for this customer */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openOptionsModal(prod, 'sell');
                            }}
                            title="Cambiar precio para esta venta"
                            className="absolute bottom-2 right-2 px-2.5 py-1.5 rounded-xl bg-[#000000]/85 hover:bg-[#5C1125] text-white text-sm sm:text-base font-black tabular-nums shadow-md flex items-center gap-1.5 cursor-pointer transition touch-manipulation"
                          >
                            <span>{fmtMoney(price)}</span>
                            <Edit3 className="w-3.5 h-3.5 text-[#C3A25D] shrink-0" />
                          </button>
                        </div>

                        {/* Minimal Card Footer: Name + Single Clean Action */}
                        <div className="p-2.5 sm:p-3 flex-1 flex flex-col justify-between gap-2">
                          <h3
                            className={`font-black text-[#000000] leading-snug line-clamp-2 ${
                              largeText ? 'text-lg sm:text-xl' : 'text-sm sm:text-base'
                            }`}
                          >
                            {prod.name}
                          </h3>

                          {/* Instant 1-Tap Add or Clean Inline +/- Stepper */}
                          <div onClick={(e) => e.stopPropagation()}>
                            {activeKeyQty > 0 ? (
                              <div className="flex items-center justify-between gap-1 bg-[#f7f8f2] border-2 border-[#535B28] rounded-xl p-1">
                                <button
                                  type="button"
                                  onClick={() => updateCartItemQty(activeItemKey, -1)}
                                  aria-label={`Quitar 1 ${prod.name}`}
                                  className="min-w-[44px] min-h-[44px] rounded-lg bg-white hover:bg-stone-200 text-[#000000] border border-stone-300 flex items-center justify-center cursor-pointer active:scale-95 transition touch-manipulation"
                                >
                                  <Minus className="w-5 h-5" />
                                </button>
                                <span
                                  className={`font-black text-[#535B28] tabular-nums text-center px-1 ${
                                    largeText ? 'text-xl' : 'text-lg'
                                  }`}
                                >
                                  {activeKeyQty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => addToCart(prod, effCal, 1)}
                                  aria-label={`Agregar 1 ${prod.name}`}
                                  className="min-w-[44px] min-h-[44px] rounded-lg bg-[#535B28] hover:bg-[#3f461d] text-white flex items-center justify-center cursor-pointer active:scale-95 transition touch-manipulation"
                                >
                                  <Plus className="w-5 h-5" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => addToCart(prod, effCal, 1)}
                                className={`w-full min-h-[46px] px-3 py-2 rounded-xl bg-[#5C1125] hover:bg-[#3f0918] text-white font-black flex items-center justify-center gap-1.5 shadow-2xs active:scale-[0.98] transition cursor-pointer touch-manipulation ${
                                  largeText ? 'text-base sm:text-lg' : 'text-sm sm:text-base'
                                }`}
                              >
                                <Plus className="w-5 h-5 text-[#C3A25D] shrink-0" />
                                <span>Agregar</span>
                              </button>
                            )}
                          </div>

                          {/* Admin Reorder & Edit Controls */}
                          {adminEditMode && isFullAdmin && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="pt-2 border-t border-stone-200 flex items-center justify-between gap-1.5"
                            >
                              <button
                                type="button"
                                onClick={() => handleMoveProductStep(prod.id, -1)}
                                className="min-w-[40px] min-h-[40px] rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 flex items-center justify-center cursor-pointer"
                                title="Mover a la izquierda"
                              >
                                <ChevronLeft className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openOptionsModal(prod, 'edit')}
                                className="flex-1 min-h-[40px] px-2 rounded-xl bg-[#fbf2f4] hover:bg-[#ebccd4] text-[#5C1125] text-xs font-extrabold cursor-pointer text-center"
                              >
                                Foto / Precios
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveProductStep(prod.id, 1)}
                                className="min-w-[40px] min-h-[40px] rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 flex items-center justify-center cursor-pointer"
                                title="Mover a la derecha"
                              >
                                <ChevronRight className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* MOBILE & PORTRAIT TABLET STICKY BOTTOM CHECKOUT BAR */}
            <div className="lg:hidden shrink-0 -mx-3 sm:-mx-4 px-4 py-3 safe-bottom bg-white border-t-2 border-[#C3A25D]/60 shadow-[0_-6px_18px_rgba(0,0,0,0.08)] flex items-center justify-between gap-3">
              <div className="min-w-0 leading-tight">
                <span className="block text-xs sm:text-sm font-bold text-stone-600 tabular-nums">
                  {ticketTotalPackages}{' '}
                  {ticketTotalPackages === 1 ? 'paquete' : 'paquetes'}
                </span>
                <span className="block text-2xl font-black text-[#5C1125] tabular-nums">
                  {fmtMoney(ticketTotal)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobilePanel('ticket')}
                className="min-h-[54px] flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#535B28] hover:bg-[#3f461d] text-white text-base sm:text-lg font-black shadow-md transition active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0 touch-manipulation"
              >
                <Calculator className="w-5 h-5 text-[#C3A25D]" />
                <span>Cobrar</span>
              </button>
            </div>
          </section>

          {/* RIGHT PANE: CUSTOMER ACCOUNT & LARGE TOUCH CALCULATOR */}
          <aside
            className={`${
              mobilePanel === 'catalog' ? 'hidden lg:flex' : 'flex'
            } flex-1 lg:flex-none w-full lg:w-[400px] xl:w-[440px] shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-stone-200 flex-col h-full min-h-0 overflow-y-auto shadow-lg`}
          >
            {/* Mobile / Portrait Tablet Clear Return Bar */}
            <div className="lg:hidden shrink-0 px-3.5 pt-2.5 pb-1 bg-white">
              <button
                type="button"
                onClick={() => setMobilePanel('catalog')}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#FAF8F5] hover:bg-[#f8f2e2] border-2 border-[#5C1125] text-[#5C1125] text-base font-black flex items-center justify-center gap-2 cursor-pointer touch-manipulation"
              >
                <ArrowLeft className="w-5 h-5 shrink-0" />
                <span>Seguir eligiendo flores</span>
              </button>
            </div>

            {/* Account Header */}
            <div className="shrink-0 px-4 py-3 border-b border-stone-200 flex items-center justify-between gap-2 bg-white">
              <div className="flex items-center gap-2 min-w-0">
                <Receipt className="w-5 h-5 text-[#5C1125] shrink-0" />
                <div className="min-w-0">
                  <h2
                    className={`${
                      largeText ? 'text-lg' : 'text-base'
                    } font-black tracking-tight text-[#000000] truncate`}
                  >
                    Cuenta del Cliente
                  </h2>
                  <p className="text-xs font-bold text-stone-600 tabular-nums">
                    {ticketTotalPackages}{' '}
                    {ticketTotalPackages === 1 ? 'paquete' : 'paquetes'}
                  </p>
                </div>
              </div>

              {cart.length > 0 && !confirmClearCart && (
                <button
                  type="button"
                  onClick={() => setConfirmClearCart(true)}
                  className="min-h-[44px] px-3 py-1.5 rounded-xl bg-[#FAF8F5] hover:bg-[#fbf2f4] border border-stone-300 text-xs sm:text-sm font-extrabold text-[#5C1125] flex items-center gap-1.5 cursor-pointer shrink-0 touch-manipulation"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Borrar todo</span>
                </button>
              )}
            </div>

            {/* Safe inline confirmation before clearing the full ticket */}
            {confirmClearCart && cart.length > 0 && (
              <div className="shrink-0 px-4 py-3 bg-[#fbf2f4] border-b-2 border-[#5C1125] flex items-center justify-between gap-2">
                <span className="text-sm font-black text-[#5C1125]">
                  ¿Borrar toda la cuenta?
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={clearCart}
                    className="min-h-[44px] px-3.5 py-1.5 rounded-xl bg-[#5C1125] text-white text-sm font-black cursor-pointer"
                  >
                    Sí, borrar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearCart(false)}
                    className="min-h-[44px] px-3.5 py-1.5 rounded-xl bg-white border-2 border-stone-300 text-[#000000] text-sm font-black cursor-pointer"
                  >
                    No
                  </button>
                </div>
              </div>
            )}

            {/* Client Selector */}
            <div className="shrink-0 px-4 py-2.5 border-b border-stone-200 bg-white">
              <div className={`grid gap-2 ${selectedClientId ? 'grid-cols-1' : 'grid-cols-2'}`}>
                <select
                  value={selectedClientId}
                  onChange={(e) => {
                    setSelectedClientId(e.target.value);
                    if (e.target.value) setCustomClientName('');
                  }}
                  aria-label="Cliente registrado"
                  className="w-full h-11 px-3 rounded-xl bg-[#FAF8F5] border border-stone-300 text-sm font-bold text-[#000000] focus:outline-none focus:border-[#5C1125] cursor-pointer truncate"
                >
                  <option value="">Público General</option>
                  {posScopedClients.map((c) => {
                    const bal = getClientDisplayBalance(c.id, c.balance);
                    return (
                      <option key={c.id} value={c.id}>
                        {c.name}
                        {bal > 0.01 ? ` (Debe ${fmtMoney(bal)})` : ''}
                      </option>
                    );
                  })}
                </select>
                {!selectedClientId && (
                  <input
                    type="text"
                    value={customClientName}
                    onChange={(e) => setCustomClientName(e.target.value)}
                    placeholder="Nombre (opcional)..."
                    className="w-full h-11 px-3 rounded-xl bg-white border border-stone-300 text-sm font-bold text-[#000000] placeholder:text-stone-400 focus:outline-none focus:border-[#5C1125]"
                  />
                )}
              </div>
            </div>

            {/* Scrollable Cart Items */}
            <div className="shrink-0 lg:shrink lg:flex-1 max-h-[28vh] sm:max-h-[32vh] lg:max-h-none min-h-[68px] overflow-y-auto px-4 py-2.5 space-y-2.5 bg-[#FAF8F5]/70">
              {cart.length === 0 ? (
                <div className="h-full min-h-[60px] flex items-center justify-center rounded-2xl border-2 border-dashed border-stone-300 bg-white text-sm sm:text-base font-bold text-stone-600 px-4 py-4 text-center">
                  <span className="hidden lg:inline">
                    Toca cualquier flor a la izquierda para agregarla
                  </span>
                  <span className="lg:hidden">
                    Cuenta vacía &bull; Toca &ldquo;Seguir eligiendo flores&rdquo;
                  </span>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.key}
                    className="bg-white rounded-2xl border border-stone-200 p-2.5 sm:p-3 space-y-2 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={item.imageSrc}
                          alt={item.productName}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-xl object-cover shrink-0 border border-stone-200"
                        />
                        <div className="min-w-0">
                          <span
                            className={`block font-black text-[#000000] leading-tight truncate ${
                              largeText ? 'text-base sm:text-lg' : 'text-sm sm:text-base'
                            }`}
                          >
                            {item.productName}
                          </span>
                          <span className="text-xs sm:text-sm font-bold text-[#5C1125]">
                            {CALIBER_LABELS[item.caliber].full}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeCartItem(item.key)}
                        aria-label={`Quitar ${item.productName}`}
                        className="min-w-[40px] min-h-[40px] rounded-xl bg-stone-100 hover:bg-[#fbf2f4] text-stone-600 hover:text-[#5C1125] flex items-center justify-center cursor-pointer shrink-0 touch-manipulation"
                        title="Quitar de la cuenta"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-stone-100">
                      {/* Clearly Labeled Editable Unit Price per Customer */}
                      <div className="flex flex-col">
                        <span className="text-[10px] font-extrabold uppercase tracking-wide text-[#5C1125] flex items-center gap-1 mb-0.5">
                          <Edit3 className="w-3 h-3 text-[#C3A25D]" />
                          <span>Precio c/u</span>
                        </span>
                        <div className="relative flex items-center">
                          <span className="pointer-events-none absolute left-2.5 text-sm font-black text-stone-500">
                            $
                          </span>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={item.priceText ?? String(item.unitPrice)}
                            onFocus={(e) => e.currentTarget.select()}
                            onChange={(e) =>
                              updateCartItemPrice(item.key, e.target.value)
                            }
                            aria-label={`Precio unitario ${item.productName}`}
                            placeholder="0"
                            className="w-24 h-11 pl-6 pr-2 rounded-xl border-2 border-[#C3A25D] bg-[#fcfaf4] text-base font-black tabular-nums text-[#000000] focus:outline-none focus:border-[#5C1125] focus:bg-white"
                          />
                        </div>
                      </div>

                      {/* Large Accessible Qty Stepper */}
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateCartItemQty(item.key, -1)}
                          aria-label="Restar 1 paquete"
                          className="min-w-[44px] min-h-[44px] rounded-xl bg-stone-200 hover:bg-stone-300 text-[#000000] flex items-center justify-center cursor-pointer active:scale-95 transition touch-manipulation"
                        >
                          <Minus className="w-5 h-5" />
                        </button>
                        <span className="min-w-[30px] text-center text-base sm:text-lg font-black tabular-nums text-[#000000]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartItemQty(item.key, 1)}
                          aria-label="Sumar 1 paquete"
                          className="min-w-[44px] min-h-[44px] rounded-xl bg-[#5C1125] hover:bg-[#3f0918] text-white flex items-center justify-center cursor-pointer active:scale-95 transition touch-manipulation"
                        >
                          <Plus className="w-5 h-5" />
                        </button>
                      </div>

                      {/* Line Subtotal */}
                      <span
                        className={`font-black text-[#000000] tabular-nums text-right min-w-[76px] ${
                          largeText ? 'text-lg' : 'text-base'
                        }`}
                      >
                        {fmtMoney(item.quantity * item.unitPrice)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* PERMANENT HIGH-CONTRAST CHECKOUT & CALCULATOR DOCK */}
            <div className="shrink-0 px-4 pt-3 pb-4 safe-bottom border-t border-stone-200 bg-white space-y-2.5">
              {/* Oversized TOTAL A COBRAR Box */}
              <div className="rounded-2xl bg-[#f8f2e2] border-2 border-[#C3A25D] px-4 py-2.5 flex items-center justify-between gap-2">
                <span className="text-sm font-black uppercase tracking-wide text-[#5C1125]">
                  TOTAL
                </span>
                <span
                  className={`font-black text-[#5C1125] tabular-nums ${
                    largeText ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'
                  }`}
                >
                  {fmtMoney(ticketTotal)}
                </span>
              </div>

              {/* Large Payment Method Buttons */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod('contado');
                    setShowCreditAdvance(false);
                  }}
                  className={`min-h-[48px] flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-sm font-black border-2 transition cursor-pointer whitespace-nowrap touch-manipulation ${
                    paymentMethod === 'contado'
                      ? 'bg-[#5C1125] text-white border-[#5C1125] shadow-xs'
                      : 'bg-white text-[#000000] border-stone-300 hover:border-[#5C1125]'
                  }`}
                >
                  <Banknote className="w-5 h-5 shrink-0" />
                  <span>Efectivo</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod('deposito');
                    setShowCreditAdvance(false);
                    setCashInput('');
                  }}
                  className={`min-h-[48px] flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl text-xs sm:text-sm font-black border-2 transition cursor-pointer whitespace-nowrap touch-manipulation ${
                    paymentMethod === 'deposito'
                      ? 'bg-[#5C1125] text-white border-[#5C1125] shadow-xs'
                      : 'bg-white text-[#000000] border-stone-300 hover:border-[#5C1125]'
                  }`}
                >
                  <CreditCard className="w-4 h-4 shrink-0" />
                  <span>Transferencia</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod('credito');
                    setCashInput('');
                    setShowCreditAdvance(false);
                  }}
                  className={`min-h-[48px] flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-sm font-black border-2 transition cursor-pointer whitespace-nowrap touch-manipulation ${
                    paymentMethod === 'credito'
                      ? 'bg-[#535B28] text-white border-[#535B28] shadow-xs'
                      : 'bg-white text-[#000000] border-stone-300 hover:border-[#535B28]'
                  }`}
                >
                  <Clock className="w-5 h-5 shrink-0" />
                  <span>Crédito</span>
                </button>
              </div>

              {/* Payment Controls: Foolproof Credit Mode vs Cash Quick Bills */}
              {paymentMethod === 'credito' ? (
                <div className="space-y-2 rounded-2xl border-2 border-amber-400/80 bg-amber-50/70 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-black text-amber-900">
                      Venta a Crédito (Queda Pendiente en Cobranza)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowCreditAdvance((prev) => {
                          if (prev) setCashInput('');
                          return !prev;
                        });
                      }}
                      className="min-h-[36px] px-2.5 py-1 rounded-xl bg-white hover:bg-amber-100 border border-amber-400 text-amber-900 text-xs font-extrabold cursor-pointer shrink-0 touch-manipulation"
                    >
                      {showCreditAdvance ? 'Sin anticipo ($0)' : '+ Registrar anticipo'}
                    </button>
                  </div>

                  {showCreditAdvance ? (
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-amber-900">
                        Monto de anticipo recibido hoy ($ MXN):
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={cashInput}
                        onChange={(e) => setCashInput(e.target.value.replace(/[^0-9.]/g, ''))}
                        placeholder="0.00"
                        className="w-full h-11 px-3 rounded-xl bg-white border-2 border-amber-400 text-lg font-black text-[#000000] tabular-nums"
                      />
                    </div>
                  ) : (
                    <p className="text-xs font-semibold text-amber-800">
                      Se guardará con saldo <strong>100% pendiente ({fmtMoney(ticketTotal)})</strong> a nombre del cliente seleccionado.
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-extrabold text-stone-700">
                      Billete recibido:
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentMethod('contado');
                        setCashInput(ticketTotal > 0 ? String(ticketTotal) : '');
                      }}
                      className="min-h-[38px] px-3 py-1 rounded-xl bg-[#f7f8f2] hover:bg-[#e8eed4] border border-[#535B28] text-[#535B28] text-xs sm:text-sm font-black cursor-pointer tabular-nums touch-manipulation"
                    >
                      Pago Exacto
                    </button>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {QUICK_BILLS.map((bill) => (
                      <button
                        key={bill}
                        type="button"
                        onClick={() => {
                          if (paymentMethod === 'deposito') setPaymentMethod('contado');
                          setCashInput(String(bill));
                        }}
                        className="min-h-[46px] py-2 rounded-xl bg-[#FAF8F5] hover:bg-[#f8f2e2] border border-[#C3A25D] text-[#000000] text-sm sm:text-base font-black tabular-nums transition active:scale-95 cursor-pointer touch-manipulation"
                      >
                        ${bill}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Oversized RECIBIDO & CAMBIO A ENTREGAR Readout */}
              <div
                className={`rounded-2xl border-2 px-4 py-2.5 flex items-center justify-between gap-2 ${
                  paymentMethod === 'contado' && cashReceivedNum > 0 && changeDue < 0
                    ? 'border-[#5C1125] bg-[#fbf2f4]'
                    : paymentMethod === 'contado' && changeDue >= 0 && ticketTotal > 0
                    ? 'border-[#535B28] bg-[#f7f8f2]'
                    : paymentMethod === 'credito'
                    ? 'border-amber-500 bg-amber-50/70'
                    : 'border-stone-300 bg-[#FAF8F5]'
                }`}
              >
                <div>
                  <span className="block text-xs font-extrabold uppercase text-stone-600">
                    {paymentMethod === 'contado'
                      ? 'RECIBIDO'
                      : paymentMethod === 'deposito'
                      ? 'TRANSFERENCIA'
                      : 'ANTICIPO'}
                  </span>
                  <span className="text-xl sm:text-2xl font-black text-[#000000] tabular-nums">
                    {paymentMethod === 'contado'
                      ? fmtMoney(cashReceivedNum)
                      : paymentMethod === 'deposito'
                      ? fmtMoney(ticketTotal)
                      : fmtMoney(
                          showCreditAdvance
                            ? Math.min(ticketTotal, Math.max(0, cashReceivedNum))
                            : 0
                        )}
                  </span>
                </div>

                <div className="text-right">
                  <span
                    className={`block text-xs font-black uppercase ${
                      paymentMethod === 'contado'
                        ? changeDue >= 0
                          ? 'text-[#535B28]'
                          : 'text-[#5C1125]'
                        : paymentMethod === 'credito'
                        ? 'text-amber-800'
                        : 'text-[#535B28]'
                    }`}
                  >
                    {paymentMethod === 'contado'
                      ? changeDue >= 0
                        ? 'CAMBIO'
                        : 'FALTAN'
                      : paymentMethod === 'credito'
                      ? 'SALDO PENDIENTE'
                      : 'EXACTO'}
                  </span>
                  <span
                    className={`text-xl sm:text-2xl font-black tabular-nums ${
                      paymentMethod === 'contado'
                        ? changeDue >= 0
                          ? 'text-[#535B28]'
                          : 'text-[#5C1125]'
                        : paymentMethod === 'credito'
                        ? 'text-amber-800'
                        : 'text-[#535B28]'
                    }`}
                  >
                    {paymentMethod === 'contado'
                      ? fmtMoney(Math.abs(changeDue))
                      : paymentMethod === 'credito'
                      ? fmtMoney(
                          Math.max(
                            0,
                            ticketTotal -
                              (showCreditAdvance
                                ? Math.min(ticketTotal, Math.max(0, cashReceivedNum))
                                : 0)
                          )
                        )
                      : fmtMoney(ticketTotal)}
                  </span>
                </div>
              </div>

              {/* Large Touch Numeric Keypad (shown for Cash or when Credit Anticipo is enabled) */}
              {(paymentMethod !== 'credito' || showCreditAdvance) && (
                <div className="grid grid-cols-3 gap-1.5">
                  {['7', '8', '9', '4', '5', '6', '1', '2', '3'].map((digit) => (
                    <button
                      key={digit}
                      type="button"
                      onClick={() => handleKeypadPress(digit)}
                      className="min-h-[48px] py-2 rounded-xl text-xl font-black tabular-nums transition active:scale-95 cursor-pointer border-2 bg-white hover:bg-[#FAF8F5] text-[#000000] border-stone-300 touch-manipulation"
                    >
                      {digit}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleKeypadPress('C')}
                    className="min-h-[48px] py-2 rounded-xl text-sm sm:text-base font-black transition active:scale-95 cursor-pointer border-2 bg-[#000000] hover:bg-stone-800 text-white border-[#000000] touch-manipulation"
                  >
                    Limpiar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleKeypadPress('0')}
                    className="min-h-[48px] py-2 rounded-xl text-xl font-black tabular-nums transition active:scale-95 cursor-pointer border-2 bg-white hover:bg-[#FAF8F5] text-[#000000] border-stone-300 touch-manipulation"
                  >
                    0
                  </button>
                  <button
                    type="button"
                    onClick={() => handleKeypadPress('BACKSPACE')}
                    aria-label="Borrar último número"
                    className="min-h-[48px] py-2 rounded-xl text-sm sm:text-base font-black transition active:scale-95 cursor-pointer border-2 bg-stone-200 hover:bg-stone-300 text-[#000000] border-stone-300 flex items-center justify-center gap-1 touch-manipulation"
                  >
                    <Delete className="w-5 h-5" />
                    <span>Borrar</span>
                  </button>
                </div>
              )}

              {/* Giant Primary Checkout CTA */}
              <button
                type="button"
                onClick={handleCheckout}
                disabled={cart.length === 0 || isCheckingOut}
                className={`w-full min-h-[58px] py-3.5 px-5 rounded-2xl disabled:bg-stone-300 disabled:text-stone-500 text-white font-black text-base sm:text-lg tracking-wide flex items-center justify-center gap-2.5 shadow-lg transition active:scale-[0.99] cursor-pointer disabled:cursor-not-allowed tabular-nums touch-manipulation ${
                  paymentMethod === 'credito'
                    ? 'bg-[#5C1125] hover:bg-[#3f0918]'
                    : 'bg-[#535B28] hover:bg-[#3f461d]'
                }`}
              >
                <CheckCircle2 className="w-6 h-6 text-[#C3A25D] shrink-0" />
                <span>
                  {isCheckingOut
                    ? 'GUARDANDO...'
                    : paymentMethod === 'credito'
                    ? `GUARDAR A CRÉDITO (${fmtMoney(ticketTotal)})`
                    : `COBRAR ${fmtMoney(ticketTotal)}`}
                </span>
              </button>
            </div>
          </aside>
        </div>
      </div>

      {/* SECONDARY POS MENU DRAWER (ABONOS, CORTE DEL DÍA, PUNTO DE VENTA, LETRA GRANDE, IMPRESIÓN) */}
      {showPosMenu && (
        <div
          className="pos-hide-on-print fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowPosMenu(false)}
        >
          <div
            className="bg-white rounded-t-3xl sm:rounded-3xl border border-stone-200 shadow-2xl w-full max-w-md max-h-[90dvh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#5C1125] text-white flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black">Opciones de Caja</h3>
                <p className="text-xs text-[#d6be83] font-semibold">
                  {activeSalesPointName} &bull; {operatorDisplayName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPosMenu(false)}
                aria-label="Cerrar menú"
                className="min-w-[44px] min-h-[44px] rounded-xl hover:bg-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-5 space-y-3 overflow-y-auto">
              {/* Punto de Venta Selector (locked when running POS 1 or POS 2 instance) */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-stone-600">
                  <MapPin className="w-4 h-4 text-[#5C1125]" />
                  <span>{lockedPosConfig ? 'Sucursal Asignada (Exclusiva)' : 'Punto de Venta'}</span>
                </label>
                {lockedPosConfig ? (
                  <div className="w-full px-3.5 py-3 rounded-xl bg-[#fbf2f4] border-2 border-[#C3A25D] text-sm font-black text-[#5C1125] flex items-center justify-between gap-2">
                    <span>{activeSalesPointName}</span>
                    <span className="px-2 py-0.5 rounded-md bg-[#5C1125] text-white text-[10px] font-black uppercase">
                      {lockedPosConfig.folioPrefix}
                    </span>
                  </div>
                ) : (
                  <select
                    value={selectedSalesPointId}
                    onChange={(e) => setSelectedSalesPointId(e.target.value)}
                    className="w-full h-12 px-3 rounded-xl bg-[#FAF8F5] border-2 border-stone-300 text-base font-extrabold text-[#000000] focus:outline-none focus:border-[#5C1125] cursor-pointer"
                  >
                    {salesPoints.length === 0 ? (
                      <option value="">Punto de Venta General</option>
                    ) : (
                      salesPoints.map((sp) => (
                        <option key={sp.id} value={sp.id}>
                          {sp.name}
                        </option>
                      ))
                    )}
                  </select>
                )}
              </div>

              {/* Abonos */}
              <button
                type="button"
                onClick={() => {
                  setShowPosMenu(false);
                  const firstDebtor = posScopedClients.find(
                    (c) => getClientDisplayBalance(c.id, c.balance) > 0.01
                  );
                  setAbonoClientId(firstDebtor?.id || posScopedClients[0]?.id || '');
                  setAbonoNoteId('');
                  setAbonoType('abono');
                  setAbonoMethod('efectivo');
                  setAbonoAmountStr('');
                  setAbonoRef('');
                  setLastAbonoReceipt(null);
                  setShowAbonoModal(true);
                }}
                className="w-full min-h-[54px] px-4 py-3 rounded-2xl bg-[#535B28] hover:bg-[#3f461d] text-white text-base font-black flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Wallet className="w-5 h-5 text-[#C3A25D]" />
                  <span>Cobrar Abonos de Clientes</span>
                </span>
                {clientsWithBalanceCount > 0 && (
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#C3A25D] text-[#000000] text-sm font-black tabular-nums">
                    {clientsWithBalanceCount}
                  </span>
                )}
              </button>

              {/* Corte del Día */}
              <button
                type="button"
                onClick={() => {
                  setShowPosMenu(false);
                  setCorteDate(todayIso());
                  setShowCorteModal(true);
                }}
                className="w-full min-h-[54px] px-4 py-3 rounded-2xl bg-[#5C1125] hover:bg-[#3f0918] text-white text-base font-black flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <BarChart3 className="w-5 h-5 text-[#C3A25D]" />
                  <span>Ver Corte del Día</span>
                </span>
                <span className="px-2.5 py-0.5 rounded-lg bg-[#C3A25D] text-[#000000] text-sm font-black tabular-nums">
                  {todayNotesCount}
                </span>
              </button>

              {/* Letra Extra Grande Toggle */}
              <button
                type="button"
                onClick={toggleLargeText}
                className={`w-full min-h-[52px] px-4 py-3 rounded-2xl border-2 text-base font-black flex items-center justify-between gap-2 cursor-pointer ${
                  largeText
                    ? 'bg-[#f8f2e2] border-[#C3A25D] text-[#5C1125]'
                    : 'bg-[#FAF8F5] border-stone-300 text-[#000000]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Type className="w-5 h-5 text-[#5C1125]" />
                  <span>Letra Extra Grande</span>
                </span>
                <span className="text-sm font-black uppercase">
                  {largeText ? 'Activada' : 'Normal'}
                </span>
              </button>

              {/* Auto-print Ticket Toggle */}
              <label className="w-full min-h-[52px] px-4 py-3 rounded-2xl bg-[#FAF8F5] border-2 border-stone-200 flex items-center justify-between gap-3 text-sm sm:text-base font-extrabold text-[#000000] cursor-pointer">
                <span className="flex items-center gap-2.5">
                  <Printer className="w-5 h-5 text-[#5C1125]" />
                  <span>Imprimir ticket al cobrar</span>
                </span>
                <input
                  type="checkbox"
                  checked={autoPrint80mm}
                  onChange={(e) => setAutoPrint80mm(e.target.checked)}
                  className="w-5 h-5 rounded border-stone-400 text-[#5C1125] focus:ring-[#5C1125] cursor-pointer"
                />
              </label>

              {/* Admin-only Edit Photos / Prices */}
              {isFullAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setAdminEditMode((v) => !v);
                    setShowPosMenu(false);
                  }}
                  className={`w-full min-h-[52px] px-4 py-3 rounded-2xl border-2 text-base font-black flex items-center justify-between gap-2 cursor-pointer ${
                    adminEditMode
                      ? 'bg-[#C3A25D] border-[#8a6d2b] text-[#000000]'
                      : 'bg-white border-[#C3A25D] text-[#5C1125]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Camera className="w-5 h-5" />
                    <span>
                      {adminEditMode ? 'Salir de Editar Fotos' : 'Editar Fotos y Precios'}
                    </span>
                  </span>
                </button>
              )}

              {/* Logout ONLY for authenticated sessions (hidden in passwordless tablet kiosk mode) */}
              {!isPosKioskMode && (
                <button
                  type="button"
                  onClick={() => {
                    setShowPosMenu(false);
                    logout();
                  }}
                  className="w-full min-h-[50px] px-4 py-2.5 rounded-2xl bg-white hover:bg-[#fbf2f4] border-2 border-stone-300 text-[#5C1125] text-base font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-5 h-5" />
                  <span>Cerrar Sesión</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: + OPCIONES & ADMIN PHOTO/PRICE EDITOR */}
      {optionsProduct && (
        <div className="pos-hide-on-print fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl border border-[#C3A25D]/50 shadow-2xl w-full max-w-md max-h-[92dvh] flex flex-col overflow-hidden">
            <div className="shrink-0 px-5 py-3.5 bg-[#5C1125] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#C3A25D]" />
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wide leading-tight">
                    {optionsProduct.name}
                  </h3>
                  <p className="text-[11px] text-[#d6be83] font-semibold">
                    Ajusta precio y cantidad para esta venta
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOptionsProduct(null)}
                className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isFullAdmin && (
              <div className="shrink-0 grid grid-cols-2 border-b border-stone-200 bg-[#FAF8F5]">
                <button
                  type="button"
                  onClick={() => setOptTab('sell')}
                  className={`py-2.5 text-xs font-extrabold cursor-pointer transition ${
                    optTab === 'sell'
                      ? 'bg-white text-[#5C1125] border-b-2 border-[#5C1125]'
                      : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  Precio para esta Venta
                </button>
                <button
                  type="button"
                  onClick={() => setOptTab('edit')}
                  className={`py-2.5 text-xs font-extrabold cursor-pointer transition ${
                    optTab === 'edit'
                      ? 'bg-white text-[#5C1125] border-b-2 border-[#5C1125]'
                      : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  Editar Foto y Precios
                </button>
              </div>
            )}

            <div className="overflow-y-auto flex-1">
            {optTab === 'sell' ? (
              <div className="p-4 sm:p-5 space-y-4">
                <div className="flex items-center gap-3.5">
                  <img
                    src={getPosProductMeta(optionsProduct).imageSrc}
                    alt={optionsProduct.name}
                    referrerPolicy="no-referrer"
                    className="w-24 h-20 rounded-xl object-cover border border-[#C3A25D]/50 shrink-0"
                  />
                  <div>
                    <p className="text-xs font-bold text-stone-500">
                      {getPosProductMeta(optionsProduct).colorLabel}
                    </p>
                    <p className="text-xs text-stone-600 mt-1">
                      Stock disponible:{' '}
                      <strong className="text-[#535B28] tabular-nums">
                        {stockByProductId.get(optionsProduct.id)?.total || 0} paq
                      </strong>
                    </p>
                  </div>
                </div>

                {optionsProduct.captureMode !== 'direct_total' && (
                  <div>
                    <label className="block text-xs font-extrabold text-stone-700 mb-1.5">
                      Selecciona Calibre
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['lar', 'med', 'chi'] as const).map((cal) => {
                        const p = getPriceForProduct(optionsProduct, cal);
                        return (
                          <button
                            key={cal}
                            type="button"
                            onClick={() => {
                              setOptCaliber(cal);
                              setOptUnitPrice(String(p));
                            }}
                            className={`py-2 px-2 rounded-xl border text-center transition cursor-pointer ${
                              optCaliber === cal
                                ? 'bg-[#5C1125] text-white border-[#5C1125]'
                                : 'bg-[#FAF8F5] text-[#000000] border-stone-200 hover:border-[#C3A25D]'
                            }`}
                          >
                            <span className="block text-[11px] font-extrabold">
                              {CALIBER_LABELS[cal].full}
                            </span>
                            <span className="block text-xs font-black tabular-nums mt-0.5">
                              {fmtMoney(p)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-extrabold text-stone-800 mb-1.5">
                      Cantidad (paquetes)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setOptQty((q) => Math.max(1, q - 1))}
                        aria-label="Restar 1 paquete"
                        className="min-w-[46px] min-h-[46px] rounded-xl bg-stone-200 hover:bg-stone-300 flex items-center justify-center font-black cursor-pointer"
                      >
                        <Minus className="w-5 h-5" />
                      </button>
                      <input
                        type="number"
                        min={1}
                        value={optQty}
                        onChange={(e) =>
                          setOptQty(Math.max(1, parseInt(e.target.value, 10) || 1))
                        }
                        className="w-full h-[46px] text-center rounded-xl border-2 border-stone-300 font-black tabular-nums text-lg"
                      />
                      <button
                        type="button"
                        onClick={() => setOptQty((q) => q + 1)}
                        aria-label="Sumar 1 paquete"
                        className="min-w-[46px] min-h-[46px] rounded-xl bg-[#5C1125] text-white flex items-center justify-center font-black cursor-pointer"
                      >
                        <Plus className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-extrabold text-stone-800 mb-1.5">
                      Precio por paquete ($)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={optUnitPrice}
                      onChange={(e) =>
                        setOptUnitPrice(e.target.value.replace(/[^0-9.]/g, ''))
                      }
                      className="w-full h-[46px] px-3 rounded-xl border-2 border-stone-300 font-black tabular-nums text-lg text-[#000000]"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const price = parseFloat(optUnitPrice);
                    addToCart(
                      optionsProduct,
                      optCaliber,
                      optQty,
                      Number.isFinite(price) && price >= 0 ? price : undefined
                    );
                    setOptionsProduct(null);
                  }}
                  className="w-full min-h-[54px] py-3.5 rounded-xl bg-[#535B28] hover:bg-[#3f461d] text-white font-black text-base transition cursor-pointer tabular-nums"
                >
                  Agregar {optQty} paquete(s) a la Cuenta (
                  {fmtMoney((parseFloat(optUnitPrice) || 0) * optQty)})
                </button>
              </div>
            ) : (
              <div className="p-5 space-y-4">
                {/* Admin Photo Upload & Preview */}
                <div className="space-y-2">
                  <label className="block text-xs font-extrabold text-stone-700">
                    Fotografía del Producto
                  </label>
                  <div className="relative aspect-[4/3] w-full max-h-48 rounded-xl overflow-hidden border border-[#C3A25D]/50 bg-[#f8f2e2]">
                    <img
                      src={editImageData || getPosProductMeta(optionsProduct).imageSrc}
                      alt={optionsProduct.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#535B28] hover:bg-[#3b411c] text-white text-xs font-bold transition cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#C3A25D]" />
                      <span>Subir Foto Propia</span>
                    </button>
                    {editImageData && (
                      <button
                        type="button"
                        onClick={() => setEditImageData('')}
                        className="flex items-center gap-1 py-2 px-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Restaurar</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Default Prices per Caliber */}
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-extrabold text-stone-700 mb-1">
                      Precio Largo
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={editPriceLar}
                      onChange={(e) =>
                        setEditPriceLar(e.target.value.replace(/[^0-9.]/g, ''))
                      }
                      className="w-full px-2.5 py-2 rounded-xl border border-stone-300 text-xs font-black tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold text-stone-700 mb-1">
                      Precio Mediano
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={editPriceMed}
                      onChange={(e) =>
                        setEditPriceMed(e.target.value.replace(/[^0-9.]/g, ''))
                      }
                      className="w-full px-2.5 py-2 rounded-xl border border-stone-300 text-xs font-black tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold text-stone-700 mb-1">
                      Precio Chico
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={editPriceChi}
                      onChange={(e) =>
                        setEditPriceChi(e.target.value.replace(/[^0-9.]/g, ''))
                      }
                      className="w-full px-2.5 py-2 rounded-xl border border-stone-300 text-xs font-black tabular-nums"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSaveCatalogEdits}
                  disabled={isSavingCatalog}
                  className="w-full py-2.5 rounded-xl bg-[#5C1125] hover:bg-[#3f0918] text-white text-xs sm:text-sm font-black transition cursor-pointer disabled:opacity-60"
                >
                  {isSavingCatalog ? 'Guardando...' : 'Guardar Cambios en Catálogo'}
                </button>
              </div>
            )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: POST-SALE RECEIPT CONFIRMATION (HIGH-VISIBILITY FOR SENIORS) */}
      {lastSale && (
        <div className="pos-hide-on-print fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl border-2 border-[#C3A25D] shadow-2xl w-full max-w-md max-h-[92dvh] flex flex-col overflow-hidden">
            <div className="shrink-0 p-6 bg-[#535B28] text-white text-center space-y-1.5">
              <CheckCircle2 className="w-14 h-14 text-[#C3A25D] mx-auto" />
              <h3 className="text-2xl font-black tracking-tight">¡Venta Guardada!</h3>
              <p className="text-sm text-[#edf1df] font-bold">
                Folio {lastSale.note.folio}
              </p>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto">
              {/* Oversized Change Highlight for Cash Sales */}
              {lastSale.note.paymentMethod === 'contado' && (
                <div className="rounded-2xl bg-[#f7f8f2] border-2 border-[#535B28] p-4 text-center space-y-1">
                  <span className="block text-xs sm:text-sm font-black uppercase tracking-wide text-[#535B28]">
                    CAMBIO A ENTREGAR AL CLIENTE
                  </span>
                  <span className="block text-4xl font-black text-[#535B28] tabular-nums">
                    {fmtMoney(lastSale.changeDue)}
                  </span>
                  <span className="block text-sm font-bold text-stone-700 tabular-nums">
                    Recibió: {fmtMoney(lastSale.cashReceived)}
                  </span>
                </div>
              )}

              <div className="rounded-2xl bg-[#FAF8F5] border-2 border-stone-200 p-4 space-y-2 text-sm sm:text-base">
                <div className="flex justify-between gap-2">
                  <span className="text-stone-600 font-bold">Cliente:</span>
                  <span className="font-black text-[#000000] text-right">
                    {lastSale.note.clientName}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-stone-600 font-bold">Paquetes:</span>
                  <span className="font-black tabular-nums">
                    {lastSale.note.totalPackages}
                  </span>
                </div>
                <div className="flex justify-between text-lg pt-2 border-t border-stone-300">
                  <span className="font-black text-[#5C1125]">TOTAL:</span>
                  <span className="font-black text-[#5C1125] tabular-nums">
                    {fmtMoney(lastSale.note.totalAmount)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => triggerThermalPrint('ticket', lastSale)}
                  className="min-h-[52px] flex items-center justify-center gap-2 py-3 px-3 rounded-xl bg-[#5C1125] hover:bg-[#3f0918] text-white text-sm font-black transition cursor-pointer"
                >
                  <Printer className="w-5 h-5 text-[#C3A25D]" />
                  <span>Imprimir Ticket</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyWhatsapp(lastSale)}
                  className="min-h-[52px] flex items-center justify-center gap-2 py-3 px-3 rounded-xl bg-[#FAF8F5] hover:bg-[#f8f2e2] text-[#000000] border-2 border-[#C3A25D] text-sm font-black transition cursor-pointer"
                >
                  <Copy className="w-5 h-5 text-[#535B28]" />
                  <span>{copiedWa ? '¡Copiado!' : 'WhatsApp'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setLastSale(null);
                  setMobilePanel('catalog');
                }}
                className="w-full min-h-[58px] py-3.5 rounded-2xl bg-[#535B28] hover:bg-[#3f461d] text-white text-lg font-black shadow-md transition cursor-pointer"
              >
                Empezar Nueva Venta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: CORTE DE CAJA */}
      {showCorteModal && (
        <div className="pos-hide-on-print fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl border border-[#C3A25D]/60 shadow-2xl w-full max-w-2xl max-h-[92dvh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-[#5C1125] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-[#C3A25D]" />
                <div>
                  <h3 className="text-sm sm:text-base font-black">Corte de Caja POS</h3>
                  <p className="text-[11px] text-[#d6be83]">
                    Resumen diario de tickets, formas de pago y reimpresión 80mm
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCorteModal(false)}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-extrabold text-stone-700">Fecha:</label>
                  <input
                    type="date"
                    value={corteDate}
                    onChange={(e) => setCorteDate(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-stone-300 text-xs font-bold text-[#000000]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => triggerThermalPrint('corte')}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5C1125] hover:bg-[#3f0918] text-white text-xs font-bold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-[#C3A25D]" />
                  <span>Imprimir Corte (80mm)</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-xl bg-[#f8f2e2] border border-[#C3A25D]/60">
                  <span className="text-[10px] font-extrabold uppercase text-[#5C1125]">
                    Total Vendido
                  </span>
                  <p className="text-lg font-black text-[#5C1125] tabular-nums mt-0.5">
                    {fmtMoney(corteSummary.totalAmount)}
                  </p>
                  <span className="text-[10px] text-stone-600">
                    {corteSummary.ticketCount} tickets &bull; {corteSummary.totalPackages} paq
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#f7f8f2] border border-[#dce4bf]">
                  <span className="text-[10px] font-extrabold uppercase text-[#535B28]">
                    Efectivo
                  </span>
                  <p className="text-lg font-black text-[#535B28] tabular-nums mt-0.5">
                    {fmtMoney(corteSummary.cashAmount)}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-stone-50 border border-stone-200">
                  <span className="text-[10px] font-extrabold uppercase text-stone-600">
                    Transferencia
                  </span>
                  <p className="text-lg font-black text-[#000000] tabular-nums mt-0.5">
                    {fmtMoney(corteSummary.cardAmount)}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                  <span className="text-[10px] font-extrabold uppercase text-amber-800">
                    Crédito
                  </span>
                  <p className="text-lg font-black text-amber-800 tabular-nums mt-0.5">
                    {fmtMoney(corteSummary.creditAmount)}
                  </p>
                </div>
              </div>

              <div className="border border-stone-200 rounded-xl overflow-hidden">
                <div className="px-3.5 py-2 bg-[#FAF8F5] border-b border-stone-200 text-xs font-extrabold text-stone-700">
                  Tickets del Día ({corteNotes.length})
                </div>
                {corteNotes.length === 0 ? (
                  <div className="p-6 text-center text-xs text-stone-500 font-semibold">
                    No hay ventas registradas para esta fecha.
                  </div>
                ) : (
                  <div className="divide-y divide-stone-100 max-h-64 overflow-y-auto">
                    {corteNotes.map((note) => (
                      <div
                        key={note.id}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs hover:bg-[#FAF8F5]"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-[#5C1125]">
                              {note.folio}
                            </span>
                            <span className="font-bold text-[#000000] truncate">
                              {note.clientName}
                            </span>
                          </div>
                          <span className="text-[11px] text-stone-500">
                            {note.totalPackages} paq &bull;{' '}
                            {note.paymentMethod === 'contado'
                              ? 'Efectivo'
                              : note.paymentMethod === 'deposito'
                              ? 'Transferencia'
                              : 'Crédito'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-black text-[#000000] tabular-nums">
                            {fmtMoney(note.totalAmount)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              triggerThermalPrint('ticket', {
                                note,
                                cashReceived: note.paidAmount,
                                changeDue: 0,
                                createdTimeLabel: (note.createdAt || '').slice(11, 16),
                              })
                            }
                            title="Reimprimir ticket 80mm"
                            className="p-1.5 rounded-lg bg-[#fbf2f4] hover:bg-[#ebccd4] text-[#5C1125] cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: REGISTRO RÁPIDO DE ABONOS / PAGOS PARCIALES DE CLIENTES EN POS */}
      {showAbonoModal && (
        <div className="pos-hide-on-print fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl border border-[#C3A25D]/60 shadow-2xl w-full max-w-lg max-h-[92dvh] overflow-y-auto">
            <div className="bg-[#535B28] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Wallet className="w-5 h-5 text-[#C3A25D]" />
                <div>
                  <h2 className="text-base font-extrabold leading-tight">
                    Cobrar Abono o Pago de Cliente
                  </h2>
                  <p className="text-[11px] text-[#dce4bf]">
                    Sincronizado automáticamente con Cuentas por Cobrar
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAbonoModal(false)}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
                aria-label="Cerrar modal de abonos"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {lastAbonoReceipt ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-[#f7f8f2] border border-[#dce4bf] text-center space-y-1">
                    <CheckCircle2 className="w-9 h-9 text-[#535B28] mx-auto" />
                    <p className="text-sm font-extrabold text-[#000000]">
                      ¡Abono Registrado Correctamente!
                    </p>
                    <p className="text-2xl font-black text-[#535B28] tabular-nums">
                      {fmtMoney(lastAbonoReceipt.amount)}
                    </p>
                    <p className="text-xs text-stone-600">
                      Cliente: <strong>{lastAbonoReceipt.clientName}</strong> · Nuevo saldo:{' '}
                      <strong className="text-[#5C1125]">
                        {fmtMoney(lastAbonoReceipt.balanceAfter)}
                      </strong>
                    </p>
                    {lastAbonoReceipt.remissionFolio && (
                      <p className="text-[11px] text-stone-500">
                        Aplicado a: {lastAbonoReceipt.remissionFolio}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        exportClientPaymentReceiptPdf(
                          lastAbonoReceipt,
                          salesClients.find((c) => c.id === lastAbonoReceipt.clientId)
                        )
                      }
                      className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#5C1125] hover:bg-[#3f0918] text-white text-xs font-bold cursor-pointer"
                    >
                      <FileText className="w-4 h-4 text-[#C3A25D]" />
                      <span>Descargar Comprobante PDF</span>
                    </button>
                    <a
                      href={`https://wa.me/${(
                        salesClients.find((c) => c.id === lastAbonoReceipt.clientId)?.phone || ''
                      ).replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                        [
                          `*AROMA FLOWER — COMPROBANTE DE ABONO*`,
                          `Cliente: ${lastAbonoReceipt.clientName}`,
                          `Fecha: ${lastAbonoReceipt.paymentDate}`,
                          `Monto recibido: ${fmtMoney(lastAbonoReceipt.amount)} (${lastAbonoReceipt.paymentMethod})`,
                          lastAbonoReceipt.remissionFolio
                            ? `Aplicado a: ${lastAbonoReceipt.remissionFolio}`
                            : '',
                          `Saldo restante: *${fmtMoney(lastAbonoReceipt.balanceAfter)}*`,
                          `¡Gracias por su pago!`,
                        ]
                          .filter(Boolean)
                          .join('\n')
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-bold"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Enviar por WhatsApp</span>
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setLastAbonoReceipt(null);
                      setAbonoAmountStr('');
                      setAbonoRef('');
                    }}
                    className="w-full py-2.5 rounded-xl bg-[#FAF8F5] hover:bg-stone-100 border border-stone-200 text-xs font-bold text-[#000000] cursor-pointer"
                  >
                    Registrar otro abono
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!selectedAbonoClient) {
                      showToast('Selecciona un cliente para registrar el abono.', 'error');
                      return;
                    }
                    const amt = parseFloat(abonoAmountStr.replace(/[^0-9.]/g, '')) || 0;
                    if (amt <= 0) {
                      showToast('Ingresa un monto mayor a $0.', 'error');
                      return;
                    }
                    setIsSavingAbono(true);
                    const noteObj = selectedAbonoClientPendingNotes.find(
                      (n) => n.id === abonoNoteId
                    );
                    const res = await addClientPayment({
                      clientId: selectedAbonoClient.id,
                      clientName: selectedAbonoClient.name,
                      remissionNoteId: noteObj?.id || undefined,
                      remissionFolio: noteObj?.folio || undefined,
                      paymentDate: todayIso(),
                      paymentType: abonoType,
                      paymentMethod: abonoMethod,
                      amount: amt,
                      reference: abonoRef.trim() || 'Cobrado en Caja POS',
                      notes: `Registrado desde POS por ${operatorDisplayName}`,
                    });
                    setIsSavingAbono(false);
                    if (!res.ok || !res.entry) {
                      showToast(res.error || 'No se pudo registrar el abono.', 'error');
                      return;
                    }
                    setLastAbonoReceipt(res.entry);
                    showToast(`Abono de ${fmtMoney(amt)} registrado a ${selectedAbonoClient.name}.`);
                  }}
                  className="space-y-3"
                >
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Cliente
                    </label>
                    <select
                      value={abonoClientId}
                      onChange={(e) => {
                        setAbonoClientId(e.target.value);
                        setAbonoNoteId('');
                        setAbonoAmountStr('');
                      }}
                      className="w-full px-3 py-2.5 border border-stone-300 rounded-xl text-xs sm:text-sm font-bold bg-white"
                    >
                      <option value="">Selecciona un cliente...</option>
                      {[...posScopedClients]
                        .sort(
                          (a, b) =>
                            getClientDisplayBalance(b.id, b.balance) -
                            getClientDisplayBalance(a.id, a.balance)
                        )
                        .map((c) => {
                          const bal = getClientDisplayBalance(c.id, c.balance);
                          return (
                            <option key={c.id} value={c.id}>
                              {c.name} — Saldo: {fmtMoney(bal)}
                            </option>
                          );
                        })}
                    </select>
                  </div>

                  {selectedAbonoClient && (
                    <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#C3A25D]/50 flex items-center justify-between">
                      <div>
                        <span className="block text-[10px] font-bold uppercase text-stone-500">
                          Saldo Pendiente Actual
                        </span>
                        <span className="text-lg font-black text-[#5C1125] tabular-nums">
                          {fmtMoney(
                            getClientDisplayBalance(
                              selectedAbonoClient.id,
                              selectedAbonoClient.balance
                            )
                          )}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-stone-600">
                        {selectedAbonoClientPendingNotes.length} nota(s) pendiente(s)
                      </span>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Aplicar a Nota (Opcional)
                    </label>
                    <select
                      value={abonoNoteId}
                      onChange={(e) => {
                        const nid = e.target.value;
                        setAbonoNoteId(nid);
                        if (abonoType === 'pago_total') {
                          const targetNote = selectedAbonoClientPendingNotes.find(
                            (n) => n.id === nid
                          );
                          const fallbackBal = selectedAbonoClient
                            ? getClientDisplayBalance(
                                selectedAbonoClient.id,
                                selectedAbonoClient.balance
                              )
                            : 0;
                          setAbonoAmountStr(
                            String(targetNote ? targetNote.balanceDue : fallbackBal || '')
                          );
                        }
                      }}
                      className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs font-bold bg-white"
                    >
                      <option value="">
                        Abono a saldo general (salda notas más antiguas automáticamente)
                      </option>
                      {selectedAbonoClientPendingNotes.map((n) => (
                        <option key={n.id} value={n.id}>
                          {n.folio} ({n.noteDate}) — Pendiente: {fmtMoney(n.balanceDue)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1">
                        Tipo de Pago
                      </label>
                      <select
                        value={abonoType}
                        onChange={(e) => {
                          const t = e.target.value as ClientPaymentType;
                          setAbonoType(t);
                          if (t === 'pago_total' && selectedAbonoClient) {
                            const targetNote = selectedAbonoClientPendingNotes.find(
                              (n) => n.id === abonoNoteId
                            );
                            const fallbackBal = getClientDisplayBalance(
                              selectedAbonoClient.id,
                              selectedAbonoClient.balance
                            );
                            setAbonoAmountStr(
                              String(targetNote ? targetNote.balanceDue : fallbackBal)
                            );
                          }
                        }}
                        className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs font-bold bg-white"
                      >
                        <option value="abono">Abono Parcial</option>
                        <option value="pago_total">Pago Total</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1">
                        Método de Pago
                      </label>
                      <select
                        value={abonoMethod}
                        onChange={(e) => setAbonoMethod(e.target.value as ClientPaymentMethod)}
                        className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs font-bold bg-white"
                      >
                        <option value="efectivo">Efectivo</option>
                        <option value="deposito">Depósito</option>
                        <option value="transferencia">Transferencia SPEI</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Monto a Abonar ($ MXN)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={abonoAmountStr}
                      onChange={(e) => setAbonoAmountStr(e.target.value.replace(/[^0-9.]/g, ''))}
                      placeholder="0.00"
                      className="no-spinner w-full px-3 py-2.5 border border-stone-300 rounded-xl text-base font-black text-[#5C1125]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Referencia / Nota (Opcional)
                    </label>
                    <input
                      type="text"
                      value={abonoRef}
                      onChange={(e) => setAbonoRef(e.target.value)}
                      placeholder="Ej. Efectivo caja / SPEI 4521"
                      className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSavingAbono || !selectedAbonoClient}
                    className="w-full py-3 rounded-xl bg-[#535B28] hover:bg-[#3f461d] disabled:bg-stone-300 text-white text-xs sm:text-sm font-extrabold cursor-pointer"
                  >
                    {isSavingAbono ? 'Registrando abono...' : 'Registrar Abono y Actualizar Saldo'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* THERMAL 80MM PRINT-ONLY CONTAINER (VISIBLE ONLY IN @media print) */}
      <div className="pos-thermal-print-only">
        {printMode === 'ticket' && printReceiptData && (
          <div className="font-mono text-[11px] leading-snug text-black p-1">
            <div className="text-center border-b border-dashed border-black pb-2 mb-2">
              <div className="font-bold text-sm tracking-wide">AROMA FLOWER</div>
              <div>PRODUCTORA DE ROSA DE CORTE</div>
              <div>{printReceiptData.note.salesPointName}</div>
            </div>

            <div className="space-y-0.5 border-b border-dashed border-black pb-2 mb-2">
              <div>FOLIO: {printReceiptData.note.folio}</div>
              <div>
                FECHA: {printReceiptData.note.noteDate}{' '}
                {printReceiptData.createdTimeLabel}
              </div>
              <div>CLIENTE: {printReceiptData.note.clientName}</div>
              <div>ATENDIÓ: {printReceiptData.note.sellerName}</div>
            </div>

            <div className="border-b border-dashed border-black pb-2 mb-2 space-y-1">
              {printReceiptData.note.rows.map((r) => {
                const cals: string[] = [];
                if (r.lar > 0) cals.push(`${r.lar}L`);
                if (r.med > 0) cals.push(`${r.med}M`);
                if (r.chi > 0) cals.push(`${r.chi}C`);
                return (
                  <div key={r.productId}>
                    <div className="font-bold">{r.productName}</div>
                    <div className="flex justify-between">
                      <span>
                        {r.totalPackages} paq {cals.length ? `(${cals.join('/')})` : ''} x{' '}
                        {fmtMoney(r.unitPrice)}
                      </span>
                      <span className="font-bold">{fmtMoney(r.subtotal)}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span>PAQUETES:</span>
                <span className="font-bold">{printReceiptData.note.totalPackages}</span>
              </div>
              <div className="flex justify-between font-bold text-sm">
                <span>TOTAL:</span>
                <span>{fmtMoney(printReceiptData.note.totalAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span>FORMA DE PAGO:</span>
                <span>
                  {printReceiptData.note.paymentMethod === 'contado'
                    ? 'EFECTIVO'
                    : printReceiptData.note.paymentMethod === 'deposito'
                    ? 'TRANSFERENCIA'
                    : printReceiptData.note.paymentStatus === 'parcial'
                    ? 'ANTICIPO / A CUENTA'
                    : 'CRÉDITO'}
                </span>
              </div>
              {printReceiptData.note.paymentMethod === 'contado' && (
                <>
                  <div className="flex justify-between">
                    <span>RECIBIDO:</span>
                    <span>{fmtMoney(printReceiptData.cashReceived)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>CAMBIO:</span>
                    <span>{fmtMoney(printReceiptData.changeDue)}</span>
                  </div>
                </>
              )}
              {printReceiptData.note.paymentMethod === 'credito' && (
                <>
                  <div className="flex justify-between">
                    <span>ANTICIPO / A CUENTA:</span>
                    <span>{fmtMoney(printReceiptData.note.paidAmount)}</span>
                  </div>
                  <div className="flex justify-between font-bold">
                    <span>SALDO PENDIENTE:</span>
                    <span>{fmtMoney(printReceiptData.note.balanceDue)}</span>
                  </div>
                </>
              )}
            </div>

            <div className="text-center border-t border-dashed border-black pt-2 mt-3">
              <div>¡GRACIAS POR SU COMPRA!</div>
              <div>AROMA FLOWER</div>
            </div>
          </div>
        )}

        {printMode === 'corte' && (
          <div className="font-mono text-[11px] leading-snug text-black p-1">
            <div className="text-center border-b border-dashed border-black pb-2 mb-2">
              <div className="font-bold text-sm">AROMA FLOWER</div>
              <div className="font-bold">CORTE DE CAJA POS</div>
              <div>FECHA: {corteDate}</div>
            </div>
            <div className="space-y-1 border-b border-dashed border-black pb-2 mb-2">
              <div className="flex justify-between">
                <span>TICKETS:</span>
                <span>{corteSummary.ticketCount}</span>
              </div>
              <div className="flex justify-between">
                <span>PAQUETES VENDIDOS:</span>
                <span>{corteSummary.totalPackages}</span>
              </div>
              <div className="flex justify-between">
                <span>EFECTIVO:</span>
                <span>{fmtMoney(corteSummary.cashAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span>TRANSFERENCIA:</span>
                <span>{fmtMoney(corteSummary.cardAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span>CRÉDITO:</span>
                <span>{fmtMoney(corteSummary.creditAmount)}</span>
              </div>
              <div className="flex justify-between font-bold text-sm pt-1 border-t border-black">
                <span>TOTAL DEL DÍA:</span>
                <span>{fmtMoney(corteSummary.totalAmount)}</span>
              </div>
            </div>
            <div className="text-center mt-2">
              GENERADO POR: {operatorDisplayName}
            </div>
          </div>
        )}
      </div>
    </>
  );
};
