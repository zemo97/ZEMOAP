import React, { useState } from 'react';
import { Boxes, Plus, Truck } from 'lucide-react';
import { useZemoap } from '../../context/ZemoapContext';
import { formatFCFA } from '../../utils/calculations';
import { PeriodFilterBar } from '../PeriodFilterBar';
import { StockView } from './StockView';
import { TransitView } from './TransitView';

interface StockTransitViewProps {
  activeTab: 'stock' | 'transit';
  onChangeTab: (tab: 'stock' | 'transit') => void;
  onInspectProduct: (productId: string) => void;
}

function isLightHexColor(hex?: string): boolean {
  if (!hex) return false;
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  if ([r, g, b].some(Number.isNaN)) return false;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.62;
}

export function StockTransitView({
  activeTab,
  onChangeTab,
  onInspectProduct,
}: StockTransitViewProps) {
  const { products, computedProducts, computedTransit, summary, profile } = useZemoap();
  const [stockCreateSignal, setStockCreateSignal] = useState(0);
  const [transitCreateSignal, setTransitCreateSignal] = useState(0);

  const arrivedCount = computedTransit.filter((t) => t.status === 'ARRIVÉ').length;
  const totalPhysicalUnits = computedProducts.reduce(
    (a, p) => a + Math.max(0, p.availableStock),
    0
  );
  const btnDarkInk = isLightHexColor(profile?.primaryColor);

  const handlePrimaryAction = () => {
    if (activeTab === 'stock') {
      setStockCreateSignal((s) => s + 1);
    } else {
      setTransitCreateSignal((s) => s + 1);
    }
  };

  return (
    <div className="space-y-8 zemoap-view-stack">
      {/* En-tête maquette Stock & Transit + CTA principal */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold text-[#1A1B23] tracking-tight leading-tight">
            Stock & Transit
          </h1>
          <p className="text-sm text-[#434655] mt-1">
            Suivez vos lots disponibles et vos arrivages en cours.
          </p>
        </div>

        <button
          type="button"
          onClick={handlePrimaryAction}
          disabled={activeTab === 'transit' && products.length === 0}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-sm font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0 shadow-sm zemoap-btn-primary"
          style={{
            backgroundColor: 'var(--brand-primary)',
            color: btnDarkInk ? '#1A1B23' : '#FFFFFF',
          }}
        >
          <Plus className="w-4 h-4 shrink-0" />
          {activeTab === 'stock' ? 'Ajouter un produit' : 'Nouvelle commande transit'}
        </button>
      </div>

      {/* Bandeau de synthèse 2 colonnes (maquette) */}
      <section aria-label="Résumé inventaire" className="grid grid-cols-1 sm:grid-cols-2 gap-4 zemoap-grid-gap">
        <article className="rounded-3xl zemoap-glass p-5 sm:p-6 zemoap-card-pad">
          <p className="text-xs font-medium text-[#434655]">Stock disponible</p>
          <p className="text-[22px] font-bold font-mono-num tabular-nums text-[#1A1B23] mt-1">
            {formatFCFA(summary.availableStockValue)}
          </p>
          <p className="text-xs text-[#434655] mt-1">
            {computedProducts.length} référence(s) · {totalPhysicalUnits} unités
          </p>
        </article>

        <article className="rounded-3xl zemoap-glass p-5 sm:p-6 zemoap-card-pad">
          <p className="text-xs font-medium text-[#434655]">Valeur en transit</p>
          <p className="text-[22px] font-bold font-mono-num tabular-nums text-[#B45309] mt-1">
            {formatFCFA(summary.inTransitValue)}
          </p>
          <p className="text-xs text-[#434655] mt-1">
            {summary.inTransitUnits} unités en acheminement
          </p>
        </article>
      </section>

      {/* Pilules d'onglets arrondies (maquette) */}
      <div
        role="tablist"
        aria-label="Sous-sections Stock et Transit"
        className="flex flex-wrap items-center gap-2.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'stock'}
          onClick={() => onChangeTab('stock')}
          style={
            activeTab === 'stock'
              ? {
                  backgroundColor: 'var(--brand-primary)',
                  color: btnDarkInk ? '#1A1B23' : '#FFFFFF',
                }
              : undefined
          }
          className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap transition-all ${
            activeTab === 'stock'
              ? 'shadow-sm'
              : 'zemoap-glass text-[#434655] hover:text-[#1A1B23]'
          }`}
        >
          <Boxes className="w-4 h-4 shrink-0" />
          <span>En stock ({computedProducts.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'transit'}
          onClick={() => onChangeTab('transit')}
          style={
            activeTab === 'transit'
              ? {
                  backgroundColor: 'var(--brand-primary)',
                  color: btnDarkInk ? '#1A1B23' : '#FFFFFF',
                }
              : undefined
          }
          className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap transition-all ${
            activeTab === 'transit'
              ? 'shadow-sm'
              : 'zemoap-glass text-[#434655] hover:text-[#1A1B23]'
          }`}
        >
          <Truck className="w-4 h-4 shrink-0" />
          <span>En transit ({computedTransit.length})</span>
          {arrivedCount > 0 && (
            <span className="ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-white text-[10px] font-bold font-mono-num inline-flex items-center justify-center">
              {arrivedCount}
            </span>
          )}
        </button>
      </div>

      <PeriodFilterBar compact />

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
