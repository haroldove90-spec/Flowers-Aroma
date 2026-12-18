import React from 'react';
import {
  LayoutDashboard,
  GitBranch,
  Wallet,
  TrendingUp,
  Building2,
  Users,
  Boxes,
  Sprout,
  Droplet,
  ShieldAlert,
  Flower2,
  Sparkles,
  Tablet,
  CreditCard,
  FileSpreadsheet,
  AlertOctagon,
  ThermometerSnowflake,
  ShieldCheck,
  UserCog,
  PackageCheck,
  Truck,
  ClipboardList,
  Store,
  Wrench,
} from 'lucide-react';
import { useGreenhouse } from '../../context/GreenhouseContext';
import { getUserRoleDisplayInfo, UserRole } from '../../types/greenhouse';

interface BottomNavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  switchRole?: UserRole;
}

export const BottomBar: React.FC = () => {
  const {
    currentUser,
    activeRole,
    setActiveRole,
    activeView,
    setActiveView,
    canAccessRole,
    canAccessModule,
    hasFullAccess,
  } = useGreenhouse();

  const isFullAdmin = hasFullAccess(currentUser);

  const handleTap = (item: BottomNavItem) => {
    if (item.switchRole && canAccessRole(item.switchRole)) {
      setActiveRole(item.switchRole);
    }
    setActiveView(item.id);
  };

  // Bottom navigation items according to current role & user permissions
  const getBottomItems = (): BottomNavItem[] => {
    if (!isFullAdmin) {
      const roleInfo = getUserRoleDisplayInfo(currentUser);
      const hasAnyInventoryMod =
        canAccessModule('admin_insumos') ||
        canAccessModule('admin_almacen_general') ||
        canAccessModule('admin_despensa') ||
        canAccessModule('admin_proveedores');

      const restrictedPool: BottomNavItem[] = [
        { id: 'pos_caja', label: 'POS', icon: Store },
        { id: 'ventas_operacion', label: 'Ventas', icon: Truck },
        { id: 'produccion_dia', label: 'Inventario', icon: PackageCheck },
        { id: 'resumen_ventas', label: 'Histórico', icon: TrendingUp },
        { id: 'bitacora', label: 'Bitácora', icon: ClipboardList },
        ...(roleInfo.roleId === 'bitacora'
          ? [{ id: 'admin_almacen_general', label: 'Almacén', icon: Wrench }]
          : hasAnyInventoryMod
          ? [{ id: 'admin_insumos', label: 'Insumos', icon: Sprout }]
          : []),
        { id: 'admin_pagos', label: 'Nómina', icon: Wallet },
        { id: 'admin_empleados', label: 'Personal', icon: Users },
        { id: 'mi_perfil', label: 'Perfil', icon: UserCog },
      ];
      return restrictedPool
        .filter((i) => (i.id === 'admin_insumos' ? hasAnyInventoryMod : canAccessModule(i.id)))
        .slice(0, 6);
    }

    switch (activeRole) {
      case 'admin':
        return [
          { id: 'admin_panel', label: 'Admin', icon: ShieldCheck },
          { id: 'pos_caja', label: 'POS', icon: Store },
          { id: 'bitacora', label: 'Bitácora', icon: ClipboardList },
          { id: 'admin_insumos', label: 'Insumos', icon: Sprout },
          { id: 'ventas_operacion', label: 'Ventas', icon: Truck },
          { id: 'admin_pagos', label: 'Nómina', icon: Wallet },
        ];
      case 'pos':
        return [
          { id: 'pos_caja', label: 'POS', icon: Store },
          { id: 'ventas_operacion', label: 'Ventas', icon: Truck },
          { id: 'produccion_dia', label: 'Inventario', icon: PackageCheck },
          { id: 'resumen_ventas', label: 'Histórico', icon: TrendingUp },
          { id: 'admin_panel', label: 'Admin', icon: ShieldCheck, switchRole: 'admin' as UserRole },
        ];
      case 'ventas':
        return [
          { id: 'ventas_operacion', label: 'Ventas', icon: Truck },
          { id: 'resumen_ventas', label: 'Histórico', icon: TrendingUp },
          { id: 'produccion_dia', label: 'Inventario', icon: PackageCheck },
          ...(isFullAdmin
            ? [
                { id: 'pos_caja', label: 'POS', icon: Store, switchRole: 'pos' as UserRole },
                { id: 'admin_panel', label: 'Admin', icon: ShieldCheck, switchRole: 'admin' as UserRole },
              ]
            : [{ id: 'mi_perfil', label: 'Perfil', icon: UserCog }]),
        ];
      case 'bitacora':
        return [
          { id: 'bitacora', label: 'Bitácora', icon: ClipboardList },
          { id: 'admin_almacen_general', label: 'Almacén', icon: Wrench },
          { id: 'mi_perfil', label: 'Perfil', icon: UserCog },
          ...(isFullAdmin
            ? [{ id: 'admin_panel', label: 'Admin', icon: ShieldCheck, switchRole: 'admin' as UserRole }]
            : []),
        ];
      case 'insumos':
        return [
          { id: 'admin_insumos', label: 'Insumos', icon: Sprout },
          { id: 'mi_perfil', label: 'Perfil', icon: UserCog },
          ...(isFullAdmin
            ? [{ id: 'admin_panel', label: 'Admin', icon: ShieldCheck, switchRole: 'admin' as UserRole }]
            : []),
        ];
      case 'produccion':
        return [
          { id: 'produccion_dia', label: 'Producción', icon: PackageCheck },
          { id: 'bitacora', label: 'Bitácora', icon: ClipboardList },
          { id: 'ventas_operacion', label: 'Remisiones', icon: Truck },
          { id: 'mi_perfil', label: 'Perfil', icon: UserCog },
          ...(isFullAdmin
            ? [{ id: 'admin_panel', label: 'Admin', icon: ShieldCheck, switchRole: 'admin' as UserRole }]
            : []),
        ];
      case 'aroma_flowers':
        return [
          { id: 'fi_general', label: 'FI-General', icon: FileSpreadsheet },
          { id: 'produccion_aaron', label: 'Aarón', icon: Boxes },
          { id: 'suma_paquetes', label: 'Paquetes', icon: Sparkles },
          { id: 'venta', label: 'Venta', icon: TrendingUp },
          { id: 'mi_perfil', label: 'Perfil', icon: UserCog },
        ];
      case 'director':
        return [
          { id: 'principal', label: 'KPIs', icon: LayoutDashboard },
          { id: 'finanzas', label: 'Tesorería', icon: Wallet },
          { id: 'costos', label: 'Costos', icon: TrendingUp },
          { id: 'deudas', label: 'Créditos', icon: CreditCard },
          { id: 'workflow', label: 'Flujo', icon: GitBranch },
        ];
      case 'operaciones':
        return [
          { id: 'principal', label: 'Módulos', icon: Building2 },
          { id: 'personal', label: 'Personal', icon: Users },
          { id: 'almacen', label: 'Almacén', icon: Boxes },
          { id: 'activos', label: 'Activos', icon: Building2 },
          { id: 'workflow', label: 'Flujo', icon: GitBranch },
        ];
      case 'agronomo':
        return [
          { id: 'principal', label: 'Labores', icon: Sprout },
          { id: 'riego', label: 'Riego/CE', icon: Droplet },
          { id: 'sanidad', label: 'Sanidad', icon: ShieldAlert },
          { id: 'workflow', label: 'Flujo', icon: GitBranch },
        ];
      case 'cosecha':
        return [
          { id: 'principal', label: 'Corte', icon: Flower2 },
          { id: 'clasificacion', label: 'Empaque', icon: Boxes },
          { id: 'merma', label: 'Merma', icon: AlertOctagon },
          { id: 'camara', label: 'Cámara', icon: ThermometerSnowflake },
          { id: 'workflow', label: 'Flujo', icon: GitBranch },
        ];
      case 'sistema':
        return [
          { id: 'principal', label: 'Campo', icon: Tablet },
          { id: 'offline', label: 'Offline', icon: GitBranch },
          { id: 'auditoria', label: 'Auditoría', icon: LayoutDashboard },
          { id: 'workflow', label: 'Flujo', icon: GitBranch },
        ];
      default:
        return [
          { id: 'principal', label: 'Inicio', icon: LayoutDashboard },
          { id: 'workflow', label: 'Flujo', icon: GitBranch },
        ];
    }
  };

  const items = getBottomItems();

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#5C1125] border-t border-[#3f0918] px-1.5 py-1.5 shadow-2xl flex items-center justify-around safe-bottom">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = activeView === item.id && !item.switchRole;
        return (
          <button
            key={`${item.id}-${item.label}`}
            onClick={() => handleTap(item)}
            className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-xl transition-all duration-150 min-w-[55px] cursor-pointer ${
              isActive
                ? 'bg-[#3f0918] text-[#C3A25D] font-bold ring-1 ring-[#C3A25D]/70 scale-105 shadow-sm'
                : 'text-stone-300 hover:text-white hover:bg-[#4a0d1d]/60'
            }`}
          >
            <Icon className={`w-5 h-5 stroke-[2.2px] ${isActive ? 'text-[#C3A25D]' : 'text-stone-200'}`} />
            <span className={`text-[10px] mt-1 tracking-tight font-medium leading-tight truncate ${isActive ? 'text-[#C3A25D]' : 'text-stone-300'}`}>
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
