/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { AuthGate } from './components/AuthGate';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LayoutShell } from './components/LayoutShell';
import { ProductDetailDrawer } from './components/ProductDetailDrawer';
import { AdsView } from './components/views/AdsView';
import { CashFlowsView } from './components/views/CashFlowsView';
import { DashboardView } from './components/views/DashboardView';
import { ProductMovementsView } from './components/views/ProductMovementsView';
import { ReportsView } from './components/views/ReportsView';
import { SettingsView } from './components/views/SettingsView';
import { StockView } from './components/views/StockView';
import { TransitView } from './components/views/TransitView';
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
        {activeView === 'stock' && (
          <StockView onInspectProduct={(id) => setInspectedProductId(id)} />
        )}
        {activeView === 'transit' && <TransitView />}
        {activeView === 'movements' && (
          <ProductMovementsView
            preselectedAction={preselectMovement}
            onConsumePreselect={() => setPreselectMovement(null)}
          />
        )}
        {activeView === 'cashflows' && <CashFlowsView />}
        {activeView === 'ads' && <AdsView />}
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
