import type {
  AdSpend,
  CashCategory,
  CashFlow,
  ComputedEntry,
  ComputedExit,
  ComputedProduct,
  ComputedTransitOrder,
  DashboardSummary,
  ExitType,
  MonthlyBucket,
  PeriodFilter,
  Product,
  ProductMovement,
  ProductPeriodStat,
  StockEntry,
  StockExit,
  TransitOrder,
} from '../types/zemoap';

export const ORIGINS = ['Chine', 'Nigeria', 'Local Bénin'] as const;

export const EXIT_TYPE_META: Record<
  ExitType,
  {
    label: string;
    shortLabel: string;
    isSale: boolean;
    badgeTone: 'emerald' | 'amber' | 'sky' | 'rose' | 'slate';
  }
> = {
  vente_standard: {
    label: 'Vente détail standard',
    shortLabel: 'Standard',
    isSale: true,
    badgeTone: 'emerald',
  },
  vente_remise: {
    label: 'Vente avec remise',
    shortLabel: 'Avec remise',
    isSale: true,
    badgeTone: 'amber',
  },
  vente_gros: {
    label: 'Vente en gros / revendeur',
    shortLabel: 'Gros / Revendeur',
    isSale: true,
    badgeTone: 'sky',
  },
  perte_defectueux: {
    label: 'Perte / défectueux',
    shortLabel: 'Perte / Défect.',
    isSale: false,
    badgeTone: 'rose',
  },
  echantillon_cadeau: {
    label: 'Échantillon / cadeau',
    shortLabel: 'Échantillon',
    isSale: false,
    badgeTone: 'slate',
  },
};

export const CASH_CATEGORY_META: Record<
  CashCategory,
  { label: string; direction: 'in' | 'out'; description: string }
> = {
  achat_marchandise: {
    label: 'Achat marchandise',
    direction: 'out',
    description: 'Paiement fournisseur, avance ou commande stock',
  },
  cargo_douane: {
    label: 'Cargo / Douane / Transport',
    direction: 'out',
    description: 'Frais de transit, dédouanement et acheminement',
  },
  livraisons: {
    label: 'Livraisons',
    direction: 'out',
    description: 'Frais payés aux livreurs et courses clients',
  },
  autres_depenses: {
    label: 'Autres dépenses',
    direction: 'out',
    description: 'Emballages, loyer, forfait, frais divers',
  },
  apport_caisse: {
    label: 'Apport en caisse',
    direction: 'in',
    description: 'Injection de capital ou réapprovisionnement caisse',
  },
  remboursement: {
    label: 'Remboursement reçu',
    direction: 'in',
    description: 'Remboursement fournisseur ou avoir récupéré',
  },
  autre_entree: {
    label: 'Autre entrée d’argent',
    direction: 'in',
    description: 'Encaissement divers hors vente produit',
  },
};

export const SALES_CHANNELS = [
  'WhatsApp',
  'Facebook / Instagram',
  'TikTok',
  'Boutique / Direct',
  'Revendeur',
] as const;

export const AD_PLATFORMS = [
  'Facebook Ads',
  'TikTok Ads',
  'Instagram Ads',
  'Google Ads',
  'Autre',
] as const;

export const PAYMENT_METHODS = [
  'Mobile Money (MTN/Moov)',
  'Carte Bancaire',
  'Espèces',
  'Virement',
] as const;

export const PRODUCT_CATEGORIES = [
  'Sport & Hydratation',
  'Gadgets & Tech',
  'Accessoires Mobile',
  'Maison & Pratique',
  'Beauté & Bien-être',
  'Autre',
] as const;

const FRENCH_MONTHS_LONG = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
];

const FRENCH_MONTHS_SHORT = [
  'Jan',
  'Fév',
  'Mar',
  'Avr',
  'Mai',
  'Jun',
  'Jul',
  'Aoû',
  'Sep',
  'Oct',
  'Nov',
  'Déc',
];

export function formatMonthLabelFR(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return monthKey;
  return `${FRENCH_MONTHS_LONG[m - 1]} ${y}`;
}

export function formatMonthShortFR(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return monthKey;
  return `${FRENCH_MONTHS_SHORT[m - 1]} ${String(y).slice(2)}`;
}

export function formatFCFA(value: number): string {
  const rounded = Math.round(value);
  return `${new Intl.NumberFormat('fr-FR').format(rounded)} F`;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(value);
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(baseIso: string, days: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function diffDaysISO(fromIso: string, toIso: string): number {
  const [y1, m1, d1] = fromIso.split('-').map(Number);
  const [y2, m2, d2] = toIso.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86400000);
}

export function formatDateFR(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

export function formatTodayLongFR(): string {
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());
}

export function normalizeCustomRange(filter: PeriodFilter): { start: string; end: string } {
  const s = filter.startDate || '';
  const e = filter.endDate || '';
  if (s && e && s > e) {
    return { start: e, end: s };
  }
  return { start: s, end: e };
}

export function matchesPeriod(dateStr: string, filter: PeriodFilter): boolean {
  if (!dateStr) return filter.mode === 'all';
  if (filter.mode === 'all') return true;
  if (filter.mode === 'year') return dateStr.startsWith(String(filter.year));
  if (filter.mode === 'month') return dateStr.startsWith(filter.monthKey);
  const { start, end } = normalizeCustomRange(filter);
  if (start && dateStr < start) return false;
  if (end && dateStr > end) return false;
  return true;
}

export function formatPeriodLabel(filter: PeriodFilter): string {
  if (filter.mode === 'all') return 'Toutes les périodes';
  if (filter.mode === 'year') return `Année ${filter.year} (Jan – Déc)`;
  if (filter.mode === 'month') return formatMonthLabelFR(filter.monthKey);
  const { start, end } = normalizeCustomRange(filter);
  if (start && end) return `Du ${formatDateFR(start)} au ${formatDateFR(end)}`;
  if (start) return `À partir du ${formatDateFR(start)}`;
  if (end) return `Jusqu'au ${formatDateFR(end)}`;
  return 'Période personnalisée';
}

function enumerateMonthKeys(startMonthKey: string, endMonthKey: string, maxMonths = 36): string[] {
  const [sy, sm] = startMonthKey.split('-').map(Number);
  const [ey, em] = endMonthKey.split('-').map(Number);
  if (!sy || !sm || !ey || !em) return [];
  const list: string[] = [];
  let y = sy;
  let m = sm;
  while ((y < ey || (y === ey && m <= em)) && list.length < maxMonths) {
    list.push(`${y}-${String(m).padStart(2, '0')}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return list;
}

export function computeStoreAnalytics(params: {
  products: Product[];
  transitOrders: TransitOrder[];
  entries: StockEntry[];
  exits: StockExit[];
  cashFlows: CashFlow[];
  adSpends: AdSpend[];
  initialCash: number;
  periodFilter: PeriodFilter;
  chartYear?: number;
}) {
  const {
    products,
    transitOrders,
    entries,
    exits,
    cashFlows,
    adSpends,
    initialCash,
    periodFilter,
    chartYear,
  } = params;
  const todayIso = getTodayISO();
  const currentYear = new Date().getFullYear();

  const productMap = new Map<string, Product>();
  products.forEach((p) => productMap.set(p.id, p));

  // 1. Entrées physiques de produits enrichies
  const computedEntries: ComputedEntry[] = entries.map((e) => {
    const prod = productMap.get(e.productId);
    const totalPurchaseCost = e.quantity * e.unitPurchasePrice;
    const totalLandedCost = totalPurchaseCost + e.cargoCustomsFee;
    const unitLandedCost = e.quantity > 0 ? totalLandedCost / e.quantity : 0;
    return {
      ...e,
      productName: prod?.name || 'Produit supprimé',
      productRef: prod?.reference || '—',
      totalPurchaseCost,
      totalLandedCost,
      unitLandedCost,
    };
  });

  // 2. Commandes en transit enrichies
  const computedTransit: ComputedTransitOrder[] = transitOrders.map((t) => {
    const prod = productMap.get(t.productId);
    const totalPurchaseCost = t.quantity * t.unitPurchasePrice;
    const totalLandedCost = totalPurchaseCost + t.cargoCustomsFee;
    const unitLandedCost = t.quantity > 0 ? totalLandedCost / t.quantity : 0;
    const daysRemaining = diffDaysISO(todayIso, t.expectedArrivalDate);
    const status: ComputedTransitOrder['status'] = t.transferredEntryId
      ? 'TRANSFÉRÉ'
      : daysRemaining <= 0
        ? 'ARRIVÉ'
        : 'EN TRANSIT';
    return {
      ...t,
      productName: prod?.name || 'Produit supprimé',
      productRef: prod?.reference || '—',
      daysRemaining,
      status,
      totalPurchaseCost,
      totalLandedCost,
      unitLandedCost,
    };
  });

  // 3. Coût Moyen Rendu pondéré par produit (entrées physiques + stock initial)
  const productCostMap = new Map<string, number>();
  products.forEach((p) => {
    const prodEntries = computedEntries.filter((e) => e.productId === p.id);
    const entriesQty = prodEntries.reduce((acc, e) => acc + e.quantity, 0);
    const entriesCost = prodEntries.reduce((acc, e) => acc + e.totalLandedCost, 0);
    const totalPoolQty = p.initialStock + entriesQty;
    const totalPoolCost = p.initialStock * p.initialUnitCost + entriesCost;
    const avg = totalPoolQty > 0 ? totalPoolCost / totalPoolQty : p.initialUnitCost || 0;
    productCostMap.set(p.id, avg);
  });

  // 4. Sorties physiques de produits enrichies
  const computedExits: ComputedExit[] = exits.map((x) => {
    const prod = productMap.get(x.productId);
    const unitCostUsed = productCostMap.get(x.productId) ?? 0;
    const isSale = EXIT_TYPE_META[x.exitType]?.isSale ?? true;
    const realUnitPrice = isSale ? Math.max(0, x.standardUnitPrice - x.unitDiscount) : 0;
    const netRevenue = isSale ? realUnitPrice * x.quantity : 0;
    const totalDiscount = isSale ? Math.min(x.standardUnitPrice, x.unitDiscount) * x.quantity : 0;
    const cogs = x.quantity * unitCostUsed;
    const lossCost = isSale ? 0 : cogs;
    const grossMargin = isSale ? netRevenue - cogs - x.freeDeliveryCost : 0;
    return {
      ...x,
      productName: prod?.name || 'Produit supprimé',
      productRef: prod?.reference || '—',
      isSale,
      realUnitPrice,
      netRevenue,
      totalDiscount,
      unitCostUsed,
      cogs,
      lossCost,
      grossMargin,
    };
  });

  // 5. Fiche complète par produit
  const computedProducts: ComputedProduct[] = products.map((p) => {
    const prodTransit = computedTransit.filter((t) => t.productId === p.id);
    const prodEntries = computedEntries.filter((e) => e.productId === p.id);
    const prodExits = computedExits.filter((x) => x.productId === p.id);

    const inTransitQty = prodTransit
      .filter((t) => t.status !== 'TRANSFÉRÉ')
      .reduce((acc, t) => acc + t.quantity, 0);
    const totalEntriesQty = prodEntries.reduce((acc, e) => acc + e.quantity, 0);
    const totalExitsQty = prodExits.reduce((acc, x) => acc + x.quantity, 0);
    const availableStock = p.initialStock + totalEntriesQty - totalExitsQty;
    const weightedAvgLandedCost = productCostMap.get(p.id) ?? 0;
    const stockValue = Math.max(0, availableStock) * weightedAvgLandedCost;

    const standardUnitMargin = p.standardSellingPrice - weightedAvgLandedCost;
    const standardMarginPct =
      p.standardSellingPrice > 0 ? (standardUnitMargin / p.standardSellingPrice) * 100 : 0;

    const salesExits = prodExits.filter((x) => x.isSale);
    const totalSoldQty = salesExits.reduce((acc, x) => acc + x.quantity, 0);
    const totalNetRevenue = salesExits.reduce((acc, x) => acc + x.netRevenue, 0);
    const totalDiscountsGiven = salesExits.reduce((acc, x) => acc + x.totalDiscount, 0);
    const totalFreeDeliveryCost = prodExits.reduce((acc, x) => acc + x.freeDeliveryCost, 0);
    const totalGrossMargin = salesExits.reduce((acc, x) => acc + x.grossMargin, 0);
    const totalLossCost = prodExits.reduce((acc, x) => acc + x.lossCost, 0);

    const stockStatus: ComputedProduct['stockStatus'] =
      availableStock <= 0
        ? 'Rupture'
        : availableStock <= p.alertThreshold
          ? 'Stock faible'
          : 'En stock';

    const movements: ProductMovement[] = [
      ...prodTransit.map((t) => ({
        id: `tr-${t.id}`,
        kind: 'transit' as const,
        date: t.orderDate,
        title: `Commande transit ${t.lotNumber}`,
        subtitle: `${t.origin} · Arrivée prévue ${formatDateFR(t.expectedArrivalDate)}`,
        quantityDelta: t.quantity,
        amountFCFA: t.totalLandedCost,
        statusLabel: t.status,
      })),
      ...prodEntries.map((e) => ({
        id: `en-${e.id}`,
        kind: 'entry' as const,
        date: e.receiptDate,
        title: `Entrée produit ${e.lotNumber}`,
        subtitle: `${e.origin} · Rendu ${formatFCFA(e.unitLandedCost)}/u`,
        quantityDelta: e.quantity,
        amountFCFA: e.totalLandedCost,
        statusLabel: 'Reçu en stock',
      })),
      ...prodExits.map((x) => ({
        id: `ex-${x.id}`,
        kind: 'exit' as const,
        date: x.saleDate,
        title: EXIT_TYPE_META[x.exitType]?.label || x.exitType,
        subtitle: `${x.channel}${x.customerName ? ` · ${x.customerName}` : ''}`,
        quantityDelta: -x.quantity,
        amountFCFA: x.isSale ? x.netRevenue : x.lossCost,
        statusLabel: x.isSale ? `Marge ${formatFCFA(x.grossMargin)}` : 'Perte/Don',
      })),
    ].sort((a, b) => b.date.localeCompare(a.date));

    return {
      ...p,
      inTransitQty,
      totalEntriesQty,
      totalExitsQty,
      availableStock,
      weightedAvgLandedCost,
      stockValue,
      standardUnitMargin,
      standardMarginPct,
      totalSoldQty,
      totalNetRevenue,
      totalDiscountsGiven,
      totalFreeDeliveryCost,
      totalGrossMargin,
      totalLossCost,
      stockStatus,
      movements,
    };
  });

  // 6. Années et mois disponibles dynamiquement
  const yearSet = new Set<number>([currentYear]);
  const monthSet = new Set<string>([todayIso.slice(0, 7)]);
  const recordDate = (d: string) => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(d)) {
      yearSet.add(Number(d.slice(0, 4)));
      monthSet.add(d.slice(0, 7));
    }
  };
  entries.forEach((e) => recordDate(e.receiptDate));
  exits.forEach((x) => recordDate(x.saleDate));
  cashFlows.forEach((c) => recordDate(c.flowDate));
  adSpends.forEach((a) => recordDate(a.spendDate));
  transitOrders.forEach((t) => recordDate(t.orderDate));

  const availableYears = Array.from(yearSet).sort((a, b) => a - b);
  const availableMonths = Array.from(monthSet).sort((a, b) => b.localeCompare(a));

  const targetYear =
    chartYear ??
    (periodFilter.mode === 'year'
      ? periodFilter.year
      : periodFilter.mode === 'month'
        ? Number(periodFilter.monthKey.slice(0, 4)) || currentYear
        : periodFilter.mode === 'custom' && periodFilter.endDate
          ? Number(periodFilter.endDate.slice(0, 4)) || currentYear
          : currentYear);

  const buildBucketForMonth = (monthKey: string, restrictToPeriod: boolean): MonthlyBucket => {
    const matchFn = (d: string) =>
      d.startsWith(monthKey) && (!restrictToPeriod || matchesPeriod(d, periodFilter));

    const mEntries = computedEntries.filter((e) => matchFn(e.receiptDate));
    const mExits = computedExits.filter((x) => matchFn(x.saleDate));
    const mCash = cashFlows.filter((c) => matchFn(c.flowDate));
    const mAds = adSpends.filter((a) => matchFn(a.spendDate));

    const mSales = mExits.filter((x) => x.isSale);
    const unitsSold = mSales.reduce((acc, x) => acc + x.quantity, 0);
    const entriesUnits = mEntries.reduce((acc, e) => acc + e.quantity, 0);
    const netRevenue = mSales.reduce((acc, x) => acc + x.netRevenue, 0);
    const grossMargin = mSales.reduce((acc, x) => acc + x.grossMargin, 0);
    const discountsGiven = mSales.reduce((acc, x) => acc + x.totalDiscount, 0);

    const manualCashIn = mCash
      .filter((c) => c.direction === 'in')
      .reduce((acc, c) => acc + c.amount, 0);

    const cashOutMerch = mCash
      .filter(
        (c) =>
          c.direction === 'out' &&
          (c.category === 'achat_marchandise' || c.category === 'cargo_douane')
      )
      .reduce((acc, c) => acc + c.amount, 0);
    const cashOutDeliv = mCash
      .filter((c) => c.direction === 'out' && c.category === 'livraisons')
      .reduce((acc, c) => acc + c.amount, 0);
    const cashOutOther = mCash
      .filter((c) => c.direction === 'out' && c.category === 'autres_depenses')
      .reduce((acc, c) => acc + c.amount, 0);

    const ads = mAds.reduce((acc, a) => acc + a.amount, 0);
    const freeDeliveryOnSales = mExits.reduce((acc, x) => acc + x.freeDeliveryCost, 0);
    const productLossesValue = mExits.reduce((acc, x) => acc + x.lossCost, 0);

    const deliveries = cashOutDeliv + freeDeliveryOnSales;
    const totalMoneyIn = netRevenue + manualCashIn;
    const totalMoneyOut = cashOutMerch + deliveries + cashOutOther + ads;
    const netProfit = grossMargin - ads - cashOutDeliv - cashOutOther - productLossesValue;
    const cashNetDelta = totalMoneyIn - totalMoneyOut;

    return {
      monthKey,
      label: formatMonthLabelFR(monthKey),
      shortLabel: formatMonthShortFR(monthKey),
      salesCount: mSales.length,
      unitsSold,
      entriesUnits,
      netRevenue,
      manualCashIn,
      totalMoneyIn,
      grossMargin,
      adSpend: ads,
      netProfit,
      discountsGiven,
      subOutflows: {
        merchandiseAndCargo: cashOutMerch,
        ads,
        deliveries,
        otherExpenses: cashOutOther,
        productLossesValue,
      },
      totalMoneyOut,
      cashNetDelta,
    };
  };

  // 12 mois de l'année sélectionnée pour le graphique annuel
  const monthlyBuckets: MonthlyBucket[] = Array.from({ length: 12 }, (_, idx) => {
    const mm = String(idx + 1).padStart(2, '0');
    return buildBucketForMonth(`${targetYear}-${mm}`, false);
  });

  // Mois couverts par la période sélectionnée (pour Rapports et export PDF)
  let reportMonthKeys: string[] = [];
  if (periodFilter.mode === 'year') {
    reportMonthKeys = Array.from(
      { length: 12 },
      (_, idx) => `${periodFilter.year}-${String(idx + 1).padStart(2, '0')}`
    );
  } else if (periodFilter.mode === 'month') {
    reportMonthKeys = [periodFilter.monthKey];
  } else if (periodFilter.mode === 'custom') {
    const { start, end } = normalizeCustomRange(periodFilter);
    const startMk = (start || todayIso).slice(0, 7);
    const endMk = (end || todayIso).slice(0, 7);
    reportMonthKeys = enumerateMonthKeys(startMk, endMk, 36);
    if (reportMonthKeys.length === 0) {
      reportMonthKeys = [todayIso.slice(0, 7)];
    }
  } else {
    const sortedAsc = Array.from(monthSet).sort((a, b) => a.localeCompare(b));
    if (sortedAsc.length > 0) {
      reportMonthKeys = enumerateMonthKeys(
        sortedAsc[0],
        sortedAsc[sortedAsc.length - 1],
        36
      );
    }
    if (reportMonthKeys.length === 0) {
      reportMonthKeys = monthlyBuckets.map((b) => b.monthKey);
    }
  }

  const reportBuckets: MonthlyBucket[] = reportMonthKeys.map((mk) =>
    buildBucketForMonth(mk, true)
  );

  // 7. Filtrage selon periodFilter
  const filteredEntries = computedEntries.filter((e) => matchesPeriod(e.receiptDate, periodFilter));
  const filteredExits = computedExits.filter((x) => matchesPeriod(x.saleDate, periodFilter));
  const filteredCash = cashFlows.filter((c) => matchesPeriod(c.flowDate, periodFilter));
  const filteredAds = adSpends.filter((a) => matchesPeriod(a.spendDate, periodFilter));
  const filteredTransit = computedTransit.filter(
    (t) =>
      periodFilter.mode === 'all' ||
      matchesPeriod(t.orderDate, periodFilter) ||
      matchesPeriod(t.expectedArrivalDate, periodFilter)
  );
  const filteredSales = filteredExits.filter((x) => x.isSale);

  const computePeriodTotals = (
    pExits: ComputedExit[],
    pCash: CashFlow[],
    pAds: AdSpend[]
  ) => {
    const pSales = pExits.filter((x) => x.isSale);
    const pNetRevenue = pSales.reduce((acc, x) => acc + x.netRevenue, 0);
    const pGrossMargin = pSales.reduce((acc, x) => acc + x.grossMargin, 0);
    const pAdSpend = pAds.reduce((acc, a) => acc + a.amount, 0);
    const pUnitsSold = pSales.reduce((acc, x) => acc + x.quantity, 0);
    const pDiscounts = pSales.reduce((acc, x) => acc + x.totalDiscount, 0);
    const pMerch = pCash
      .filter(
        (c) =>
          c.direction === 'out' &&
          (c.category === 'achat_marchandise' || c.category === 'cargo_douane')
      )
      .reduce((acc, c) => acc + c.amount, 0);
    const pCashDeliv = pCash
      .filter((c) => c.direction === 'out' && c.category === 'livraisons')
      .reduce((acc, c) => acc + c.amount, 0);
    const pOther = pCash
      .filter((c) => c.direction === 'out' && c.category === 'autres_depenses')
      .reduce((acc, c) => acc + c.amount, 0);
    const pFreeDeliv = pExits.reduce((acc, x) => acc + x.freeDeliveryCost, 0);
    const pLosses = pExits.reduce((acc, x) => acc + x.lossCost, 0);
    const pDeliveries = pCashDeliv + pFreeDeliv;
    const pMoneyOut = pMerch + pDeliveries + pOther + pAdSpend;
    const pNetProfit = pGrossMargin - pAdSpend - pCashDeliv - pOther - pLosses;
    return {
      netRevenue: pNetRevenue,
      grossMargin: pGrossMargin,
      adSpend: pAdSpend,
      realNetProfit: pNetProfit,
      unitsSold: pUnitsSold,
      totalDiscounts: pDiscounts,
      totalMoneyOut: pMoneyOut,
    };
  };

  const netRevenue = filteredSales.reduce((acc, x) => acc + x.netRevenue, 0);
  const grossMargin = filteredSales.reduce((acc, x) => acc + x.grossMargin, 0);
  const adSpend = filteredAds.reduce((acc, a) => acc + a.amount, 0);
  const unitsSold = filteredSales.reduce((acc, x) => acc + x.quantity, 0);
  const entriesUnits = filteredEntries.reduce((acc, e) => acc + e.quantity, 0);
  const entriesValue = filteredEntries.reduce((acc, e) => acc + e.totalLandedCost, 0);
  const totalDiscounts = filteredSales.reduce((acc, x) => acc + x.totalDiscount, 0);

  const manualCashIn = filteredCash
    .filter((c) => c.direction === 'in')
    .reduce((acc, c) => acc + c.amount, 0);
  const merchandiseAndCargo = filteredCash
    .filter(
      (c) =>
        c.direction === 'out' &&
        (c.category === 'achat_marchandise' || c.category === 'cargo_douane')
    )
    .reduce((acc, c) => acc + c.amount, 0);
  const cashDeliveries = filteredCash
    .filter((c) => c.direction === 'out' && c.category === 'livraisons')
    .reduce((acc, c) => acc + c.amount, 0);
  const otherExpenses = filteredCash
    .filter((c) => c.direction === 'out' && c.category === 'autres_depenses')
    .reduce((acc, c) => acc + c.amount, 0);

  const freeDeliveryOnSales = filteredExits.reduce((acc, x) => acc + x.freeDeliveryCost, 0);
  const productLossesValue = filteredExits.reduce((acc, x) => acc + x.lossCost, 0);
  const deliveries = cashDeliveries + freeDeliveryOnSales;

  const totalMoneyIn = netRevenue + manualCashIn;
  const totalMoneyOut = merchandiseAndCargo + deliveries + otherExpenses + adSpend;
  const realNetProfit = grossMargin - adSpend - cashDeliveries - otherExpenses - productLossesValue;

  // Caisse totale cumulée (ou flux nets sur la période)
  const allRevenue = computedExits.filter((x) => x.isSale).reduce((acc, x) => acc + x.netRevenue, 0);
  const allManualIn = cashFlows.filter((c) => c.direction === 'in').reduce((acc, c) => acc + c.amount, 0);
  const allCashOut = cashFlows.filter((c) => c.direction === 'out').reduce((acc, c) => acc + c.amount, 0);
  const allAds = adSpends.reduce((acc, a) => acc + a.amount, 0);
  const allFreeDeliv = computedExits.reduce((acc, x) => acc + x.freeDeliveryCost, 0);

  const cashBalance =
    periodFilter.mode === 'all'
      ? initialCash + allRevenue + allManualIn - (allCashOut + allAds + allFreeDeliv)
      : initialCash + totalMoneyIn - totalMoneyOut;

  const availableStockValue = computedProducts.reduce((acc, p) => acc + p.stockValue, 0);
  const activeTransit = computedTransit.filter((t) => t.status !== 'TRANSFÉRÉ');
  const inTransitValue = activeTransit.reduce((acc, t) => acc + t.totalLandedCost, 0);
  const inTransitUnits = activeTransit.reduce((acc, t) => acc + t.quantity, 0);

  // Statistiques par produit sur la période
  const productPeriodStats: ProductPeriodStat[] = computedProducts.map((p) => {
    const pEntries = filteredEntries.filter((e) => e.productId === p.id);
    const pExits = filteredExits.filter((x) => x.productId === p.id);
    const pSales = pExits.filter((x) => x.isSale);
    const pLosses = pExits.filter((x) => !x.isSale);
    return {
      productId: p.id,
      reference: p.reference,
      name: p.name,
      origin: p.origin,
      entriesQty: pEntries.reduce((acc, e) => acc + e.quantity, 0),
      entriesLandedCost: pEntries.reduce((acc, e) => acc + e.totalLandedCost, 0),
      soldQty: pSales.reduce((acc, x) => acc + x.quantity, 0),
      lossQty: pLosses.reduce((acc, x) => acc + x.quantity, 0),
      netRevenue: pSales.reduce((acc, x) => acc + x.netRevenue, 0),
      discountsGiven: pSales.reduce((acc, x) => acc + x.totalDiscount, 0),
      cogs: pSales.reduce((acc, x) => acc + x.cogs, 0),
      grossMargin: pSales.reduce((acc, x) => acc + x.grossMargin, 0),
      availableStock: p.availableStock,
      weightedAvgLandedCost: p.weightedAvgLandedCost,
    };
  });

  const computeDeltaPct = (curr: number, prev: number): number | null => {
    if (prev === 0) return curr === 0 ? 0 : null;
    return ((curr - prev) / Math.abs(prev)) * 100;
  };

  let deltas: DashboardSummary['deltas'] = {
    netRevenue: null,
    grossMargin: null,
    adSpend: null,
    realNetProfit: null,
    unitsSold: null,
    totalDiscounts: null,
    totalMoneyOut: null,
  };

  if (periodFilter.mode === 'month') {
    const [yy, mm] = periodFilter.monthKey.split('-').map(Number);
    if (yy && mm) {
      const prevYear = mm === 1 ? yy - 1 : yy;
      const prevMonth = mm === 1 ? 12 : mm - 1;
      const prevKey = `${prevYear}-${String(prevMonth).padStart(2, '0')}`;
      const prevFilter: PeriodFilter = { ...periodFilter, mode: 'month', monthKey: prevKey };
      const prev = computePeriodTotals(
        computedExits.filter((x) => matchesPeriod(x.saleDate, prevFilter)),
        cashFlows.filter((c) => matchesPeriod(c.flowDate, prevFilter)),
        adSpends.filter((a) => matchesPeriod(a.spendDate, prevFilter))
      );
      deltas = {
        netRevenue: computeDeltaPct(netRevenue, prev.netRevenue),
        grossMargin: computeDeltaPct(grossMargin, prev.grossMargin),
        adSpend: computeDeltaPct(adSpend, prev.adSpend),
        realNetProfit: computeDeltaPct(realNetProfit, prev.realNetProfit),
        unitsSold: computeDeltaPct(unitsSold, prev.unitsSold),
        totalDiscounts: computeDeltaPct(totalDiscounts, prev.totalDiscounts),
        totalMoneyOut: computeDeltaPct(totalMoneyOut, prev.totalMoneyOut),
      };
    }
  } else if (periodFilter.mode === 'year') {
    const prevFilter: PeriodFilter = { ...periodFilter, mode: 'year', year: periodFilter.year - 1 };
    const prev = computePeriodTotals(
      computedExits.filter((x) => matchesPeriod(x.saleDate, prevFilter)),
      cashFlows.filter((c) => matchesPeriod(c.flowDate, prevFilter)),
      adSpends.filter((a) => matchesPeriod(a.spendDate, prevFilter))
    );
    deltas = {
      netRevenue: computeDeltaPct(netRevenue, prev.netRevenue),
      grossMargin: computeDeltaPct(grossMargin, prev.grossMargin),
      adSpend: computeDeltaPct(adSpend, prev.adSpend),
      realNetProfit: computeDeltaPct(realNetProfit, prev.realNetProfit),
      unitsSold: computeDeltaPct(unitsSold, prev.unitsSold),
      totalDiscounts: computeDeltaPct(totalDiscounts, prev.totalDiscounts),
      totalMoneyOut: computeDeltaPct(totalMoneyOut, prev.totalMoneyOut),
    };
  } else if (periodFilter.mode === 'custom') {
    const { start, end } = normalizeCustomRange(periodFilter);
    if (start && end) {
      const spanDays = Math.max(1, diffDaysISO(start, end) + 1);
      const prevEnd = addDaysISO(start, -1);
      const prevStart = addDaysISO(prevEnd, -(spanDays - 1));
      const prevFilter: PeriodFilter = {
        ...periodFilter,
        mode: 'custom',
        startDate: prevStart,
        endDate: prevEnd,
      };
      const prev = computePeriodTotals(
        computedExits.filter((x) => matchesPeriod(x.saleDate, prevFilter)),
        cashFlows.filter((c) => matchesPeriod(c.flowDate, prevFilter)),
        adSpends.filter((a) => matchesPeriod(a.spendDate, prevFilter))
      );
      deltas = {
        netRevenue: computeDeltaPct(netRevenue, prev.netRevenue),
        grossMargin: computeDeltaPct(grossMargin, prev.grossMargin),
        adSpend: computeDeltaPct(adSpend, prev.adSpend),
        realNetProfit: computeDeltaPct(realNetProfit, prev.realNetProfit),
        unitsSold: computeDeltaPct(unitsSold, prev.unitsSold),
        totalDiscounts: computeDeltaPct(totalDiscounts, prev.totalDiscounts),
        totalMoneyOut: computeDeltaPct(totalMoneyOut, prev.totalMoneyOut),
      };
    }
  } else {
    const activeMonths = monthlyBuckets.filter((b) => b.totalMoneyIn > 0 || b.totalMoneyOut > 0);
    if (activeMonths.length >= 2) {
      const last = activeMonths[activeMonths.length - 1];
      const prev = activeMonths[activeMonths.length - 2];
      deltas = {
        netRevenue: computeDeltaPct(last.netRevenue, prev.netRevenue),
        grossMargin: computeDeltaPct(last.grossMargin, prev.grossMargin),
        adSpend: computeDeltaPct(last.adSpend, prev.adSpend),
        realNetProfit: computeDeltaPct(last.netProfit, prev.netProfit),
        unitsSold: computeDeltaPct(last.unitsSold, prev.unitsSold),
        totalDiscounts: computeDeltaPct(last.discountsGiven, prev.discountsGiven),
        totalMoneyOut: computeDeltaPct(last.totalMoneyOut, prev.totalMoneyOut),
      };
    }
  }

  const summary: DashboardSummary = {
    netRevenue,
    manualCashIn,
    totalMoneyIn,
    grossMargin,
    adSpend,
    realNetProfit,
    availableStockValue,
    inTransitValue,
    inTransitUnits,
    unitsSold,
    entriesUnits,
    entriesValue,
    totalDiscounts,
    cashBalance,
    totalMoneyOut,
    subOutflows: {
      merchandiseAndCargo,
      ads: adSpend,
      deliveries,
      otherExpenses,
      productLossesValue,
    },
    deltas,
  };

  return {
    computedProducts,
    computedTransit,
    computedEntries,
    computedExits,
    monthlyBuckets,
    reportBuckets,
    productPeriodStats,
    availableYears,
    availableMonths,
    targetYear,
    summary,
    filteredTransit,
    filteredSales,
    filteredExits,
    filteredEntries,
    filteredCash,
    filteredAds,
  };
}
