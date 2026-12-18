import React, { useEffect, useMemo, useState } from 'react';
import {
  Sprout,
  Wrench,
  ShoppingBasket,
  Building2,
  AlertTriangle,
} from 'lucide-react';
import { useGreenhouse } from '../../context/GreenhouseContext';
import { SuppliesAndAppsView } from './SuppliesAndAppsView';
import { WarehouseInventoryView } from './WarehouseInventoryView';
import { PantryPlannerView } from './PantryPlannerView';
import { SuppliersView } from './SuppliersView';

export type InventoryHubTab = 'insumos' | 'almacen' | 'despensa' | 'proveedores';

interface SuppliesInventoryHubViewProps {
  initialTab?: InventoryHubTab;
}

export const SuppliesInventoryHubView: React.FC<SuppliesInventoryHubViewProps> = ({
  initialTab = 'insumos',
}) => {
  const { currentUser, hasFullAccess, canAccessModule, supplyItems } = useGreenhouse();
  const isFullAdmin = hasFullAccess(currentUser);

  const lowStockAgroCount = useMemo(
    () =>
      supplyItems.filter(
        (s) =>
          s.active !== false &&
          Number(s.minStock || 0) > 0 &&
          Number(s.stock || 0) <= Number(s.minStock || 0)
      ).length,
    [supplyItems]
  );

  const availableTabs = useMemo(() => {
    const all: Array<{
      id: InventoryHubTab;
      label: string;
      shortLabel: string;
      moduleId: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: number;
    }> = [
      {
        id: 'insumos',
        label: 'Agroquímicos y Fertilizantes',
        shortLabel: 'Agroquímicos',
        moduleId: 'admin_insumos',
        icon: Sprout,
        badge: lowStockAgroCount > 0 ? lowStockAgroCount : undefined,
      },
      {
        id: 'almacen',
        label: 'Almacén General (Herramientas y Empaque)',
        shortLabel: 'Almacén General',
        moduleId: 'admin_almacen_general',
        icon: Wrench,
      },
      {
        id: 'despensa',
        label: 'Cocina y Despensa',
        shortLabel: 'Despensa',
        moduleId: 'admin_despensa',
        icon: ShoppingBasket,
      },
      {
        id: 'proveedores',
        label: 'Proveedores y Compras',
        shortLabel: 'Proveedores',
        moduleId: 'admin_proveedores',
        icon: Building2,
      },
    ];
    if (isFullAdmin) return all;
    const filtered = all.filter((t) => canAccessModule(t.moduleId));
    return filtered.length > 0 ? filtered : [all[0]];
  }, [isFullAdmin, canAccessModule, lowStockAgroCount]);

  const [activeTab, setActiveTab] = useState<InventoryHubTab>(() => {
    return availableTabs.some((t) => t.id === initialTab)
      ? initialTab
      : availableTabs[0]?.id || 'insumos';
  });

  useEffect(() => {
    if (availableTabs.some((t) => t.id === initialTab)) {
      setActiveTab(initialTab);
    } else if (!availableTabs.some((t) => t.id === activeTab)) {
      setActiveTab(availableTabs[0]?.id || 'insumos');
    }
  }, [initialTab, availableTabs, activeTab]);

  return (
    <div className="space-y-5">
      {/* Unified Hub Navigation Strip */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-xs p-3 sm:p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 mb-3 border-b border-stone-100">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#535B28]">
              Centro Unificado de Compras y Existencias
            </p>
            <h1 className="text-lg sm:text-xl font-extrabold text-[#000000]">
              Insumos e Inventarios Generales
            </h1>
          </div>
          {lowStockAgroCount > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab('insumos')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-extrabold cursor-pointer hover:bg-amber-100 transition self-start sm:self-auto"
            >
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                {lowStockAgroCount}{' '}
                {lowStockAgroCount === 1
                  ? 'agroquímico en stock mínimo'
                  : 'agroquímicos en stock mínimo'}
              </span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {availableTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition whitespace-nowrap cursor-pointer border ${
                  isActive
                    ? 'bg-[#5C1125] text-white border-[#5C1125] shadow-xs'
                    : 'bg-[#FAF8F5] text-stone-700 border-stone-200 hover:border-[#5C1125]/40 hover:text-[#5C1125]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#C3A25D]' : 'text-[#535B28]'}`} />
                <span className="hidden md:inline">{tab.label}</span>
                <span className="md:hidden">{tab.shortLabel}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-black tabular-nums ${
                      isActive ? 'bg-[#C3A25D] text-[#000000]' : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub-tab Active Workspace */}
      <div>
        {activeTab === 'insumos' && <SuppliesAndAppsView />}
        {activeTab === 'almacen' && <WarehouseInventoryView />}
        {activeTab === 'despensa' && <PantryPlannerView />}
        {activeTab === 'proveedores' && <SuppliersView />}
      </div>
    </div>
  );
};
