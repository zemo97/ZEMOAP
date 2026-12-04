import React from 'react';
import { ArrowDownLeft, ArrowUpRight, Package, Truck, X } from 'lucide-react';
import type { ComputedProduct } from '../types/zemoap';
import { formatDateFR, formatFCFA } from '../utils/calculations';

interface ProductDetailDrawerProps {
  product: ComputedProduct | null;
  onClose: () => void;
  onQuickSell: (productId: string) => void;
  onQuickEntry: (productId: string) => void;
}

export function ProductDetailDrawer({
  product,
  onClose,
  onQuickSell,
  onQuickEntry,
}: ProductDetailDrawerProps) {
  if (!product) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-[1px]">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside className="relative z-10 w-full max-w-xl bg-white h-full border-l border-slate-200/80 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 sm:px-6 border-b border-slate-100 flex items-start justify-between gap-4 zemoap-page-container">
          <div className="min-w-0">
            <div className="text-xs text-slate-500 font-mono-num">
              {product.reference} · {product.category} · {product.origin}
            </div>
            <h2 className="text-lg font-bold text-slate-900 mt-0.5 truncate">{product.name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fiche produit"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6 zemoap-page-container zemoap-view-stack">
          {/* Actions rapides */}
          <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onQuickSell(product.id)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer zemoap-btn-primary whitespace-nowrap"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              Enregistrer une vente
            </button>
            <button
              type="button"
              onClick={() => onQuickEntry(product.id)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200/80 cursor-pointer zemoap-btn-secondary whitespace-nowrap"
            >
              <ArrowDownLeft className="w-3.5 h-3.5" />
              Nouvelle entrée stock
            </button>
          </div>

          {/* Synthèse Stock & Marge */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="border border-slate-200 rounded-xl p-3 bg-white zemoap-card-hover">
              <div className="text-xs text-slate-500">Stock disponible</div>
              <div className="text-lg font-bold font-mono-num text-slate-900 mt-1">
                {product.availableStock} u
              </div>
              <div className="text-[11px] text-slate-500">
                {product.stockStatus} (seuil {product.alertThreshold})
              </div>
            </div>
            <div className="border border-slate-200 rounded-xl p-3 bg-white zemoap-card-hover">
              <div className="text-xs text-slate-500">Coût Moyen Rendu</div>
              <div className="text-lg font-bold font-mono-num text-slate-900 mt-1">
                {formatFCFA(product.weightedAvgLandedCost)}
              </div>
              <div className="text-[11px] text-slate-500">Achat + cargo/douane</div>
            </div>
            <div className="border border-slate-200 rounded-xl p-3 bg-white zemoap-card-hover">
              <div className="text-xs text-slate-500">Marge Std Unitaire</div>
              <div
                className={`text-lg font-bold font-mono-num mt-1 ${
                  product.standardUnitMargin >= 0 ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                {formatFCFA(product.standardUnitMargin)}
              </div>
              <div className="text-[11px] text-slate-500">
                Prix std {formatFCFA(product.standardSellingPrice)} ({product.standardMarginPct.toFixed(1)}%)
              </div>
            </div>
          </div>

          {product.pricingNote && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-700">
              <span className="font-semibold text-slate-900">Note tarifaire : </span>
              {product.pricingNote}
            </div>
          )}

          {/* Cumul des ventes depuis création */}
          <div className="border border-slate-200 rounded-xl p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Cumul des ventes depuis la création
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <div className="text-slate-500">Unités vendues</div>
                <div className="text-sm font-bold font-mono-num text-slate-900 mt-0.5">
                  {product.totalSoldQty} u
                </div>
              </div>
              <div>
                <div className="text-slate-500">CA Net cumulé</div>
                <div className="text-sm font-bold font-mono-num text-slate-900 mt-0.5">
                  {formatFCFA(product.totalNetRevenue)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Remises accordées</div>
                <div className="text-sm font-bold font-mono-num text-amber-700 mt-0.5">
                  {formatFCFA(product.totalDiscountsGiven)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Marge cumulée</div>
                <div
                  className={`text-sm font-bold font-mono-num mt-0.5 ${
                    product.totalGrossMargin >= 0 ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  {formatFCFA(product.totalGrossMargin)}
                </div>
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-4 text-[11px] text-slate-500 font-mono-num">
              <span>En transit : {product.inTransitQty} u</span>
              <span>Total entrées : {product.totalEntriesQty} u</span>
              <span>Total sorties : {product.totalExitsQty} u</span>
              <span>Livraisons offertes : {formatFCFA(product.totalFreeDeliveryCost)}</span>
            </div>
          </div>

          {/* Historique chronologique des mouvements */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Historique complet des mouvements ({product.movements.length})
            </h3>
            {product.movements.length === 0 ? (
              <div className="border border-dashed border-slate-200 rounded-xl p-6 text-center text-xs text-slate-500">
                Aucun mouvement enregistré pour ce produit.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {product.movements.map((mv) => {
                  const Icon =
                    mv.kind === 'transit' ? Truck : mv.kind === 'entry' ? Package : ArrowUpRight;
                  return (
                    <div
                      key={mv.id}
                      className="px-4 py-3 flex items-center justify-between gap-3 bg-white zemoap-row-hover"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="p-2 rounded-lg bg-slate-100 text-slate-600 shrink-0 mt-0.5">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {mv.title}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {formatDateFR(mv.date)} · {mv.subtitle}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0 font-mono-num">
                        <div
                          className={`text-xs font-bold ${
                            mv.kind === 'transit'
                              ? 'text-amber-700'
                              : mv.quantityDelta >= 0
                                ? 'text-emerald-700'
                                : 'text-slate-900'
                          }`}
                        >
                          {mv.quantityDelta > 0 ? `+${mv.quantityDelta}` : mv.quantityDelta} u
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {formatFCFA(mv.amountFCFA)} · {mv.statusLabel}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
