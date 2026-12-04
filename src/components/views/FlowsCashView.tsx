import React, { useState } from 'react';
import { ArrowLeftRight, Megaphone, Plus, Wallet } from 'lucide-react';
import { useZemoap } from '../../context/ZemoapContext';
import { formatFCFA, formatPeriodLabel } from '../../utils/calculations';
import { PeriodFilterBar } from '../PeriodFilterBar';
import { AdsView } from './AdsView';
import { CashFlowsView } from './CashFlowsView';
import { ProductMovementsView } from './ProductMovementsView';

interface FlowsCashViewProps {
  activeTab: 'movements' | 'cashflows' | 'ads';
  onChangeTab: (tab: 'movements' | 'cashflows' | 'ads') => void;
  preselectedAction?: { kind: 'entry' | 'exit'; productId?: string } | null;
  onConsumePreselect?: () => void;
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

export function FlowsCashView({
  activeTab,
  onChangeTab,
  preselectedAction,
  onConsumePreselect,
}: FlowsCashViewProps) {
  const { summary, periodFilter, profile, products } = useZemoap();
  const [movementCreateSignal, setMovementCreateSignal] = useState(0);
  const [cashCreateSignal, setCashCreateSignal] = useState(0);
  const [adsCreateSignal, setAdsCreateSignal] = useState(0);

  const btnDarkInk = isLightHexColor(profile?.primaryColor);
  const periodLabel = formatPeriodLabel(periodFilter);

  const tabs: Array<{
    id: 'movements' | 'cashflows' | 'ads';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'movements', label: 'Mouvements Stock', icon: ArrowLeftRight },
    { id: 'cashflows', label: 'Caisse & Argent', icon: Wallet },
    { id: 'ads', label: 'Publicités', icon: Megaphone },
  ];

  const handlePrimaryAction = () => {
    if (activeTab === 'movements') {
      setMovementCreateSignal((s) => s + 1);
    } else if (activeTab === 'cashflows') {
      setCashCreateSignal((s) => s + 1);
    } else {
      setAdsCreateSignal((s) => s + 1);
    }
  };

  const primaryLabel =
    activeTab === 'movements'
      ? 'Nouvelle vente / sortie'
      : activeTab === 'cashflows'
        ? 'Nouveau mouvement'
        : 'Nouvelle dépense Ads';

  return (
    <div className="space-y-8 zemoap-view-stack">
      {/* En-tête maquette Flux & Caisse + CTA principal */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold text-[#1A1B23] tracking-tight leading-tight">
            Flux & Caisse
          </h1>
          <p className="text-sm text-[#434655] mt-1">
            Journal des encaissements, règlements et frais logistiques.
          </p>
        </div>

        <button
          type="button"
          onClick={handlePrimaryAction}
          disabled={activeTab === 'movements' && products.length === 0}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-sm font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0 shadow-sm zemoap-btn-primary"
          style={{
            backgroundColor: 'var(--brand-primary)',
            color: btnDarkInk ? '#1A1B23' : '#FFFFFF',
          }}
        >
          <Plus className="w-4 h-4 shrink-0" />
          {primaryLabel}
        </button>
      </div>

      {/* Synthèse 2 colonnes Entrées / Sorties (maquette) */}
      <section aria-label="Synthèse de caisse" className="grid grid-cols-1 sm:grid-cols-2 gap-4 zemoap-grid-gap">
        <article className="rounded-3xl zemoap-glass p-5 sm:p-6 zemoap-card-pad">
          <p className="text-xs font-medium text-[#434655]">Entrées ({periodLabel})</p>
          <p className="text-[22px] font-bold font-mono-num tabular-nums text-[#15803D] mt-1">
            +{formatFCFA(summary.totalMoneyIn)}
          </p>
          <p className="text-xs text-[#434655] mt-1">
            Ventes {formatFCFA(summary.netRevenue)} · Apports {formatFCFA(summary.manualCashIn)}
          </p>
        </article>

        <article className="rounded-3xl zemoap-glass p-5 sm:p-6 zemoap-card-pad">
          <p className="text-xs font-medium text-[#434655]">Sorties ({periodLabel})</p>
          <p className="text-[22px] font-bold font-mono-num tabular-nums text-[#BA1A1A] mt-1">
            −{formatFCFA(summary.totalMoneyOut)}
          </p>
          <p className="text-xs text-[#434655] mt-1">
            Solde caisse : {formatFCFA(summary.cashBalance)}
          </p>
        </article>
      </section>

      {/* Pilules d'onglets arrondies */}
      <div
        role="tablist"
        aria-label="Sous-sections Flux et Caisse"
        className="flex flex-wrap items-center gap-2.5"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChangeTab(tab.id)}
              style={
                active
                  ? {
                      backgroundColor: 'var(--brand-primary)',
                      color: btnDarkInk ? '#1A1B23' : '#FFFFFF',
                    }
                  : undefined
              }
              className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap transition-all ${
                active
                  ? 'shadow-sm'
                  : 'zemoap-glass text-[#434655] hover:text-[#1A1B23]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <PeriodFilterBar compact />

      {activeTab === 'movements' && (
        <ProductMovementsView
          preselectedAction={preselectedAction}
          onConsumePreselect={onConsumePreselect}
          hidePeriodBar
          createExitSignal={movementCreateSignal}
        />
      )}
      {activeTab === 'cashflows' && (
        <CashFlowsView hidePeriodBar createSignal={cashCreateSignal} />
      )}
      {activeTab === 'ads' && <AdsView hidePeriodBar createSignal={adsCreateSignal} />}
    </div>
  );
}
