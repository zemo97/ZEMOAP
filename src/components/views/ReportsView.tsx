import React, { useMemo, useState } from 'react';
import { FileDown } from 'lucide-react';
import { useZemoap } from '../../context/ZemoapContext';
import { formatFCFA, formatPeriodLabel } from '../../utils/calculations';
import { exportZemoapReportPDF } from '../../utils/pdfReport';
import { PeriodFilterBar } from '../PeriodFilterBar';

interface ReportsViewProps {
  onInspectProduct?: (productId: string) => void;
}

export function ReportsView({ onInspectProduct }: ReportsViewProps) {
  const {
    profile,
    periodFilter,
    summary,
    reportBuckets,
    productPeriodStats,
    notify,
  } = useZemoap();

  const [exporting, setExporting] = useState(false);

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

  return (
    <div className="space-y-6">
      {/* Sélecteur de période + Export PDF */}
      <PeriodFilterBar
        rightSlot={
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={exporting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-60 whitespace-nowrap zemoap-btn-primary"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            <FileDown className="w-4 h-4" />
            {exporting ? 'Génération...' : 'Exporter en PDF'}
          </button>
        }
      />

      {/* Synthèse exécutive de la période */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 zemoap-grid-gap">
        <div className="bg-white border border-slate-200/80 rounded-xl p-4 sm:p-5 zemoap-card-hover zemoap-card-pad">
          <div className="text-xs font-medium text-slate-500">Entrées d’Argent</div>
          <div className="text-xl font-extrabold font-mono-num text-emerald-700 mt-1.5">
            {formatFCFA(summary.totalMoneyIn)}
          </div>
          <div className="text-[11px] font-light text-slate-400 mt-1 truncate">
            Ventes {formatFCFA(summary.netRevenue)} · Apports {formatFCFA(summary.manualCashIn)}
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-4 sm:p-5 zemoap-card-hover zemoap-card-pad">
          <div className="text-xs font-medium text-slate-500">Sorties d’Argent</div>
          <div className="text-xl font-extrabold font-mono-num text-rose-600 mt-1.5">
            {formatFCFA(summary.totalMoneyOut)}
          </div>
          <div className="text-[11px] font-light text-slate-400 mt-1 truncate">
            Achats, Cargo, Livraisons, Pub & Autres
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-4 sm:p-5 zemoap-card-hover zemoap-card-pad">
          <div className="text-xs font-medium text-slate-500">Bénéfice Net Réel</div>
          <div
            className={`text-xl font-extrabold font-mono-num mt-1.5 ${
              summary.realNetProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'
            }`}
          >
            {formatFCFA(summary.realNetProfit)}
          </div>
          <div className="text-[11px] font-light text-slate-400 mt-1 truncate">
            Marge {formatFCFA(summary.grossMargin)} − Charges & Pertes
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-4 sm:p-5 zemoap-card-hover zemoap-card-pad">
          <div className="text-xs font-medium text-slate-500">Point en Caisse · Stock</div>
          <div
            className={`text-xl font-extrabold font-mono-num mt-1.5 ${
              summary.cashBalance >= 0 ? 'text-slate-900' : 'text-rose-600'
            }`}
          >
            {formatFCFA(summary.cashBalance)}
          </div>
          <div className="text-[11px] font-light text-slate-400 mt-1 font-mono-num">
            +{summary.entriesUnits} u entrées · −{summary.unitsSold} u vendues
          </div>
        </div>
      </div>

      {/* Détail des sous-sorties d'argent + pertes produits */}
      <div className="bg-white border border-slate-200/80 rounded-xl p-5 sm:p-6 zemoap-card-hover zemoap-card-pad">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-sm font-bold text-slate-900">
            Ventilation des sorties d’argent & pertes produits
          </h2>
          <span className="text-[11px] font-light text-slate-500">{activePeriodText}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 text-xs zemoap-grid-gap">
          <div className="border border-slate-200/80 rounded-xl p-4 zemoap-card-hover bg-white zemoap-card-pad">
            <div className="text-slate-500 font-medium">Achats & Cargo</div>
            <div className="text-base font-bold font-mono-num text-slate-900 mt-1">
              {formatFCFA(summary.subOutflows.merchandiseAndCargo)}
            </div>
          </div>
          <div className="border border-slate-200/80 rounded-xl p-4 zemoap-card-hover bg-white zemoap-card-pad">
            <div className="text-slate-500 font-medium">Livraisons</div>
            <div className="text-base font-bold font-mono-num text-slate-900 mt-1">
              {formatFCFA(summary.subOutflows.deliveries)}
            </div>
          </div>
          <div className="border border-slate-200/80 rounded-xl p-4 zemoap-card-hover bg-white zemoap-card-pad">
            <div className="text-slate-500 font-medium">Publicité Ads</div>
            <div className="text-base font-bold font-mono-num text-slate-900 mt-1">
              {formatFCFA(summary.subOutflows.ads)}
            </div>
          </div>
          <div className="border border-slate-200/80 rounded-xl p-4 zemoap-card-hover bg-white zemoap-card-pad">
            <div className="text-slate-500 font-medium">Autres dépenses</div>
            <div className="text-base font-bold font-mono-num text-slate-900 mt-1">
              {formatFCFA(summary.subOutflows.otherExpenses)}
            </div>
          </div>
          <div className="border border-slate-200/80 rounded-xl p-4 bg-slate-50/70 zemoap-card-hover zemoap-card-pad">
            <div className="text-slate-500 font-medium">Pertes stock (u)</div>
            <div className="text-base font-bold font-mono-num text-rose-600 mt-1">
              {formatFCFA(summary.subOutflows.productLossesValue)}
            </div>
          </div>
        </div>
      </div>

      {/* Tableau mensuel de la période */}
      <div className="bg-white border border-slate-200/80 rounded-xl overflow-hidden zemoap-card-hover">
        <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">
            Tableau analytique mensuel ({reportBuckets.length} mois)
          </h2>
          <span className="text-[11px] font-light text-slate-500">
            Flux produits (entrées/ventes u) séparés des flux de trésorerie
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-left whitespace-nowrap">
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
            <tbody className="divide-y divide-slate-100">
              {reportBuckets.map((b) => (
                <tr key={b.monthKey} className="zemoap-row-hover">
                  <td className="py-3 px-3 font-semibold text-slate-900 whitespace-nowrap">
                    {b.label}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num text-slate-700 whitespace-nowrap">
                    +{b.entriesUnits} u / −{b.unitsSold} u
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num font-semibold text-emerald-700 whitespace-nowrap">
                    {formatFCFA(b.totalMoneyIn)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num text-slate-600 whitespace-nowrap">
                    {formatFCFA(b.subOutflows.merchandiseAndCargo)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num text-slate-600 whitespace-nowrap">
                    {formatFCFA(b.subOutflows.deliveries)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num text-slate-600 whitespace-nowrap">
                    {formatFCFA(b.subOutflows.ads)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num text-slate-600 whitespace-nowrap">
                    {formatFCFA(b.subOutflows.otherExpenses)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num font-semibold text-rose-700 whitespace-nowrap">
                    {formatFCFA(b.totalMoneyOut)}
                  </td>
                  <td
                    className={`py-3 px-3 text-right font-mono-num font-bold whitespace-nowrap ${
                      b.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {formatFCFA(b.netProfit)}
                  </td>
                  <td
                    className={`py-3 px-3 text-right font-mono-num font-semibold whitespace-nowrap ${
                      b.cashNetDelta >= 0 ? 'text-slate-900' : 'text-rose-600'
                    }`}
                  >
                    {b.cashNetDelta >= 0 ? '+' : ''}
                    {formatFCFA(b.cashNetDelta)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 border-t-2 border-slate-200 font-bold text-slate-900 whitespace-nowrap">
                <td className="py-3 px-3">TOTAL PÉRIODE</td>
                <td className="py-3 px-3 text-right font-mono-num">
                  +{reportTotals.entriesUnits} u / −{reportTotals.unitsSold} u
                </td>
                <td className="py-3 px-3 text-right font-mono-num text-emerald-700">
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
                <td className="py-3 px-3 text-right font-mono-num text-rose-700">
                  {formatFCFA(reportTotals.totalMoneyOut)}
                </td>
                <td
                  className={`py-3 px-3 text-right font-mono-num ${
                    reportTotals.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'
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
      <div className="bg-white border border-slate-200/80 rounded-xl overflow-hidden zemoap-card-hover">
        <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">
            Performance par produit sur la période ({productPeriodStats.length})
          </h2>
          <span className="text-[11px] font-light text-slate-500">
            Cliquez sur une ligne pour consulter la fiche produit complète
          </span>
        </div>
        {productPeriodStats.length === 0 ? (
          <div className="p-8 text-center text-xs font-light text-slate-500">
            Aucun produit dans le catalogue.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-left whitespace-nowrap">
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
              <tbody className="divide-y divide-slate-100">
                {productPeriodStats.map((ps) => (
                  <tr
                    key={ps.productId}
                    onClick={() => onInspectProduct?.(ps.productId)}
                    className={`zemoap-row-hover ${onInspectProduct ? 'cursor-pointer' : ''}`}
                  >
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900">{ps.name}</div>
                      <div className="text-[11px] font-light text-slate-500 font-mono-num">
                        {ps.reference}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-700 whitespace-nowrap">{ps.origin}</td>
                    <td className="py-3 px-3 text-right font-mono-num font-semibold text-slate-800">
                      {ps.availableStock} u
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num text-emerald-700">
                      +{ps.entriesQty} u
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num text-slate-900">
                      {ps.soldQty} u
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num font-semibold text-slate-900 whitespace-nowrap">
                      {formatFCFA(ps.netRevenue)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num text-slate-600 whitespace-nowrap">
                      {formatFCFA(ps.cogs)}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono-num font-bold whitespace-nowrap ${
                        ps.grossMargin >= 0 ? 'text-emerald-700' : 'text-rose-600'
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
