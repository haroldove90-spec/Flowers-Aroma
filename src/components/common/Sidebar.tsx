import React, { useState } from 'react';
import {
  LayoutDashboard,
  GitBranch,
  Building2,
  Settings,
  Sprout,
  Flower2,
  TrendingUp,
  Tablet,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Droplet,
  ShieldAlert,
  Boxes,
  Users,
  Wallet,
  Sparkles,
  CreditCard,
  FileSpreadsheet,
  AlertOctagon,
  Scale,
  Calendar,
  Layers,
  ThermometerSnowflake,
  Package,
  ShieldCheck,
  UserCog,
  PackageCheck,
  Truck,
  Calculator,
  ClipboardList,
  Store,
  Tags,
  BookOpen,
  Wrench,
} from 'lucide-react';
import { useGreenhouse } from '../../context/GreenhouseContext';
import { getUserRoleDisplayInfo } from '../../types/greenhouse';

const AROMA_MODULE_ITEMS = [
  { id: 'fi_general', label: '1. FI-General', icon: FileSpreadsheet },
  { id: 'produccion_aaron', label: '2. Producción Aarón', icon: Boxes },
  { id: 'suma_paquetes', label: '3. Suma de Paquetes', icon: Package },
  { id: 'resumen_variedades', label: '4. Resumen Variedades', icon: Layers },
  { id: 'venta', label: '5. Venta Diaria', icon: TrendingUp },
  { id: 'resumen_venta', label: '6. Resumen de Venta', icon: Scale },
  { id: 'matriz_2026', label: '7. Matriz Anual 2026', icon: Sparkles },
];

export const Sidebar: React.FC = () => {
  const {
    currentUser,
    activeRole,
    activeView,
    setActiveView,
    canAccessModule,
    hasFullAccess,
    logout,
  } = useGreenhouse();

  const isFullAdmin = hasFullAccess(currentUser);

  const [collapsed, setCollapsed] = useState(false);

  // Return all comprehensive modules for the active role, strictly filtered by user permissions
  const getRoleSpecificMenuItems = () => {
    const allMainModules = [
      { id: 'admin_panel', label: 'Panel Admin & Usuarios', icon: ShieldCheck },
      { id: 'pos_caja', label: 'POS (Punto de Venta)', icon: Store },
      { id: 'produccion_dia', label: 'Producción e Inventario', icon: Layers },
      { id: 'bitacora', label: 'Bitácora', icon: ClipboardList },
      { id: 'ventas_operacion', label: 'Ventas, Remisiones y Cobranza', icon: Truck },
      { id: 'admin_insumos', label: 'Insumos e Inventarios', icon: Sprout },
      { id: 'admin_costos', label: 'Control de Costos y Utilidad', icon: Calculator },
      { id: 'admin_pagos', label: 'Nómina y Pagos', icon: Wallet },
      { id: 'admin_incidencias', label: 'Préstamos, Desc. y Comis.', icon: CreditCard },
      { id: 'admin_empleados', label: 'Empleados', icon: Users },
      { id: 'admin_productos', label: 'Catálogo de Productos', icon: Boxes },
      { id: 'admin_lista_precios', label: 'Lista de Precios', icon: Tags },
      { id: 'resumen_ventas', label: 'Resumen Diario (Histórico)', icon: TrendingUp },
      { id: 'manual_usuario', label: 'Manual del Usuario', icon: BookOpen },
      { id: 'mi_perfil', label: 'Mi Perfil', icon: UserCog },
    ];

    if (!isFullAdmin) {
      const roleInfo = getUserRoleDisplayInfo(currentUser);
      const hasAnyInventoryMod =
        canAccessModule('admin_insumos') ||
        canAccessModule('admin_almacen_general') ||
        canAccessModule('admin_despensa') ||
        canAccessModule('admin_proveedores');

      const filtered = allMainModules.filter((item) => {
        if (item.id === 'admin_insumos') {
          if (roleInfo.roleId === 'bitacora') return false;
          return hasAnyInventoryMod;
        }
        return canAccessModule(item.id);
      });

      if (roleInfo.roleId === 'bitacora' && canAccessModule('admin_almacen_general')) {
        const idx = filtered.findIndex((i) => i.id === 'bitacora');
        filtered.splice(idx >= 0 ? idx + 1 : 1, 0, {
          id: 'admin_almacen_general',
          label: 'Almacén General',
          icon: Wrench,
        });
      }

      if (roleInfo.roleId === 'pos') {
        const posItem = filtered.find((i) => i.id === 'pos_caja');
        const rest = filtered.filter((i) => i.id !== 'pos_caja');
        return posItem
          ? [{ ...posItem, label: 'Abrir POS (Caja)' }, ...rest]
          : rest;
      }
      return filtered;
    }

    switch (activeRole) {
      case 'admin':
        return allMainModules;
      case 'ventas':
        return [
          { id: 'ventas_operacion', label: 'Ventas, Remisiones y Cobranza', icon: Truck },
          { id: 'resumen_ventas', label: 'Resumen Diario (Histórico)', icon: TrendingUp },
          { id: 'produccion_dia', label: 'Producción e Inventario', icon: PackageCheck },
          { id: 'manual_usuario', label: 'Manual del Usuario', icon: BookOpen },
          { id: 'mi_perfil', label: 'Mi Perfil', icon: UserCog },
        ].filter((item) => canAccessModule(item.id));
      case 'pos':
        return [
          { id: 'pos_caja', label: 'Abrir POS (Caja)', icon: Store },
          { id: 'ventas_operacion', label: 'Ventas, Remisiones y Cobranza', icon: Truck },
          { id: 'produccion_dia', label: 'Inventario Disponible', icon: PackageCheck },
          { id: 'resumen_ventas', label: 'Resumen Diario (Histórico)', icon: TrendingUp },
          { id: 'manual_usuario', label: 'Manual del Usuario', icon: BookOpen },
          { id: 'mi_perfil', label: 'Mi Perfil', icon: UserCog },
        ].filter((item) => canAccessModule(item.id));
      case 'bitacora':
        return [
          { id: 'bitacora', label: 'Bitácora', icon: ClipboardList },
          { id: 'admin_almacen_general', label: 'Almacén General', icon: Wrench },
          { id: 'manual_usuario', label: 'Manual del Usuario', icon: BookOpen },
          { id: 'mi_perfil', label: 'Mi Perfil', icon: UserCog },
        ].filter((item) => canAccessModule(item.id));
      case 'insumos':
        return [
          { id: 'admin_insumos', label: 'Insumos e Inventarios', icon: Sprout },
          { id: 'admin_lista_precios', label: 'Lista de Precios', icon: Tags },
          { id: 'manual_usuario', label: 'Manual del Usuario', icon: BookOpen },
          { id: 'mi_perfil', label: 'Mi Perfil', icon: UserCog },
        ].filter((item) => canAccessModule(item.id));
      case 'produccion':
        return [
          { id: 'produccion_dia', label: 'Producción e Inventario', icon: PackageCheck },
          { id: 'bitacora', label: 'Bitácora', icon: ClipboardList },
          { id: 'ventas_operacion', label: 'Ventas y Remisiones (Tablet)', icon: Truck },
          { id: 'manual_usuario', label: 'Manual del Usuario', icon: BookOpen },
          { id: 'mi_perfil', label: 'Mi Perfil', icon: UserCog },
        ].filter((item) => canAccessModule(item.id));
      case 'aroma_flowers':
        return AROMA_MODULE_ITEMS;
      case 'director':
        return [
          { id: 'principal', label: 'Panel Dirección (KPIs)', icon: LayoutDashboard },
          { id: 'finanzas', label: 'Tesorería & Cuentas', icon: Wallet },
          { id: 'costos', label: 'Costos & Rentabilidad', icon: TrendingUp },
          { id: 'deudas', label: 'Préstamos & Créditos', icon: CreditCard },
          { id: 'reportes', label: 'Reportes & Auditoría', icon: FileSpreadsheet },
        ];
      case 'operaciones':
        return [
          { id: 'principal', label: 'Módulos de Producción', icon: Building2 },
          { id: 'personal', label: 'Personal & Nómina', icon: Users },
          { id: 'almacen', label: 'Compras & Almacén', icon: Boxes },
          { id: 'activos', label: 'Activos & Mantenimiento', icon: Settings },
        ];
      case 'agronomo':
        return [
          { id: 'principal', label: 'Labores Culturales', icon: Sprout },
          { id: 'riego', label: 'Riego & Fertirrigación', icon: Droplet },
          { id: 'sanidad', label: 'Sanidad & Monitoreo', icon: ShieldAlert },
        ];
      case 'cosecha':
        return [
          { id: 'principal', label: 'Corte Diario de Tallos', icon: Flower2 },
          { id: 'clasificacion', label: 'Clasificación & Empaque (x25)', icon: Boxes },
          { id: 'merma', label: 'Control de Merma & Descarte', icon: AlertOctagon },
          { id: 'camara', label: 'Cámara Fría & Trazabilidad', icon: ThermometerSnowflake },
        ];
      case 'sistema':
        return [
          { id: 'principal', label: 'Consola Táctil Campo', icon: Tablet },
          { id: 'offline', label: 'Sincronización Offline', icon: GitBranch },
          { id: 'auditoria', label: 'Auditoría & Usuarios (RBAC)', icon: Settings },
          { id: 'sensores', label: 'Sensores IoT & Básculas', icon: Scale },
        ];
      default:
        return [{ id: 'principal', label: 'Inicio', icon: LayoutDashboard }];
    }
  };

  const menuItems = getRoleSpecificMenuItems();

  return (
    <aside
      className={`hidden lg:flex flex-col bg-[#000000] text-stone-300 border-r border-stone-800 transition-all duration-300 select-none ${
        collapsed ? 'w-20' : 'w-64'
      } shrink-0`}
    >
      {/* Sidebar Header toggle */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-stone-800">
        {!collapsed && (
          <span className="text-xs font-bold uppercase tracking-wider text-[#C3A25D]">
            {isFullAdmin
              ? activeRole === 'admin'
                ? 'Rol Admin'
                : activeRole === 'ventas'
                ? 'Rol Ventas'
                : activeRole === 'pos'
                ? 'Rol POS'
                : activeRole === 'insumos'
                ? 'Rol Insumos'
                : 'Rol Bitácora'
              : getUserRoleDisplayInfo(currentUser).label}
          </span>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-stone-900 transition ml-auto cursor-pointer"
          title={collapsed ? 'Expandir menú lateral' : 'Colapsar menú lateral'}
        >
          {collapsed ? <ChevronRight className="w-5 h-5 text-[#C3A25D]" /> : <ChevronLeft className="w-5 h-5 text-[#C3A25D]" />}
        </button>
      </div>

      {/* Role specific links */}
      <div className="p-3 space-y-1.5 flex-1 overflow-y-auto">
        <div className="text-[10px] font-bold uppercase tracking-wider text-[#535B28] px-3 py-1">
          {!collapsed && 'Módulos Activos'}
        </div>

        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#5C1125] text-white shadow-md shadow-black/50 border border-[#C3A25D]/50'
                  : 'text-stone-300 hover:bg-stone-900 hover:text-white'
              }`}
              title={item.label}
            >
              <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-[#C3A25D]' : 'text-stone-400'}`} />
              {!collapsed && <span className="truncate text-left">{item.label}</span>}
            </button>
          );
        })}

      </div>

      {/* Sidebar Footer: Logout button */}
      <div className="p-3 border-t border-stone-800 bg-[#000000]">
        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center justify-center sm:justify-start gap-3 px-3 py-2 rounded-xl text-xs font-bold text-rose-300 hover:bg-[#5C1125]/30 hover:text-white transition border border-rose-900/30 cursor-pointer"
          title="Cerrar sesión de usuario"
        >
          <LogOut className="w-4 h-4 shrink-0 text-rose-400" />
          {!collapsed && <span>Cerrar Sesión</span>}
        </button>
      </div>
    </aside>
  );
};
