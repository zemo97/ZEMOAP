import React, { useMemo, useState } from 'react';
import { FileDown } from 'lucide-react';
import { useZemoap } from '../../context/ZemoapContext';
import {
  addDaysISO,
  formatFCFA,
  formatPeriodLabel,
  getTodayISO,
} from '../../utils/calculations';
import { exportZemoapReportPDF } from '../../utils/pdfReport';
import { PeriodFilterBar } from '../PeriodFilterBar';

interface ReportsViewProps {
  onInspectProduct?: (productId: string) => void;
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

export function ReportsView({ onInspectProduct }: ReportsViewProps) {
  const {
    profile,
    periodFilter,
    setPeriodFilter,
    summary,
    reportBuckets,
    productPeriodStats,
    notify,
  } = useZemoap();

  const [exporting, setExporting] = useState(false);

  const today = getTodayISO();
  const currentMonth = today.slice(0, 7);
  const currentYear = Number(today.slice(0, 4));
  const last30Start = addDaysISO(today, -29);
  const isLast30 =
    periodFilter.mode === 'custom' &&
    periodFilter.startDate === last30Start &&
    periodFilter.endDate === today;

  const btnDarkInk = isLightHexColor(profile?.primaryColor);

  const reportTotals = useMemo(() => {
    return reportBuckets.reduce(
      (acc, b) => {
        acc.salesCount += b.salesCount;
        acc.unitsSold += b.unitsSold;
        acc.entriesUnits += b.entriesUnits;
        acc.netRevenue += b.netRevenue;
        acc.manualCashIn += b.manualCashIn;
        acc.totalMoneyIn += b.totalMoneyIn;
        acc.grossMargin += b.grossMargin;
        acc.adSpend += b.adSpend;
        acc.netProfit += b.netProfit;
        acc.discountsGiven += b.discountsGiven;
        acc.merchandiseAndCargo += b.subOutflows.merchandiseAndCargo;
        acc.deliveries += b.subOutflows.deliveries;
        acc.otherExpenses += b.subOutflows.otherExpenses;
        acc.productLossesValue += b.subOutflows.productLossesValue;
        acc.totalMoneyOut += b.totalMoneyOut;
        acc.cashNetDelta += b.cashNetDelta;
        return acc;
      },
      {
        salesCount: 0,
        unitsSold: 0,
        entriesUnits: 0,
        netRevenue: 0,
        manualCashIn: 0,
        totalMoneyIn: 0,
        grossMargin: 0,
        adSpend: 0,
        netProfit: 0,
        discountsGiven: 0,
        merchandiseAndCargo: 0,
        deliveries: 0,
        otherExpenses: 0,
        productLossesValue: 0,
        totalMoneyOut: 0,
        cashNetDelta: 0,
      }
    );
  }, [reportBuckets]);

  const comparisonBuckets = useMemo(() => {
    return reportBuckets.slice(-6);
  }, [reportBuckets]);

  const maxComparisonVal = useMemo(() => {
    return Math.max(
      1,
      ...comparisonBuckets.flatMap((b) => [b.totalMoneyIn, b.totalMoneyOut])
    );
  }, [comparisonBuckets]);

  const topProfitableProducts = useMemo(() => {
    return [...productPeriodStats]
      .sort((a, b) => b.grossMargin - a.grossMargin)
      .slice(0, 5);
  }, [productPeriodStats]);

  const netMarginPct =
    summary.netRevenue > 0 ? (summary.realNetProfit / summary.netRevenue) * 100 : null;

  const handleExportPdf = () => {
    if (exporting) return;
    setExporting(true);
    try {
      exportZemoapReportPDF({
        profile,
        periodFilter,
        summary,
        reportBuckets,
        productPeriodStats,
      });
      notify('Rapport PDF généré et téléchargé.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur lors de la génération du PDF.';
      notify(msg, 'error');
    } finally {
      setExporting(false);
    }
  };

  const activePeriodText = formatPeriodLabel(periodFilter);
  const activeTabStyle = {
    backgroundColor: 'var(--brand-primary)',
    color: btnDarkInk ? '#1A1B23' : '#FFFFFF',
  };

  return (
    <div className="space-y-8 zemoap-view-stack">
      {/* En-tête maquette Rapports + Sélecteur pilule rapide + Export PDF */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold text-[#1A1B23] tracking-tight leading-tight">
            Rapports
          </h1>
          <p className="text-sm text-[#434655] mt-1">
            Analyse de rentabilité et performance par lot.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            aria-label="Période du rapport"
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full zemoap-glass"
          >
            <button
              type="button"
              onClick={() =>
                setPeriodFilter((prev) => ({ ...prev, mode: 'month', monthKey: currentMonth }))
              }
              style={
                periodFilter.mode === 'month' && periodFilter.monthKey === currentMonth
                  ? activeTabStyle
                  : undefined
              }
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                periodFilter.mode === 'month' && periodFilter.monthKey === currentMonth
                  ? 'shadow-xs'
                  : 'text-[#434655] hover:text-[#1A1B23]'
              }`}
            >
              Ce mois
            </button>
            <button
              type="button"
              onClick={() =>
                setPeriodFilter((prev) => ({
                  ...prev,
                  mode: 'custom',
                  startDate: last30Start,
                  endDate: today,
                }))
              }
              style={isLast30 ? activeTabStyle : undefined}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                isLast30 ? 'shadow-xs' : 'text-[#434655] hover:text-[#1A1B23]'
              }`}
            >
              30 j.
            </button>
            <button
              type="button"
              onClick={() =>
                setPeriodFilter((prev) => ({
                  ...prev,
                  mode: 'year',
                  year: prev.year || currentYear,
                }))
              }
              style={periodFilter.mode === 'year' ? activeTabStyle : undefined}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                periodFilter.mode === 'year'
                  ? 'shadow-xs'
                  : 'text-[#434655] hover:text-[#1A1B23]'
              }`}
            >
              Année
            </button>
            <button
              type="button"
              onClick={() => setPeriodFilter((prev) => ({ ...prev, mode: 'all' }))}
              style={periodFilter.mode === 'all' ? activeTabStyle : undefined}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                periodFilter.mode === 'all'
                  ? 'shadow-xs'
                  : 'text-[#434655] hover:text-[#1A1B23]'
              }`}
            >
              Toutes
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportPdf}
            disabled={exporting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap shadow-sm zemoap-btn-primary"
            style={{
              backgroundColor: 'var(--brand-primary)',
              color: btnDarkInk ? '#1A1B23' : '#FFFFFF',
            }}
          >
            <FileDown className="w-4 h-4" />
            {exporting ? 'Génération...' : 'Exporter en PDF'}
          </button>
        </div>
      </div>

      {/* 3 KPIs de performance épurés (maquette) */}
      <section
        aria-label="Indicateurs de performance"
        className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch zemoap-grid-gap"
      >
        <article className="h-full rounded-3xl zemoap-glass p-6 zemoap-card-pad flex flex-col justify-between gap-2">
          <p className="text-xs font-medium text-[#434655]">Chiffre d&apos;affaires</p>
          <p className="text-[22px] font-bold font-mono-num tabular-nums text-[#1A1B23]">
            {formatFCFA(summary.netRevenue)}
          </p>
          <p className="text-xs text-[#434655]">
            Entrées totales : {formatFCFA(summary.totalMoneyIn)}
          </p>
        </article>

        <article className="h-full rounded-3xl zemoap-glass p-6 zemoap-card-pad flex flex-col justify-between gap-2">
          <p className="text-xs font-medium text-[#434655]">Coût des importations & charges</p>
          <p className="text-[22px] font-bold font-mono-num tabular-nums text-[#1A1B23]">
            {formatFCFA(summary.totalMoneyOut)}
          </p>
          <p className="text-xs text-[#434655]">
            Achats, cargo, livraisons, pub & autres
          </p>
        </article>

        <article className="h-full rounded-3xl zemoap-glass p-6 zemoap-card-pad flex flex-col justify-between gap-2">
          <p className="text-xs font-medium text-[#434655]">Bénéfice Net Réel</p>
          <p
            className={`text-[22px] font-bold font-mono-num tabular-nums ${
              summary.realNetProfit >= 0 ? 'text-[#15803D]' : 'text-[#BA1A1A]'
            }`}
          >
            {formatFCFA(summary.realNetProfit)}
          </p>
          <p className="text-xs text-[#434655]">
            {netMarginPct !== null
              ? `Marge nette : ${netMarginPct.toFixed(1)} %`
              : `Solde caisse : ${formatFCFA(summary.cashBalance)}`}
          </p>
        </article>
      </section>

      {/* Graphique comparatif minimaliste Revenus vs Coûts (maquette) */}
      <section
        aria-label="Évolution mensuelle"
        className="rounded-3xl zemoap-glass p-6 md:p-8 zemoap-card-pad flex flex-col gap-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#1A1B23]">Revenus vs Coûts</h2>
            <p className="text-xs text-[#434655] mt-0.5">
              {comparisonBuckets.length} dernier(s) mois — {activePeriodText}
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium text-[#434655]">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              />
              Entrées / Revenus
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
              Sorties / Coûts
            </span>
          </div>
        </div>

        {comparisonBuckets.length === 0 ? (
          <p className="text-xs text-[#434655] py-6 text-center">
            Aucune donnée mensuelle disponible sur cette période.
          </p>
        ) : (
          <div
            className="grid gap-4 items-end h-48 pt-4"
            style={{
              gridTemplateColumns: `repeat(${comparisonBuckets.length}, minmax(0, 1fr))`,
            }}
          >
            {comparisonBuckets.map((b) => {
              const revPct = Math.max(6, Math.round((b.totalMoneyIn / maxComparisonVal) * 100));
              const outPct = Math.max(6, Math.round((b.totalMoneyOut / maxComparisonVal) * 100));
              return (
                <div
                  key={b.monthKey}
                  title={`${b.label} — Entrées : ${formatFCFA(b.totalMoneyIn)} | Sorties : ${formatFCFA(b.totalMoneyOut)}`}
                  className="flex flex-col items-center gap-2 h-full justify-end group"
                >
                  <div className="w-full max-w-[46px] flex items-end gap-1.5 h-36">
                    <div
                      className="w-1/2 rounded-t-lg transition-all duration-200 group-hover:brightness-110"
                      style={{
                        height: `${revPct}%`,
                        backgroundColor: 'var(--brand-primary)',
                      }}
                    />
                    <div
                      className="w-1/2 rounded-t-lg bg-slate-300/90 transition-all duration-200 group-hover:bg-slate-400"
                      style={{ height: `${outPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-[#434655] group-hover:text-[#1A1B23] truncate">
                    {b.shortLabel}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Produits / Lots les plus rentables (maquette) */}
      <section aria-label="Lots les plus rentables" className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold text-[#1A1B23]">
          Lots et produits les plus rentables
        </h2>
        <div className="rounded-3xl zemoap-glass divide-y divide-slate-200/60 overflow-hidden">
          {topProfitableProducts.length === 0 ? (
            <p className="p-6 text-xs text-[#434655] text-center">
              Aucun produit enregistré sur cette période.
            </p>
          ) : (
            topProfitableProducts.map((ps) => {
              const marginRate =
                ps.netRevenue > 0 ? ((ps.grossMargin / ps.netRevenue) * 100).toFixed(1) : null;
              return (
                <div
                  key={ps.productId}
                  onClick={() => onInspectProduct?.(ps.productId)}
                  role={onInspectProduct ? 'button' : undefined}
                  tabIndex={onInspectProduct ? 0 : undefined}
                  onKeyDown={(e) => {
                    if (onInspectProduct && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      onInspectProduct(ps.productId);
                    }
                  }}
                  className={`flex items-center justify-between gap-4 p-4 sm:p-5 ${
                    onInspectProduct ? 'hover:bg-white/60 transition-colors cursor-pointer' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm sm:text-base font-semibold text-[#1A1B23] truncate">
                      {ps.reference} — {ps.name}
                    </p>
                    <p className="text-xs text-[#434655] mt-0.5">
                      {ps.soldQty} vendue(s) ·{' '}
                      {marginRate !== null ? `Marge : ${marginRate} %` : `${ps.origin}`}
                    </p>
                  </div>
                  <span
                    className={`text-sm sm:text-base font-semibold font-mono-num tabular-nums shrink-0 ${
                      ps.grossMargin >= 0 ? 'text-[#15803D]' : 'text-[#BA1A1A]'
                    }`}
                  >
                    {ps.grossMargin > 0 ? '+' : ''}
                    {formatFCFA(ps.grossMargin)}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Sélecteur personnalisé avancé */}
      <PeriodFilterBar compact />

      {/* Détail des sous-sorties d'argent + pertes produits */}
      <div className="zemoap-glass rounded-3xl p-5 sm:p-6 zemoap-card-pad">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-base font-semibold text-[#1A1B23]">
            Ventilation des sorties d’argent & pertes produits
          </h2>
          <span className="text-xs text-[#434655]">{activePeriodText}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 text-xs zemoap-grid-gap">
          <div className="bg-white/75 border border-slate-200/70 rounded-2xl p-4 zemoap-card-pad">
            <div className="text-[#434655] font-medium">Achats & Cargo</div>
            <div className="text-base font-bold font-mono-num text-[#1A1B23] mt-1">
              {formatFCFA(summary.subOutflows.merchandiseAndCargo)}
            </div>
          </div>
          <div className="bg-white/75 border border-slate-200/70 rounded-2xl p-4 zemoap-card-pad">
            <div className="text-[#434655] font-medium">Livraisons</div>
            <div className="text-base font-bold font-mono-num text-[#1A1B23] mt-1">
              {formatFCFA(summary.subOutflows.deliveries)}
            </div>
          </div>
          <div className="bg-white/75 border border-slate-200/70 rounded-2xl p-4 zemoap-card-pad">
            <div className="text-[#434655] font-medium">Publicité Ads</div>
            <div className="text-base font-bold font-mono-num text-[#1A1B23] mt-1">
              {formatFCFA(summary.subOutflows.ads)}
            </div>
          </div>
          <div className="bg-white/75 border border-slate-200/70 rounded-2xl p-4 zemoap-card-pad">
            <div className="text-[#434655] font-medium">Autres dépenses</div>
            <div className="text-base font-bold font-mono-num text-[#1A1B23] mt-1">
              {formatFCFA(summary.subOutflows.otherExpenses)}
            </div>
          </div>
          <div className="bg-[#FFDAD6]/35 border border-rose-200/70 rounded-2xl p-4 zemoap-card-pad">
            <div className="text-[#434655] font-medium">Pertes stock (u)</div>
            <div className="text-base font-bold font-mono-num text-[#BA1A1A] mt-1">
              {formatFCFA(summary.subOutflows.productLossesValue)}
            </div>
          </div>
        </div>
      </div>

      {/* Tableau mensuel de la période */}
      <div className="zemoap-glass rounded-3xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200/60 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#1A1B23]">
            Tableau analytique mensuel ({reportBuckets.length} mois)
          </h2>
          <span className="text-xs text-[#434655]">
            Flux produits (entrées/ventes u) séparés des flux de trésorerie
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-white/60 border-b border-slate-200/70 text-[#434655] text-left whitespace-nowrap">
                <th className="py-2.5 px-3 font-semibold">Mois</th>
                <th className="py-2.5 px-3 font-semibold text-right">Entrées / Ventes (u)</th>
                <th className="py-2.5 px-3 font-semibold text-right">Entrées Argent</th>
                <th className="py-2.5 px-3 font-semibold text-right">Achats / Cargo</th>
                <th className="py-2.5 px-3 font-semibold text-right">Livraisons</th>
                <th className="py-2.5 px-3 font-semibold text-right">Pub Ads</th>
                <th className="py-2.5 px-3 font-semibold text-right">Autres dép.</th>
                <th className="py-2.5 px-3 font-semibold text-right">Sorties Argent</th>
                <th className="py-2.5 px-3 font-semibold text-right">Bénéfice Net</th>
                <th className="py-2.5 px-3 font-semibold text-right">Solde Flux Caisse</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/50">
              {reportBuckets.map((b) => (
                <tr key={b.monthKey} className="zemoap-row-hover">
                  <td className="py-3 px-3 font-semibold text-[#1A1B23] whitespace-nowrap">
                    {b.label}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num text-[#434655] whitespace-nowrap">
                    +{b.entriesUnits} u / −{b.unitsSold} u
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num font-semibold text-[#15803D] whitespace-nowrap">
                    {formatFCFA(b.totalMoneyIn)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num text-[#434655] whitespace-nowrap">
                    {formatFCFA(b.subOutflows.merchandiseAndCargo)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num text-[#434655] whitespace-nowrap">
                    {formatFCFA(b.subOutflows.deliveries)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num text-[#434655] whitespace-nowrap">
                    {formatFCFA(b.subOutflows.ads)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num text-[#434655] whitespace-nowrap">
                    {formatFCFA(b.subOutflows.otherExpenses)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num font-semibold text-[#BA1A1A] whitespace-nowrap">
                    {formatFCFA(b.totalMoneyOut)}
                  </td>
                  <td
                    className={`py-3 px-3 text-right font-mono-num font-bold whitespace-nowrap ${
                      b.netProfit >= 0 ? 'text-[#15803D]' : 'text-[#BA1A1A]'
                    }`}
                  >
                    {formatFCFA(b.netProfit)}
                  </td>
                  <td
                    className={`py-3 px-3 text-right font-mono-num font-semibold whitespace-nowrap ${
                      b.cashNetDelta >= 0 ? 'text-[#1A1B23]' : 'text-[#BA1A1A]'
                    }`}
                  >
                    {b.cashNetDelta >= 0 ? '+' : ''}
                    {formatFCFA(b.cashNetDelta)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-white/70 border-t-2 border-slate-200/80 font-bold text-[#1A1B23] whitespace-nowrap">
                <td className="py-3 px-3">TOTAL PÉRIODE</td>
                <td className="py-3 px-3 text-right font-mono-num">
                  +{reportTotals.entriesUnits} u / −{reportTotals.unitsSold} u
                </td>
                <td className="py-3 px-3 text-right font-mono-num text-[#15803D]">
                  {formatFCFA(reportTotals.totalMoneyIn)}
                </td>
                <td className="py-3 px-3 text-right font-mono-num">
                  {formatFCFA(reportTotals.merchandiseAndCargo)}
                </td>
                <td className="py-3 px-3 text-right font-mono-num">
                  {formatFCFA(reportTotals.deliveries)}
                </td>
                <td className="py-3 px-3 text-right font-mono-num">
                  {formatFCFA(reportTotals.adSpend)}
                </td>
                <td className="py-3 px-3 text-right font-mono-num">
                  {formatFCFA(reportTotals.otherExpenses)}
                </td>
                <td className="py-3 px-3 text-right font-mono-num text-[#BA1A1A]">
                  {formatFCFA(reportTotals.totalMoneyOut)}
                </td>
                <td
                  className={`py-3 px-3 text-right font-mono-num ${
                    reportTotals.netProfit >= 0 ? 'text-[#15803D]' : 'text-[#BA1A1A]'
                  }`}
                >
                  {formatFCFA(reportTotals.netProfit)}
                </td>
                <td className="py-3 px-3 text-right font-mono-num">
                  {reportTotals.cashNetDelta >= 0 ? '+' : ''}
                  {formatFCFA(reportTotals.cashNetDelta)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Performance par produit sur la période */}
      <div className="zemoap-glass rounded-3xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200/60 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#1A1B23]">
            Performance par produit sur la période ({productPeriodStats.length})
          </h2>
          <span className="text-xs text-[#434655]">
            Cliquez sur une ligne pour consulter la fiche produit complète
          </span>
        </div>
        {productPeriodStats.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#434655]">
            Aucun produit dans le catalogue.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-white/60 border-b border-slate-200/70 text-[#434655] text-left whitespace-nowrap">
                  <th className="py-2.5 px-3 font-semibold">Produit</th>
                  <th className="py-2.5 px-3 font-semibold">Provenance</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Stock actuel</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Entrées période</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Vendues période</th>
                  <th className="py-2.5 px-3 font-semibold text-right">CA Net période</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Coût rendu (COGS)</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Marge Brute période</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/50">
                {productPeriodStats.map((ps) => (
                  <tr
                    key={ps.productId}
                    onClick={() => onInspectProduct?.(ps.productId)}
                    className={`zemoap-row-hover ${onInspectProduct ? 'cursor-pointer' : ''}`}
                  >
                    <td className="py-3 px-3">
                      <div className="font-semibold text-[#1A1B23]">{ps.name}</div>
                      <div className="text-[11px] text-[#434655] font-mono-num">
                        {ps.reference}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-[#434655] whitespace-nowrap">{ps.origin}</td>
                    <td className="py-3 px-3 text-right font-mono-num font-semibold text-[#1A1B23]">
                      {ps.availableStock} u
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num text-[#15803D]">
                      +{ps.entriesQty} u
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num text-[#1A1B23]">
                      {ps.soldQty} u
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num font-semibold text-[#1A1B23] whitespace-nowrap">
                      {formatFCFA(ps.netRevenue)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num text-[#434655] whitespace-nowrap">
                      {formatFCFA(ps.cogs)}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono-num font-bold whitespace-nowrap ${
                        ps.grossMargin >= 0 ? 'text-[#15803D]' : 'text-[#BA1A1A]'
                      }`}
                    >
                      {formatFCFA(ps.grossMargin)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
