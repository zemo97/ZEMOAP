import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Edit2,
  List,
  Plus,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import { useZemoap } from '../../context/ZemoapContext';
import type { ComputedEntry, ComputedExit, ExitType, Origin } from '../../types/zemoap';
import {
  EXIT_TYPE_META,
  formatDateFR,
  formatFCFA,
  getTodayISO,
  ORIGINS,
  PAYMENT_METHODS,
  SALES_CHANNELS,
} from '../../utils/calculations';
import { PeriodFilterBar } from '../PeriodFilterBar';

interface ProductMovementsViewProps {
  preselectedAction?: { kind: 'entry' | 'exit'; productId?: string } | null;
  onConsumePreselect?: () => void;
  hidePeriodBar?: boolean;
  createExitSignal?: number;
}

type MovementTab = 'ALL' | 'ENTRY' | 'EXIT';

interface EntryFormState {
  receiptDate: string;
  lotNumber: string;
  origin: Origin;
  productId: string;
  quantity: string;
  unitPurchasePrice: string;
  cargoCustomsFee: string;
  notes: string;
  alsoRecordCashOut: boolean;
  paymentMethod: string;
}

interface ExitFormState {
  saleDate: string;
  exitType: ExitType;
  channel: string;
  customerName: string;
  productId: string;
  quantity: string;
  standardUnitPrice: string;
  unitDiscount: string;
  freeDeliveryCost: string;
  notes: string;
}

export function ProductMovementsView({
  preselectedAction,
  onConsumePreselect,
  hidePeriodBar = false,
  createExitSignal = 0,
}: ProductMovementsViewProps) {
  const {
    products,
    computedProducts,
    filteredEntries,
    filteredExits,
    computedEntries,
    addEntry,
    updateEntry,
    deleteEntry,
    addExit,
    updateExit,
    deleteExit,
  } = useZemoap();

  const [tab, setTab] = useState<MovementTab>('ALL');
  const [viewMode, setViewMode] = useState<'list' | 'table'>('list');
  const [productFilter, setProductFilter] = useState<string>('ALL');
  const [originFilter, setOriginFilter] = useState<string>('ALL');
  const [exitTypeFilter, setExitTypeFilter] = useState<string>('ALL');
  const [channelFilter, setChannelFilter] = useState<string>('ALL');

  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [exitModalOpen, setExitModalOpen] = useState(false);
  const [editingExitId, setEditingExitId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const today = getTodayISO();
  const [entryForm, setEntryForm] = useState<EntryFormState>({
    receiptDate: today,
    lotNumber: '',
    origin: 'Chine',
    productId: products[0]?.id || '',
    quantity: '10',
    unitPurchasePrice: '0',
    cargoCustomsFee: '0',
    notes: '',
    alsoRecordCashOut: false,
    paymentMethod: PAYMENT_METHODS[0],
  });

  const [exitForm, setExitForm] = useState<ExitFormState>({
    saleDate: today,
    exitType: 'vente_standard',
    channel: SALES_CHANNELS[0],
    customerName: '',
    productId: products[0]?.id || '',
    quantity: '1',
    standardUnitPrice: String(products[0]?.standardSellingPrice || 0),
    unitDiscount: '0',
    freeDeliveryCost: '0',
    notes: '',
  });

  useEffect(() => {
    if (!preselectedAction) return;
    if (products.length === 0) {
      onConsumePreselect?.();
      return;
    }
    const prod =
      (preselectedAction.productId
        ? products.find((p) => p.id === preselectedAction.productId)
        : undefined) || products[0];

    if (preselectedAction.kind === 'entry') {
      setEditingEntryId(null);
      setEntryForm({
        receiptDate: today,
        lotNumber: `LOT-${today.replace(/-/g, '').slice(2)}-${computedEntries.length + 1}`,
        origin: prod.origin,
        productId: prod.id,
        quantity: '10',
        unitPurchasePrice: '0',
        cargoCustomsFee: '0',
        notes: '',
        alsoRecordCashOut: false,
        paymentMethod: PAYMENT_METHODS[0],
      });
      setEntryModalOpen(true);
    } else {
      setEditingExitId(null);
      setExitForm({
        saleDate: today,
        exitType: 'vente_standard',
        channel: SALES_CHANNELS[0],
        customerName: '',
        productId: prod.id,
        quantity: '1',
        standardUnitPrice: String(prod.standardSellingPrice),
        unitDiscount: '0',
        freeDeliveryCost: '0',
        notes: '',
      });
      setExitModalOpen(true);
    }
    onConsumePreselect?.();
  }, [preselectedAction, products, today, computedEntries.length, onConsumePreselect]);

  useEffect(() => {
    if (createExitSignal > 0 && products.length > 0) {
      openCreateExit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createExitSignal]);

  const visibleEntries = useMemo(() => {
    return [...filteredEntries]
      .filter((e) => (productFilter === 'ALL' ? true : e.productId === productFilter))
      .filter((e) => (originFilter === 'ALL' ? true : e.origin === originFilter))
      .sort((a, b) => b.receiptDate.localeCompare(a.receiptDate));
  }, [filteredEntries, productFilter, originFilter]);

  const visibleExits = useMemo(() => {
    return [...filteredExits]
      .filter((x) => (productFilter === 'ALL' ? true : x.productId === productFilter))
      .filter((x) => (exitTypeFilter === 'ALL' ? true : x.exitType === exitTypeFilter))
      .filter((x) => (channelFilter === 'ALL' ? true : x.channel === channelFilter))
      .sort((a, b) => b.saleDate.localeCompare(a.saleDate));
  }, [filteredExits, productFilter, exitTypeFilter, channelFilter]);

  const unifiedRows = useMemo(() => {
    const list: Array<
      | { kind: 'entry'; date: string; id: string; data: ComputedEntry }
      | { kind: 'exit'; date: string; id: string; data: ComputedExit }
    > = [
      ...visibleEntries.map((e) => ({
        kind: 'entry' as const,
        date: e.receiptDate,
        id: `en-${e.id}`,
        data: e,
      })),
      ...visibleExits.map((x) => ({
        kind: 'exit' as const,
        date: x.saleDate,
        id: `ex-${x.id}`,
        data: x,
      })),
    ];
    return list.sort((a, b) => b.date.localeCompare(a.date));
  }, [visibleEntries, visibleExits]);

  const stats = useMemo(() => {
    const entriesQty = visibleEntries.reduce((acc, e) => acc + e.quantity, 0);
    const entriesLanded = visibleEntries.reduce((acc, e) => acc + e.totalLandedCost, 0);
    const exitsTotalQty = visibleExits.reduce((acc, x) => acc + x.quantity, 0);
    const soldQty = visibleExits.filter((x) => x.isSale).reduce((acc, x) => acc + x.quantity, 0);
    const netRevenue = visibleExits.filter((x) => x.isSale).reduce((acc, x) => acc + x.netRevenue, 0);
    const grossMargin = visibleExits.filter((x) => x.isSale).reduce((acc, x) => acc + x.grossMargin, 0);
    const discounts = visibleExits.filter((x) => x.isSale).reduce((acc, x) => acc + x.totalDiscount, 0);
    const lossQty = visibleExits.filter((x) => !x.isSale).reduce((acc, x) => acc + x.quantity, 0);
    return {
      entriesQty,
      entriesLanded,
      exitsTotalQty,
      soldQty,
      netRevenue,
      grossMargin,
      discounts,
      lossQty,
      netUnitDelta: entriesQty - exitsTotalQty,
    };
  }, [visibleEntries, visibleExits]);

  const openCreateEntry = () => {
    const prod =
      (productFilter !== 'ALL' ? products.find((p) => p.id === productFilter) : undefined) ||
      products[0];
    setEditingEntryId(null);
    setEntryForm({
      receiptDate: today,
      lotNumber: `LOT-${today.replace(/-/g, '').slice(2)}-${computedEntries.length + 1}`,
      origin: prod?.origin || 'Chine',
      productId: prod?.id || '',
      quantity: '10',
      unitPurchasePrice: '0',
      cargoCustomsFee: '0',
      notes: '',
      alsoRecordCashOut: false,
      paymentMethod: PAYMENT_METHODS[0],
    });
    setEntryModalOpen(true);
  };

  const openEditEntry = (entry: ComputedEntry) => {
    setEditingEntryId(entry.id);
    setEntryForm({
      receiptDate: entry.receiptDate,
      lotNumber: entry.lotNumber,
      origin: entry.origin,
      productId: entry.productId,
      quantity: String(entry.quantity),
      unitPurchasePrice: String(entry.unitPurchasePrice),
      cargoCustomsFee: String(entry.cargoCustomsFee),
      notes: entry.notes,
      alsoRecordCashOut: false,
      paymentMethod: PAYMENT_METHODS[0],
    });
    setEntryModalOpen(true);
  };

  const openCreateExit = () => {
    const prod =
      (productFilter !== 'ALL' ? products.find((p) => p.id === productFilter) : undefined) ||
      products[0];
    setEditingExitId(null);
    setExitForm({
      saleDate: today,
      exitType: 'vente_standard',
      channel: SALES_CHANNELS[0],
      customerName: '',
      productId: prod?.id || '',
      quantity: '1',
      standardUnitPrice: String(prod?.standardSellingPrice || 0),
      unitDiscount: '0',
      freeDeliveryCost: '0',
      notes: '',
    });
    setExitModalOpen(true);
  };

  const openEditExit = (ex: ComputedExit) => {
    setEditingExitId(ex.id);
    setExitForm({
      saleDate: ex.saleDate,
      exitType: ex.exitType,
      channel: ex.channel,
      customerName: ex.customerName,
      productId: ex.productId,
      quantity: String(ex.quantity),
      standardUnitPrice: String(ex.standardUnitPrice),
      unitDiscount: String(ex.unitDiscount),
      freeDeliveryCost: String(ex.freeDeliveryCost),
      notes: ex.notes,
    });
    setExitModalOpen(true);
  };

  const handleSubmitEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryForm.productId) return;
    setSaving(true);
    try {
      const payload = {
        receiptDate: entryForm.receiptDate,
        lotNumber: entryForm.lotNumber.trim(),
        origin: entryForm.origin,
        productId: entryForm.productId,
        quantity: Math.max(1, Number(entryForm.quantity) || 1),
        unitPurchasePrice: Math.max(0, Number(entryForm.unitPurchasePrice) || 0),
        cargoCustomsFee: Math.max(0, Number(entryForm.cargoCustomsFee) || 0),
        notes: entryForm.notes.trim(),
      };
      if (editingEntryId) {
        await updateEntry(editingEntryId, payload);
      } else {
        await addEntry(payload, entryForm.alsoRecordCashOut, entryForm.paymentMethod);
      }
      setEntryModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitExit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exitForm.productId) return;
    setSaving(true);
    try {
      const payload = {
        saleDate: exitForm.saleDate,
        exitType: exitForm.exitType,
        channel: exitForm.channel,
        customerName: exitForm.customerName.trim(),
        productId: exitForm.productId,
        quantity: Math.max(1, Number(exitForm.quantity) || 1),
        standardUnitPrice: Math.max(0, Number(exitForm.standardUnitPrice) || 0),
        unitDiscount: Math.max(0, Number(exitForm.unitDiscount) || 0),
        freeDeliveryCost: Math.max(0, Number(exitForm.freeDeliveryCost) || 0),
        notes: exitForm.notes.trim(),
      };
      if (editingExitId) {
        await updateExit(editingExitId, payload);
      } else {
        await addExit(payload);
      }
      setExitModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  // Aperçus modales
  const entryPurchasePreview =
    (Number(entryForm.quantity) || 0) * (Number(entryForm.unitPurchasePrice) || 0);
  const entryLandedPreview = entryPurchasePreview + (Number(entryForm.cargoCustomsFee) || 0);
  const entryUnitPreview =
    (Number(entryForm.quantity) || 0) > 0
      ? entryLandedPreview / (Number(entryForm.quantity) || 1)
      : 0;

  const selectedExitProduct = computedProducts.find((p) => p.id === exitForm.productId);
  const isSaleType = EXIT_TYPE_META[exitForm.exitType]?.isSale ?? true;
  const exitQtyNum = Math.max(1, Number(exitForm.quantity) || 1);
  const exitStdPriceNum = Math.max(0, Number(exitForm.standardUnitPrice) || 0);
  const exitDiscountNum = isSaleType ? Math.max(0, Number(exitForm.unitDiscount) || 0) : 0;
  const exitFreeDelivNum = Math.max(0, Number(exitForm.freeDeliveryCost) || 0);
  const realUnitPrice = isSaleType ? Math.max(0, exitStdPriceNum - exitDiscountNum) : 0;
  const previewNetCA = isSaleType ? realUnitPrice * exitQtyNum : 0;
  const previewCOGS = exitQtyNum * (selectedExitProduct?.weightedAvgLandedCost ?? 0);
  const previewMargin = isSaleType ? previewNetCA - previewCOGS - exitFreeDelivNum : -previewCOGS;

  return (
    <div className="space-y-6 zemoap-view-stack">
      {/* Période personnalisable */}
      {!hidePeriodBar && <PeriodFilterBar />}

      {/* Statistiques de la période */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 zemoap-grid-gap">
        <div className="zemoap-glass rounded-3xl p-4 sm:p-5 zemoap-card-pad">
          <div className="text-xs font-medium text-[#434655]">Entrées produits</div>
          <div className="text-xl font-bold font-mono-num text-[#15803D] mt-1">
            +{stats.entriesQty} u
          </div>
          <div className="text-[11px] text-[#434655] mt-0.5 font-mono-num">
            Valorisation {formatFCFA(stats.entriesLanded)}
          </div>
        </div>

        <div className="zemoap-glass rounded-3xl p-4 sm:p-5 zemoap-card-pad">
          <div className="text-xs font-medium text-[#434655]">Sorties / Ventes</div>
          <div className="text-xl font-bold font-mono-num text-[#1A1B23] mt-1">
            −{stats.exitsTotalQty} u
          </div>
          <div className="text-[11px] text-[#434655] mt-0.5 font-mono-num">
            {stats.soldQty} vendues · {stats.lossQty} perte(s)/don(s)
          </div>
        </div>

        <div className="zemoap-glass rounded-3xl p-4 sm:p-5 zemoap-card-pad">
          <div className="text-xs font-medium text-[#434655]">CA Net & Remises</div>
          <div className="text-xl font-bold font-mono-num text-[#1A1B23] mt-1">
            {formatFCFA(stats.netRevenue)}
          </div>
          <div className="text-[11px] text-[#B45309] mt-0.5 font-mono-num">
            Remises : {formatFCFA(stats.discounts)}
          </div>
        </div>

        <div className="zemoap-glass rounded-3xl p-4 sm:p-5 zemoap-card-pad">
          <div className="text-xs font-medium text-[#434655]">Marge Brute</div>
          <div
            className={`text-xl font-bold font-mono-num mt-1 ${
              stats.grossMargin >= 0 ? 'text-[#15803D]' : 'text-[#BA1A1A]'
            }`}
          >
            {formatFCFA(stats.grossMargin)}
          </div>
          <div className="text-[11px] text-[#434655] mt-0.5 font-mono-num">
            Variation nette : {stats.netUnitDelta >= 0 ? '+' : ''}
            {stats.netUnitDelta} u
          </div>
        </div>
      </div>

      {/* Barre d'onglets, filtres & actions */}
      <div className="zemoap-glass rounded-3xl p-4 sm:p-5 flex flex-col lg:flex-row lg:flex-wrap lg:items-center lg:justify-between gap-3.5 zemoap-card-pad">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100/80 rounded-full">
            {(
              [
                { key: 'ALL', label: `Tout (${unifiedRows.length})` },
                { key: 'ENTRY', label: `Entrées (${visibleEntries.length})` },
                { key: 'EXIT', label: `Sorties (${visibleExits.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                style={
                  tab === t.key
                    ? { backgroundColor: 'var(--brand-primary)', color: '#ffffff' }
                    : undefined
                }
                className={`px-3.5 py-1.5 text-xs rounded-full cursor-pointer whitespace-nowrap zemoap-tab-btn ${
                  tab === t.key
                    ? 'is-active shadow-xs font-semibold'
                    : 'text-[#434655] font-medium'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <select
            value={productFilter}
            onChange={(e) => setProductFilter(e.target.value)}
            aria-label="Filtrer par produit"
            className="px-3.5 py-2 text-xs bg-white/80 border border-slate-200/80 rounded-full text-[#1A1B23] cursor-pointer transition-colors hover:bg-[var(--brand-primary-tint)] hover:border-[var(--brand-primary-border)]"
          >
            <option value="ALL">Tous produits</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          {tab !== 'EXIT' && (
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
          )}

          {tab !== 'ENTRY' && (
            <>
              <select
                value={exitTypeFilter}
                onChange={(e) => setExitTypeFilter(e.target.value)}
                aria-label="Filtrer par type de sortie"
                className="px-3.5 py-2 text-xs bg-white/80 border border-slate-200/80 rounded-full text-[#1A1B23] cursor-pointer transition-colors hover:bg-[var(--brand-primary-tint)] hover:border-[var(--brand-primary-border)]"
              >
                <option value="ALL">Tous types de sortie</option>
                {(Object.keys(EXIT_TYPE_META) as ExitType[]).map((k) => (
                  <option key={k} value={k}>
                    {EXIT_TYPE_META[k].label}
                  </option>
                ))}
              </select>

              <select
                value={channelFilter}
                onChange={(e) => setChannelFilter(e.target.value)}
                aria-label="Filtrer par canal"
                className="px-3.5 py-2 text-xs bg-white/80 border border-slate-200/80 rounded-full text-[#1A1B23] cursor-pointer transition-colors hover:bg-[var(--brand-primary-tint)] hover:border-[var(--brand-primary-border)]"
              >
                <option value="ALL">Tous canaux</option>
                {SALES_CHANNELS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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
            onClick={openCreateEntry}
            disabled={products.length === 0}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-2xl border border-slate-200/80 bg-white/85 text-[#1A1B23] text-xs font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap zemoap-btn-secondary"
          >
            <ArrowDownLeft className="w-3.5 h-3.5 text-[#15803D]" />
            Entrée produit
          </button>
          <button
            type="button"
            onClick={openCreateExit}
            disabled={products.length === 0}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-semibold text-white cursor-pointer disabled:opacity-50 whitespace-nowrap zemoap-btn-primary"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            <Plus className="w-4 h-4" />
            Nouvelle sortie
          </button>
        </div>
      </div>

      {/* Vue Liste Liquid Glass (maquette Flux & Caisse) */}
      {viewMode === 'list' && (
        <section
          aria-label="Historique des mouvements de produits"
          className="rounded-3xl zemoap-glass divide-y divide-slate-200/60 overflow-hidden"
        >
          {((tab === 'ALL' && unifiedRows.length === 0) ||
            (tab === 'ENTRY' && visibleEntries.length === 0) ||
            (tab === 'EXIT' && visibleExits.length === 0)) ? (
            <div className="p-10 text-center text-xs text-[#434655]">
              Aucun mouvement de produit sur cette période.
            </div>
          ) : (
            (tab === 'ALL'
              ? unifiedRows
              : tab === 'ENTRY'
                ? visibleEntries.map((e) => ({
                    kind: 'entry' as const,
                    date: e.receiptDate,
                    id: `en-${e.id}`,
                    data: e,
                  }))
                : visibleExits.map((x) => ({
                    kind: 'exit' as const,
                    date: x.saleDate,
                    id: `ex-${x.id}`,
                    data: x,
                  }))
            ).map((row) => {
              if (row.kind === 'entry') {
                const en = row.data;
                return (
                  <div
                    key={row.id}
                    className="flex items-center justify-between gap-4 p-4 sm:p-5 hover:bg-white/55 transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="w-10 h-10 rounded-full bg-[#DCFCE7] text-[#14532D] flex items-center justify-center shrink-0">
                        <ArrowDownLeft className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm sm:text-base font-semibold text-[#1A1B23] truncate">
                          Entrée · {en.productName}
                        </p>
                        <p className="text-xs text-[#434655] truncate">
                          {formatDateFR(en.receiptDate)} · +{en.quantity} u · Lot {en.lotNumber} ({en.origin})
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <p className="text-sm sm:text-base font-semibold font-mono-num tabular-nums text-[#1A1B23]">
                          {formatFCFA(en.totalLandedCost)}
                        </p>
                        <p className="text-[11px] font-mono-num text-[#434655]">
                          {formatFCFA(en.unitLandedCost)}/u
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openEditEntry(en)}
                        title="Modifier l'entrée"
                        className="p-2 rounded-xl text-slate-500 hover:text-[#1A1B23] hover:bg-slate-100 cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteEntry(en.id)}
                        title="Supprimer l'entrée"
                        className="p-2 rounded-xl text-slate-500 hover:text-[#BA1A1A] hover:bg-[#FFDAD6]/60 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              }

              const ex = row.data;
              const meta = EXIT_TYPE_META[ex.exitType];
              return (
                <div
                  key={row.id}
                  className="flex items-center justify-between gap-4 p-4 sm:p-5 hover:bg-white/55 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                        ex.isSale
                          ? 'bg-[#DCFCE7] text-[#14532D]'
                          : 'bg-[#FFDAD6] text-[#93000A]'
                      }`}
                    >
                      {ex.isSale ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm sm:text-base font-semibold text-[#1A1B23] truncate">
                        {ex.isSale ? 'Vente' : meta?.shortLabel || 'Sortie'} · {ex.productName}
                      </p>
                      <p className="text-xs text-[#434655] truncate">
                        {formatDateFR(ex.saleDate)} · −{ex.quantity} u · {ex.channel}
                        {ex.customerName ? ` (${ex.customerName})` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right">
                      <p
                        className={`text-sm sm:text-base font-semibold font-mono-num tabular-nums ${
                          ex.isSale ? 'text-[#15803D]' : 'text-[#BA1A1A]'
                        }`}
                      >
                        {ex.isSale ? `+${formatFCFA(ex.netRevenue)}` : `−${formatFCFA(ex.lossCost)}`}
                      </p>
                      {ex.isSale && (
                        <p className="text-[11px] font-mono-num text-[#434655]">
                          Marge {formatFCFA(ex.grossMargin)}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => openEditExit(ex)}
                      title="Modifier la sortie"
                      className="p-2 rounded-xl text-slate-500 hover:text-[#1A1B23] hover:bg-slate-100 cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteExit(ex.id)}
                      title="Supprimer la sortie"
                      className="p-2 rounded-xl text-slate-500 hover:text-[#BA1A1A] hover:bg-[#FFDAD6]/60 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </section>
      )}

      {/* Tableau unifié (Tout) */}
      {viewMode === 'table' && tab === 'ALL' && (
        <div className="zemoap-glass rounded-3xl overflow-hidden">
          {unifiedRows.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#434655]">
              Aucun mouvement de produit sur cette période.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-left whitespace-nowrap">
                    <th className="py-2.5 px-3 font-semibold">Date</th>
                    <th className="py-2.5 px-3 font-semibold">Mouvement</th>
                    <th className="py-2.5 px-3 font-semibold">Produit · Détail</th>
                    <th className="py-2.5 px-3 font-semibold">Origine / Canal</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Quantité</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Montant (Coût / CA)</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Marge / Coût u.</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {unifiedRows.map((row) => {
                    if (row.kind === 'entry') {
                      const en = row.data;
                      return (
                        <tr key={row.id} className="zemoap-row-hover">
                          <td className="py-3 px-3 font-mono-num text-slate-700 whitespace-nowrap">
                            {formatDateFR(en.receiptDate)}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                              <ArrowDownLeft className="w-3.5 h-3.5" />
                              Entrée stock
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-semibold text-slate-900">{en.productName}</div>
                            <div className="text-[11px] font-light text-slate-500 font-mono-num">
                              Lot {en.lotNumber}
                              {en.sourceTransitOrderId ? ' · Issu du transit' : ''}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                            {en.origin}
                          </td>
                          <td className="py-3 px-3 text-right font-mono-num font-bold text-emerald-700 whitespace-nowrap">
                            +{en.quantity} u
                          </td>
                          <td className="py-3 px-3 text-right font-mono-num font-semibold text-slate-900 whitespace-nowrap">
                            {formatFCFA(en.totalLandedCost)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono-num text-slate-600 whitespace-nowrap">
                            Rendu {formatFCFA(en.unitLandedCost)}/u
                          </td>
                          <td className="py-3 px-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditEntry(en)}
                                title="Modifier l'entrée"
                                className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 cursor-pointer zemoap-icon-btn"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteEntry(en.id)}
                                title="Supprimer l'entrée"
                                className="p-1.5 rounded-md text-slate-500 hover:text-rose-700 hover:bg-rose-100 cursor-pointer zemoap-icon-btn"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    }

                    const ex = row.data;
                    const meta = EXIT_TYPE_META[ex.exitType];
                    return (
                      <tr key={row.id} className="zemoap-row-hover">
                        <td className="py-3 px-3 font-mono-num text-slate-700 whitespace-nowrap">
                          {formatDateFR(ex.saleDate)}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 font-semibold ${
                              ex.isSale ? 'text-slate-900' : 'text-rose-600'
                            }`}
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" />
                            {meta?.shortLabel || 'Sortie'}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900">{ex.productName}</div>
                          <div className="text-[11px] font-light text-slate-500">
                            {ex.customerName || 'Client non précisé'}
                            {ex.totalDiscount > 0 ? ` · Remise ${formatFCFA(ex.totalDiscount)}` : ''}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                          {ex.channel}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num font-bold text-slate-900 whitespace-nowrap">
                          −{ex.quantity} u
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num font-semibold text-slate-900 whitespace-nowrap">
                          {ex.isSale ? formatFCFA(ex.netRevenue) : '—'}
                        </td>
                        <td
                          className={`py-3 px-3 text-right font-mono-num font-bold whitespace-nowrap ${
                            !ex.isSale
                              ? 'text-rose-600'
                              : ex.grossMargin >= 0
                                ? 'text-emerald-700'
                                : 'text-rose-600'
                          }`}
                        >
                          {ex.isSale ? formatFCFA(ex.grossMargin) : `−${formatFCFA(ex.lossCost)}`}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditExit(ex)}
                              title="Modifier la sortie"
                              className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 cursor-pointer zemoap-icon-btn"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteExit(ex.id)}
                              title="Supprimer la sortie"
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
      )}

      {/* Vue détaillée Entrées */}
      {viewMode === 'table' && tab === 'ENTRY' && (
        <div className="zemoap-glass rounded-3xl overflow-hidden">
          {visibleEntries.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#434655]">
              Aucune entrée de produit sur cette période.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-left whitespace-nowrap">
                    <th className="py-2.5 px-3 font-semibold">Date réception</th>
                    <th className="py-2.5 px-3 font-semibold">Lot · Produit</th>
                    <th className="py-2.5 px-3 font-semibold">Provenance</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Qté reçue</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Achat u.</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Cargo / Douane</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Coût Total Lot Rendu</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Coût Unitaire Rendu</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleEntries.map((en) => (
                    <tr key={en.id} className="zemoap-row-hover">
                      <td className="py-3 px-3 font-mono-num text-slate-700 whitespace-nowrap">
                        {formatDateFR(en.receiptDate)}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">{en.productName}</div>
                        <div className="text-[11px] font-light text-slate-500 font-mono-num">
                          {en.lotNumber}
                          {en.sourceTransitOrderId ? ' · Issu du transit' : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap">{en.origin}</td>
                      <td className="py-3 px-3 text-right font-mono-num font-bold text-emerald-700">
                        +{en.quantity} u
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-slate-700 whitespace-nowrap">
                        {formatFCFA(en.unitPurchasePrice)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-slate-700 whitespace-nowrap">
                        {formatFCFA(en.cargoCustomsFee)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num font-bold text-slate-900 whitespace-nowrap">
                        {formatFCFA(en.totalLandedCost)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num font-semibold text-emerald-700 whitespace-nowrap">
                        {formatFCFA(en.unitLandedCost)}
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditEntry(en)}
                            title="Modifier"
                            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 cursor-pointer zemoap-icon-btn"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteEntry(en.id)}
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
          )}
        </div>
      )}

      {/* Vue détaillée Sorties */}
      {viewMode === 'table' && tab === 'EXIT' && (
        <div className="zemoap-glass rounded-3xl overflow-hidden">
          {visibleExits.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#434655]">
              Aucune sortie de produit sur cette période.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-left whitespace-nowrap">
                    <th className="py-2.5 px-3 font-semibold">Date</th>
                    <th className="py-2.5 px-3 font-semibold">Produit · Client</th>
                    <th className="py-2.5 px-3 font-semibold">Type · Canal</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Qté</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Prix réel u.</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Remise tot.</th>
                    <th className="py-2.5 px-3 font-semibold text-right">CA Net</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Coût Achat</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Marge Brute</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleExits.map((ex) => {
                    const meta = EXIT_TYPE_META[ex.exitType];
                    return (
                      <tr key={ex.id} className="zemoap-row-hover">
                        <td className="py-3 px-3 font-mono-num text-slate-700 whitespace-nowrap">
                          {formatDateFR(ex.saleDate)}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900">{ex.productName}</div>
                          <div className="text-[11px] font-light text-slate-500">
                            {ex.customerName || 'Client non précisé'}
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="font-medium text-slate-800">{meta?.shortLabel}</div>
                          <div className="text-[11px] font-light text-slate-400">{ex.channel}</div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num font-semibold text-slate-900">
                          −{ex.quantity} u
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num text-slate-700 whitespace-nowrap">
                          {ex.isSale ? formatFCFA(ex.realUnitPrice) : '0 F'}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num text-amber-700 whitespace-nowrap">
                          {ex.totalDiscount > 0 ? formatFCFA(ex.totalDiscount) : '—'}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num font-bold text-slate-900 whitespace-nowrap">
                          {ex.isSale ? formatFCFA(ex.netRevenue) : '—'}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num text-slate-600 whitespace-nowrap">
                          {formatFCFA(ex.cogs)}
                        </td>
                        <td
                          className={`py-3 px-3 text-right font-mono-num font-bold whitespace-nowrap ${
                            !ex.isSale
                              ? 'text-rose-600'
                              : ex.grossMargin >= 0
                                ? 'text-emerald-700'
                                : 'text-rose-600'
                          }`}
                        >
                          {ex.isSale ? formatFCFA(ex.grossMargin) : `−${formatFCFA(ex.lossCost)}`}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditExit(ex)}
                              title="Modifier"
                              className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 cursor-pointer zemoap-icon-btn"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteExit(ex.id)}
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
      )}

      {/* Modal Entrée de produit */}
      {entryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-slate-900/40 backdrop-blur-sm zemoap-modal-backdrop">
          <form
            onSubmit={handleSubmitEntry}
            className="w-full max-w-lg bg-white/95 backdrop-blur-xl border border-slate-200/70 rounded-3xl p-5 sm:p-7 space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl zemoap-modal-panel"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                {editingEntryId
                  ? 'Modifier l’entrée de produit'
                  : 'Enregistrer une entrée de produit'}
              </h2>
              <button
                type="button"
                onClick={() => setEntryModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Date de réception
                </label>
                <input
                  type="date"
                  required
                  value={entryForm.receiptDate}
                  onChange={(e) => setEntryForm({ ...entryForm, receiptDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-lg cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">N° de lot</label>
                <input
                  type="text"
                  required
                  maxLength={50}
                  value={entryForm.lotNumber}
                  onChange={(e) => setEntryForm({ ...entryForm, lotNumber: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Produit</label>
                <select
                  required
                  value={entryForm.productId}
                  onChange={(e) => {
                    const prod = products.find((p) => p.id === e.target.value);
                    setEntryForm({
                      ...entryForm,
                      productId: e.target.value,
                      origin: prod?.origin || entryForm.origin,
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
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Provenance</label>
                <select
                  value={entryForm.origin}
                  onChange={(e) =>
                    setEntryForm({ ...entryForm, origin: e.target.value as Origin })
                  }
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

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Qté reçue</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={entryForm.quantity}
                  onChange={(e) => setEntryForm({ ...entryForm, quantity: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Prix achat u. (F)
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={entryForm.unitPurchasePrice}
                  onChange={(e) =>
                    setEntryForm({ ...entryForm, unitPurchasePrice: e.target.value })
                  }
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
                  value={entryForm.cargoCustomsFee}
                  onChange={(e) => setEntryForm({ ...entryForm, cargoCustomsFee: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num">
              <span className="text-slate-600">
                Coût Total Lot Rendu :{' '}
                <strong className="font-bold text-slate-900">
                  {formatFCFA(entryLandedPreview)}
                </strong>
              </span>
              <span className="text-slate-600">
                Coût Unitaire Rendu :{' '}
                <strong className="font-bold text-emerald-700">
                  {formatFCFA(entryUnitPreview)}
                </strong>
              </span>
            </div>

            {!editingEntryId && (
              <div className="border border-slate-200 rounded-xl p-3 space-y-2.5 bg-slate-50/60">
                <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={entryForm.alsoRecordCashOut}
                    onChange={(e) =>
                      setEntryForm({ ...entryForm, alsoRecordCashOut: e.target.checked })
                    }
                    className="mt-0.5 rounded border-slate-300"
                  />
                  <span>
                    <strong className="font-semibold text-slate-900">
                      Créer aussi la sortie d’argent en caisse ({formatFCFA(entryLandedPreview)})
                    </strong>
                    <span className="block text-[11px] font-light text-slate-500">
                      Laissez décoché si vous avez déjà enregistré le paiement fournisseur dans
                      Entrées & Sorties d’argent.
                    </span>
                  </span>
                </label>

                {entryForm.alsoRecordCashOut && (
                  <select
                    value={entryForm.paymentMethod}
                    onChange={(e) =>
                      setEntryForm({ ...entryForm, paymentMethod: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white cursor-pointer"
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>
                        {pm}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
              <input
                type="text"
                maxLength={300}
                value={entryForm.notes}
                onChange={(e) => setEntryForm({ ...entryForm, notes: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEntryModalOpen(false)}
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
                {saving
                  ? 'Enregistrement...'
                  : editingEntryId
                    ? 'Mettre à jour'
                    : 'Valider l’entrée'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Sortie / Vente de produit */}
      {exitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-slate-900/40 backdrop-blur-sm zemoap-modal-backdrop">
          <form
            onSubmit={handleSubmitExit}
            className="w-full max-w-xl bg-white/95 backdrop-blur-xl border border-slate-200/70 rounded-3xl p-5 sm:p-7 space-y-5 max-h-[92vh] overflow-y-auto shadow-2xl zemoap-modal-panel"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                {editingExitId ? 'Modifier la sortie de produit' : 'Enregistrer une sortie / vente'}
              </h2>
              <button
                type="button"
                onClick={() => setExitModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Type de sortie (clic rapide)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {(Object.keys(EXIT_TYPE_META) as ExitType[]).map((key) => {
                  const active = exitForm.exitType === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setExitForm({ ...exitForm, exitType: key })}
                      className={`px-2.5 py-2 rounded-lg border text-xs font-medium text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-[var(--brand-primary-tint)] hover:border-[var(--brand-primary-border)] hover:text-slate-900'
                      }`}
                    >
                      {EXIT_TYPE_META[key].label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={exitForm.saleDate}
                  onChange={(e) => setExitForm({ ...exitForm, saleDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-lg cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Canal</label>
                <select
                  value={exitForm.channel}
                  onChange={(e) => setExitForm({ ...exitForm, channel: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white cursor-pointer"
                >
                  {SALES_CHANNELS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Client / Revendeur
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={exitForm.customerName}
                  onChange={(e) => setExitForm({ ...exitForm, customerName: e.target.value })}
                  placeholder="Optionnel"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Produit</label>
              <select
                required
                value={exitForm.productId}
                onChange={(e) => {
                  const prod = products.find((p) => p.id === e.target.value);
                  setExitForm({
                    ...exitForm,
                    productId: e.target.value,
                    standardUnitPrice: String(prod?.standardSellingPrice ?? 0),
                  });
                }}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white cursor-pointer"
              >
                {computedProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — Dispo: {p.availableStock} u — Std: {formatFCFA(p.standardSellingPrice)}
                  </option>
                ))}
              </select>
              {selectedExitProduct?.pricingNote && (
                <p className="text-[11px] font-light text-slate-500 mt-1">
                  {selectedExitProduct.pricingNote}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Quantité</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={exitForm.quantity}
                  onChange={(e) => setExitForm({ ...exitForm, quantity: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Prix standard (F)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={!isSaleType}
                  value={exitForm.standardUnitPrice}
                  onChange={(e) =>
                    setExitForm({ ...exitForm, standardUnitPrice: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-lg disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Remise unit. (F)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={!isSaleType}
                  value={exitForm.unitDiscount}
                  onChange={(e) => setExitForm({ ...exitForm, unitDiscount: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-lg disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Livraison offerte (F)
                </label>
                <input
                  type="number"
                  min={0}
                  value={exitForm.freeDeliveryCost}
                  onChange={(e) =>
                    setExitForm({ ...exitForm, freeDeliveryCost: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs font-mono-num border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono-num">
              <div>
                <div className="text-[11px] text-slate-500">Prix réel u.</div>
                <div className="font-bold text-slate-900">{formatFCFA(realUnitPrice)}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">CA net encaissé</div>
                <div className="font-bold text-slate-900">{formatFCFA(previewNetCA)}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Coût marchandise</div>
                <div className="font-bold text-slate-700">{formatFCFA(previewCOGS)}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">
                  {isSaleType ? 'Marge brute' : 'Coût perte'}
                </div>
                <div
                  className={`font-bold ${
                    previewMargin >= 0 ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  {formatFCFA(previewMargin)}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
              <input
                type="text"
                maxLength={300}
                value={exitForm.notes}
                onChange={(e) => setExitForm({ ...exitForm, notes: e.target.value })}
                placeholder="Détail livraison, accord tarifaire..."
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setExitModalOpen(false)}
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
                {saving
                  ? 'Enregistrement...'
                  : editingExitId
                    ? 'Mettre à jour'
                    : 'Valider la sortie'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
