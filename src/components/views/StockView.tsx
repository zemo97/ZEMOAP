import React, { useEffect, useMemo, useState } from 'react';
import { Edit2, Eye, LayoutGrid, Plus, Search, Table2, Trash2, X } from 'lucide-react';
import { useZemoap } from '../../context/ZemoapContext';
import type { ComputedProduct, Origin } from '../../types/zemoap';
import { formatFCFA, ORIGINS, PRODUCT_CATEGORIES } from '../../utils/calculations';
import { PeriodFilterBar } from '../PeriodFilterBar';

interface StockViewProps {
  onInspectProduct: (productId: string) => void;
  hidePeriodBar?: boolean;
  hideCreateButton?: boolean;
  createSignal?: number;
}

interface ProductFormState {
  reference: string;
  name: string;
  category: string;
  origin: Origin;
  initialStock: string;
  initialUnitCost: string;
  alertThreshold: string;
  standardSellingPrice: string;
  pricingNote: string;
}

const EMPTY_FORM: ProductFormState = {
  reference: '',
  name: '',
  category: PRODUCT_CATEGORIES[0],
  origin: 'Chine',
  initialStock: '0',
  initialUnitCost: '0',
  alertThreshold: '5',
  standardSellingPrice: '0',
  pricingNote: '',
};

export function StockView({
  onInspectProduct,
  hidePeriodBar = false,
  hideCreateButton = false,
  createSignal = 0,
}: StockViewProps) {
  const { computedProducts, productPeriodStats, addProduct, updateProduct, deleteProduct } =
    useZemoap();

  const [search, setSearch] = useState('');
  const [originFilter, setOriginFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const periodStatMap = useMemo(() => {
    const map = new Map<string, (typeof productPeriodStats)[number]>();
    productPeriodStats.forEach((ps) => map.set(ps.productId, ps));
    return map;
  }, [productPeriodStats]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return computedProducts.filter((p) => {
      if (originFilter !== 'ALL' && p.origin !== originFilter) return false;
      if (statusFilter !== 'ALL' && p.stockStatus !== statusFilter) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.reference.toLowerCase().includes(q) &&
        !p.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [computedProducts, search, originFilter, statusFilter]);

  const totals = useMemo(() => {
    return filtered.reduce(
      (acc, p) => {
        const ps = periodStatMap.get(p.id);
        acc.units += Math.max(0, p.availableStock);
        acc.stockValue += p.stockValue;
        acc.periodMargin += ps?.grossMargin ?? 0;
        acc.periodSold += ps?.soldQty ?? 0;
        return acc;
      },
      { units: 0, stockValue: 0, periodMargin: 0, periodSold: 0 }
    );
  }, [filtered, periodStatMap]);

  const openCreate = () => {
    const nextIdx = computedProducts.length + 1;
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      reference: `ZMP-${String(nextIdx).padStart(3, '0')}`,
    });
    setModalOpen(true);
  };

  useEffect(() => {
    if (createSignal > 0) {
      openCreate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createSignal]);

  const openEdit = (p: ComputedProduct, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(p.id);
    setForm({
      reference: p.reference,
      name: p.name,
      category: p.category,
      origin: p.origin,
      initialStock: String(p.initialStock),
      initialUnitCost: String(p.initialUnitCost),
      alertThreshold: String(p.alertThreshold),
      standardSellingPrice: String(p.standardSellingPrice),
      pricingNote: p.pricingNote,
    });
    setModalOpen(true);
  };

  const handleDelete = async (p: ComputedProduct, e: React.MouseEvent) => {
    e.stopPropagation();
    await deleteProduct(p.id);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        reference: form.reference.trim(),
        name: form.name.trim(),
        category: form.category.trim() || PRODUCT_CATEGORIES[0],
        origin: form.origin,
        initialStock: Math.max(0, Number(form.initialStock) || 0),
        initialUnitCost: Math.max(0, Number(form.initialUnitCost) || 0),
        alertThreshold: Math.max(0, Number(form.alertThreshold) || 0),
        standardSellingPrice: Math.max(0, Number(form.standardSellingPrice) || 0),
        pricingNote: form.pricingNote.trim(),
      };
      if (editingId) {
        await updateProduct(editingId, payload);
      } else {
        await addProduct(payload);
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 zemoap-view-stack">
      {!hidePeriodBar && <PeriodFilterBar />}

      {/* En-tête filtres & ajout */}
      <div className="zemoap-glass rounded-3xl p-4 sm:p-5 flex flex-col md:flex-row md:flex-wrap md:items-center md:justify-between gap-3.5 zemoap-card-pad">
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 flex-1">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Référence, nom ou catégorie..."
              className="w-full pl-9 pr-3.5 py-2 text-xs bg-white/80 border border-slate-200/80 rounded-full focus:outline-none focus:bg-white focus:border-slate-400"
            />
          </div>

          <div className="grid grid-cols-2 sm:flex gap-2.5">
            <select
              value={originFilter}
              onChange={(e) => setOriginFilter(e.target.value)}
              aria-label="Filtrer par provenance"
              className="px-3.5 py-2 text-xs bg-white/80 border border-slate-200/80 rounded-full text-[#1A1B23] cursor-pointer transition-colors hover:bg-[var(--brand-primary-tint)] hover:border-[var(--brand-primary-border)]"
            >
              <option value="ALL">Toutes provenances</option>
              {ORIGINS.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filtrer par statut stock"
              className="px-3.5 py-2 text-xs bg-white/80 border border-slate-200/80 rounded-full text-[#1A1B23] cursor-pointer transition-colors hover:bg-[var(--brand-primary-tint)] hover:border-[var(--brand-primary-border)]"
            >
              <option value="ALL">Tous statuts</option>
              <option value="En stock">En stock</option>
              <option value="Stock faible">Stock faible</option>
              <option value="Rupture">Rupture</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 justify-between md:justify-end">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100/80 rounded-full">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded-full cursor-pointer transition-colors ${
                viewMode === 'cards'
                  ? 'bg-white text-[#1A1B23] shadow-xs font-semibold'
                  : 'text-[#434655] font-medium'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Cartes
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded-full cursor-pointer transition-colors ${
                viewMode === 'table'
                  ? 'bg-white text-[#1A1B23] shadow-xs font-semibold'
                  : 'text-[#434655] font-medium'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              Tableau
            </button>
          </div>

          {!hideCreateButton && (
            <button
              type="button"
              onClick={openCreate}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-semibold text-white cursor-pointer whitespace-nowrap zemoap-btn-primary"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              <Plus className="w-4 h-4" />
              Nouveau produit
            </button>
          )}
        </div>
      </div>

      {/* Résumé Stock & Marges */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 zemoap-grid-gap">
        <div className="zemoap-glass rounded-3xl p-4 sm:p-5 zemoap-card-pad">
          <div className="text-xs text-[#434655]">Articles & unités</div>
          <div className="text-lg font-bold font-mono-num text-[#1A1B23] mt-1">
            {filtered.length} articles · {totals.units} u
          </div>
        </div>
        <div className="zemoap-glass rounded-3xl p-4 sm:p-5 zemoap-card-pad">
          <div className="text-xs text-[#434655]">Valeur stock rendu</div>
          <div className="text-lg font-bold font-mono-num text-[#1A1B23] mt-1">
            {formatFCFA(totals.stockValue)}
          </div>
        </div>
        <div className="zemoap-glass rounded-3xl p-4 sm:p-5 zemoap-card-pad">
          <div className="text-xs text-[#434655]">
            Marge période ({totals.periodSold} u vendues)
          </div>
          <div
            className={`text-lg font-bold font-mono-num mt-1 ${
              totals.periodMargin >= 0 ? 'text-[#15803D]' : 'text-[#BA1A1A]'
            }`}
          >
            {formatFCFA(totals.periodMargin)}
          </div>
        </div>
      </div>

      {/* Catalogue : Grille Cartes (maquette) ou Tableau complet */}
      {filtered.length === 0 ? (
        <div className="zemoap-glass rounded-3xl p-10 text-center space-y-3">
          <p className="text-sm text-[#434655]">Aucun produit trouvé dans votre catalogue.</p>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-white cursor-pointer zemoap-btn-primary"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            <Plus className="w-4 h-4" />
            Créer un produit
          </button>
        </div>
      ) : viewMode === 'cards' ? (
        <section
          aria-label="Liste des produits en stock"
          className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch zemoap-grid-gap"
        >
          {filtered.map((p) => {
            const ps = periodStatMap.get(p.id);
            const periodMargin = ps?.grossMargin ?? 0;
            const badgeClasses =
              p.stockStatus === 'En stock'
                ? 'bg-[#DCFCE7] text-[#14532D]'
                : p.stockStatus === 'Stock faible'
                  ? 'bg-[#FEF3C7] text-[#78350F]'
                  : 'bg-[#FFDAD6] text-[#93000A]';
            const statusLabel = p.stockStatus === 'En stock' ? 'Disponible' : p.stockStatus;

            return (
              <article
                key={p.id}
                onClick={() => onInspectProduct(p.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onInspectProduct(p.id);
                  }
                }}
                className="h-full rounded-3xl zemoap-glass p-6 zemoap-card-pad flex flex-col justify-between gap-4 cursor-pointer transition-transform duration-150 hover:-translate-y-0.5"
              >
                <header className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-semibold text-[#1A1B23] truncate">
                      {p.reference} — {p.name}
                    </h2>
                    <p className="text-xs text-[#434655] mt-1">
                      {p.origin} · {p.category}
                      {p.inTransitQty > 0 ? ` · ${p.inTransitQty} en transit` : ''}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold shrink-0 ${badgeClasses}`}
                  >
                    {statusLabel}
                  </span>
                </header>

                <div className="flex items-end justify-between gap-3 pt-3 border-t border-slate-200/60">
                  <div className="min-w-0">
                    <p className="text-xs text-[#434655]">
                      {p.availableStock} unités restantes · Coût u.{' '}
                      {formatFCFA(p.weightedAvgLandedCost)}
                    </p>
                    <p className="text-lg font-bold font-mono-num tabular-nums text-[#1A1B23] mt-1">
                      {formatFCFA(p.stockValue)}
                    </p>
                    <p
                      className={`text-[11px] font-mono-num font-semibold mt-0.5 ${
                        periodMargin >= 0 ? 'text-[#15803D]' : 'text-[#BA1A1A]'
                      }`}
                    >
                      Marge std {formatFCFA(p.standardUnitMargin)}/u · Période{' '}
                      {formatFCFA(periodMargin)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onInspectProduct(p.id);
                      }}
                      title="Voir la fiche produit"
                      className="px-3 py-2 rounded-xl bg-slate-100/80 text-[#1A1B23] text-xs font-semibold hover:bg-slate-200/80 cursor-pointer"
                    >
                      Fiche
                    </button>
                    <button
                      type="button"
                      onClick={(e) => openEdit(p, e)}
                      title="Modifier"
                      className="p-2 rounded-xl text-slate-500 hover:text-[#1A1B23] hover:bg-slate-100 cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleDelete(p, e)}
                      title="Supprimer"
                      className="p-2 rounded-xl text-slate-500 hover:text-[#BA1A1A] hover:bg-[#FFDAD6]/60 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <div className="zemoap-glass rounded-3xl overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200/60 flex items-center justify-between text-xs text-[#434655]">
            <span>Cliquez sur une ligne pour consulter la fiche produit.</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-left whitespace-nowrap">
                  <th className="py-2.5 px-3 font-semibold">Réf · Désignation</th>
                  <th className="py-2.5 px-3 font-semibold">Provenance</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Init.</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Transit</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Entrées</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Sorties</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Dispo</th>
                  <th className="py-2.5 px-3 font-semibold">Statut</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Coût Moyen Rendu</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Prix Std</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Marge Std Unitaire</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Marge (Période)</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => {
                  const ps = periodStatMap.get(p.id);
                  const periodMargin = ps?.grossMargin ?? 0;
                  const periodSold = ps?.soldQty ?? 0;
                  const statusClasses =
                    p.stockStatus === 'En stock'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : p.stockStatus === 'Stock faible'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200';
                  return (
                    <tr
                      key={p.id}
                      onClick={() => onInspectProduct(p.id)}
                      className="zemoap-row-hover cursor-pointer group"
                    >
                      <td className="py-3 px-3 min-w-[190px]">
                        <div className="font-semibold text-slate-900">{p.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {p.reference} · {p.category}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap">{p.origin}</td>
                      <td className="py-3 px-3 text-right font-mono-num text-slate-600">
                        {p.initialStock}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-amber-700">
                        {p.inTransitQty}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-slate-700">
                        {p.totalEntriesQty}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-slate-700">
                        {p.totalExitsQty}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num font-bold text-slate-900">
                        {p.availableStock}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md border text-[11px] font-medium ${statusClasses}`}
                        >
                          {p.stockStatus}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-slate-800 whitespace-nowrap">
                        {formatFCFA(p.weightedAvgLandedCost)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-slate-800 whitespace-nowrap">
                        {formatFCFA(p.standardSellingPrice)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num whitespace-nowrap">
                        <div
                          className={`font-semibold ${
                            p.standardUnitMargin >= 0 ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {formatFCFA(p.standardUnitMargin)}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {p.standardMarginPct.toFixed(1)}%
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num whitespace-nowrap">
                        <div
                          className={`font-bold ${
                            periodMargin >= 0 ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {formatFCFA(periodMargin)}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {periodSold} u vendues
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onInspectProduct(p.id);
                            }}
                            title="Voir la fiche produit"
                            className="p-1.5 rounded-md text-slate-500 hover:text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)] cursor-pointer zemoap-icon-btn"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => openEdit(p, e)}
                            title="Modifier"
                            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 cursor-pointer zemoap-icon-btn"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleDelete(p, e)}
                            title="Supprimer"
                            className="p-1.5 rounded-md text-slate-500 hover:text-rose-700 hover:bg-rose-100 cursor-pointer zemoap-icon-btn"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Création / Édition Produit */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-slate-900/40 backdrop-blur-sm zemoap-modal-backdrop">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg bg-white/95 backdrop-blur-xl border border-slate-200/70 rounded-3xl p-5 sm:p-7 space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl zemoap-modal-panel"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                {editingId ? 'Modifier le produit' : 'Nouveau produit au catalogue'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Référence</label>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={form.reference}
                  onChange={(e) => setForm({ ...form, reference: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Provenance</label>
                <select
                  value={form.origin}
                  onChange={(e) => setForm({ ...form, origin: e.target.value as Origin })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white cursor-pointer"
                >
                  {ORIGINS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Désignation du produit
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ex : Gilet d'hydratation de sport"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Catégorie</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white cursor-pointer"
                >
                  {PRODUCT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Prix de vente standard (FCFA)
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={form.standardSellingPrice}
                  onChange={(e) => setForm({ ...form, standardSellingPrice: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Stock initial</label>
                <input
                  type="number"
                  min={0}
                  value={form.initialStock}
                  onChange={(e) => setForm({ ...form, initialStock: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Coût unit. initial
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.initialUnitCost}
                  onChange={(e) => setForm({ ...form, initialUnitCost: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Seuil alerte</label>
                <input
                  type="number"
                  min={0}
                  value={form.alertThreshold}
                  onChange={(e) => setForm({ ...form, alertThreshold: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Note tarifaire (remises, gros, etc.)
              </label>
              <input
                type="text"
                maxLength={240}
                value={form.pricingNote}
                onChange={(e) => setForm({ ...form, pricingNote: e.target.value })}
                placeholder="Ex : Prix dégressif à partir de 3 unités"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer disabled:opacity-60 zemoap-btn-primary"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                {saving ? 'Enregistrement...' : editingId ? 'Mettre à jour' : 'Ajouter au stock'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
