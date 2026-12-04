/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { AuthGate } from './components/AuthGate';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LayoutShell } from './components/LayoutShell';
import { ProductDetailDrawer } from './components/ProductDetailDrawer';
import { DashboardView } from './components/views/DashboardView';
import { FlowsCashView } from './components/views/FlowsCashView';
import { ReportsView } from './components/views/ReportsView';
import { SettingsView } from './components/views/SettingsView';
import { StockTransitView } from './components/views/StockTransitView';
import { useZemoap, ZemoapProvider } from './context/ZemoapContext';
import type { AppView } from './types/zemoap';

function ZemoapWorkspace() {
  const { computedProducts } = useZemoap();
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [inspectedProductId, setInspectedProductId] = useState<string | null>(null);
  const [preselectMovement, setPreselectMovement] = useState<{
    kind: 'entry' | 'exit';
    productId?: string;
  } | null>(null);

  const inspectedProduct = useMemo(
    () => computedProducts.find((p) => p.id === inspectedProductId) || null,
    [computedProducts, inspectedProductId]
  );

  const handleQuickSell = (productId: string) => {
    setInspectedProductId(null);
    setPreselectMovement({ kind: 'exit', productId });
    setActiveView('movements');
  };

  const handleQuickEntry = (productId: string) => {
    setInspectedProductId(null);
    setPreselectMovement({ kind: 'entry', productId });
    setActiveView('movements');
  };

  return (
    <>
      <LayoutShell
        activeView={activeView}
        onNavigate={setActiveView}
        onInspectProduct={(id) => setInspectedProductId(id)}
      >
        {activeView === 'dashboard' && (
          <DashboardView
            onNavigate={setActiveView}
            onInspectProduct={(id) => setInspectedProductId(id)}
            onQuickMovement={(kind) => {
              setPreselectMovement({ kind });
              setActiveView('movements');
            }}
          />
        )}
        {(activeView === 'stock' || activeView === 'transit') && (
          <StockTransitView
            activeTab={activeView}
            onChangeTab={setActiveView}
            onInspectProduct={(id) => setInspectedProductId(id)}
          />
        )}
        {(activeView === 'movements' ||
          activeView === 'cashflows' ||
          activeView === 'ads') && (
          <FlowsCashView
            activeTab={activeView}
            onChangeTab={setActiveView}
            preselectedAction={preselectMovement}
            onConsumePreselect={() => setPreselectMovement(null)}
          />
        )}
        {activeView === 'reports' && (
          <ReportsView onInspectProduct={(id) => setInspectedProductId(id)} />
        )}
        {activeView === 'settings' && <SettingsView />}
      </LayoutShell>

      <ProductDetailDrawer
        product={inspectedProduct}
        onClose={() => setInspectedProductId(null)}
        onQuickSell={handleQuickSell}
        onQuickEntry={handleQuickEntry}
      />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ZemoapProvider>
        <AuthGate>
          <ZemoapWorkspace />
        </AuthGate>
      </ZemoapProvider>
    </ErrorBoundary>
  );
}
