import React from 'react';
import { ArrowLeftRight, Megaphone, Wallet } from 'lucide-react';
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

export function FlowsCashView({
  activeTab,
  onChangeTab,
  preselectedAction,
  onConsumePreselect,
}: FlowsCashViewProps) {
  const tabs: Array<{
    id: 'movements' | 'cashflows' | 'ads';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'movements', label: 'Mouvements Stock', icon: ArrowLeftRight },
    { id: 'cashflows', label: 'Caisse & Argent', icon: Wallet },
    { id: 'ads', label: 'Publicités', icon: Megaphone },
  ];

  return (
    <div className="space-y-6 zemoap-view-stack">
      {/* Sous-onglets segmentés minimalistes */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-2.5 sm:p-3 flex items-center justify-between gap-3 zemoap-card-pad">
        <div
          role="tablist"
          aria-label="Sous-sections Flux et Caisse"
          className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto zemoap-no-scrollbar w-full sm:w-auto"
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
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs rounded-lg cursor-pointer whitespace-nowrap shrink-0 zemoap-tab-btn ${
                  active
                    ? 'is-active bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 font-medium hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <PeriodFilterBar />

      {activeTab === 'movements' && (
        <ProductMovementsView
          preselectedAction={preselectedAction}
          onConsumePreselect={onConsumePreselect}
          hidePeriodBar
        />
      )}
      {activeTab === 'cashflows' && <CashFlowsView hidePeriodBar />}
      {activeTab === 'ads' && <AdsView hidePeriodBar />}
    </div>
  );
}
