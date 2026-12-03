import React, { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Edit2, Plus, Trash2, Wallet, X } from 'lucide-react';
import { useZemoap } from '../../context/ZemoapContext';
import type { CashCategory, CashDirection, CashFlow } from '../../types/zemoap';
import {
  CASH_CATEGORY_META,
  formatDateFR,
  formatFCFA,
  getTodayISO,
  PAYMENT_METHODS,
} from '../../utils/calculations';
import { PeriodFilterBar } from '../PeriodFilterBar';

interface CashFormState {
  flowDate: string;
  direction: CashDirection;
  category: CashCategory;
  label: string;
  amount: string;
  paymentMethod: string;
  productId: string;
  notes: string;
}

const OUT_CATEGORIES: CashCategory[] = [
  'achat_marchandise',
  'cargo_douane',
  'livraisons',
  'autres_depenses',
];

const IN_CATEGORIES: CashCategory[] = ['apport_caisse', 'remboursement', 'autre_entree'];

export function CashFlowsView() {
  const {
    products,
    filteredCash,
    summary,
    profile,
    addCashFlow,
    updateCashFlow,
    deleteCashFlow,
  } = useZemoap();

  const [directionFilter, setDirectionFilter] = useState<'ALL' | 'in' | 'out'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const today = getTodayISO();
  const [form, setForm] = useState<CashFormState>({
    flowDate: today,
    direction: 'out',
    category: 'achat_marchandise',
    label: '',
    amount: '',
    paymentMethod: PAYMENT_METHODS[0],
    productId: '',
    notes: '',
  });

  const productNameMap = useMemo(() => {
    const map = new Map<string, string>();
    products.forEach((p) => map.set(p.id, p.name));
    return map;
  }, [products]);

  const filtered = useMemo(() => {
    return [...filteredCash]
      .filter((c) => (directionFilter === 'ALL' ? true : c.direction === directionFilter))
      .filter((c) => (categoryFilter === 'ALL' ? true : c.category === categoryFilter))
      .sort((a, b) => b.flowDate.localeCompare(a.flowDate));
  }, [filteredCash, directionFilter, categoryFilter]);

  const openCreate = (direction: CashDirection) => {
    setEditingId(null);
    setForm({
      flowDate: today,
      direction,
      category: direction === 'out' ? 'achat_marchandise' : 'apport_caisse',
      label: '',
      amount: '',
      paymentMethod: PAYMENT_METHODS[0],
      productId: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (flow: CashFlow) => {
    setEditingId(flow.id);
    setForm({
      flowDate: flow.flowDate,
      direction: flow.direction,
      category: flow.category,
      label: flow.label,
      amount: String(flow.amount),
      paymentMethod: flow.paymentMethod,
      productId: flow.productId,
      notes: flow.notes,
    });
    setModalOpen(true);
  };

  const handleDirectionChange = (dir: CashDirection) => {
    setForm((prev) => ({
      ...prev,
      direction: dir,
      category: dir === 'out' ? 'achat_marchandise' : 'apport_caisse',
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        flowDate: form.flowDate,
        direction: form.direction,
        category: form.category,
        label:
          form.label.trim() ||
          CASH_CATEGORY_META[form.category]?.label ||
          'Mouvement de caisse',
        amount: Math.max(1, Number(form.amount) || 1),
        paymentMethod: form.paymentMethod,
        productId: form.productId || '',
        notes: form.notes.trim(),
      };
      if (editingId) {
        await updateCashFlow(editingId, payload);
      } else {
        await addCashFlow(payload);
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const categoriesForDirection = form.direction === 'out' ? OUT_CATEGORIES : IN_CATEGORIES;

  return (
    <div className="space-y-5">
      <PeriodFilterBar />

      {/* Cartes de distinction Flux d'Argent */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-xl p-4 zemoap-card-hover">
          <div className="text-xs font-medium text-slate-500">Point Total en Caisse</div>
          <div
            className={`text-xl font-bold font-mono-num mt-1 ${
              summary.cashBalance >= 0 ? 'text-slate-900' : 'text-rose-600'
            }`}
          >
            {formatFCFA(summary.cashBalance)}
          </div>
          <div className="text-[11px] font-light text-slate-500 mt-0.5">
            Fond initial {formatFCFA(profile?.initialCash ?? 0)} + Flux nets
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 zemoap-card-hover">
          <div className="text-xs font-medium text-slate-500">Total Entrées d’Argent</div>
          <div className="text-xl font-bold font-mono-num text-emerald-700 mt-1">
            {formatFCFA(summary.totalMoneyIn)}
          </div>
          <div className="text-[11px] font-light text-slate-500 mt-0.5">
            Ventes ({formatFCFA(summary.netRevenue)}) + Apports ({formatFCFA(summary.manualCashIn)})
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 zemoap-card-hover">
          <div className="text-xs font-medium text-slate-500">Sorties Achats & Cargo</div>
          <div className="text-xl font-bold font-mono-num text-slate-900 mt-1">
            {formatFCFA(summary.subOutflows.merchandiseAndCargo)}
          </div>
          <div className="text-[11px] font-light text-slate-500 mt-0.5">
            Argent sorti pour marchandises & transit
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 zemoap-card-hover">
          <div className="text-xs font-medium text-slate-500">Livraisons, Pub & Autres</div>
          <div className="text-xl font-bold font-mono-num text-rose-600 mt-1">
            {formatFCFA(
              summary.subOutflows.deliveries +
                summary.subOutflows.otherExpenses +
                summary.subOutflows.ads
            )}
          </div>
          <div className="text-[11px] font-light text-slate-500 mt-0.5">
            Livr. {formatFCFA(summary.subOutflows.deliveries)} · Autres{' '}
            {formatFCFA(summary.subOutflows.otherExpenses)}
          </div>
        </div>
      </div>

      {/* Note pédagogique Flux Produit vs Flux Argent */}
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 zemoap-card-hover">
        <div className="flex items-center gap-2.5">
          <Wallet className="w-4 h-4 text-slate-500 shrink-0" />
          <span>
            <strong className="font-semibold text-slate-800">Journal financier (Argent) :</strong>{' '}
            enregistrez ici toute sortie d’argent (achat marchandise, cargo, livraisons, autres
            dépenses) ou entrée d’argent en caisse indépendamment des mouvements physiques de stock.
          </span>
        </div>
      </div>

      {/* Filtres & Boutons d'action au clic */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 zemoap-card-hover">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { key: 'ALL', label: 'Tous' },
                { key: 'out', label: "Sorties d'argent" },
                { key: 'in', label: "Entrées d'argent" },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setDirectionFilter(t.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap zemoap-tab-btn ${
                  directionFilter === t.key
                    ? 'is-active bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filtrer par catégorie de caisse"
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 cursor-pointer transition-colors hover:bg-[var(--brand-primary-tint)] hover:border-[var(--brand-primary-border)]"
          >
            <option value="ALL">Toutes catégories</option>
            {(Object.keys(CASH_CATEGORY_META) as CashCategory[]).map((k) => (
              <option key={k} value={k}>
                {CASH_CATEGORY_META[k].label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openCreate('in')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-800 text-xs font-semibold cursor-pointer whitespace-nowrap zemoap-btn-secondary"
          >
            <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600" />
            Entrée d’argent
          </button>
          <button
            type="button"
            onClick={() => openCreate('out')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-white text-xs font-semibold cursor-pointer whitespace-nowrap zemoap-btn-primary"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            <Plus className="w-4 h-4" />
            Sortie d’argent (Dépense)
          </button>
        </div>
      </div>

      {/* Tableau des mouvements d'argent */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden zemoap-card-hover">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-xs text-slate-500">
              Aucun mouvement d’argent manuel enregistré. Les encaissements de ventes et la pub Ads
              s’ajoutent automatiquement à votre caisse.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-left whitespace-nowrap">
                  <th className="py-2.5 px-3 font-semibold">Date</th>
                  <th className="py-2.5 px-3 font-semibold">Flux</th>
                  <th className="py-2.5 px-3 font-semibold">Catégorie</th>
                  <th className="py-2.5 px-3 font-semibold">Libellé · Produit lié</th>
                  <th className="py-2.5 px-3 font-semibold">Moyen paiement</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Montant (FCFA)</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((cf) => {
                  const isIn = cf.direction === 'in';
                  const catMeta = CASH_CATEGORY_META[cf.category];
                  return (
                    <tr key={cf.id} className="zemoap-row-hover">
                      <td className="py-3 px-3 font-mono-num text-slate-700 whitespace-nowrap">
                        {formatDateFR(cf.flowDate)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium ${
                            isIn
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {isIn ? (
                            <ArrowDownLeft className="w-3 h-3" />
                          ) : (
                            <ArrowUpRight className="w-3 h-3" />
                          )}
                          {isIn ? 'Entrée argent' : 'Sortie argent'}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-800 whitespace-nowrap">
                        {catMeta?.label || cf.category}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">{cf.label}</div>
                        <div className="text-[11px] font-light text-slate-500">
                          {cf.productId ? `${productNameMap.get(cf.productId) || 'Produit'} · ` : ''}
                          {cf.notes || '—'}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                        {cf.paymentMethod}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-mono-num font-bold whitespace-nowrap ${
                          isIn ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {isIn ? '+' : '−'}
                        {formatFCFA(cf.amount)}
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(cf)}
                            title="Modifier"
                            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 cursor-pointer zemoap-icon-btn"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteCashFlow(cf.id)}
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
        )}
      </div>

      {/* Modal Mouvement d'Argent */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                {editingId
                  ? "Modifier le mouvement d'argent"
                  : form.direction === 'out'
                    ? "Enregistrer une sortie d'argent"
                    : "Enregistrer une entrée d'argent"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Direction au clic */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleDirectionChange('out')}
                className={`py-2 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                  form.direction === 'out'
                    ? 'border-rose-600 bg-rose-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                Sortie d’argent (Décaissement)
              </button>
              <button
                type="button"
                onClick={() => handleDirectionChange('in')}
                className={`py-2 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                  form.direction === 'in'
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                Entrée d’argent (Encaissement)
              </button>
            </div>

            {/* Catégorie au clic */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Motif / Catégorie
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {categoriesForDirection.map((cat) => {
                  const active = form.category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setForm({ ...form, category: cat })}
                      className={`px-3 py-2 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                        active
                          ? 'border-slate-900 bg-slate-900 text-white font-semibold'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-[var(--brand-primary-tint)] hover:border-[var(--brand-primary-border)] hover:text-slate-900 font-medium'
                      }`}
                    >
                      {CASH_CATEGORY_META[cat].label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={form.flowDate}
                  onChange={(e) => setForm({ ...form, flowDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-lg cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Montant (FCFA)
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  placeholder="Ex : 15000"
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Libellé</label>
              <input
                type="text"
                required
                maxLength={120}
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                placeholder="Ex : Paiement fournisseur Chine, Livreur Cotonou, Emballages..."
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Produit associé (optionnel)
                </label>
                <select
                  value={form.productId}
                  onChange={(e) => setForm({ ...form, productId: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white cursor-pointer"
                >
                  <option value="">Aucun produit spécifique</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
              <input
                type="text"
                maxLength={300}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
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
                {saving ? 'Enregistrement...' : editingId ? 'Mettre à jour' : 'Valider'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
