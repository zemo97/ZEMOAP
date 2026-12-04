import React, { useMemo } from 'react';
import {
  ArrowDownLeft,
  ArrowDownRight,
  ArrowUpRight,
  ChevronRight,
  FileDown,
  Megaphone,
  Package,
  Plus,
  TrendingUp,
  Truck,
  Wallet,
} from 'lucide-react';
import { useZemoap } from '../../context/ZemoapContext';
import type { AppView } from '../../types/zemoap';
import {
  CASH_CATEGORY_META,
  EXIT_TYPE_META,
  formatDateFR,
  formatFCFA,
} from '../../utils/calculations';
import { exportZemoapReportPDF } from '../../utils/pdfReport';
import { PeriodFilterBar } from '../PeriodFilterBar';
import { BreakdownModules } from '../charts/BreakdownModules';
import { EvolutionChart } from '../charts/EvolutionChart';

interface DashboardViewProps {
  onNavigate: (view: AppView) => void;
  onInspectProduct: (productId: string) => void;
  onQuickMovement: (kind: 'entry' | 'exit') => void;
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

function DeltaBadge({ value, invertGood = false }: { value: number | null; invertGood?: boolean }) {
  if (value === null) {
    return <span className="text-[11px] font-light text-slate-400 font-mono-num">—</span>;
  }
  const isPositive = value >= 0;
  const isGood = invertGood ? !isPositive : isPositive;
  const formatted = `${isPositive ? '+' : ''}${value.toFixed(1)}%`;

  return (
    <span
      className={`inline-flex items-center gap-0.5 text-[11px] font-mono-num font-semibold px-2 py-0.5 rounded-full ${
        isGood ? 'bg-[#DCFCE7] text-[#14532D]' : 'bg-[#FFDAD6] text-[#93000A]'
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
    filteredCash,
    filteredAds,
    computedProducts,
    computedTransit,
    notify,
  } = useZemoap();

  const heroUsesDarkInk = isLightHexColor(profile?.primaryColor);
  const totalPhysicalUnits = computedProducts.reduce(
    (a, p) => a + Math.max(0, p.availableStock),
    0
  );
  const activeTransitCount = computedTransit.filter((t) => t.status !== 'TRANSFÉRÉ').length;
  const arrivedCount = computedTransit.filter((t) => t.status === 'ARRIVÉ').length;
  const netMarginPct =
    summary.netRevenue > 0 ? (summary.realNetProfit / summary.netRevenue) * 100 : null;

  const secondaryKpis: Array<{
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

  // Liste unifiée "Derniers mouvements" fidèle à la maquette
  const recentMovements = useMemo(() => {
    const list: Array<{
      id: string;
      date: string;
      title: string;
      subtitle: string;
      amount: number;
      isIn: boolean;
      productId?: string;
      targetView: AppView;
    }> = [];

    filteredExits.forEach((ex) => {
      const meta = EXIT_TYPE_META[ex.exitType];
      list.push({
        id: `exit-${ex.id}`,
        date: ex.saleDate,
        title: `${ex.isSale ? 'Vente' : meta?.shortLabel || 'Sortie'} · ${ex.productName}`,
        subtitle: `${formatDateFR(ex.saleDate)} · ${ex.quantity} u · ${ex.channel}${
          ex.customerName ? ` (${ex.customerName})` : ''
        }`,
        amount: ex.isSale ? ex.netRevenue : ex.lossCost,
        isIn: ex.isSale,
        productId: ex.productId,
        targetView: 'movements',
      });
    });

    filteredCash.forEach((cf) => {
      const catLabel = CASH_CATEGORY_META[cf.category]?.label || cf.category;
      list.push({
        id: `cash-${cf.id}`,
        date: cf.flowDate,
        title: cf.label || catLabel,
        subtitle: `${formatDateFR(cf.flowDate)} · ${cf.paymentMethod}`,
        amount: cf.amount,
        isIn: cf.direction === 'in',
        productId: cf.productId || undefined,
        targetView: 'cashflows',
      });
    });

    filteredAds.forEach((ad) => {
      list.push({
        id: `ad-${ad.id}`,
        date: ad.spendDate,
        title: `Pub ${ad.platform} · ${ad.campaignName}`,
        subtitle: `${formatDateFR(ad.spendDate)} · ${ad.paymentMethod}`,
        amount: ad.amount,
        isIn: false,
        productId: ad.productId !== 'general' ? ad.productId : undefined,
        targetView: 'ads',
      });
    });

    return list.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  }, [filteredExits, filteredCash, filteredAds]);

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
    <div className="space-y-8 zemoap-view-stack">
      {/* Titre maquette + action principale */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold text-[#1A1B23] tracking-tight leading-tight">
            Dashboard
          </h1>
          <p className="text-sm text-[#434655] mt-1">
            Vue instantanée de votre trésorerie et de vos opérations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {arrivedCount > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('transit')}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-full border border-amber-200 bg-[#FEF3C7] text-[#78350F] text-xs font-semibold hover:bg-amber-200/70 cursor-pointer whitespace-nowrap"
            >
              <Truck className="w-3.5 h-3.5" />
              {arrivedCount} arrivage(s)
            </button>
          )}
          <button
            type="button"
            onClick={() => onQuickMovement('exit')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-2xl text-sm font-semibold cursor-pointer whitespace-nowrap shadow-sm zemoap-btn-primary"
            style={{
              backgroundColor: 'var(--brand-primary)',
              color: heroUsesDarkInk ? '#1A1B23' : '#FFFFFF',
            }}
          >
            <Plus className="w-4 h-4 shrink-0" />
            Nouvelle vente
          </button>
        </div>
      </div>

      {/* Carte Héro prioritaire : Solde en caisse (maquette filled primary) */}
      <section aria-label="Solde en caisse">
        <article
          onClick={() => onNavigate('cashflows')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onNavigate('cashflows');
            }
          }}
          className="group rounded-3xl p-6 md:p-8 zemoap-card-pad shadow-md cursor-pointer transition-all duration-150 hover:-translate-y-0.5"
          style={{
            backgroundColor: 'var(--brand-primary)',
            color: heroUsesDarkInk ? '#1A1B23' : '#FFFFFF',
          }}
        >
          <header className="flex items-center justify-between gap-2 mb-2">
            <h2
              className={`text-base font-semibold ${
                heroUsesDarkInk ? 'text-[#1A1B23]/85' : 'text-white/90'
              }`}
            >
              Solde en caisse
            </h2>
            <Wallet
              className={`w-6 h-6 ${heroUsesDarkInk ? 'text-[#1A1B23]/85' : 'text-white/90'}`}
            />
          </header>

          <p
            className={`text-[30px] md:text-[44px] font-bold font-mono-num tabular-nums leading-[38px] md:leading-[52px] tracking-tight ${
              summary.cashBalance < 0
                ? heroUsesDarkInk
                  ? 'text-[#93000A]'
                  : 'text-[#FFDAD6]'
                : ''
            }`}
          >
            {formatFCFA(summary.cashBalance)}
          </p>

          <div
            className={`mt-2 flex flex-wrap items-center justify-between gap-2 text-xs ${
              heroUsesDarkInk ? 'text-[#1A1B23]/75' : 'text-white/80'
            }`}
          >
            <span>
              Disponible immédiatement · Entrées {formatFCFA(summary.totalMoneyIn)}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold group-hover:translate-x-0.5 transition-transform">
              Voir la caisse
              <ChevronRight className="w-4 h-4" />
            </span>
          </div>
        </article>
      </section>

      {/* 3 Indicateurs clés épurés (maquette) */}
      <section
        aria-label="Indicateurs clés"
        className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch zemoap-grid-gap"
      >
        <article
          onClick={() => onNavigate('stock')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onNavigate('stock');
            }
          }}
          className="h-full rounded-3xl zemoap-glass p-6 zemoap-card-pad flex flex-col justify-between gap-4 cursor-pointer transition-transform duration-150 hover:-translate-y-0.5"
        >
          <header className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#434655]">
              Valeur du stock disponible
            </h3>
            <Package className="w-5 h-5 shrink-0" style={{ color: 'var(--brand-primary)' }} />
          </header>
          <div>
            <p className="text-[22px] font-bold font-mono-num tabular-nums text-[#1A1B23]">
              {formatFCFA(summary.availableStockValue)}
            </p>
            <p className="text-xs text-[#434655] mt-1">
              {computedProducts.length} référence(s) · {totalPhysicalUnits} unités prêtes
            </p>
          </div>
        </article>

        <article
          onClick={() => onNavigate('transit')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onNavigate('transit');
            }
          }}
          className="h-full rounded-3xl zemoap-glass p-6 zemoap-card-pad flex flex-col justify-between gap-4 cursor-pointer transition-transform duration-150 hover:-translate-y-0.5"
        >
          <header className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#434655]">Commandes en transit</h3>
            <Truck className="w-5 h-5 text-[#B45309] shrink-0" />
          </header>
          <div>
            <p className="text-[22px] font-bold font-mono-num tabular-nums text-[#1A1B23]">
              {formatFCFA(summary.inTransitValue)}
            </p>
            <p className="text-xs text-[#434655] mt-1">
              {activeTransitCount} expédition(s) · {summary.inTransitUnits} unités en cours
            </p>
          </div>
        </article>

        <article
          onClick={() => onNavigate('reports')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onNavigate('reports');
            }
          }}
          className="h-full rounded-3xl zemoap-glass p-6 zemoap-card-pad flex flex-col justify-between gap-4 cursor-pointer transition-transform duration-150 hover:-translate-y-0.5"
        >
          <header className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#434655]">Bénéfice net estimé</h3>
            <TrendingUp
              className={`w-5 h-5 shrink-0 ${
                summary.realNetProfit >= 0 ? 'text-[#15803D]' : 'text-[#BA1A1A]'
              }`}
            />
          </header>
          <div>
            <p
              className={`text-[22px] font-bold font-mono-num tabular-nums ${
                summary.realNetProfit >= 0 ? 'text-[#15803D]' : 'text-[#BA1A1A]'
              }`}
            >
              {summary.realNetProfit > 0 ? '+' : ''}
              {formatFCFA(summary.realNetProfit)}
            </p>
            <p className="text-xs text-[#434655] mt-1">
              {netMarginPct !== null
                ? `Marge nette de ${netMarginPct.toFixed(1)} %`
                : `Marge brute ${formatFCFA(summary.grossMargin)}`}
            </p>
          </div>
        </article>
      </section>

      {/* Derniers mouvements (liste Liquid Glass fidèle à la maquette) */}
      <section aria-label="Derniers mouvements" className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-[#1A1B23]">Derniers mouvements</h2>
          <button
            type="button"
            onClick={() => onNavigate('movements')}
            className="text-xs font-semibold hover:underline cursor-pointer"
            style={{ color: 'var(--brand-primary)' }}
          >
            Voir tout
          </button>
        </div>

        <div className="rounded-3xl zemoap-glass divide-y divide-slate-200/60 overflow-hidden">
          {recentMovements.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-xs text-[#434655]">
                Aucun mouvement enregistré sur cette période.
              </p>
              <button
                type="button"
                onClick={() => onQuickMovement('exit')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-white cursor-pointer zemoap-btn-primary"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                <Plus className="w-3.5 h-3.5" />
                Enregistrer une vente
              </button>
            </div>
          ) : (
            recentMovements.map((mv) => (
              <div
                key={mv.id}
                onClick={() =>
                  mv.productId ? onInspectProduct(mv.productId) : onNavigate(mv.targetView)
                }
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (mv.productId) onInspectProduct(mv.productId);
                    else onNavigate(mv.targetView);
                  }
                }}
                className="flex items-center justify-between gap-4 p-4 sm:p-5 hover:bg-white/60 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                      mv.isIn
                        ? 'bg-[#DCFCE7] text-[#14532D]'
                        : 'bg-[#FFDAD6] text-[#93000A]'
                    }`}
                  >
                    {mv.isIn ? (
                      <ArrowDownLeft className="w-4 h-4" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm sm:text-base font-semibold text-[#1A1B23] truncate">
                      {mv.title}
                    </p>
                    <p className="text-xs text-[#434655] truncate">{mv.subtitle}</p>
                  </div>
                </div>
                <span
                  className={`text-sm sm:text-base font-semibold font-mono-num tabular-nums shrink-0 ${
                    mv.isIn ? 'text-[#15803D]' : 'text-[#BA1A1A]'
                  }`}
                >
                  {mv.isIn ? '+' : '−'}
                  {formatFCFA(mv.amount)}
                </span>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Filtre de période + raccourcis rapides */}
      <PeriodFilterBar
        compact
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onQuickMovement('entry')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200/80 bg-white/80 text-slate-700 text-xs font-medium cursor-pointer zemoap-btn-secondary"
            >
              <Package className="w-3.5 h-3.5" />
              Entrée produit
            </button>
            <button
              type="button"
              onClick={() => onNavigate('ads')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200/80 bg-white/80 text-slate-700 text-xs font-medium cursor-pointer zemoap-btn-secondary"
            >
              <Megaphone className="w-3.5 h-3.5" />
              Pub Ads
            </button>
            <button
              type="button"
              onClick={handleQuickPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200/80 bg-white/80 text-slate-700 text-xs font-medium cursor-pointer zemoap-btn-secondary"
            >
              <FileDown className="w-3.5 h-3.5" />
              Export PDF
            </button>
          </div>
        }
      />

      {/* Indicateurs opérationnels complémentaires */}
      <section aria-label="Indicateurs complémentaires">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 zemoap-grid-gap">
          {secondaryKpis.map((card) => (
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
              className={`group zemoap-glass rounded-3xl p-5 zemoap-card-pad flex flex-col justify-between gap-3 ${
                card.onClick
                  ? 'cursor-pointer transition-transform duration-150 hover:-translate-y-0.5'
                  : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-medium text-[#434655] group-hover:text-[var(--brand-primary)] transition-colors leading-snug">
                  {card.label}
                </span>
                <DeltaBadge value={card.delta} invertGood={card.invertGood} />
              </div>

              <div>
                <div
                  className={`text-xl font-bold font-mono-num tabular-nums tracking-tight ${
                    card.highlight === 'positive'
                      ? 'text-[#15803D]'
                      : card.highlight === 'negative'
                        ? 'text-[#BA1A1A]'
                        : 'text-[#1A1B23]'
                  }`}
                >
                  {card.value}
                </div>
                <div className="flex items-center justify-between gap-1 mt-1">
                  <span className="text-[11px] text-[#434655] truncate">{card.sub}</span>
                  {card.onClick && (
                    <ChevronRight className="w-3.5 h-3.5 text-[var(--brand-primary)] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Graphiques analytiques */}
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

      {/* Rentabilité par produit */}
      <section>
        <div className="zemoap-glass rounded-3xl p-5 sm:p-6 zemoap-card-pad">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-[#1A1B23]">
              Rentabilité par produit
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('stock')}
              className="text-xs font-semibold hover:underline cursor-pointer"
              style={{ color: 'var(--brand-primary)' }}
            >
              Voir tout le stock
            </button>
          </div>
          {computedProducts.length === 0 ? (
            <p className="text-xs text-[#434655] py-4">
              Aucun produit enregistré. Ajoutez votre premier article dans Stock & Transit.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200/70 text-[#434655] text-left">
                    <th className="pb-2.5 font-semibold">Produit</th>
                    <th className="pb-2.5 font-semibold text-right">Stock</th>
                    <th className="pb-2.5 font-semibold text-right">Coût rendu</th>
                    <th className="pb-2.5 font-semibold text-right">Marge u.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/50">
                  {computedProducts.slice(0, 5).map((p) => (
                    <tr
                      key={p.id}
                      onClick={() => onInspectProduct(p.id)}
                      className="zemoap-row-hover cursor-pointer group"
                    >
                      <td className="py-3 pr-2">
                        <div className="font-semibold text-[#1A1B23] group-hover:underline">
                          {p.name}
                        </div>
                        <div className="text-[11px] text-[#434655]">
                          {p.reference} · {p.origin}
                        </div>
                      </td>
                      <td className="py-3 text-right font-mono-num font-medium text-[#1A1B23]">
                        {p.availableStock} u
                      </td>
                      <td className="py-3 text-right font-mono-num text-[#434655]">
                        {formatFCFA(p.weightedAvgLandedCost)}
                      </td>
                      <td
                        className={`py-3 text-right font-mono-num font-bold ${
                          p.standardUnitMargin >= 0 ? 'text-[#15803D]' : 'text-[#BA1A1A]'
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
      </section>
    </div>
  );
}
