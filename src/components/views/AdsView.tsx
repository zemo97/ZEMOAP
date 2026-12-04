import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Edit2, List, Plus, Table2, Trash2, X } from 'lucide-react';
import { useZemoap } from '../../context/ZemoapContext';
import type { AdSpend } from '../../types/zemoap';
import {
  AD_PLATFORMS,
  formatDateFR,
  formatFCFA,
  getTodayISO,
  PAYMENT_METHODS,
} from '../../utils/calculations';
import { PeriodFilterBar } from '../PeriodFilterBar';

interface AdFormState {
  spendDate: string;
  platform: string;
  productId: string;
  campaignName: string;
  amount: string;
  paymentMethod: string;
  notes: string;
}

interface AdsViewProps {
  hidePeriodBar?: boolean;
  createSignal?: number;
}

export function AdsView({ hidePeriodBar = false, createSignal = 0 }: AdsViewProps = {}) {
  const { products, filteredAds, addAdSpend, updateAdSpend, deleteAdSpend } = useZemoap();

  const [platformFilter, setPlatformFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'list' | 'table'>('list');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const today = getTodayISO();
  const [form, setForm] = useState<AdFormState>({
    spendDate: today,
    platform: AD_PLATFORMS[0],
    productId: products[0]?.id || 'general',
    campaignName: '',
    amount: '10000',
    paymentMethod: PAYMENT_METHODS[0],
    notes: '',
  });

  const productNameMap = useMemo(() => {
    const map = new Map<string, string>();
    products.forEach((p) => map.set(p.id, p.name));
    return map;
  }, [products]);

  const filtered = useMemo(() => {
    return [...filteredAds]
      .filter((a) => (platformFilter === 'ALL' ? true : a.platform === platformFilter))
      .sort((a, b) => b.spendDate.localeCompare(a.spendDate));
  }, [filteredAds, platformFilter]);

  const totalSpent = useMemo(() => filtered.reduce((acc, a) => acc + a.amount, 0), [filtered]);

  const byPlatform = useMemo(() => {
    const map = new Map<string, number>();
    filteredAds.forEach((a) => map.set(a.platform, (map.get(a.platform) || 0) + a.amount));
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [filteredAds]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      spendDate: today,
      platform: AD_PLATFORMS[0],
      productId: products[0]?.id || 'general',
      campaignName: '',
      amount: '10000',
      paymentMethod: PAYMENT_METHODS[0],
      notes: '',
    });
    setModalOpen(true);
  };

  useEffect(() => {
    if (createSignal > 0) {
      openCreate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createSignal]);

  const openEdit = (ad: AdSpend) => {
    setEditingId(ad.id);
    setForm({
      spendDate: ad.spendDate,
      platform: ad.platform,
      productId: ad.productId,
      campaignName: ad.campaignName,
      amount: String(ad.amount),
      paymentMethod: ad.paymentMethod,
      notes: ad.notes,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        spendDate: form.spendDate,
        platform: form.platform,
        productId: form.productId || 'general',
        campaignName: form.campaignName.trim() || `Campagne ${form.platform}`,
        amount: Math.max(1, Number(form.amount) || 1),
        paymentMethod: form.paymentMethod,
        notes: form.notes.trim(),
      };
      if (editingId) {
        await updateAdSpend(editingId, payload);
      } else {
        await addAdSpend(payload);
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 zemoap-view-stack">
      {!hidePeriodBar && <PeriodFilterBar />}

      {/* Cartes par plateforme */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 zemoap-grid-gap">
        <div className="zemoap-glass rounded-3xl p-4 sm:p-5 zemoap-card-pad">
          <div className="text-xs text-[#434655]">Total Publicité Ads</div>
          <div className="text-xl font-bold font-mono-num text-[#1A1B23] mt-1.5">
            {formatFCFA(totalSpent)}
          </div>
          <div className="text-[11px] text-[#434655] mt-1">
            Déduit du Bénéfice Net Réel
          </div>
        </div>
        {byPlatform.slice(0, 3).map(([plat, amt]) => (
          <div key={plat} className="zemoap-glass rounded-3xl p-4 sm:p-5 zemoap-card-pad">
            <div className="text-xs text-[#434655]">{plat}</div>
            <div className="text-xl font-bold font-mono-num text-[#1A1B23] mt-1.5">
              {formatFCFA(amt)}
            </div>
            <div className="text-[11px] text-[#434655] mt-1">Sur la période</div>
          </div>
        ))}
      </div>

      {/* Barre d'actions */}
      <div className="zemoap-glass rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5 zemoap-card-pad">
        <select
          value={platformFilter}
          onChange={(e) => setPlatformFilter(e.target.value)}
          aria-label="Filtrer par plateforme publicitaire"
          className="w-full sm:w-auto px-3.5 py-2 text-xs bg-white/80 border border-slate-200/80 rounded-full text-[#1A1B23] cursor-pointer transition-colors hover:bg-[var(--brand-primary-tint)] hover:border-[var(--brand-primary-border)]"
        >
          <option value="ALL">Toutes les plateformes</option>
          {AD_PLATFORMS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <div className="flex flex-wrap items-center gap-2.5 justify-between sm:justify-end">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100/80 rounded-full">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded-full cursor-pointer transition-colors ${
                viewMode === 'list'
                  ? 'bg-white text-[#1A1B23] shadow-xs font-semibold'
                  : 'text-[#434655] font-medium'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Liste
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

          <button
            type="button"
            onClick={openCreate}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-semibold text-white cursor-pointer whitespace-nowrap zemoap-btn-primary"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            <Plus className="w-4 h-4" />
            Nouvelle dépense Ads
          </button>
        </div>
      </div>

      {/* Liste Liquid Glass ou Tableau Pub Ads */}
      {filtered.length === 0 ? (
        <div className="zemoap-glass rounded-3xl p-10 text-center text-xs text-[#434655]">
          Aucune dépense publicitaire enregistrée.
        </div>
      ) : viewMode === 'list' ? (
        <section
          aria-label="Historique des dépenses publicitaires"
          className="rounded-3xl zemoap-glass divide-y divide-slate-200/60 overflow-hidden"
        >
          {filtered.map((ad) => (
            <div
              key={ad.id}
              className="flex items-center justify-between gap-4 p-4 sm:p-5 hover:bg-white/55 transition-colors"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="w-10 h-10 rounded-full bg-[#FFDAD6] text-[#93000A] flex items-center justify-center shrink-0">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm sm:text-base font-semibold text-[#1A1B23] truncate">
                    {ad.platform} · {ad.campaignName}
                  </p>
                  <p className="text-xs text-[#434655] truncate">
                    {formatDateFR(ad.spendDate)} · {ad.paymentMethod} ·{' '}
                    {ad.productId === 'general'
                      ? 'Boutique générale'
                      : productNameMap.get(ad.productId) || 'Produit'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-sm sm:text-base font-semibold font-mono-num tabular-nums text-[#BA1A1A]">
                  −{formatFCFA(ad.amount)}
                </span>
                <button
                  type="button"
                  onClick={() => openEdit(ad)}
                  title="Modifier"
                  className="p-2 rounded-xl text-slate-500 hover:text-[#1A1B23] hover:bg-slate-100 cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteAdSpend(ad.id)}
                  title="Supprimer"
                  className="p-2 rounded-xl text-slate-500 hover:text-[#BA1A1A] hover:bg-[#FFDAD6]/60 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </section>
      ) : (
        <div className="zemoap-glass rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-left whitespace-nowrap">
                  <th className="py-2.5 px-3 font-semibold">Date</th>
                  <th className="py-2.5 px-3 font-semibold">Plateforme</th>
                  <th className="py-2.5 px-3 font-semibold">Campagne · Produit</th>
                  <th className="py-2.5 px-3 font-semibold">Moyen paiement</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Montant (FCFA)</th>
                  <th className="py-2.5 px-3 font-semibold">Remarques</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((ad) => (
                  <tr key={ad.id} className="zemoap-row-hover">
                    <td className="py-3 px-3 font-mono-num text-slate-700 whitespace-nowrap">
                      {formatDateFR(ad.spendDate)}
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-900 whitespace-nowrap">
                      {ad.platform}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900">{ad.campaignName}</div>
                      <div className="text-[11px] text-slate-500">
                        {ad.productId === 'general'
                          ? 'Campagne générale boutique'
                          : productNameMap.get(ad.productId) || 'Produit'}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                      {ad.paymentMethod}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num font-bold text-rose-600 whitespace-nowrap">
                      {formatFCFA(ad.amount)}
                    </td>
                    <td className="py-3 px-3 text-slate-500 max-w-xs truncate">
                      {ad.notes || '—'}
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(ad)}
                          title="Modifier"
                          className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 cursor-pointer zemoap-icon-btn"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteAdSpend(ad.id)}
                          title="Supprimer"
                          className="p-1.5 rounded-md text-slate-500 hover:text-rose-700 hover:bg-rose-100 cursor-pointer zemoap-icon-btn"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Dépense Pub */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-slate-900/40 backdrop-blur-sm zemoap-modal-backdrop">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg bg-white/95 backdrop-blur-xl border border-slate-200/70 rounded-3xl p-5 sm:p-7 space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl zemoap-modal-panel"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                {editingId ? 'Modifier la dépense publicitaire' : 'Nouvelle dépense Publicité Ads'}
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
                <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={form.spendDate}
                  onChange={(e) => setForm({ ...form, spendDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-lg cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Plateforme</label>
                <select
                  value={form.platform}
                  onChange={(e) => setForm({ ...form, platform: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white cursor-pointer"
                >
                  {AD_PLATFORMS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Produit concerné
              </label>
              <select
                value={form.productId}
                onChange={(e) => setForm({ ...form, productId: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white cursor-pointer"
              >
                <option value="general">Campagne générale boutique</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.reference})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nom de la campagne
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={form.campaignName}
                onChange={(e) => setForm({ ...form, campaignName: e.target.value })}
                placeholder="Ex : Promo Gilet Hydratation Cotonou"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Montant dépensé (FCFA)
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Moyen de paiement
                </label>
                <select
                  value={form.paymentMethod}
                  onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white cursor-pointer"
                >
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm} value={pm}>
                      {pm}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Remarques</label>
              <input
                type="text"
                maxLength={300}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-60 zemoap-btn-primary"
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
