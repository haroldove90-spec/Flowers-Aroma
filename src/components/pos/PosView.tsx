import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  Search,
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
  ShoppingBag,
  BarChart3,
  Calculator,
  LayoutDashboard,
  Wallet,
  FileText,
  MessageCircle,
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
import { AromaFlowersLogo } from '../common/AromaFlowersLogo';
import { exportClientPaymentReceiptPdf } from '../../utils/exportReports';

type PosCaliber = 'lar' | 'med' | 'chi' | 'direct';
type PosColorFilter = 'all' | 'rojas' | 'blancas' | 'rosas' | 'especiales' | 'combinados';

interface PosCartItem {
  key: string; // `${productId}__${caliber}`
  productId: string;
  productName: string;
  caliber: PosCaliber;
  quantity: number;
  unitPrice: number;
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

  // Determine dashboard destination when user clicks "Mi Dashboard" / "Volver al Panel"
  const returnViewId = useMemo(() => {
    if (isFullAdmin) return 'admin_panel';
    if (canAccessModule('ventas_operacion')) return 'ventas_operacion';
    if (canAccessModule('produccion_dia')) return 'produccion_dia';
    if (canAccessModule('resumen_ventas')) return 'resumen_ventas';
    if (canAccessModule('bitacora')) return 'bitacora';
    return 'mi_perfil';
  }, [isFullAdmin, canAccessModule]);

  // Active filters & catalog state
  const [activeCaliber, setActiveCaliber] = useState<'lar' | 'med' | 'chi'>('lar');
  const [colorFilter, setColorFilter] = useState<PosColorFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSalesPointId, setSelectedSalesPointId] = useState<string>(
    () => salesPoints[0]?.id || ''
  );
  const [adminEditMode, setAdminEditMode] = useState(false);
  const [draggedProductId, setDraggedProductId] = useState<string | null>(null);

  // Ticket / Cart state
  const [cart, setCart] = useState<PosCartItem[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [customClientName, setCustomClientName] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<RemissionPaymentMethod>('contado');
  const [cashInput, setCashInput] = useState<string>('');
  const [autoPrint80mm, setAutoPrint80mm] = useState<boolean>(true);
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

  const clientsWithBalanceCount = useMemo(
    () => salesClients.filter((c) => Number(c.balance || 0) > 0.01).length,
    [salesClients]
  );

  const selectedAbonoClient = useMemo(
    () => salesClients.find((c) => c.id === abonoClientId) || null,
    [salesClients, abonoClientId]
  );

  const selectedAbonoClientPendingNotes = useMemo(
    () =>
      selectedAbonoClient
        ? remissionNotes
            .filter(
              (n) => n.clientId === selectedAbonoClient.id && Number(n.balanceDue || 0) > 0.01
            )
            .sort((a, b) => a.noteDate.localeCompare(b.noteDate))
        : [],
    [remissionNotes, selectedAbonoClient]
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

  // Sync default sales point if loaded asynchronously
  useEffect(() => {
    if (!selectedSalesPointId && salesPoints.length > 0) {
      setSelectedSalesPointId(salesPoints[0].id);
    }
  }, [salesPoints, selectedSalesPointId]);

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

  // Filtered products
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeProducts.filter((prod) => {
      const meta = getPosProductMeta(prod);
      if (colorFilter !== 'all' && meta.categoryTag !== colorFilter) {
        return false;
      }
      if (q) {
        const hay = `${prod.name} ${meta.colorLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeProducts, colorFilter, searchQuery]);

  // Cart quantities per product for subtle indicator
  const cartQtyByProduct = useMemo(() => {
    const map = new Map<string, number>();
    cart.forEach((item) => {
      map.set(item.productId, (map.get(item.productId) || 0) + item.quantity);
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

  // Today's sales notes for Corte de Caja badge & modal
  const corteNotes = useMemo(() => {
    return remissionNotes
      .filter((n) => n.noteDate === corteDate)
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }, [remissionNotes, corteDate]);

  const todayNotesCount = useMemo(() => {
    const today = todayIso();
    return remissionNotes.filter((n) => n.noteDate === today).length;
  }, [remissionNotes]);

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
    const parsed = parseFloat(cleaned);
    setCart((prev) =>
      prev.map((item) =>
        item.key === key
          ? { ...item, unitPrice: Number.isFinite(parsed) && parsed >= 0 ? parsed : 0 }
          : item
      )
    );
  };

  const removeCartItem = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const clearCart = () => {
    setCart([]);
    setCashInput('');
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

  // Generate next POS folio
  const generateNextPosFolio = (): string => {
    const year = new Date().getFullYear();
    const prefix = `POS-${year}-`;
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
      showToast('Para venta a Crédito o Pago Parcial, selecciona o escribe el nombre del cliente.', 'error');
      return;
    }

    if (paymentMethod === 'contado' && cashReceivedNum > 0 && cashReceivedNum < ticketTotal) {
      showToast(
        `El efectivo recibido (${fmtMoney(cashReceivedNum)}) es menor al total (${fmtMoney(ticketTotal)}). Si es abono parcial, elige Crédito.`,
        'error'
      );
      return;
    }

    // If credit sale with a new typed client name, auto-register client so debt is linked to Cuentas por Cobrar
    const salesPoint = salesPoints.find((sp) => sp.id === selectedSalesPointId);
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
          defaultSalesPointId: salesPoint?.id || '',
          defaultSalesPointName: salesPoint?.name || 'Punto de Venta POS',
          creditLimit: 50000,
          balance: 0,
          notes: 'Registrado automáticamente desde POS',
          active: true,
        });
        if (createdCli.ok && createdCli.entry) {
          selectedClient = createdCli.entry;
        }
      }
    }

    // Group cart items by productId into RemissionNoteRow[]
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

    // Credit sales support an optional Anticipo / Pago Parcial entered in cashInput
    const creditAdvance =
      paymentMethod === 'credito'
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
      salesPointId: salesPoint?.id || '',
      salesPointName: salesPoint?.name || 'Punto de Venta POS',
      clientId: selectedClient?.id || '',
      clientName: resolvedClientName,
      clientPhone: selectedClient?.phone || '',
      sellerUserId: currentUser?.id,
      sellerName: currentUser?.fullName || 'Caja POS',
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
          ? `Venta POS Efectivo · Recibido ${fmtMoney(effectiveCashReceived)} · Cambio ${fmtMoney(effectiveChange)}`
          : paymentMethod === 'deposito'
          ? 'Venta POS Tarjeta / SPEI'
          : paidAmount > 0
          ? `Venta POS Pago Parcial · Anticipo ${fmtMoney(paidAmount)} · Saldo pendiente ${fmtMoney(balanceDue)}`
          : 'Venta POS a Crédito (100% pendiente)',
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
        ? 'Tarjeta / SPEI'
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

  const activeCaliberLabel = CALIBER_LABELS[activeCaliber].full.toUpperCase();

  return (
    <>
      {/* MAIN INTERACTIVE FULL-SCREEN POS WORKSPACE */}
      <div className="pos-hide-on-print h-dvh w-full max-w-full overflow-hidden flex flex-col bg-[#FAF8F5] text-[#000000] select-none">
        {/* Toast feedback */}
        {toast && (
          <div
            className={`fixed top-14 sm:top-16 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-1.5rem)] px-3.5 sm:px-4 py-2.5 rounded-xl shadow-xl border text-xs sm:text-sm font-bold flex items-center gap-2 ${
              toast.type === 'error'
                ? 'bg-[#5C1125] text-white border-[#C3A25D]/60'
                : 'bg-[#535B28] text-white border-[#C3A25D]/60'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-[#C3A25D] shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#C3A25D] shrink-0" />
            )}
            <span className="truncate sm:whitespace-normal">{toast.msg}</span>
          </div>
        )}

        {/* TOP BAR */}
        <header className="shrink-0 bg-white border-b border-[#C3A25D]/40 px-2.5 sm:px-4 py-1.5 flex items-center justify-between gap-1.5 sm:gap-2 shadow-2xs">
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            {returnViewId && (
              <button
                type="button"
                onClick={() => {
                  if (isFullAdmin) setActiveRole('admin');
                  setActiveView(returnViewId);
                }}
                title={
                  isFullAdmin
                    ? 'Volver al Panel de Administración'
                    : 'Ir a mi Dashboard y navegar por mis demás módulos'
                }
                className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-[#5C1125] hover:bg-[#3f0918] text-white text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer whitespace-nowrap shrink-0"
              >
                {isFullAdmin ? (
                  <ArrowLeft className="w-4 h-4 text-[#C3A25D]" />
                ) : (
                  <LayoutDashboard className="w-4 h-4 text-[#C3A25D]" />
                )}
                <span className="hidden sm:inline">
                  {isFullAdmin ? 'Volver al Panel' : 'Mi Dashboard'}
                </span>
                <span className="sm:hidden">{isFullAdmin ? 'Panel' : 'Dashboard'}</span>
              </button>
            )}

            <div className="hidden md:flex items-center gap-2 pr-2 border-r border-stone-200 shrink-0">
              <AromaFlowersLogo size="sm" />
              <div className="leading-tight">
                <span className="block text-xs font-black tracking-tight text-[#5C1125]">
                  AROMA FLOWER POS
                </span>
                <span className="block text-[10px] font-semibold text-stone-500">
                  {currentUser?.fullName || 'Caja'}
                </span>
              </div>
            </div>

            {/* Punto de Venta Selector */}
            <div className="flex items-center gap-1 sm:gap-1.5 bg-[#FAF8F5] border border-[#C3A25D]/50 rounded-xl px-2 sm:px-2.5 py-1.5 min-w-0">
              <MapPin className="w-3.5 h-3.5 text-[#5C1125] shrink-0" />
              <select
                value={selectedSalesPointId}
                onChange={(e) => setSelectedSalesPointId(e.target.value)}
                aria-label="Punto de Venta"
                className="bg-transparent text-xs font-bold text-[#000000] focus:outline-none truncate max-w-[125px] sm:max-w-[210px] cursor-pointer"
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
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {isFullAdmin && (
              <button
                type="button"
                onClick={() => setAdminEditMode((v) => !v)}
                title={adminEditMode ? 'Editando Fotos/Precios' : 'Editar Fotos / Precios'}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-xs font-bold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                  adminEditMode
                    ? 'bg-[#C3A25D] text-[#000000] border-[#9f8241]'
                    : 'bg-[#FAF8F5] hover:bg-[#f8f2e2] text-[#000000] border-[#C3A25D]/60'
                }`}
              >
                <Camera className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">
                  {adminEditMode ? 'Editando Fotos/Precios' : 'Editar Fotos / Precios'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                const firstDebtor = salesClients.find((c) => Number(c.balance || 0) > 0.01);
                setAbonoClientId(firstDebtor?.id || salesClients[0]?.id || '');
                setAbonoNoteId('');
                setAbonoType('abono');
                setAbonoMethod('efectivo');
                setAbonoAmountStr('');
                setAbonoRef('');
                setLastAbonoReceipt(null);
                setShowAbonoModal(true);
              }}
              title="Registrar abono parcial o pago de clientes con saldo"
              className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-[#535B28] hover:bg-[#3f461d] text-white text-xs sm:text-sm font-bold border border-[#C3A25D]/40 transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Wallet className="w-4 h-4 text-[#C3A25D]" />
              <span className="hidden sm:inline">Abonos</span>
              {clientsWithBalanceCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-[#C3A25D] text-[#000000] text-[10px] font-black tabular-nums">
                  {clientsWithBalanceCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setCorteDate(todayIso());
                setShowCorteModal(true);
              }}
              className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-[#5C1125] hover:bg-[#3f0918] text-white text-xs sm:text-sm font-bold border border-[#C3A25D]/40 transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <BarChart3 className="w-4 h-4 text-[#C3A25D]" />
              <span className="hidden sm:inline">Corte de Caja</span>
              <span className="px-1.5 py-0.5 rounded-md bg-[#C3A25D] text-[#000000] text-[10px] font-black tabular-nums">
                {todayNotesCount}
              </span>
            </button>

            <button
              type="button"
              onClick={logout}
              title="Cerrar sesión"
              className="p-1.5 sm:p-2 rounded-xl bg-white hover:bg-[#fbf2f4] text-stone-600 hover:text-[#5C1125] border border-stone-200 transition cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* MOBILE & TABLET DEDICATED MODE SWITCHER (PRODUCTOS <-> TICKET Y CALCULADORA) */}
        <div className="lg:hidden shrink-0 bg-white border-b border-[#C3A25D]/35 px-2.5 py-1.5 grid grid-cols-2 gap-1.5 shadow-2xs">
          <button
            type="button"
            onClick={() => setMobilePanel('catalog')}
            className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-black transition cursor-pointer touch-manipulation ${
              mobilePanel === 'catalog'
                ? 'bg-[#5C1125] text-white shadow-xs'
                : 'bg-[#FAF8F5] text-stone-700 border border-stone-200'
            }`}
          >
            <ShoppingBag
              className={`w-4 h-4 shrink-0 ${
                mobilePanel === 'catalog' ? 'text-[#C3A25D]' : 'text-[#5C1125]'
              }`}
            />
            <span>Productos</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-black tabular-nums ${
                mobilePanel === 'catalog'
                  ? 'bg-white/15 text-[#f8f2e2]'
                  : 'bg-stone-200/80 text-stone-700'
              }`}
            >
              {filteredProducts.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobilePanel('ticket')}
            className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-black transition cursor-pointer touch-manipulation ${
              mobilePanel === 'ticket'
                ? 'bg-[#5C1125] text-white shadow-xs'
                : cart.length > 0
                ? 'bg-[#f8f2e2] text-[#5C1125] border-2 border-[#C3A25D]'
                : 'bg-[#FAF8F5] text-stone-700 border border-stone-200'
            }`}
          >
            <Calculator
              className={`w-4 h-4 shrink-0 ${
                mobilePanel === 'ticket' ? 'text-[#C3A25D]' : 'text-[#5C1125]'
              }`}
            />
            <span className="truncate">Calculadora</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-black tabular-nums shrink-0 ${
                mobilePanel === 'ticket'
                  ? 'bg-[#C3A25D] text-[#000000]'
                  : cart.length > 0
                  ? 'bg-[#5C1125] text-white'
                  : 'bg-stone-200/80 text-stone-700'
              }`}
            >
              {ticketTotalPackages > 0 ? `${ticketTotalPackages} · ${fmtMoney(ticketTotal)}` : '$0'}
            </span>
          </button>
        </div>

        {/* SPLIT POS WORKSPACE: LEFT CATALOG + RIGHT TICKET & CALCULATOR */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* LEFT PANE: VISUAL PRODUCT PHOTO GRID (~68%) */}
          <section
            className={`${
              mobilePanel === 'ticket' ? 'hidden lg:flex' : 'flex'
            } flex-1 min-w-0 min-h-0 flex-col overflow-hidden px-2.5 sm:px-5 pt-2 sm:pt-3 pb-0 lg:pb-2 gap-2 sm:gap-2.5`}
          >
            {/* Caliber / Category Selector Row */}
            <div className="shrink-0 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-1.5 sm:gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0">
                <span className="hidden sm:inline text-[11px] font-extrabold uppercase tracking-wider text-stone-600 mr-1 whitespace-nowrap">
                  Calibre (1 toque):
                </span>
                {(
                  [
                    { id: 'lar', label: 'Largo (LAR)', shortLabel: 'Largo' },
                    { id: 'med', label: 'Mediano (MED)', shortLabel: 'Mediano' },
                    { id: 'chi', label: 'Chico (CHI)', shortLabel: 'Chico' },
                  ] as const
                ).map((cal) => (
                  <button
                    key={cal.id}
                    type="button"
                    onClick={() => setActiveCaliber(cal.id)}
                    className={`flex-1 sm:flex-none px-3 sm:px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer whitespace-nowrap shrink-0 border touch-manipulation ${
                      activeCaliber === cal.id
                        ? 'bg-[#5C1125] text-white border-[#C3A25D] shadow-xs'
                        : 'bg-white text-stone-700 border-stone-200 hover:border-[#C3A25D]'
                    }`}
                  >
                    <span className="hidden sm:inline">{cal.label}</span>
                    <span className="sm:hidden">{cal.shortLabel}</span>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: 'all', label: 'Todas' },
                    { id: 'rojas', label: 'Rojas' },
                    { id: 'blancas', label: 'Blancas' },
                    { id: 'rosas', label: 'Rosas' },
                    { id: 'especiales', label: 'Especiales' },
                    { id: 'combinados', label: 'Combinados' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setColorFilter(cat.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer whitespace-nowrap shrink-0 touch-manipulation ${
                      colorFilter === cat.id
                        ? 'bg-[#535B28] text-white'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Catalog Header & Search Bar (matching reference structure) */}
            <div className="shrink-0 bg-white rounded-2xl border border-[#C3A25D]/40 px-3 sm:px-3.5 py-1.5 sm:py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 shadow-2xs">
              <div className="flex items-center justify-between sm:justify-start gap-2">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#C3A25D] shrink-0" />
                  <span className="text-xs sm:text-sm font-black tracking-tight text-[#5C1125]">
                    ROSA DE CORTE · {activeCaliberLabel}
                  </span>
                </div>
                <span className="text-[11px] sm:text-xs font-semibold text-stone-500 whitespace-nowrap">
                  ({filteredProducts.length} disp.)
                </span>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar variedad..."
                  className="w-full pl-9 pr-8 py-1.5 rounded-xl bg-[#FAF8F5] border border-stone-200 text-xs sm:text-sm font-semibold text-[#000000] focus:outline-none focus:ring-2 focus:ring-[#5C1125]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-[#5C1125] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Reorder Tip Strip (desktop/tablet) */}
            <div className="hidden sm:flex shrink-0 bg-[#fcfaf4] border border-[#C3A25D]/45 rounded-xl px-3 py-1.5 items-center justify-between gap-2 text-[11px] text-[#6d5726]">
              <div className="flex items-center gap-1.5 min-w-0">
                <ArrowLeftRight className="w-3.5 h-3.5 text-[#C3A25D] shrink-0" />
                <span className="truncate">
                  <strong className="text-[#5C1125]">Organizar Productos:</strong> Arrastra cualquier tarjeta para ordenar las variedades a tu gusto.
                </span>
              </div>
              <span className="hidden md:inline text-[11px] font-semibold text-[#535B28] whitespace-nowrap shrink-0">
                Toca una foto para sumar al ticket
              </span>
            </div>

            {/* 4-COLUMN PHOTO CARD GRID */}
            <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 sm:pr-1 pb-3 lg:pb-4">
              {filteredProducts.length === 0 ? (
                <div className="h-48 flex flex-col items-center justify-center bg-white rounded-2xl border border-dashed border-[#C3A25D]/60 text-stone-500 text-sm font-semibold">
                  <Store className="w-8 h-8 text-[#C3A25D] mb-2" />
                  <span>No se encontraron variedades con ese filtro.</span>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-3">
                  {filteredProducts.map((prod) => {
                    const meta = getPosProductMeta(prod);
                    const effCal: PosCaliber =
                      prod.captureMode === 'direct_total' ? 'direct' : activeCaliber;
                    const price = getPriceForProduct(prod, effCal);
                    const stockObj = stockByProductId.get(prod.id);
                    const stockForCal =
                      effCal === 'direct'
                        ? stockObj?.total || 0
                        : stockObj?.[effCal] || 0;
                    const inCartQty = cartQtyByProduct.get(prod.id) || 0;

                    return (
                      <div
                        key={prod.id}
                        draggable
                        onDragStart={() => setDraggedProductId(prod.id)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDropProduct(prod.id)}
                        onDragEnd={() => setDraggedProductId(null)}
                        onClick={() => addToCart(prod, effCal, 1)}
                        className={`group bg-white rounded-2xl border transition-all duration-150 overflow-hidden flex flex-col cursor-pointer ${
                          draggedProductId === prod.id
                            ? 'opacity-50 border-[#5C1125] scale-[0.98]'
                            : inCartQty > 0
                            ? 'border-[#5C1125] ring-2 ring-[#5C1125]/15 shadow-sm'
                            : 'border-[#C3A25D]/45 hover:border-[#5C1125] hover:shadow-md'
                        }`}
                      >
                        {/* 4:3 Studio Rose Photograph */}
                        <div className="relative aspect-[4/3] w-full bg-[#f8f2e2] overflow-hidden">
                          <img
                            src={meta.imageSrc}
                            alt={prod.name}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />

                          {/* + Opciones button (top-left, matching reference) */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openOptionsModal(prod, 'sell');
                            }}
                            className="absolute top-2 left-2 px-2 py-1 rounded-lg bg-[#FAF8F5]/95 hover:bg-[#C3A25D] text-[#000000] text-[11px] font-extrabold shadow-sm border border-[#C3A25D]/70 transition cursor-pointer"
                          >
                            + Opciones
                          </button>

                          {/* Drag Handle / Admin Quick Photo Button (top-right) */}
                          {adminEditMode && isFullAdmin ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openOptionsModal(prod, 'edit');
                              }}
                              title="Cambiar foto o precios"
                              className="absolute top-2 right-2 p-1.5 rounded-lg bg-[#5C1125] hover:bg-[#3f0918] text-[#C3A25D] shadow-sm cursor-pointer"
                            >
                              <Camera className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <span
                              title="Arrastrar para reordenar"
                              className="absolute top-2 right-2 p-1 rounded-lg bg-black/35 text-white/90"
                            >
                              <GripVertical className="w-3.5 h-3.5" />
                            </span>
                          )}

                          {/* In-cart quantity badge (bottom-left when > 0) */}
                          {inCartQty > 0 && (
                            <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-lg bg-[#5C1125] text-[#C3A25D] text-[11px] font-black tabular-nums shadow-sm">
                              {inCartQty} en ticket
                            </span>
                          )}

                          {/* Price Tag Overlay (bottom-right, matching reference) */}
                          <span className="absolute bottom-2 right-2 px-2.5 py-0.5 rounded-lg bg-[#000000]/85 text-white text-xs sm:text-sm font-black tabular-nums border border-[#C3A25D]/60 shadow-sm">
                            {fmtMoney(price)}
                          </span>
                        </div>

                        {/* Card Details */}
                        <div className="p-2.5 flex-1 flex flex-col justify-between gap-1.5">
                          <div>
                            <h3 className="text-xs sm:text-sm font-black text-[#000000] uppercase leading-tight truncate">
                              {prod.name}
                            </h3>
                            <p className="text-[11px] text-stone-500 truncate mt-0.5">
                              {meta.colorLabel} &bull; Stock:{' '}
                              <span
                                className={`font-bold tabular-nums ${
                                  stockForCal > 0 ? 'text-[#535B28]' : 'text-stone-400'
                                }`}
                              >
                                {stockForCal}
                              </span>
                            </p>
                          </div>

                          <div className="pt-1.5 border-t border-stone-100 flex items-center justify-between gap-1">
                            <span className="text-[10px] font-extrabold uppercase tracking-wide text-[#9f8241]">
                              {effCal === 'direct'
                                ? 'PAQUETE ÚNICO'
                                : `CAL. ${CALIBER_LABELS[effCal].full}`}
                            </span>
                            <span className="text-xs sm:text-sm font-black text-[#5C1125] tabular-nums">
                              {fmtMoney(price)}
                            </span>
                          </div>

                          {/* Touch Reorder & Edit Bar when Admin Edit Mode is ON */}
                          {adminEditMode && isFullAdmin && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="pt-1.5 border-t border-[#C3A25D]/30 flex items-center justify-between gap-1"
                            >
                              <button
                                type="button"
                                onClick={() => handleMoveProductStep(prod.id, -1)}
                                className="p-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 cursor-pointer"
                                title="Mover a la izquierda"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openOptionsModal(prod, 'edit')}
                                className="flex-1 py-1 px-2 rounded-lg bg-[#fbf2f4] hover:bg-[#ebccd4] text-[#5C1125] text-[10px] font-bold cursor-pointer text-center"
                              >
                                Foto / Precios
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveProductStep(prod.id, 1)}
                                className="p-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 cursor-pointer"
                                title="Mover a la derecha"
                              >
                                <ChevronRight className="w-3.5 h-3.5" />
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
            {/* MOBILE & TABLET STICKY BOTTOM CHECKOUT BAR */}
            <div className="lg:hidden shrink-0 -mx-2.5 sm:-mx-5 px-3 py-2 safe-bottom bg-white border-t border-[#C3A25D]/50 shadow-[0_-4px_14px_rgba(0,0,0,0.06)] flex items-center justify-between gap-2.5">
              <div className="min-w-0 leading-tight">
                <span className="block text-[10px] font-extrabold uppercase tracking-wide text-stone-500">
                  {ticketTotalPackages} paquete(s) en ticket
                </span>
                <span className="block text-base sm:text-lg font-black text-[#5C1125] tabular-nums">
                  {fmtMoney(ticketTotal)}{' '}
                  <span className="text-[10px] font-extrabold text-[#8a6d2b]">MXN</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobilePanel('ticket')}
                className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#5C1125] hover:bg-[#3f0918] text-white text-xs sm:text-sm font-black shadow-md transition active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0 touch-manipulation"
              >
                <Calculator className="w-4 h-4 text-[#C3A25D]" />
                <span>Calculadora y Cobrar</span>
              </button>
            </div>
          </section>

          {/* RIGHT PANE: PERMANENT TICKET + TOUCH CALCULATOR (~33%) */}
          <aside
            className={`${
              mobilePanel === 'catalog' ? 'hidden lg:flex' : 'flex'
            } flex-1 lg:flex-none w-full lg:w-[375px] xl:w-[405px] shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-[#C3A25D]/45 flex-col h-full min-h-0 overflow-y-auto shadow-lg`}
          >
            {/* Ticket Header */}
            <div className="shrink-0 px-3.5 py-2 border-b border-stone-100 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[#5C1125]" />
                <h2 className="text-xs sm:text-sm font-black tracking-tight text-[#000000]">
                  TICKET DE VENTA
                </h2>
                <span className="px-2 py-0.5 rounded-md bg-[#f8f2e2] text-[#8a6d2b] text-[11px] font-extrabold tabular-nums border border-[#C3A25D]/40">
                  {ticketTotalPackages} paq
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMobilePanel('catalog')}
                  className="lg:hidden px-2 py-1 rounded-lg bg-[#FAF8F5] border border-[#C3A25D]/50 text-[11px] font-extrabold text-[#5C1125] flex items-center gap-1 cursor-pointer touch-manipulation"
                >
                  <Plus className="w-3 h-3" />
                  <span>Productos</span>
                </button>
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={clearCart}
                    className="text-[11px] font-bold text-[#5C1125] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Vaciar</span>
                  </button>
                )}
              </div>
            </div>

            {/* Client Selector (single compact row) */}
            <div className="shrink-0 px-3.5 py-1.5 border-b border-stone-100">
              <div className={`grid gap-1.5 ${selectedClientId ? 'grid-cols-1' : 'grid-cols-2'}`}>
                <select
                  value={selectedClientId}
                  onChange={(e) => {
                    setSelectedClientId(e.target.value);
                    if (e.target.value) setCustomClientName('');
                  }}
                  aria-label="Cliente registrado"
                  className="w-full px-2 py-1.5 rounded-lg bg-[#FAF8F5] border border-stone-200 text-xs font-bold text-[#000000] focus:outline-none focus:ring-2 focus:ring-[#5C1125] cursor-pointer truncate"
                >
                  <option value="">Público General</option>
                  {salesClients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.balance > 0 ? ` (${fmtMoney(c.balance)})` : ''}
                    </option>
                  ))}
                </select>
                {!selectedClientId && (
                  <input
                    type="text"
                    value={customClientName}
                    onChange={(e) => setCustomClientName(e.target.value)}
                    placeholder="Cliente (Opcional)..."
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 text-xs font-semibold text-[#000000] focus:outline-none focus:ring-2 focus:ring-[#5C1125]"
                  />
                )}
              </div>
            </div>

            {/* Scrollable Cart Items (bounded on mobile so full calculator stays immediately visible) */}
            <div className="shrink-0 lg:shrink lg:flex-1 max-h-[26vh] sm:max-h-[30vh] lg:max-h-none min-h-[54px] overflow-y-auto px-3.5 py-1.5 space-y-1.5 bg-[#FAF8F5]/50">
              {cart.length === 0 ? (
                <div className="h-full min-h-[48px] flex items-center justify-center rounded-xl border border-dashed border-[#C3A25D]/60 bg-[#fcfaf4] text-xs font-semibold text-[#8a6d2b] px-3 py-2 text-center">
                  <span className="hidden lg:inline">
                    Ticket vacío &bull; Toca productos a la izquierda
                  </span>
                  <span className="lg:hidden">
                    Ticket vacío &bull; Toca &ldquo;+ Productos&rdquo; para agregar rosas
                  </span>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.key}
                    className="bg-white rounded-xl border border-stone-200 p-2 flex items-center gap-2 shadow-2xs"
                  >
                    <img
                      src={item.imageSrc}
                      alt={item.productName}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-lg object-cover shrink-0 border border-[#C3A25D]/40"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-black text-[#000000] uppercase truncate">
                          {item.productName}
                        </span>
                        <span className="text-[10px] font-extrabold text-[#5C1125] bg-[#fbf2f4] px-1.5 py-0.5 rounded shrink-0">
                          {CALIBER_LABELS[item.caliber].short}
                        </span>
                      </div>

                      <div className="mt-1 flex items-center justify-between gap-1.5">
                        {/* Editable Unit Price */}
                        <div className="flex items-center text-[11px] font-bold text-stone-600">
                          <span className="mr-0.5">$</span>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={item.unitPrice}
                            onChange={(e) =>
                              updateCartItemPrice(item.key, e.target.value)
                            }
                            aria-label={`Precio unitario ${item.productName}`}
                            className="w-14 px-1 py-0.5 rounded border border-stone-200 bg-[#FAF8F5] text-xs font-bold tabular-nums text-[#000000] focus:outline-none focus:border-[#5C1125]"
                          />
                        </div>

                        {/* Qty Stepper */}
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => updateCartItemQty(item.key, -1)}
                            className="w-6 h-6 rounded-lg bg-stone-100 hover:bg-stone-200 text-[#000000] flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-6 text-center text-xs font-black tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartItemQty(item.key, 1)}
                            className="w-6 h-6 rounded-lg bg-[#5C1125] hover:bg-[#3f0918] text-white flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        {/* Line Subtotal */}
                        <span className="text-xs font-black text-[#000000] tabular-nums min-w-[60px] text-right">
                          {fmtMoney(item.quantity * item.unitPrice)}
                        </span>

                        <button
                          type="button"
                          onClick={() => removeCartItem(item.key)}
                          className="text-stone-400 hover:text-[#5C1125] p-0.5 cursor-pointer"
                          title="Quitar línea"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* PERMANENT CHECKOUT & TOUCH CALCULATOR DOCK */}
            <div className="shrink-0 px-3.5 pt-2 pb-3 lg:pb-2.5 safe-bottom border-t border-[#C3A25D]/40 bg-white space-y-2 lg:space-y-1.5">
              {/* Total Highlight Box */}
              <div className="rounded-xl bg-[#f8f2e2] border-2 border-[#C3A25D] px-3 py-1.5 flex items-center justify-between gap-2">
                <div className="leading-tight">
                  <span className="block text-[10px] font-black uppercase tracking-wider text-[#5C1125]">
                    TOTAL A COBRAR:
                  </span>
                  <span className="text-[10px] font-bold text-stone-700 tabular-nums">
                    {ticketTotalPackages} paquete(s) en ticket
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-xl font-black text-[#5C1125] tabular-nums">
                    {fmtMoney(ticketTotal)}
                  </span>
                  <span className="text-[10px] font-extrabold text-[#8a6d2b] ml-1">
                    MXN
                  </span>
                </div>
              </div>

              {/* Payment Method Buttons */}
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('contado')}
                  className={`flex items-center justify-center gap-1 py-2 lg:py-1.5 px-2 rounded-lg text-xs lg:text-[11px] font-extrabold border transition cursor-pointer whitespace-nowrap touch-manipulation ${
                    paymentMethod === 'contado'
                      ? 'bg-[#5C1125] text-white border-[#5C1125] shadow-xs'
                      : 'bg-white text-stone-700 border-stone-200 hover:border-[#C3A25D]'
                  }`}
                >
                  <Banknote className="w-3.5 h-3.5 shrink-0" />
                  <span>Efectivo</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('deposito')}
                  className={`flex items-center justify-center gap-1 py-2 lg:py-1.5 px-2 rounded-lg text-xs lg:text-[11px] font-extrabold border transition cursor-pointer whitespace-nowrap touch-manipulation ${
                    paymentMethod === 'deposito'
                      ? 'bg-[#5C1125] text-white border-[#5C1125] shadow-xs'
                      : 'bg-white text-stone-700 border-stone-200 hover:border-[#C3A25D]'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Tarjeta / SPEI</span>
                  <span className="sm:hidden">Tarjeta</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('credito')}
                  className={`flex items-center justify-center gap-1 py-2 lg:py-1.5 px-2 rounded-lg text-xs lg:text-[11px] font-extrabold border transition cursor-pointer whitespace-nowrap touch-manipulation ${
                    paymentMethod === 'credito'
                      ? 'bg-[#535B28] text-white border-[#535B28] shadow-xs'
                      : 'bg-white text-stone-700 border-stone-200 hover:border-[#C3A25D]'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>Crédito</span>
                </button>
              </div>

              {/* Quick Bills Row */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wide text-stone-500">
                  <span>
                    {paymentMethod === 'credito'
                      ? 'ANTICIPO / ABONO INICIAL (OPCIONAL):'
                      : 'BILLETES RÁPIDOS (1 TOQUE):'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (paymentMethod === 'credito') {
                        setCashInput('');
                      } else {
                        setPaymentMethod('contado');
                        setCashInput(ticketTotal > 0 ? String(ticketTotal) : '');
                      }
                    }}
                    className="text-[#5C1125] hover:underline cursor-pointer tabular-nums"
                  >
                    {paymentMethod === 'credito'
                      ? 'Todo a crédito ($0)'
                      : `Exacto (${fmtMoney(ticketTotal)})`}
                  </button>
                </div>
                <div className="grid grid-cols-5 gap-1.5 lg:gap-1">
                  {QUICK_BILLS.map((bill) => (
                    <button
                      key={bill}
                      type="button"
                      onClick={() => {
                        if (paymentMethod === 'deposito') setPaymentMethod('contado');
                        setCashInput(String(bill));
                      }}
                      className="py-2 lg:py-1 rounded-lg bg-[#FAF8F5] hover:bg-[#f8f2e2] border border-[#C3A25D]/50 text-[#000000] text-xs lg:text-[11px] font-extrabold tabular-nums transition active:scale-95 cursor-pointer touch-manipulation"
                    >
                      ${bill}
                    </button>
                  ))}
                </div>
              </div>

              {/* Received & Change / Credit Advance Display */}
              <div className="rounded-xl border-2 border-[#C3A25D]/60 bg-[#FAF8F5] px-3 py-1.5 flex items-center justify-between gap-2">
                <div>
                  <span className="block text-[9px] font-extrabold uppercase text-stone-500">
                    {paymentMethod === 'contado'
                      ? 'EFECTIVO RECIBIDO'
                      : paymentMethod === 'deposito'
                      ? 'PAGO TARJETA / SPEI'
                      : 'ANTICIPO RECIBIDO'}
                  </span>
                  <span className="text-base font-black text-[#000000] tabular-nums">
                    {paymentMethod === 'contado'
                      ? fmtMoney(cashReceivedNum)
                      : paymentMethod === 'deposito'
                      ? fmtMoney(ticketTotal)
                      : fmtMoney(Math.min(ticketTotal, Math.max(0, cashReceivedNum)))}
                  </span>
                </div>

                <div className="text-right">
                  <span className="block text-[9px] font-extrabold uppercase text-stone-500">
                    {paymentMethod === 'contado'
                      ? changeDue >= 0
                        ? 'CAMBIO A ENTREGAR'
                        : 'FALTANTE'
                      : paymentMethod === 'credito'
                      ? 'SALDO A CRÉDITO'
                      : 'ESTADO'}
                  </span>
                  <span
                    className={`text-base font-black tabular-nums ${
                      paymentMethod === 'contado'
                        ? changeDue >= 0
                          ? 'text-[#535B28]'
                          : 'text-[#5C1125]'
                        : paymentMethod === 'credito'
                        ? 'text-amber-700'
                        : 'text-[#535B28]'
                    }`}
                  >
                    {paymentMethod === 'contado'
                      ? fmtMoney(Math.abs(changeDue))
                      : paymentMethod === 'credito'
                      ? fmtMoney(Math.max(0, ticketTotal - Math.min(ticketTotal, Math.max(0, cashReceivedNum))))
                      : 'EXACTO'}
                  </span>
                </div>
              </div>

              {/* Permanent 4x3 Touch Numeric Keypad */}
              <div className="grid grid-cols-3 gap-1.5 lg:gap-1">
                {['7', '8', '9', '4', '5', '6', '1', '2', '3', 'C', '0', '.'].map(
                  (key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleKeypadPress(key)}
                      className={`py-3 lg:py-1.5 rounded-xl lg:rounded-lg text-base lg:text-sm font-black tabular-nums transition active:scale-95 cursor-pointer border touch-manipulation ${
                        key === 'C'
                          ? 'bg-[#000000] hover:bg-stone-800 text-white border-[#000000]'
                          : 'bg-white hover:bg-[#FAF8F5] text-[#000000] border-stone-200 shadow-2xs'
                      }`}
                    >
                      {key}
                    </button>
                  )
                )}
              </div>

              {/* Auto-print 80mm Checkbox */}
              <label className="flex items-center gap-2 text-[11px] font-semibold text-stone-700 cursor-pointer pt-0.5">
                <input
                  type="checkbox"
                  checked={autoPrint80mm}
                  onChange={(e) => setAutoPrint80mm(e.target.checked)}
                  className="rounded border-stone-300 text-[#5C1125] focus:ring-[#5C1125]"
                />
                <span>Imprimir ticket térmico de 80mm automáticamente</span>
              </label>

              {/* Primary Checkout CTA */}
              <button
                type="button"
                onClick={handleCheckout}
                disabled={cart.length === 0 || isCheckingOut}
                className="w-full py-3 lg:py-2.5 px-4 rounded-xl bg-[#5C1125] hover:bg-[#3f0918] disabled:bg-stone-300 disabled:text-stone-500 text-white font-black text-sm tracking-wide flex items-center justify-center gap-2 shadow-md transition active:scale-[0.99] cursor-pointer disabled:cursor-not-allowed tabular-nums touch-manipulation"
              >
                <Printer className="w-4 h-4 text-[#C3A25D]" />
                <span>
                  {isCheckingOut
                    ? 'GUARDANDO TICKET...'
                    : `COBRAR / GENERAR TICKET (${fmtMoney(ticketTotal)})`}
                </span>
              </button>
            </div>
          </aside>
        </div>
      </div>

      {/* MODAL 1: + OPCIONES & ADMIN PHOTO/PRICE EDITOR */}
      {optionsProduct && (
        <div className="pos-hide-on-print fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl border border-[#C3A25D]/50 shadow-2xl w-full max-w-md max-h-[92dvh] flex flex-col overflow-hidden">
            <div className="shrink-0 px-5 py-3.5 bg-[#5C1125] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#C3A25D]" />
                <h3 className="text-sm font-black uppercase tracking-wide">
                  {optionsProduct.name}
                </h3>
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
                  Agregar al Ticket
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
                    <label className="block text-xs font-extrabold text-stone-700 mb-1">
                      Cantidad (paquetes)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setOptQty((q) => Math.max(1, q - 1))}
                        className="w-9 h-9 rounded-xl bg-stone-100 hover:bg-stone-200 flex items-center justify-center font-black cursor-pointer"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <input
                        type="number"
                        min={1}
                        value={optQty}
                        onChange={(e) =>
                          setOptQty(Math.max(1, parseInt(e.target.value, 10) || 1))
                        }
                        className="w-full h-9 text-center rounded-xl border border-stone-300 font-black tabular-nums text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setOptQty((q) => q + 1)}
                        className="w-9 h-9 rounded-xl bg-[#5C1125] text-white flex items-center justify-center font-black cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-stone-700 mb-1">
                      Precio Unitario (MXN)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={optUnitPrice}
                      onChange={(e) =>
                        setOptUnitPrice(e.target.value.replace(/[^0-9.]/g, ''))
                      }
                      className="w-full h-9 px-3 rounded-xl border border-stone-300 font-black tabular-nums text-sm text-[#000000]"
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
                  className="w-full py-3 rounded-xl bg-[#5C1125] hover:bg-[#3f0918] text-white font-black text-sm transition cursor-pointer tabular-nums"
                >
                  Agregar {optQty} paq al Ticket (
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

      {/* MODAL 2: POST-SALE RECEIPT CONFIRMATION */}
      {lastSale && (
        <div className="pos-hide-on-print fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl border border-[#C3A25D]/60 shadow-2xl w-full max-w-md max-h-[92dvh] flex flex-col overflow-hidden">
            <div className="shrink-0 p-5 bg-[#535B28] text-white text-center space-y-1">
              <CheckCircle2 className="w-10 h-10 text-[#C3A25D] mx-auto" />
              <h3 className="text-lg font-black">Venta Registrada</h3>
              <p className="text-xs text-[#edf1df] font-semibold">
                Folio {lastSale.note.folio} &bull; Inventario actualizado automáticamente
              </p>
            </div>

            <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
              <div className="rounded-xl bg-[#FAF8F5] border border-stone-200 p-3.5 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-stone-500 font-semibold">Cliente:</span>
                  <span className="font-extrabold text-[#000000]">
                    {lastSale.note.clientName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500 font-semibold">Paquetes:</span>
                  <span className="font-extrabold tabular-nums">
                    {lastSale.note.totalPackages}
                  </span>
                </div>
                <div className="flex justify-between text-sm pt-1 border-t border-stone-200">
                  <span className="font-black text-[#5C1125]">TOTAL COBRADO:</span>
                  <span className="font-black text-[#5C1125] tabular-nums">
                    {fmtMoney(lastSale.note.totalAmount)} MXN
                  </span>
                </div>
                {lastSale.note.paymentMethod === 'contado' && (
                  <div className="flex justify-between text-xs pt-1 text-[#535B28] font-bold">
                    <span>Recibido: {fmtMoney(lastSale.cashReceived)}</span>
                    <span>Cambio: {fmtMoney(lastSale.changeDue)}</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => triggerThermalPrint('ticket', lastSale)}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#5C1125] hover:bg-[#3f0918] text-white text-xs font-extrabold transition cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-[#C3A25D]" />
                  <span>Imprimir 80mm</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyWhatsapp(lastSale)}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#535B28] hover:bg-[#3b411c] text-white text-xs font-extrabold transition cursor-pointer"
                >
                  <Copy className="w-4 h-4 text-[#C3A25D]" />
                  <span>{copiedWa ? '¡Copiado!' : 'Resumen WhatsApp'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setLastSale(null);
                  setMobilePanel('catalog');
                }}
                className="w-full py-2.5 rounded-xl bg-[#f8f2e2] hover:bg-[#efe1c2] text-[#000000] border border-[#C3A25D] text-xs font-black transition cursor-pointer"
              >
                Nueva Venta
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
                    Tarjeta / SPEI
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
                              ? 'Tarjeta / SPEI'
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
                      notes: `Registrado desde POS por ${currentUser?.fullName || 'Caja'}`,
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
                      {[...salesClients]
                        .sort((a, b) => Number(b.balance || 0) - Number(a.balance || 0))
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} — Saldo: {fmtMoney(c.balance)}
                          </option>
                        ))}
                    </select>
                  </div>

                  {selectedAbonoClient && (
                    <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#C3A25D]/50 flex items-center justify-between">
                      <div>
                        <span className="block text-[10px] font-bold uppercase text-stone-500">
                          Saldo Pendiente Actual
                        </span>
                        <span className="text-lg font-black text-[#5C1125] tabular-nums">
                          {fmtMoney(selectedAbonoClient.balance)}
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
                          setAbonoAmountStr(
                            String(targetNote ? targetNote.balanceDue : selectedAbonoClient?.balance || '')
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
                            setAbonoAmountStr(
                              String(targetNote ? targetNote.balanceDue : selectedAbonoClient.balance)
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
                    ? 'TARJETA / SPEI'
                    : printReceiptData.note.paymentStatus === 'parcial'
                    ? 'PAGO PARCIAL'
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
                    <span>ANTICIPO / PAGADO:</span>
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
                <span>TARJETA / SPEI:</span>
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
              GENERADO POR: {currentUser?.fullName || 'CAJA'}
            </div>
          </div>
        )}
      </div>
    </>
  );
};
