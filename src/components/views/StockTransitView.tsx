import React, { useState } from 'react';
import { Boxes, Plus, Truck } from 'lucide-react';
import { useZemoap } from '../../context/ZemoapContext';
import { PeriodFilterBar } from '../PeriodFilterBar';
import { StockView } from './StockView';
import { TransitView } from './TransitView';

interface StockTransitViewProps {
  activeTab: 'stock' | 'transit';
  onChangeTab: (tab: 'stock' | 'transit') => void;
  onInspectProduct: (productId: string) => void;
}

export function StockTransitView({
  activeTab,
  onChangeTab,
  onInspectProduct,
}: StockTransitViewProps) {
  const { products, computedTransit } = useZemoap();
  const [stockCreateSignal, setStockCreateSignal] = useState(0);
  const [transitCreateSignal, setTransitCreateSignal] = useState(0);

  const arrivedCount = computedTransit.filter((t) => t.status === 'ARRIVÉ').length;

  const handlePrimaryAction = () => {
    if (activeTab === 'stock') {
      setStockCreateSignal((s) => s + 1);
    } else {
      setTransitCreateSignal((s) => s + 1);
    }
  };

  return (
    <div className="space-y-6 zemoap-view-stack">
      {/* Sous-onglets segmentés minimalistes + bouton d'action principal clair */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-2.5 sm:p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 zemoap-card-pad">
        <div
          role="tablist"
          aria-label="Sous-sections Stock et Transit"
          className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto zemoap-no-scrollbar w-full sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'stock'}
            onClick={() => onChangeTab('stock')}
            className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs rounded-lg cursor-pointer whitespace-nowrap shrink-0 zemoap-tab-btn ${
              activeTab === 'stock'
                ? 'is-active bg-white text-slate-900 shadow-xs font-semibold'
                : 'text-slate-600 font-medium hover:text-slate-900'
            }`}
          >
            <Boxes className="w-3.5 h-3.5 shrink-0" />
            <span>Produits & Stock</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'transit'}
            onClick={() => onChangeTab('transit')}
            className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs rounded-lg cursor-pointer whitespace-nowrap shrink-0 zemoap-tab-btn ${
              activeTab === 'transit'
                ? 'is-active bg-white text-slate-900 shadow-xs font-semibold'
                : 'text-slate-600 font-medium hover:text-slate-900'
            }`}
          >
            <Truck className="w-3.5 h-3.5 shrink-0" />
            <span>Commandes en transit</span>
            {arrivedCount > 0 && (
              <span className="ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-white text-[10px] font-bold font-mono-num inline-flex items-center justify-center">
                {arrivedCount}
              </span>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={handlePrimaryAction}
          disabled={activeTab === 'transit' && products.length === 0}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0 zemoap-btn-primary"
          style={{ backgroundColor: 'var(--brand-primary)' }}
        >
          <Plus className="w-4 h-4 shrink-0" />
          {activeTab === 'stock' ? 'Nouveau produit' : 'Nouvelle commande transit'}
        </button>
      </div>

      <PeriodFilterBar />

      {activeTab === 'stock' ? (
        <StockView
          onInspectProduct={onInspectProduct}
          hidePeriodBar
          hideCreateButton
          createSignal={stockCreateSignal}
        />
      ) : (
        <TransitView
          hidePeriodBar
          hideCreateButton
          createSignal={transitCreateSignal}
        />
      )}
    </div>
  );
}
