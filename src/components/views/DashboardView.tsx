import React from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronRight,
  FileDown,
  Megaphone,
  Package,
  Plus,
  Truck,
  Wallet,
} from 'lucide-react';
import { useZemoap } from '../../context/ZemoapContext';
import type { AppView } from '../../types/zemoap';
import { EXIT_TYPE_META, formatDateFR, formatFCFA } from '../../utils/calculations';
import { exportZemoapReportPDF } from '../../utils/pdfReport';
import { PeriodFilterBar } from '../PeriodFilterBar';
import { BreakdownModules } from '../charts/BreakdownModules';
import { EvolutionChart } from '../charts/EvolutionChart';

interface DashboardViewProps {
  onNavigate: (view: AppView) => void;
  onInspectProduct: (productId: string) => void;
  onQuickMovement: (kind: 'entry' | 'exit') => void;
}

function DeltaBadge({ value, invertGood = false }: { value: number | null; invertGood?: boolean }) {
  if (value === null) {
    return <span className="text-[11px] font-light text-slate-400 font-mono-num">—</span>;
  }
  const isPositive = value >= 0;
  const isGood = invertGood ? !isPositive : isPositive;
  const formatted = `${isPositive ? '+' : ''}${value.toFixed(1)}%`;

  return (
    <span
      className={`inline-flex items-center gap-0.5 text-[11px] font-mono-num font-semibold px-1.5 py-0.5 rounded-md ${
        isGood ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
      }`}
    >
      {isPositive ? (
        <ArrowUpRight className="w-3 h-3" />
      ) : (
        <ArrowDownRight className="w-3 h-3" />
      )}
      {formatted}
    </span>
  );
}

export function DashboardView({
  onNavigate,
  onInspectProduct,
  onQuickMovement,
}: DashboardViewProps) {
  const {
    profile,
    periodFilter,
    setPeriodFilter,
    targetYear,
    setChartYear,
    availableYears,
    summary,
    monthlyBuckets,
    reportBuckets,
    productPeriodStats,
    filteredSales,
    filteredExits,
    computedProducts,
    computedTransit,
    notify,
  } = useZemoap();

  const kpiCards: Array<{
    label: string;
    value: string;
    sub: string;
    delta: number | null;
    invertGood?: boolean;
    highlight?: 'positive' | 'negative' | 'neutral';
    onClick?: () => void;
  }> = [
    {
      label: "Chiffre d'Affaires Net",
      value: formatFCFA(summary.netRevenue),
      sub: 'Ventes produits après remises',
      delta: summary.deltas.netRevenue,
      onClick: () => onNavigate('movements'),
    },
    {
      label: 'Marge Brute Produits',
      value: formatFCFA(summary.grossMargin),
      sub: 'Ventes − coût rendu − livr. offertes',
      delta: summary.deltas.grossMargin,
      highlight: summary.grossMargin >= 0 ? 'positive' : 'negative',
      onClick: () => onNavigate('reports'),
    },
    {
      label: 'Budget Publicité Ads',
      value: formatFCFA(summary.adSpend),
      sub: 'Facebook, TikTok & campagnes',
      delta: summary.deltas.adSpend,
      invertGood: true,
      onClick: () => onNavigate('ads'),
    },
    {
      label: 'Bénéfice Net Réel',
      value: formatFCFA(summary.realNetProfit),
      sub: 'Marge − pub − livraisons − autres − pertes',
      delta: summary.deltas.realNetProfit,
      highlight: summary.realNetProfit >= 0 ? 'positive' : 'negative',
      onClick: () => onNavigate('reports'),
    },
    {
      label: 'Valeur Stock Disponible',
      value: formatFCFA(summary.availableStockValue),
      sub: `${computedProducts.reduce((a, p) => a + Math.max(0, p.availableStock), 0)} unités physiques en stock`,
      delta: null,
      onClick: () => onNavigate('stock'),
    },
    {
      label: 'Valeur Commandes en Cours',
      value: formatFCFA(summary.inTransitValue),
      sub: `${summary.inTransitUnits} unités en transit`,
      delta: null,
      onClick: () => onNavigate('transit'),
    },
    {
      label: 'Unités Vendues',
      value: `${summary.unitsSold} u`,
      sub: `${filteredSales.length} sortie(s) de vente`,
      delta: summary.deltas.unitsSold,
      onClick: () => onNavigate('movements'),
    },
    {
      label: 'Total Remises Accordées',
      value: formatFCFA(summary.totalDiscounts),
      sub: 'Rabais clients & tarifs gros',
      delta: summary.deltas.totalDiscounts,
      invertGood: true,
      onClick: () => onNavigate('movements'),
    },
    {
      label: 'Point Total Sorti (Argent)',
      value: formatFCFA(summary.totalMoneyOut),
      sub: 'Achats + Cargo + Livraisons + Pub + Autres',
      delta: summary.deltas.totalMoneyOut,
      invertGood: true,
      onClick: () => onNavigate('cashflows'),
    },
  ];

  const recentExits = [...filteredExits]
    .sort((a, b) => b.saleDate.localeCompare(a.saleDate))
    .slice(0, 5);

  const arrivedCount = computedTransit.filter((t) => t.status === 'ARRIVÉ').length;

  const handleQuickPdf = () => {
    exportZemoapReportPDF({
      profile,
      periodFilter,
      summary,
      reportBuckets,
      productPeriodStats,
    });
    notify('Rapport PDF généré et téléchargé.');
  };

  return (
    <div className="space-y-6 zemoap-view-stack">
      {/* Barre de sélection de période personnalisable */}
      <PeriodFilterBar />

      {/* Carte Héro prioritaire : Solde en caisse */}
      <section aria-label="Solde en caisse">
        <div
          onClick={() => onNavigate('cashflows')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onNavigate('cashflows');
            }
          }}
          className="group relative overflow-hidden w-full rounded-2xl p-5 sm:px-7 sm:py-6 zemoap-card-pad border border-white/15 text-white cursor-pointer transition-all duration-150 hover:-translate-y-0.5 shadow-[0_18px_38px_-18px_rgba(15,23,42,0.48),inset_0_1px_0_rgba(255,255,255,0.16)] hover:shadow-[0_22px_44px_-16px_rgba(15,23,42,0.58),inset_0_1px_0_rgba(255,255,255,0.22)]"
          style={{
            background:
              'linear-gradient(135deg, color-mix(in srgb, #14192e 90%, var(--brand-primary)) 0%, #0f172a 58%, color-mix(in srgb, #14192e 82%, var(--brand-primary)) 100%)',
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-14 -top-16 w-56 h-56 rounded-full opacity-25 blur-2xl transition-opacity duration-200 group-hover:opacity-35"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          />

          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-white/[0.08] border border-white/15 backdrop-blur-md flex items-center justify-center text-white/90 shrink-0">
                <Wallet className="w-5 h-5" />
              </div>

              <div className="min-w-0 space-y-1.5">
                <div className="text-xs sm:text-sm font-medium text-slate-300 tracking-[0.01em]">
                  Solde en caisse
                </div>
                <div
                  className={`text-3xl sm:text-4xl font-extrabold font-mono-num tabular-nums tracking-tight leading-none ${
                    summary.cashBalance >= 0 ? 'text-white' : 'text-rose-300'
                  }`}
                >
                  {formatFCFA(summary.cashBalance)}
                </div>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 group-hover:text-white transition-colors self-start sm:self-center shrink-0">
              <span>Voir la caisse</span>
              <ChevronRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
            </div>
          </div>
        </div>
      </section>

      {/* Actions rapides au clic + alertes transit */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        {arrivedCount > 0 ? (
          <div>
            <button
              type="button"
              onClick={() => onNavigate('transit')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100 cursor-pointer whitespace-nowrap zemoap-btn-hover"
            >
              <Truck className="w-3.5 h-3.5" />
              {arrivedCount} commande(s) arrivée(s)
            </button>
          </div>
        ) : (
          <div className="hidden lg:block" />
        )}

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-2">
          <button
            type="button"
            onClick={() => onQuickMovement('entry')}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200/80 bg-white text-slate-700 text-xs font-medium cursor-pointer whitespace-nowrap zemoap-btn-secondary"
          >
            <Package className="w-3.5 h-3.5 shrink-0" />
            Entrée produit
          </button>
          <button
            type="button"
            onClick={() => onNavigate('cashflows')}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200/80 bg-white text-slate-700 text-xs font-medium cursor-pointer whitespace-nowrap zemoap-btn-secondary"
          >
            <Wallet className="w-3.5 h-3.5 shrink-0" />
            Caisse
          </button>
          <button
            type="button"
            onClick={() => onNavigate('ads')}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200/80 bg-white text-slate-700 text-xs font-medium cursor-pointer whitespace-nowrap zemoap-btn-secondary"
          >
            <Megaphone className="w-3.5 h-3.5 shrink-0" />
            Pub Ads
          </button>
          <button
            type="button"
            onClick={handleQuickPdf}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200/80 bg-white text-slate-700 text-xs font-medium cursor-pointer whitespace-nowrap zemoap-btn-secondary"
          >
            <FileDown className="w-3.5 h-3.5 shrink-0" />
            Export PDF
          </button>
          <button
            type="button"
            onClick={() => onQuickMovement('exit')}
            className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-xs font-semibold cursor-pointer whitespace-nowrap zemoap-btn-primary"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            Nouvelle vente
          </button>
        </div>
      </div>

      {/* Zone 1 : Grille de 9 Cartes KPI secondaires */}
      <section aria-label="Indicateurs clés de performance">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 zemoap-grid-gap">
          {kpiCards.map((card) => (
            <div
              key={card.label}
              onClick={card.onClick}
              role={card.onClick ? 'button' : undefined}
              tabIndex={card.onClick ? 0 : undefined}
              onKeyDown={(e) => {
                if (card.onClick && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  card.onClick();
                }
              }}
              className={`group bg-white border border-slate-200/80 rounded-xl p-5 zemoap-card-pad flex flex-col justify-between gap-3 ${
                card.onClick ? 'cursor-pointer zemoap-card-interactive' : 'zemoap-card-hover'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 group-hover:text-[var(--brand-primary)] transition-colors leading-snug">
                  {card.label}
                </span>
                <DeltaBadge value={card.delta} invertGood={card.invertGood} />
              </div>

              <div>
                <div
                  className={`text-xl font-extrabold font-mono-num tracking-tight transition-transform duration-150 group-hover:translate-x-0.5 ${
                    card.highlight === 'positive'
                      ? 'text-emerald-700'
                      : card.highlight === 'negative'
                        ? 'text-rose-600'
                        : 'text-slate-900'
                  }`}
                >
                  {card.value}
                </div>
                <div className="flex items-center justify-between gap-1 mt-1.5">
                  <span className="text-[11px] font-normal text-slate-400 group-hover:text-slate-600 transition-colors truncate">
                    {card.sub}
                  </span>
                  {card.onClick && (
                    <ChevronRight className="w-3.5 h-3.5 text-[var(--brand-primary)] opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all shrink-0" />
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Zone 2 & Zone 3 : Graphique principal + Modules latéraux droits */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch zemoap-grid-gap">
        <div className="xl:col-span-8">
          <EvolutionChart
            buckets={monthlyBuckets}
            targetYear={targetYear}
            availableYears={availableYears}
            onChangeYear={setChartYear}
            periodFilter={periodFilter}
            onSelectMonth={(monthKey) => {
              if (!monthKey) {
                setPeriodFilter((prev) => ({ ...prev, mode: 'all' }));
              } else {
                setPeriodFilter((prev) => ({
                  ...prev,
                  mode: 'month',
                  monthKey,
                }));
              }
            }}
          />
        </div>
        <div className="xl:col-span-4">
          <BreakdownModules
            filteredSales={filteredSales}
            filteredExits={filteredExits}
            computedProducts={computedProducts}
            onInspectProduct={onInspectProduct}
          />
        </div>
      </section>

      {/* Aperçu rapide : Catalogue & Dernières Sorties Produits */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5 zemoap-grid-gap">
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 sm:p-6 zemoap-card-hover zemoap-card-pad">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-sm font-bold text-slate-900">
              Rentabilité par produit
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('stock')}
              className="text-xs font-semibold px-2 py-1 rounded-md hover:bg-[var(--brand-primary-tint)] transition-colors cursor-pointer"
              style={{ color: 'var(--brand-primary)' }}
            >
              Voir tout le stock
            </button>
          </div>
          {computedProducts.length === 0 ? (
            <p className="text-xs font-light text-slate-500 py-4">
              Aucun produit enregistré. Ajoutez votre premier article dans Stock & Produits.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-500 text-left">
                    <th className="pb-2 font-semibold">Produit</th>
                    <th className="pb-2 font-semibold text-right">Stock</th>
                    <th className="pb-2 font-semibold text-right">Coût rendu</th>
                    <th className="pb-2 font-semibold text-right">Marge u.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {computedProducts.slice(0, 5).map((p) => (
                    <tr
                      key={p.id}
                      onClick={() => onInspectProduct(p.id)}
                      className="zemoap-row-hover cursor-pointer group"
                    >
                      <td className="py-2.5 pr-2">
                        <div className="font-semibold text-slate-900 group-hover:underline">
                          {p.name}
                        </div>
                        <div className="text-[11px] font-light text-slate-400">
                          {p.reference} · {p.origin}
                        </div>
                      </td>
                      <td className="py-2.5 text-right font-mono-num font-medium text-slate-800">
                        {p.availableStock} u
                      </td>
                      <td className="py-2.5 text-right font-mono-num text-slate-700">
                        {formatFCFA(p.weightedAvgLandedCost)}
                      </td>
                      <td
                        className={`py-2.5 text-right font-mono-num font-bold ${
                          p.standardUnitMargin >= 0 ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {formatFCFA(p.standardUnitMargin)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-5 sm:p-6 zemoap-card-hover zemoap-card-pad">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-sm font-bold text-slate-900">Dernières sorties</h2>
            <button
              type="button"
              onClick={() => onNavigate('movements')}
              className="text-xs font-semibold px-2 py-1 rounded-md hover:bg-[var(--brand-primary-tint)] transition-colors cursor-pointer"
              style={{ color: 'var(--brand-primary)' }}
            >
              Gérer les mouvements
            </button>
          </div>
          {recentExits.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <p className="text-xs font-light text-slate-500">
                Aucune vente ou sortie de produit sur cette période.
              </p>
              <button
                type="button"
                onClick={() => onQuickMovement('exit')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer zemoap-btn-primary"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                <Plus className="w-3.5 h-3.5" />
                Enregistrer une première vente
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-500 text-left">
                    <th className="pb-2 font-semibold">Date · Produit</th>
                    <th className="pb-2 font-semibold">Type</th>
                    <th className="pb-2 font-semibold text-right">Qté</th>
                    <th className="pb-2 font-semibold text-right">CA Net</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentExits.map((ex) => (
                    <tr
                      key={ex.id}
                      onClick={() => onInspectProduct(ex.productId)}
                      className="zemoap-row-hover cursor-pointer group"
                    >
                      <td className="py-2.5 pr-2">
                        <div className="font-semibold text-slate-900 group-hover:underline">
                          {ex.productName}
                        </div>
                        <div className="text-[11px] font-light text-slate-400">
                          {formatDateFR(ex.saleDate)} · {ex.channel}
                        </div>
                      </td>
                      <td className="py-2.5 text-slate-600">
                        {EXIT_TYPE_META[ex.exitType]?.shortLabel}
                      </td>
                      <td className="py-2.5 text-right font-mono-num font-medium text-slate-800">
                        {ex.quantity} u
                      </td>
                      <td className="py-2.5 text-right font-mono-num font-bold text-slate-900">
                        {ex.isSale ? formatFCFA(ex.netRevenue) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
