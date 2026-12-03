export type Origin = 'Chine' | 'Nigeria' | 'Local Bénin';

export type ExitType =
  | 'vente_standard'
  | 'vente_remise'
  | 'vente_gros'
  | 'perte_defectueux'
  | 'echantillon_cadeau';

export type CashDirection = 'in' | 'out';

export type CashCategory =
  | 'achat_marchandise'
  | 'cargo_douane'
  | 'livraisons'
  | 'autres_depenses'
  | 'apport_caisse'
  | 'remboursement'
  | 'autre_entree';

export type SalesChannel =
  | 'WhatsApp'
  | 'Facebook / Instagram'
  | 'TikTok'
  | 'Boutique / Direct'
  | 'Revendeur';

export type AdPlatform =
  | 'Facebook Ads'
  | 'TikTok Ads'
  | 'Instagram Ads'
  | 'Google Ads'
  | 'Autre';

export type PaymentMethod =
  | 'Mobile Money (MTN/Moov)'
  | 'Carte Bancaire'
  | 'Espèces'
  | 'Virement';

export type AppView =
  | 'dashboard'
  | 'stock'
  | 'transit'
  | 'movements'
  | 'cashflows'
  | 'ads'
  | 'reports'
  | 'settings';

export type PeriodMode = 'all' | 'year' | 'month' | 'custom';

export interface PeriodFilter {
  mode: PeriodMode;
  year: number;
  monthKey: string;
  startDate: string;
  endDate: string;
}

export type ActionTargetCollection =
  | 'products'
  | 'transitOrders'
  | 'entries'
  | 'exits'
  | 'cashFlows'
  | 'adSpends';

export interface StoreProfile {
  ownerId: string;
  storeName: string;
  ownerName: string;
  logoDataUrl: string;
  primaryColor: string;
  secondaryColor: string;
  chartAccents: [string, string, string, string];
  initialCash: number;
  onboardingCompleted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Product {
  id: string;
  ownerId: string;
  reference: string;
  name: string;
  category: string;
  origin: Origin;
  initialStock: number;
  initialUnitCost: number;
  alertThreshold: number;
  standardSellingPrice: number;
  pricingNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TransitOrder {
  id: string;
  ownerId: string;
  orderDate: string;
  expectedArrivalDate: string;
  lotNumber: string;
  origin: Origin;
  productId: string;
  quantity: number;
  unitPurchasePrice: number;
  cargoCustomsFee: number;
  notes: string;
  transferredEntryId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StockEntry {
  id: string;
  ownerId: string;
  receiptDate: string;
  lotNumber: string;
  origin: Origin;
  productId: string;
  quantity: number;
  unitPurchasePrice: number;
  cargoCustomsFee: number;
  sourceTransitOrderId: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StockExit {
  id: string;
  ownerId: string;
  saleDate: string;
  exitType: ExitType;
  channel: string;
  customerName: string;
  productId: string;
  quantity: number;
  standardUnitPrice: number;
  unitDiscount: number;
  freeDeliveryCost: number;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CashFlow {
  id: string;
  ownerId: string;
  flowDate: string;
  direction: CashDirection;
  category: CashCategory;
  label: string;
  amount: number;
  paymentMethod: string;
  productId: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdSpend {
  id: string;
  ownerId: string;
  spendDate: string;
  platform: string;
  productId: string;
  campaignName: string;
  amount: number;
  paymentMethod: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ActionHistoryItem {
  id: string;
  ownerId: string;
  actionType: 'create' | 'update' | 'delete' | 'transfer';
  label: string;
  clientSeq: number;
  targetCollection: ActionTargetCollection;
  targetDocId: string;
  beforeData: Record<string, unknown>;
  hasBefore: boolean;
  secondaryCollection: string;
  secondaryDocId: string;
  secondaryBeforeData: Record<string, unknown>;
  hasSecondaryBefore: boolean;
  createdAt?: unknown;
}

export interface ProductMovement {
  id: string;
  kind: 'transit' | 'entry' | 'exit';
  date: string;
  title: string;
  subtitle: string;
  quantityDelta: number;
  amountFCFA: number;
  statusLabel: string;
}

export interface ComputedProduct extends Product {
  inTransitQty: number;
  totalEntriesQty: number;
  totalExitsQty: number;
  availableStock: number;
  weightedAvgLandedCost: number;
  stockValue: number;
  standardUnitMargin: number;
  standardMarginPct: number;
  totalSoldQty: number;
  totalNetRevenue: number;
  totalDiscountsGiven: number;
  totalFreeDeliveryCost: number;
  totalGrossMargin: number;
  totalLossCost: number;
  stockStatus: 'En stock' | 'Stock faible' | 'Rupture';
  movements: ProductMovement[];
}

export interface ProductPeriodStat {
  productId: string;
  reference: string;
  name: string;
  origin: Origin;
  entriesQty: number;
  entriesLandedCost: number;
  soldQty: number;
  lossQty: number;
  netRevenue: number;
  discountsGiven: number;
  cogs: number;
  grossMargin: number;
  availableStock: number;
  weightedAvgLandedCost: number;
}

export interface ComputedTransitOrder extends TransitOrder {
  productName: string;
  productRef: string;
  daysRemaining: number;
  status: 'EN TRANSIT' | 'ARRIVÉ' | 'TRANSFÉRÉ';
  totalPurchaseCost: number;
  totalLandedCost: number;
  unitLandedCost: number;
}

export interface ComputedEntry extends StockEntry {
  productName: string;
  productRef: string;
  totalPurchaseCost: number;
  totalLandedCost: number;
  unitLandedCost: number;
}

export interface ComputedExit extends StockExit {
  productName: string;
  productRef: string;
  isSale: boolean;
  realUnitPrice: number;
  netRevenue: number;
  totalDiscount: number;
  unitCostUsed: number;
  cogs: number;
  lossCost: number;
  grossMargin: number;
}

export interface MonthlyBucket {
  monthKey: string;
  label: string;
  shortLabel: string;
  salesCount: number;
  unitsSold: number;
  entriesUnits: number;
  netRevenue: number;
  manualCashIn: number;
  totalMoneyIn: number;
  grossMargin: number;
  adSpend: number;
  netProfit: number;
  discountsGiven: number;
  subOutflows: {
    merchandiseAndCargo: number;
    ads: number;
    deliveries: number;
    otherExpenses: number;
    productLossesValue: number;
  };
  totalMoneyOut: number;
  cashNetDelta: number;
}

export interface DashboardSummary {
  netRevenue: number;
  manualCashIn: number;
  totalMoneyIn: number;
  grossMargin: number;
  adSpend: number;
  realNetProfit: number;
  availableStockValue: number;
  inTransitValue: number;
  inTransitUnits: number;
  unitsSold: number;
  entriesUnits: number;
  entriesValue: number;
  totalDiscounts: number;
  cashBalance: number;
  totalMoneyOut: number;
  subOutflows: {
    merchandiseAndCargo: number;
    ads: number;
    deliveries: number;
    otherExpenses: number;
    productLossesValue: number;
  };
  deltas: {
    netRevenue: number | null;
    grossMargin: number | null;
    adSpend: number | null;
    realNetProfit: number | null;
    unitsSold: number | null;
    totalDiscounts: number | null;
    totalMoneyOut: number | null;
  };
}
