import React from 'react';
import { GreenhouseProvider, useGreenhouse } from './context/GreenhouseContext';
import { RoleSelector } from './components/roles/RoleSelector';
import { Header } from './components/common/Header';
import { Sidebar } from './components/common/Sidebar';
import { BottomBar } from './components/common/BottomBar';
import { WorkflowView } from './components/workflow/WorkflowView';
import { DirectorView } from './components/director/DirectorView';
import { OperationsView } from './components/operations/OperationsView';
import { AgronomyView } from './components/agronomy/AgronomyView';
import { HarvestView } from './components/harvest/HarvestView';
import { SystemView } from './components/system/SystemView';
import { AromaFlowersRoleView } from './components/aroma_flowers/AromaFlowersRoleView';
import { LoginView } from './components/auth/LoginView';
import { AdminRoleView } from './components/admin/AdminRoleView';
import { AdminProductsView } from './components/admin/AdminProductsView';
import { EmployeesView } from './components/admin/EmployeesView';
import { PaymentsView } from './components/admin/PaymentsView';
import { EmployeeIncidentsView } from './components/admin/EmployeeIncidentsView';
import { CostControlView } from './components/admin/CostControlView';
import { PriceListView } from './components/admin/PriceListView';
import { WarehouseInventoryView } from './components/admin/WarehouseInventoryView';
import { SuppliesInventoryHubView } from './components/admin/SuppliesInventoryHubView';
import { DailyProductionView } from './components/production/DailyProductionView';
import { DailySalesView } from './components/sales/DailySalesView';
import { SalesOperationsView } from './components/sales/SalesOperationsView';
import { BitacoraView } from './components/bitacora/BitacoraView';
import { ProfileView } from './components/profile/ProfileView';
import { PosView } from './components/pos/PosView';
import { UserManualView } from './components/manual/UserManualView';
import { ROLES } from './types/greenhouse';

const MainAppLayout: React.FC = () => {
  const {
    currentUser,
    activeRole,
    activeView,
    isOnline,
    isPosPortal,
    switchPortal,
    logout,
    canAccessRole,
    canAccessModule,
    hasFullAccess,
    getDefaultAllowedView,
  } = useGreenhouse();
  const activeRoleConfig = ROLES.find((r) => r.id === activeRole);

  // 1. Direct passwordless access for dedicated POS tablets (/pos)
  if (isPosPortal && !currentUser) {
    return <PosView />;
  }

  // 1b. Require authenticated user via LoginView for main system (/)
  if (!currentUser) {
    return <LoginView />;
  }

  // 1c. Dedicated POS Portal (/pos) guard if a non-POS session is currently signed in on this browser
  if (isPosPortal && !hasFullAccess(currentUser) && !canAccessModule('pos_caja')) {
    return (
      <div className="min-h-screen w-full bg-[#FAF8F5] flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-white rounded-2xl border border-[#C3A25D]/40 shadow-lg overflow-hidden">
          <div className="h-1.5 w-full bg-linear-to-r from-[#5C1125] via-[#C3A25D] to-[#535B28]" />
          <div className="p-6 sm:p-8 text-center space-y-4">
            <img
              src="https://daloocomercializadora.com.mx/aromaflowerlogo.png"
              alt="Aroma Flower"
              className="h-20 w-auto mx-auto object-contain"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/aromaflowerlogo.png';
              }}
            />
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#5C1125]">
                Portal Exclusivo · Punto de Venta (POS)
              </p>
              <h2 className="mt-2 text-lg font-extrabold text-[#000000]">
                Hay otra sesión abierta en este dispositivo
              </h2>
              <p className="mt-1.5 text-sm text-stone-600 leading-relaxed">
                Sesión actual: <strong className="text-[#000000]">{currentUser.fullName}</strong>.
                Toca el botón de abajo para cerrar esa sesión y entrar directo al Punto de Venta sin contraseña.
              </p>
            </div>
            <div className="flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                onClick={logout}
                className="w-full min-h-[50px] py-3 px-4 rounded-xl bg-[#5C1125] hover:bg-[#3f0918] text-white text-base font-bold shadow-xs transition cursor-pointer border border-[#C3A25D]/40"
              >
                Entrar directo a Caja POS
              </button>
              <button
                type="button"
                onClick={() => switchPortal('main')}
                className="w-full min-h-[46px] py-2.5 px-4 rounded-xl bg-[#FAF8F5] hover:bg-stone-100 text-[#000000] text-sm font-bold border border-stone-300 transition cursor-pointer"
              >
                Volver a mi panel principal
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. Show Role Selector ONLY for full-access users who haven't chosen a role yet
  if (
    hasFullAccess(currentUser) &&
    (!activeRole || activeRoleConfig?.enabled === false || !canAccessRole(activeRole))
  ) {
    return <RoleSelector />;
  }

  // 3. Enforce per-module permission strictly for every view
  const effectiveView = canAccessModule(activeView)
    ? activeView
    : getDefaultAllowedView(currentUser);

  // Full-screen POS mode (hides global Header, Sidebar & BottomBar)
  if (effectiveView === 'pos_caja') {
    return <PosView />;
  }

  const renderModuleById = (viewId: string) => {
    switch (viewId) {
      case 'mi_perfil':
        return <ProfileView />;
      case 'manual_usuario':
        return <UserManualView />;
      case 'workflow':
        return <WorkflowView />;
      case 'admin_panel':
        return <AdminRoleView />;
      case 'admin_empleados':
        return <EmployeesView />;
      case 'admin_pagos':
        return <PaymentsView />;
      case 'admin_incidencias':
        return <EmployeeIncidentsView />;
      case 'admin_proveedores':
        return <SuppliesInventoryHubView initialTab="proveedores" />;
      case 'admin_insumos':
        return <SuppliesInventoryHubView initialTab="insumos" />;
      case 'admin_costos':
        return <CostControlView />;
      case 'admin_productos':
        return <AdminProductsView />;
      case 'admin_lista_precios':
        return <PriceListView />;
      case 'admin_despensa':
        return <SuppliesInventoryHubView initialTab="despensa" />;
      case 'admin_almacen_general':
        return activeRole === 'bitacora' ? (
          <WarehouseInventoryView />
        ) : (
          <SuppliesInventoryHubView initialTab="almacen" />
        );
      case 'produccion_dia':
        return <DailyProductionView />;
      case 'bitacora':
      case 'aplicaciones_foliares':
        return <BitacoraView />;
      case 'pos_caja':
        return <PosView />;
      case 'ventas_operacion':
        return <SalesOperationsView />;
      case 'resumen_ventas':
        return <DailySalesView />;
      default:
        return null;
    }
  };

  // 4. Render current active role & authorized module view
  const renderRoleView = () => {
    const directView = renderModuleById(effectiveView);
    if (directView) return directView;

    switch (activeRole) {
      case 'admin':
        return <AdminRoleView />;
      case 'ventas':
        return <SalesOperationsView />;
      case 'pos':
        return <PosView />;
      case 'bitacora':
        return <BitacoraView />;
      case 'insumos':
        return <SuppliesInventoryHubView />;
      case 'produccion':
        return <DailyProductionView />;
      case 'aroma_flowers':
        return <AromaFlowersRoleView />;
      case 'director':
        return <DirectorView />;
      case 'operaciones':
        return <OperationsView />;
      case 'agronomo':
        return <AgronomyView />;
      case 'cosecha':
        return <HarvestView />;
      case 'sistema':
        return <SystemView />;
      default:
        return <ProfileView />;
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col antialiased selection:bg-[#C3A25D]/30 selection:text-[#5C1125]">
      {/* Unified Institutional Header */}
      <Header />

      {/* Offline Toast Banner */}
      {!isOnline && (
        <div className="bg-[#5C1125] text-white text-xs font-bold py-2 px-4 text-center shadow-inner flex items-center justify-center gap-2 border-b border-[#3f0918]">
          <span className="w-2 h-2 rounded-full bg-[#C3A25D] animate-ping" />
          <span>Modo Sin Conexión &bull; Los registros se guardan localmente en tu dispositivo y se sincronizarán al recuperar señal.</span>
        </div>
      )}

      {/* Main Container with Sidebar + Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Desktop Collapsible Sidebar */}
        <Sidebar />

        {/* Dynamic Content Workspace */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8">
          <div className="max-w-7xl mx-auto">
            {renderRoleView()}
          </div>
        </main>
      </div>

      {/* Mobile & Tablet Fixed Bottom Bar */}
      <BottomBar />
    </div>
  );
};

export default function App() {
  return (
    <GreenhouseProvider>
      <MainAppLayout />
    </GreenhouseProvider>
  );
}
