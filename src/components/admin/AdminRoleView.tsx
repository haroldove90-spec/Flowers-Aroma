import React, { useState, useMemo } from 'react';
import {
  ShieldCheck,
  PackageCheck,
  Users,
  PlusCircle,
  Edit3,
  Trash2,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  FileText,
  KeyRound,
  Eye,
  EyeOff,
  Store,
  Copy,
  Check,
  Link2,
} from 'lucide-react';
import { useGreenhouse } from '../../context/GreenhouseContext';
import {
  APP_MODULES_CONFIG,
  AppModuleId,
  AppUser,
  AppUserRole,
  DEFAULT_PRODUCTION_MODULES,
  ROLE_BITACORA_MODULES,
  ROLE_INSUMOS_MODULES,
  ROLE_POS_MODULES,
  ROLE_VENTAS_MODULES,
  getUserRoleDisplayInfo,
} from '../../types/greenhouse';
import { AromaFlowersLogo } from '../common/AromaFlowersLogo';
import {
  exportAllAdminRecordsExcel,
  exportAllAdminRecordsPdf,
  exportClientUpdateGuidePdf,
  exportAdminNewModulesGuidePdf,
} from '../../utils/exportReports';
import { getPosPortalUrl } from '../../utils/posPortal';

export const AdminRoleView: React.FC = () => {
  const {
    currentUser,
    appUsers,
    saveAppUser,
    deleteAppUser,
    aromaProducts,
    dailyProductions,
    dailySales,
    payrollEmployees,
    payrollWeeks,
    employeeAdjustments,
    suppliers,
    supplierPayments,
    switchPortal,
  } = useGreenhouse();

  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<AppUserRole>('produccion');
  const [accessMode, setAccessMode] = useState<
    'full' | 'rol_ventas' | 'rol_pos' | 'rol_bitacora' | 'rol_insumos' | 'custom'
  >('rol_bitacora');
  const [selectedModules, setSelectedModules] = useState<AppModuleId[]>([...ROLE_BITACORA_MODULES]);
  const [jobTitle, setJobTitle] = useState('');
  const [department, setDepartment] = useState('');
  const [active, setActive] = useState(true);
  const [showPass, setShowPass] = useState(false);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedPosKey, setCopiedPosKey] = useState<'pos-1' | 'pos-2' | null>(null);
  const pos1PortalUrl = getPosPortalUrl('pos-1');
  const pos2PortalUrl = getPosPortalUrl('pos-2');

  const handleCopyPosLink = async (instance: 'pos-1' | 'pos-2', url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedPosKey(instance);
      setTimeout(() => setCopiedPosKey(null), 2500);
    } catch {
      setFeedback(`Enlace ${instance.toUpperCase()}: ${url}`);
      setTimeout(() => setFeedback(null), 4000);
    }
  };

  const today = new Date().toISOString().slice(0, 10);

  const kpis = useMemo(() => {
    const todayEntries = dailyProductions.filter((d) => d.productionDate === today);
    const totalHoy = todayEntries.reduce((acc, d) => acc + Number(d.grandTotal || 0), 0);
    const totalProductos = aromaProducts.filter((p) => p.active !== false).length;
    const totalAdmins = appUsers.filter((u) => u.role === 'admin' && u.active !== false).length;
    const totalProd = appUsers.filter((u) => u.role === 'produccion' && u.active !== false).length;
    const activeEmployees = payrollEmployees.filter((e) => e.active !== false).length;
    const totalLoanPending = payrollEmployees
      .filter((e) => e.active !== false)
      .reduce((acc, e) => acc + Number(e.loanBalance || 0), 0);
    const lastWeekTotal = payrollWeeks[0]?.grandTotalPay || 0;
    const pendingSuppliers = supplierPayments
      .filter((s) => s.status !== 'pagado')
      .reduce((acc, s) => acc + Math.max(0, Number(s.amount || 0) - Number(s.paidAmount || 0)), 0);
    const pendingAdjustmentsCount = employeeAdjustments.filter((a) => a.status === 'pendiente').length;
    const activeSuppliersCount = suppliers.filter((s) => s.active !== false).length;
    return {
      totalHoy,
      empleadosHoy: todayEntries.length,
      totalProductos,
      totalAdmins,
      totalProd,
      activeEmployees,
      totalLoanPending,
      lastWeekTotal,
      pendingSuppliers,
      pendingAdjustmentsCount,
      activeSuppliersCount,
    };
  }, [dailyProductions, aromaProducts, appUsers, payrollEmployees, payrollWeeks, employeeAdjustments, suppliers, supplierPayments, today]);

  const applyAccessPreset = (
    preset: 'full' | 'rol_ventas' | 'rol_pos' | 'rol_bitacora' | 'rol_insumos' | 'custom'
  ) => {
    setAccessMode(preset);
    if (preset === 'full') {
      setRole('admin');
      setSelectedModules([]);
    } else if (preset === 'rol_ventas') {
      setRole('produccion');
      setSelectedModules([...ROLE_VENTAS_MODULES]);
    } else if (preset === 'rol_pos') {
      setRole('produccion');
      setSelectedModules([...ROLE_POS_MODULES]);
    } else if (preset === 'rol_bitacora') {
      setRole('produccion');
      setSelectedModules([...ROLE_BITACORA_MODULES]);
    } else if (preset === 'rol_insumos') {
      setRole('produccion');
      setSelectedModules([...ROLE_INSUMOS_MODULES]);
    } else {
      setRole('produccion');
      if (selectedModules.length === 0) {
        setSelectedModules([...DEFAULT_PRODUCTION_MODULES]);
      }
    }
  };

  const toggleModulePermission = (modId: AppModuleId) => {
    setAccessMode('custom');
    setRole('produccion');
    setSelectedModules((prev) =>
      prev.includes(modId) ? prev.filter((id) => id !== modId) : [...prev, modId]
    );
  };

  const resetForm = () => {
    setEditingUserId(null);
    setFullName('');
    setUsername('');
    setPassword('');
    setRole('produccion');
    setAccessMode('rol_bitacora');
    setSelectedModules([...ROLE_BITACORA_MODULES]);
    setJobTitle('');
    setDepartment('');
    setActive(true);
  };

  const handleLoadEdit = (u: AppUser) => {
    setEditingUserId(u.id);
    setFullName(u.fullName);
    setUsername(u.username);
    setPassword(u.password);
    setRole(u.role);
    const info = getUserRoleDisplayInfo(u);
    const mods = Array.isArray(u.allowedModules) ? u.allowedModules : [];
    if (info.roleId === 'admin') {
      setAccessMode('full');
      setSelectedModules([]);
    } else if (info.roleId === 'pos') {
      setAccessMode('rol_pos');
      setSelectedModules(mods.length > 0 ? mods : [...ROLE_POS_MODULES]);
    } else if (info.roleId === 'bitacora') {
      setAccessMode('rol_bitacora');
      setSelectedModules(mods.length > 0 ? mods : [...ROLE_BITACORA_MODULES]);
    } else if (info.roleId === 'insumos') {
      setAccessMode('rol_insumos');
      setSelectedModules(mods.length > 0 ? mods : [...ROLE_INSUMOS_MODULES]);
    } else if (info.roleId === 'ventas') {
      setAccessMode('rol_ventas');
      setSelectedModules(mods.length > 0 ? mods : [...ROLE_VENTAS_MODULES]);
    } else {
      setAccessMode('custom');
      setSelectedModules(mods.length > 0 ? mods : [...DEFAULT_PRODUCTION_MODULES]);
    }
    setJobTitle(u.jobTitle || '');
    setDepartment(u.department || '');
    setActive(u.active !== false);
    setErrorMsg(null);
  };

  const [isSavingUser, setIsSavingUser] = useState(false);

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);

    if (accessMode !== 'full' && selectedModules.length === 0) {
      setErrorMsg('Selecciona al menos un módulo permitido para este usuario.');
      return;
    }

    const effectiveRole: AppUserRole = accessMode === 'full' ? 'admin' : 'produccion';
    const effectiveAllowedModules: AppModuleId[] | undefined =
      accessMode === 'full' ? undefined : selectedModules;

    setIsSavingUser(true);
    const res = await saveAppUser(
      {
        fullName,
        username,
        password,
        role: effectiveRole,
        allowedModules: effectiveAllowedModules,
        jobTitle,
        department,
        active,
      },
      editingUserId || undefined
    );
    setIsSavingUser(false);

    if (!res.ok) {
      setErrorMsg(res.error || 'No se pudo guardar el usuario.');
      return;
    }

    if (res.cloudSynced) {
      setFeedback(
        editingUserId
          ? `Usuario "${username}" y sus permisos actualizados en Supabase.`
          : `Usuario "${username}" creado con sus permisos y guardado en Supabase.`
      );
    } else {
      setErrorMsg(
        `Usuario guardado localmente, pero pendiente en Supabase: ${res.cloudError || 'Sin conexión'}`
      );
    }
    resetForm();
    setTimeout(() => setFeedback(null), 4500);
  };

  const handleDeleteUser = async (id: string) => {
    const res = await deleteAppUser(id);
    setConfirmDeleteId(null);
    if (!res.ok) {
      setErrorMsg(res.error || 'No se pudo eliminar.');
      return;
    }
    setFeedback('Usuario eliminado del sistema y de Supabase.');
    setTimeout(() => setFeedback(null), 3500);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Admin Hero Banner (Clean Header - Navigation lives solely in Sidebar/Navbar) */}
      <div className="bg-linear-to-r from-[#5C1125] via-[#430c1b] to-[#000000] text-white p-5 sm:p-6 rounded-2xl shadow-sm border border-[#C3A25D]/30">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <AromaFlowersLogo size="lg" className="shrink-0" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#C3A25D]">
                  Rol Administrador
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#535B28] text-white">
                  Acceso Total
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight mt-0.5">
                Panel General de Administración
              </h1>
              <p className="text-xs sm:text-sm text-[#d6be83] mt-0.5">
                Sesión activa: <strong className="text-white">{currentUser?.fullName}</strong> (@{currentUser?.username})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-center shrink-0">
            <button
              type="button"
              onClick={() => exportAdminNewModulesGuidePdf()}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#535B28] hover:bg-[#3f461e] text-white text-xs font-extrabold shadow-xs transition cursor-pointer"
            >
              <FileText className="w-4 h-4 text-[#C3A25D]" />
              <span>Guía Gastos, Almacén y Producción (PDF)</span>
            </button>
            <button
              type="button"
              onClick={() => exportClientUpdateGuidePdf()}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#C3A25D] hover:bg-[#d6be83] text-[#000000] text-xs font-extrabold shadow-xs transition cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>Guía Roles y Empleados (PDF)</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="text-left p-4 rounded-2xl bg-white border border-stone-200 shadow-xs">
          <span className="text-[11px] font-bold text-[#5C1125] uppercase tracking-wider">
            Producción Hoy
          </span>
          <p className="mt-1 text-2xl font-black text-[#000000] tabular-nums">
            {kpis.totalHoy.toLocaleString()}
          </p>
          <span className="text-[10px] text-stone-500">
            {kpis.empleadosHoy} empleado(s) hoy
          </span>
        </div>

        <div className="text-left p-4 rounded-2xl bg-white border border-stone-200 shadow-xs">
          <span className="text-[11px] font-bold text-[#8a6d2b] uppercase tracking-wider">
            Última Nómina
          </span>
          <p className="mt-1 text-2xl font-black text-[#000000] tabular-nums">
            ${kpis.lastWeekTotal.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <span className="text-[10px] text-stone-500">
            Préstamos: ${kpis.totalLoanPending.toLocaleString('es-MX', { minimumFractionDigits: 2 })} &bull; Prov. pend: ${kpis.pendingSuppliers.toLocaleString('es-MX', { minimumFractionDigits: 0 })}
          </span>
        </div>

        <div className="text-left p-4 rounded-2xl bg-white border border-stone-200 shadow-xs">
          <span className="text-[11px] font-bold text-[#535B28] uppercase tracking-wider">
            Empleados Activos
          </span>
          <p className="mt-1 text-2xl font-black text-[#000000] tabular-nums">{kpis.activeEmployees}</p>
          <span className="text-[10px] text-stone-500">
            Alta, bajas, credenciales y WhatsApp
          </span>
        </div>

        <div className="text-left p-4 rounded-2xl bg-white border border-stone-200 shadow-xs">
          <span className="text-[11px] font-bold text-stone-600 uppercase tracking-wider">
            Productos / Cuentas
          </span>
          <p className="mt-1 text-2xl font-black text-[#000000] tabular-nums">
            {kpis.totalProductos} <span className="text-sm font-bold text-stone-400">/ {kpis.totalAdmins + kpis.totalProd}</span>
          </p>
          <span className="text-[10px] text-stone-500">
            {kpis.totalAdmins} Admin &bull; {kpis.totalProd} Operativos
          </span>
        </div>
      </div>

      {/* Dedicated Independent POS Portals: POS 1 (Mercado México) & POS 2 (Mercado Puebla) */}
      <div className="bg-white rounded-2xl border border-[#C3A25D]/45 shadow-xs p-4 sm:p-5 space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#5C1125] text-[#C3A25D] flex items-center justify-center shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-[#000000]">
              Enlaces Independientes para Tablets de Caja POS (Sin Contraseña)
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Cada punto de venta tiene su propio enlace, folios y corte del día aislados para que las ventas de Mercado México y Mercado Puebla nunca se mezclen.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {(
            [
              {
                key: 'pos-1' as const,
                title: 'POS 1 — Mercado México',
                badge: 'Acceso Directo /pos-1',
                subtitle: 'Central de Abastos CDMX · Folios POS1 · Usuario: pos1',
                url: pos1PortalUrl,
              },
              {
                key: 'pos-2' as const,
                title: 'POS 2 — Mercado Puebla',
                badge: 'Acceso Directo /pos-2',
                subtitle: 'Mercado Puebla · Folios POS2 · Usuario: pos2',
                url: pos2PortalUrl,
              },
            ] as const
          ).map((item) => (
            <div
              key={item.key}
              className="rounded-xl border border-stone-200 bg-[#FAF8F5] p-3.5 flex flex-col justify-between gap-2.5"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-black text-[#000000]">{item.title}</span>
                  <span className="px-2 py-0.5 rounded-md bg-[#fbf2f4] border border-[#ebccd4] text-[10px] font-black text-[#5C1125] uppercase">
                    {item.badge}
                  </span>
                </div>
                <p className="text-[11px] font-medium text-stone-500">{item.subtitle}</p>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-stone-200 text-xs font-mono font-semibold text-[#5C1125] max-w-full overflow-x-auto">
                  <Link2 className="w-3.5 h-3.5 shrink-0 text-[#8a6d2b]" />
                  <span className="truncate">{item.url}</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyPosLink(item.key, item.url)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#5C1125] hover:bg-[#3f0918] text-white text-xs font-bold shadow-xs transition cursor-pointer"
                >
                  {copiedPosKey === item.key ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#C3A25D]" />
                      <span>¡Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#C3A25D]" />
                      <span>Copiar enlace</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => switchPortal(item.key)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-[#f6efdc] text-[#000000] border border-[#C3A25D]/60 text-xs font-bold transition cursor-pointer"
                >
                  <Store className="w-3.5 h-3.5 text-[#5C1125]" />
                  <span>Abrir {item.key.toUpperCase()}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Export All Admin Records Bar (Excel & PDF) */}
      <div className="bg-white rounded-2xl border border-[#C3A25D]/40 shadow-xs p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold text-[#000000]">
            Exportar Todos los Registros (Admin)
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Descarga el historial completo de producción ({dailyProductions.length} planillas), ventas ({dailySales.length} reg.), consolidados por fecha, catálogo y usuarios en Excel o PDF.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              exportAllAdminRecordsExcel(dailyProductions, aromaProducts, appUsers, dailySales);
              setFeedback('Archivo Excel (.xlsx) con todos los registros descargado.');
              setTimeout(() => setFeedback(null), 3500);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#535B28] hover:bg-[#3b411c] text-white text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#C3A25D]" />
            <span>Exportar Todo en Excel (.xlsx)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              exportAllAdminRecordsPdf(dailyProductions, aromaProducts, appUsers, dailySales);
              setFeedback('Archivo PDF con todos los registros descargado.');
              setTimeout(() => setFeedback(null), 3500);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5C1125] hover:bg-[#430c1b] text-white text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer"
          >
            <FileText className="w-4 h-4 text-[#C3A25D]" />
            <span>Exportar Todo en PDF</span>
          </button>
        </div>
      </div>

      {/* User & Credential Management */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form: Create / Edit User */}
        <form
          onSubmit={handleSaveUser}
          className="bg-white rounded-2xl border border-stone-200 shadow-xs p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#5C1125]" />
              <h2 className="text-sm font-extrabold text-[#000000]">
                {editingUserId ? 'Editar Credencial' : 'Nueva Credencial de Acceso'}
              </h2>
            </div>
            {editingUserId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-bold text-[#5C1125] hover:underline cursor-pointer"
              >
                Cancelar
              </button>
            )}
          </div>

          {feedback && (
            <div className="p-2.5 rounded-xl bg-[#f7f8f2] border border-[#dce4bf] text-[#535B28] text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-[#fbf2f4] border border-[#ebccd4] text-[#5C1125] text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Nombre Completo</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ej. Harold Anguiano Morales"
              required
              className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-[#5C1125]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Usuario</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Ej. haroldo90"
                required
                className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-[#5C1125]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Contraseña</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className="w-full pl-3 pr-9 py-2 border border-stone-300 rounded-xl text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-[#5C1125]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  className="absolute right-2.5 top-2 text-stone-400 hover:text-[#5C1125] cursor-pointer"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Permisos y Restricción de Acceso por Módulo */}
          <div className="space-y-2.5 pt-1">
            <label className="block text-xs font-bold text-stone-700">
              Rol Asignado y Módulos Permitidos
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'full', label: 'Rol Admin (Todos)' },
                  { id: 'rol_ventas', label: 'Rol Ventas' },
                  { id: 'rol_pos', label: 'Rol POS (Caja + Dashboard)' },
                  { id: 'rol_bitacora', label: 'Rol Bitácora' },
                  { id: 'rol_insumos', label: 'Rol Insumos e Inventarios' },
                  { id: 'custom', label: 'Personalizado' },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyAccessPreset(preset.id)}
                  className={`px-2.5 py-2 rounded-xl text-[11px] font-bold border text-left transition cursor-pointer ${
                    accessMode === preset.id
                      ? 'bg-[#5C1125] text-white border-[#5C1125]'
                      : 'bg-[#FAF8F5] text-stone-700 border-stone-200 hover:border-[#C3A25D]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {accessMode === 'full' ? (
              <p className="text-[11px] text-[#535B28] bg-[#f7f8f2] border border-[#dce4bf] rounded-xl px-3 py-2 font-medium">
                Este usuario tendrá <strong>acceso completo</strong> a todos los módulos y roles (Admin, Ventas, POS, Bitácora e Insumos).
              </p>
            ) : (
              <div className="p-3 rounded-xl bg-[#FAF8F5] border border-stone-200 space-y-2">
                {accessMode === 'rol_pos' && (
                  <p className="text-[11px] text-[#5C1125] bg-[#fbf2f4] border border-[#ebccd4] rounded-lg px-2.5 py-1.5 font-medium">
                    Entra directo al <strong>POS (Productos y Calculadora)</strong> y cuenta con el botón <strong>Mi Dashboard</strong> para navegar por sus módulos permitidos (Ventas/Cobranza, Inventario e Histórico).
                  </p>
                )}
                <p className="text-[11px] font-bold text-stone-600">
                  Módulos autorizados ({selectedModules.length}):
                </p>
                <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                  {APP_MODULES_CONFIG.map((mod) => {
                    const checked = selectedModules.includes(mod.id);
                    return (
                      <label
                        key={mod.id}
                        className="flex items-start gap-2 text-xs text-stone-700 cursor-pointer hover:text-[#000000]"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleModulePermission(mod.id)}
                          className="mt-0.5 rounded border-stone-300 text-[#5C1125] focus:ring-[#5C1125]"
                        />
                        <span className={checked ? 'font-bold text-[#000000]' : ''}>
                          {mod.label}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Cargo</label>
              <input
                type="text"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="Ej. Supervisor"
                className="w-full px-3 py-1.5 border border-stone-300 rounded-xl text-xs focus:ring-2 focus:ring-[#5C1125]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Área</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Ej. Empaque"
                className="w-full px-3 py-1.5 border border-stone-300 rounded-xl text-xs focus:ring-2 focus:ring-[#5C1125]"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="rounded border-stone-300 text-[#5C1125] focus:ring-[#5C1125]"
            />
            <span>Usuario activo (puede iniciar sesión)</span>
          </label>

          <button
            type="submit"
            disabled={isSavingUser}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#5C1125] hover:bg-[#430c1b] text-white text-xs sm:text-sm font-bold transition cursor-pointer disabled:opacity-60"
          >
            <PlusCircle className="w-4 h-4 text-[#C3A25D]" />
            <span>
              {isSavingUser
                ? 'Guardando en Supabase...'
                : editingUserId
                ? 'Actualizar Usuario'
                : 'Guardar Credencial'}
            </span>
          </button>
        </form>

        {/* Table: Registered Users */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-stone-200 bg-[#FAF8F5] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-[#5C1125]" />
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-[#000000]">
                  Usuarios y Credenciales del Sistema
                </h2>
                <p className="text-[11px] text-stone-500">
                  Sincronizado con la tabla <code className="font-mono">app_users</code> en Supabase.
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#fbf2f4] text-[#5C1125] text-xs font-bold border border-[#ebccd4]">
              {appUsers.length} usuarios
            </span>
          </div>

          <div className="divide-y divide-stone-100">
            {appUsers.map((u) => {
              const isSelf = currentUser?.id === u.id;
              return (
                <div
                  key={u.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF8F5]/70 transition"
                >
                  <div className="flex items-center gap-3">
                    {u.avatarUrl ? (
                      <img
                        src={u.avatarUrl}
                        alt={u.fullName}
                        className="w-11 h-11 rounded-full object-cover border border-[#C3A25D]"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-[#5C1125]/10 text-[#5C1125] font-extrabold text-sm flex items-center justify-center border border-[#5C1125]/20">
                        {u.fullName
                          .split(' ')
                          .filter(Boolean)
                          .slice(0, 2)
                          .map((p) => p[0].toUpperCase())
                          .join('')}
                      </div>
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-[#000000]">{u.fullName}</span>
                        {(() => {
                          const roleInfo = getUserRoleDisplayInfo(u);
                          const badgeClass =
                            roleInfo.roleId === 'admin'
                              ? 'bg-[#5C1125] text-white'
                              : roleInfo.roleId === 'ventas'
                              ? 'bg-[#C3A25D] text-[#000000]'
                              : roleInfo.roleId === 'pos'
                              ? 'bg-[#000000] text-[#C3A25D]'
                              : roleInfo.roleId === 'bitacora'
                              ? 'bg-[#535B28] text-white'
                              : 'bg-stone-700 text-white';
                          return (
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${badgeClass}`}
                            >
                              {roleInfo.label}
                            </span>
                          );
                        })()}
                        {u.active === false && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-200 text-stone-600">
                            Inactivo
                          </span>
                        )}
                        {isSelf && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#C3A25D]/20 text-[#8a6d2b]">
                            Tú
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-stone-500 mt-0.5">
                        Usuario: <strong className="text-stone-700">{u.username}</strong>
                        {u.jobTitle ? ` • ${u.jobTitle}` : ''}
                      </p>
                      {!(u.role === 'admin' && (!u.allowedModules || u.allowedModules.length === 0)) && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {(u.allowedModules && u.allowedModules.length > 0
                            ? u.allowedModules
                            : DEFAULT_PRODUCTION_MODULES
                          ).map((modId) => {
                            const cfg = APP_MODULES_CONFIG.find((m) => m.id === modId);
                            return (
                              <span
                                key={modId}
                                className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#FAF8F5] text-stone-700 border border-stone-200"
                              >
                                {cfg?.shortLabel || modId}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => handleLoadEdit(u)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#fbf2f4] hover:bg-[#ebccd4] text-[#5C1125] text-xs font-bold border border-[#ebccd4] transition cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>

                    {!isSelf &&
                      (confirmDeleteId === u.id ? (
                        <div className="flex items-center gap-1.5 bg-rose-50 px-2.5 py-1.5 rounded-lg border border-rose-200">
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u.id)}
                            className="text-[11px] font-bold text-rose-700 hover:underline cursor-pointer"
                          >
                            Confirmar
                          </button>
                          <span className="text-stone-300">|</span>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-[11px] text-stone-500 hover:underline cursor-pointer"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(u.id)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 transition cursor-pointer"
                          title="Eliminar usuario"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
