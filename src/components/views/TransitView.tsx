import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRightCircle, CheckCircle2, Edit2, LayoutGrid, Plus, Table2, Trash2, X } from 'lucide-react';
import { useZemoap } from '../../context/ZemoapContext';
import type { ComputedTransitOrder, Origin } from '../../types/zemoap';
import { addDaysISO, formatDateFR, formatFCFA, getTodayISO, ORIGINS } from '../../utils/calculations';
import { PeriodFilterBar } from '../PeriodFilterBar';

interface TransitViewProps {
  hidePeriodBar?: boolean;
  hideCreateButton?: boolean;
  createSignal?: number;
}

interface TransitFormState {
  orderDate: string;
  expectedArrivalDate: string;
  lotNumber: string;
  origin: Origin;
  productId: string;
  quantity: string;
  unitPurchasePrice: string;
  cargoCustomsFee: string;
  notes: string;
}

export function TransitView({
  hidePeriodBar = false,
  hideCreateButton = false,
  createSignal = 0,
}: TransitViewProps = {}) {
  const {
    products,
    filteredTransit,
    summary,
    addTransitOrder,
    updateTransitOrder,
    deleteTransitOrder,
    transferTransitToEntry,
  } = useZemoap();

  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'TRANSFÉRÉ'>('ACTIVE');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [transferringId, setTransferringId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const today = getTodayISO();
  const [form, setForm] = useState<TransitFormState>({
    orderDate: today,
    expectedArrivalDate: addDaysISO(today, 14),
    lotNumber: '',
    origin: 'Chine',
    productId: products[0]?.id || '',
    quantity: '10',
    unitPurchasePrice: '0',
    cargoCustomsFee: '0',
    notes: '',
  });

  const sortedTransit = useMemo(() => {
    return [...filteredTransit]
      .filter((t) => {
        if (statusFilter === 'ACTIVE') return t.status !== 'TRANSFÉRÉ';
        if (statusFilter === 'TRANSFÉRÉ') return t.status === 'TRANSFÉRÉ';
        return true;
      })
      .sort((a, b) => a.expectedArrivalDate.localeCompare(b.expectedArrivalDate));
  }, [filteredTransit, statusFilter]);

  const arrivedCount = filteredTransit.filter((t) => t.status === 'ARRIVÉ').length;

  const openCreate = () => {
    const firstProd = products[0];
    setEditingId(null);
    setForm({
      orderDate: today,
      expectedArrivalDate: addDaysISO(today, 14),
      lotNumber: `CMD-${today.replace(/-/g, '').slice(2)}-${filteredTransit.length + 1}`,
      origin: firstProd?.origin || 'Chine',
      productId: firstProd?.id || '',
      quantity: '10',
      unitPurchasePrice: '0',
      cargoCustomsFee: '0',
      notes: '',
    });
    setModalOpen(true);
  };

  useEffect(() => {
    if (createSignal > 0 && products.length > 0) {
      openCreate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createSignal]);

  const openEdit = (t: ComputedTransitOrder) => {
    setEditingId(t.id);
    setForm({
      orderDate: t.orderDate,
      expectedArrivalDate: t.expectedArrivalDate,
      lotNumber: t.lotNumber,
      origin: t.origin,
      productId: t.productId,
      quantity: String(t.quantity),
      unitPurchasePrice: String(t.unitPurchasePrice),
      cargoCustomsFee: String(t.cargoCustomsFee),
      notes: t.notes,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.productId) return;
    setSaving(true);
    try {
      const payload = {
        orderDate: form.orderDate,
        expectedArrivalDate: form.expectedArrivalDate,
        lotNumber: form.lotNumber.trim(),
        origin: form.origin,
        productId: form.productId,
        quantity: Math.max(1, Number(form.quantity) || 1),
        unitPurchasePrice: Math.max(0, Number(form.unitPurchasePrice) || 0),
        cargoCustomsFee: Math.max(0, Number(form.cargoCustomsFee) || 0),
        notes: form.notes.trim(),
      };
      if (editingId) {
        await updateTransitOrder(editingId, payload);
      } else {
        await addTransitOrder(payload);
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleTransfer = async (orderId: string) => {
    if (transferringId) return;
    setTransferringId(orderId);
    try {
      await transferTransitToEntry(orderId);
    } finally {
      setTransferringId(null);
    }
  };

  const previewTotal =
    (Number(form.quantity) || 0) * (Number(form.unitPurchasePrice) || 0) +
    (Number(form.cargoCustomsFee) || 0);
  const previewUnit =
    (Number(form.quantity) || 0) > 0 ? previewTotal / (Number(form.quantity) || 1) : 0;

  return (
    <div className="space-y-6 zemoap-view-stack">
      {!hidePeriodBar && <PeriodFilterBar />}

      {/* KPIs Transit */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 zemoap-grid-gap">
        <div className="zemoap-glass rounded-3xl p-4 sm:p-5 zemoap-card-pad">
          <div className="text-xs text-[#434655]">Valeur totale en transit</div>
          <div className="text-xl font-bold font-mono-num text-[#1A1B23] mt-1">
            {formatFCFA(summary.inTransitValue)}
          </div>
          <div className="text-[11px] text-[#434655] mt-0.5">Achats + frais cargo prévus</div>
        </div>
        <div className="zemoap-glass rounded-3xl p-4 sm:p-5 zemoap-card-pad">
          <div className="text-xs text-[#434655]">Unités en acheminement</div>
          <div className="text-xl font-bold font-mono-num text-[#1A1B23] mt-1">
            {summary.inTransitUnits} u
          </div>
          <div className="text-[11px] text-[#434655] mt-0.5">En attente de réception</div>
        </div>
        <div className="zemoap-glass rounded-3xl p-4 sm:p-5 zemoap-card-pad">
          <div className="text-xs text-[#434655]">Arrivages prêts</div>
          <div
            className={`text-xl font-bold font-mono-num mt-1 ${
              arrivedCount > 0 ? 'text-[#B45309]' : 'text-[#1A1B23]'
            }`}
          >
            {arrivedCount} lot(s)
          </div>
          <div className="text-[11px] text-[#434655] mt-0.5">Prêts pour transfert stock</div>
        </div>
      </div>

      {/* Barre d'actions */}
      <div className="zemoap-glass rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3.5 zemoap-card-pad">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100/80 rounded-full">
          {(
            [
              { key: 'ACTIVE', label: 'En cours & Arrivées' },
              { key: 'TRANSFÉRÉ', label: 'Transférées' },
              { key: 'ALL', label: 'Toutes' },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setStatusFilter(t.key)}
              style={
                statusFilter === t.key
                  ? { backgroundColor: 'var(--brand-primary)', color: '#ffffff' }
                  : undefined
              }
              className={`px-3.5 py-1.5 text-xs rounded-full cursor-pointer whitespace-nowrap zemoap-tab-btn ${
                statusFilter === t.key
                  ? 'is-active shadow-xs font-semibold'
                  : 'text-[#434655] font-medium'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 justify-between sm:justify-end">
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
              disabled={products.length === 0}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-semibold text-white cursor-pointer disabled:opacity-50 whitespace-nowrap zemoap-btn-primary"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              <Plus className="w-4 h-4" />
              Nouvelle commande transit
            </button>
          )}
        </div>
      </div>

      {products.length === 0 && (
        <div className="bg-[#FEF3C7] border border-amber-200 rounded-3xl p-4 sm:p-5 text-xs text-[#78350F] zemoap-card-pad">
          Créez d’abord un produit dans <strong>Produits & Stock</strong>.
        </div>
      )}

      {/* Liste Cartes (maquette) ou Tableau complet */}
      {sortedTransit.length === 0 ? (
        <div className="zemoap-glass rounded-3xl p-10 text-center text-xs text-[#434655]">
          Aucune commande dans cette vue.
        </div>
      ) : viewMode === 'cards' ? (
        <section
          aria-label="Liste des lots en transit"
          className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch zemoap-grid-gap"
        >
          {sortedTransit.map((t) => {
            const badgeClasses =
              t.status === 'ARRIVÉ'
                ? 'bg-[#DCFCE7] text-[#14532D]'
                : t.status === 'TRANSFÉRÉ'
                  ? 'bg-slate-200/80 text-slate-700'
                  : 'bg-[#FEF3C7] text-[#78350F]';
            const badgeLabel =
              t.status === 'ARRIVÉ'
                ? 'Arrivé'
                : t.status === 'TRANSFÉRÉ'
                  ? 'Transféré'
                  : `En transit · J-${t.daysRemaining}`;

            return (
              <article
                key={t.id}
                className="h-full rounded-3xl zemoap-glass p-6 zemoap-card-pad flex flex-col justify-between gap-4"
              >
                <header className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-semibold text-[#1A1B23] truncate">
                      {t.lotNumber} — {t.productName}
                    </h2>
                    <p className="text-xs text-[#434655] mt-1">
                      {t.origin} → Stock · Cmd {formatDateFR(t.orderDate)}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold shrink-0 ${badgeClasses}`}
                  >
                    {badgeLabel}
                  </span>
                </header>

                <div className="flex items-end justify-between gap-3 pt-3 border-t border-slate-200/60">
                  <div className="min-w-0">
                    <p className="text-xs text-[#434655]">
                      {t.quantity} unités · Arrivée {formatDateFR(t.expectedArrivalDate)}
                    </p>
                    <p className="text-lg font-bold font-mono-num tabular-nums text-[#1A1B23] mt-1">
                      {formatFCFA(t.totalLandedCost)}
                    </p>
                    <p className="text-[11px] font-mono-num text-[#434655]">
                      {formatFCFA(t.unitLandedCost)} / u rendu
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {t.transferredEntryId ? (
                      <span className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#DCFCE7] text-[#14532D] text-xs font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        En stock
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={transferringId === t.id}
                        onClick={() => handleTransfer(t.id)}
                        className="px-3 py-2 rounded-xl bg-slate-100 text-xs font-semibold hover:bg-slate-200/80 cursor-pointer disabled:opacity-60"
                        style={{ color: 'var(--brand-primary)' }}
                      >
                        {transferringId === t.id ? 'Transfert...' : 'Réceptionner'}
                      </button>
                    )}

                    {!t.transferredEntryId && (
                      <button
                        type="button"
                        onClick={() => openEdit(t)}
                        title="Modifier"
                        className="p-2 rounded-xl text-slate-500 hover:text-[#1A1B23] hover:bg-slate-100 cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteTransitOrder(t.id)}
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
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-left whitespace-nowrap">
                  <th className="py-2.5 px-3 font-semibold">Lot · Produit</th>
                  <th className="py-2.5 px-3 font-semibold">Provenance</th>
                  <th className="py-2.5 px-3 font-semibold">Commande → Arrivée</th>
                  <th className="py-2.5 px-3 font-semibold">Statut / Délai</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Qté</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Coût Total Rendu</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Transfert Stock</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedTransit.map((t) => {
                  const statusStyle =
                    t.status === 'ARRIVÉ'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : t.status === 'TRANSFÉRÉ'
                        ? 'bg-slate-100 text-slate-600 border-slate-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200';
                  return (
                    <tr key={t.id} className="zemoap-row-hover">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">{t.productName}</div>
                        <div className="text-[11px] text-slate-500 font-mono-num">
                          {t.lotNumber} · {t.productRef}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap">{t.origin}</td>
                      <td className="py-3 px-3 font-mono-num text-slate-700 whitespace-nowrap">
                        {formatDateFR(t.orderDate)} → {formatDateFR(t.expectedArrivalDate)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md border text-[11px] font-semibold ${statusStyle}`}
                        >
                          {t.status}
                        </span>
                        {t.status === 'EN TRANSIT' && (
                          <span className="ml-2 text-[11px] font-mono-num text-slate-500">
                            J-{t.daysRemaining}
                          </span>
                        )}
                        {t.status === 'ARRIVÉ' && (
                          <span className="ml-2 text-[11px] text-emerald-700 font-medium">
                            Prêt
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num font-semibold text-slate-900">
                        {t.quantity} u
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num whitespace-nowrap">
                        <div className="font-semibold text-slate-900">
                          {formatFCFA(t.totalLandedCost)}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {formatFCFA(t.unitLandedCost)}/u
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        {t.transferredEntryId ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Transféré
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={transferringId === t.id}
                            onClick={() => handleTransfer(t.id)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-white cursor-pointer disabled:opacity-60 zemoap-btn-primary"
                            style={{ backgroundColor: 'var(--brand-primary)' }}
                          >
                            <ArrowRightCircle className="w-3.5 h-3.5" />
                            {transferringId === t.id
                              ? 'Transfert...'
                              : 'Transférer vers Entrées'}
                          </button>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {!t.transferredEntryId && (
                            <button
                              type="button"
                              onClick={() => openEdit(t)}
                              title="Modifier"
                              className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 cursor-pointer zemoap-icon-btn"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteTransitOrder(t.id)}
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

      {/* Modal Commande en Transit */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-slate-900/40 backdrop-blur-sm zemoap-modal-backdrop">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg bg-white/95 backdrop-blur-xl border border-slate-200/70 rounded-3xl p-5 sm:p-7 space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl zemoap-modal-panel"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                {editingId ? 'Modifier la commande en transit' : 'Enregistrer une commande en cours'}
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
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Date de commande
                </label>
                <input
                  type="date"
                  required
                  value={form.orderDate}
                  onChange={(e) => setForm({ ...form, orderDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-lg cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Date d’arrivée prévue
                </label>
                <input
                  type="date"
                  required
                  value={form.expectedArrivalDate}
                  onChange={(e) => setForm({ ...form, expectedArrivalDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-lg cursor-pointer"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  N° lot / commande
                </label>
                <input
                  type="text"
                  required
                  maxLength={50}
                  value={form.lotNumber}
                  onChange={(e) => setForm({ ...form, lotNumber: e.target.value })}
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
              <label className="block text-xs font-medium text-slate-700 mb-1">Produit</label>
              <select
                required
                value={form.productId}
                onChange={(e) => {
                  const prod = products.find((p) => p.id === e.target.value);
                  setForm({
                    ...form,
                    productId: e.target.value,
                    origin: prod?.origin || form.origin,
                  });
                }}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white cursor-pointer"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.reference})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Quantité</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Prix achat unit. (F)
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={form.unitPurchasePrice}
                  onChange={(e) => setForm({ ...form, unitPurchasePrice: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Cargo / Douane (F)
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={form.cargoCustomsFee}
                  onChange={(e) => setForm({ ...form, cargoCustomsFee: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between text-xs font-mono-num">
              <span className="text-slate-600">
                Total rendu : <strong className="text-slate-900">{formatFCFA(previewTotal)}</strong>
              </span>
              <span className="text-slate-600">
                Soit <strong className="text-slate-900">{formatFCFA(previewUnit)} / unité</strong>
              </span>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
              <input
                type="text"
                maxLength={300}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Transitaire, contact fournisseur..."
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer disabled:opacity-60 zemoap-btn-primary"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                {saving ? 'Enregistrement...' : editingId ? 'Mettre à jour' : 'Enregistrer'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
