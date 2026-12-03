import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile as updateAuthProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../firebase';
import type {
  ActionHistoryItem,
  ActionTargetCollection,
  AdSpend,
  CashFlow,
  ComputedEntry,
  ComputedExit,
  ComputedProduct,
  ComputedTransitOrder,
  DashboardSummary,
  MonthlyBucket,
  PeriodFilter,
  Product,
  ProductPeriodStat,
  StockEntry,
  StockExit,
  StoreProfile,
  TransitOrder,
} from '../types/zemoap';
import { computeStoreAnalytics, getTodayISO } from '../utils/calculations';

export const DEFAULT_CHART_ACCENTS: [string, string, string, string] = [
  '#059669',
  '#0284c7',
  '#d97706',
  '#dc2626',
];

export const DEFAULT_PROFILE: Omit<StoreProfile, 'ownerId'> = {
  storeName: 'ZEMOAP',
  ownerName: 'Gérant',
  logoDataUrl: '',
  primaryColor: '#059669',
  secondaryColor: '#0f172a',
  chartAccents: DEFAULT_CHART_ACCENTS,
  initialCash: 0,
  onboardingCompleted: false,
};

function makeId(prefix: string): string {
  const rnd = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rnd}`;
}

function stripTimestamps<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const clone: Record<string, unknown> = {};
  Object.entries(obj).forEach(([k, v]) => {
    if (k !== 'createdAt' && k !== 'updatedAt' && k !== 'id' && v !== undefined) {
      clone[k] = v;
    }
  });
  return clone;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(5, 150, 105, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'info' | 'error';
}

interface ZemoapContextValue {
  user: User | null;
  emailVerified: boolean;
  authLoading: boolean;
  dataLoading: boolean;
  profile: StoreProfile | null;
  products: Product[];
  transitOrders: TransitOrder[];
  entries: StockEntry[];
  exits: StockExit[];
  cashFlows: CashFlow[];
  adSpends: AdSpend[];
  actionHistory: ActionHistoryItem[];
  periodFilter: PeriodFilter;
  setPeriodFilter: (val: PeriodFilter | ((prev: PeriodFilter) => PeriodFilter)) => void;
  chartYear: number;
  setChartYear: (year: number) => void;
  computedProducts: ComputedProduct[];
  computedTransit: ComputedTransitOrder[];
  computedEntries: ComputedEntry[];
  computedExits: ComputedExit[];
  monthlyBuckets: MonthlyBucket[];
  reportBuckets: MonthlyBucket[];
  productPeriodStats: ProductPeriodStat[];
  availableYears: number[];
  availableMonths: string[];
  targetYear: number;
  summary: DashboardSummary;
  filteredTransit: ComputedTransitOrder[];
  filteredSales: ComputedExit[];
  filteredExits: ComputedExit[];
  filteredEntries: ComputedEntry[];
  filteredCash: CashFlow[];
  filteredAds: AdSpend[];
  toasts: ToastMessage[];
  notify: (text: string, tone?: ToastMessage['tone']) => void;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (input: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshEmailVerification: () => Promise<boolean>;
  logout: () => Promise<void>;
  completeOnboarding: (
    profileInput: {
      storeName: string;
      ownerName: string;
      logoDataUrl: string;
      primaryColor: string;
      secondaryColor: string;
      chartAccents: [string, string, string, string];
      initialCash: number;
    },
    includeExample: boolean
  ) => Promise<void>;
  updateProfile: (
    updates: Partial<
      Pick<
        StoreProfile,
        'storeName' | 'ownerName' | 'logoDataUrl' | 'primaryColor' | 'secondaryColor' | 'chartAccents' | 'initialCash'
      >
    >
  ) => Promise<void>;
  addProduct: (input: Omit<Product, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateProduct: (id: string, input: Omit<Product, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  addTransitOrder: (input: Omit<TransitOrder, 'id' | 'ownerId' | 'transferredEntryId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateTransitOrder: (id: string, input: Omit<TransitOrder, 'id' | 'ownerId' | 'transferredEntryId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteTransitOrder: (id: string) => Promise<void>;
  transferTransitToEntry: (orderId: string, receiptDate?: string) => Promise<void>;
  addEntry: (
    input: Omit<StockEntry, 'id' | 'ownerId' | 'sourceTransitOrderId' | 'createdAt' | 'updatedAt'>,
    alsoRecordCashOut?: boolean,
    paymentMethod?: string
  ) => Promise<void>;
  updateEntry: (id: string, input: Omit<StockEntry, 'id' | 'ownerId' | 'sourceTransitOrderId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
  addExit: (input: Omit<StockExit, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateExit: (id: string, input: Omit<StockExit, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteExit: (id: string) => Promise<void>;
  addCashFlow: (input: Omit<CashFlow, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateCashFlow: (id: string, input: Omit<CashFlow, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteCashFlow: (id: string) => Promise<void>;
  addAdSpend: (input: Omit<AdSpend, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateAdSpend: (id: string, input: Omit<AdSpend, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteAdSpend: (id: string) => Promise<void>;
  undoLastAction: () => Promise<void>;
  resetAllData: (includeBranding: boolean) => Promise<void>;
  loadSingleExample: () => Promise<void>;
}

const ZemoapContext = createContext<ZemoapContextValue | null>(null);

function formatFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Adresse e-mail ou mot de passe incorrect.';
    case 'auth/email-already-in-use':
      return 'Un compte existe déjà avec cette adresse e-mail. Connectez-vous.';
    case 'auth/invalid-email':
      return 'Veuillez saisir une adresse e-mail valide.';
    case 'auth/weak-password':
      return 'Le mot de passe doit contenir au moins 6 caractères.';
    case 'auth/too-many-requests':
      return 'Trop de tentatives. Patientez quelques instants avant de réessayer.';
    case 'auth/operation-not-allowed':
      return "La connexion par e-mail/mot de passe n'est pas encore activée dans votre console Firebase (Authentication → Sign-in method).";
    case 'auth/network-request-failed':
      return 'Erreur réseau. Vérifiez votre connexion Internet.';
    case 'auth/user-disabled':
      return 'Ce compte utilisateur a été désactivé.';
    default:
      return err instanceof Error ? err.message : "Une erreur d'authentification est survenue.";
  }
}

export function ZemoapProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [emailVerified, setEmailVerified] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);

  const [profile, setProfile] = useState<StoreProfile | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [transitOrders, setTransitOrders] = useState<TransitOrder[]>([]);
  const [entries, setEntries] = useState<StockEntry[]>([]);
  const [exits, setExits] = useState<StockExit[]>([]);
  const [cashFlows, setCashFlows] = useState<CashFlow[]>([]);
  const [adSpends, setAdSpends] = useState<AdSpend[]>([]);
  const [actionHistory, setActionHistory] = useState<ActionHistoryItem[]>([]);

  const initialToday = getTodayISO();
  const [periodFilter, setPeriodFilterState] = useState<PeriodFilter>({
    mode: 'all',
    year: new Date().getFullYear(),
    monthKey: initialToday.slice(0, 7),
    startDate: `${initialToday.slice(0, 4)}-01-01`,
    endDate: initialToday,
  });
  const [chartYear, setChartYear] = useState<number>(new Date().getFullYear());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const setPeriodFilter: ZemoapContextValue['setPeriodFilter'] = (val) => {
    setPeriodFilterState((prev) => {
      const next = typeof val === 'function' ? val(prev) : val;
      if (next.mode === 'year' && next.year) {
        setChartYear(next.year);
      } else if (next.mode === 'month' && /^\d{4}-\d{2}$/.test(next.monthKey)) {
        setChartYear(Number(next.monthKey.slice(0, 4)));
      } else if (next.mode === 'custom' && /^\d{4}-\d{2}-\d{2}$/.test(next.endDate)) {
        setChartYear(Number(next.endDate.slice(0, 4)));
      }
      return next;
    });
  };

  const notify = (text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  useEffect(() => {
    void testFirestoreConnection();
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setEmailVerified(Boolean(firebaseUser?.emailVerified));
      setAuthLoading(false);
      if (!firebaseUser) {
        setProfile(null);
        setProducts([]);
        setTransitOrders([]);
        setEntries([]);
        setExits([]);
        setCashFlows([]);
        setAdSpends([]);
        setActionHistory([]);
        setDataLoading(false);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const primary = profile?.primaryColor || DEFAULT_PROFILE.primaryColor;
    const secondary = profile?.secondaryColor || DEFAULT_PROFILE.secondaryColor;
    const accents = profile?.chartAccents || DEFAULT_CHART_ACCENTS;
    const root = document.documentElement;
    root.style.setProperty('--brand-primary', primary);
    root.style.setProperty('--brand-primary-soft', hexToRgba(primary, 0.1));
    root.style.setProperty('--brand-primary-ring', hexToRgba(primary, 0.28));
    root.style.setProperty('--brand-secondary', secondary);
    root.style.setProperty('--brand-secondary-soft', hexToRgba(secondary, 0.08));
    root.style.setProperty('--chart-1', accents[0] || primary);
    root.style.setProperty('--chart-2', accents[1] || '#0284c7');
    root.style.setProperty('--chart-3', accents[2] || '#d97706');
    root.style.setProperty('--chart-4', accents[3] || '#dc2626');
  }, [profile]);

  useEffect(() => {
    if (!user || !emailVerified) {
      setDataLoading(false);
      return;
    }
    setDataLoading(true);
    const uid = user.uid;

    const loadedFlags = {
      profile: false,
      products: false,
      transit: false,
      entries: false,
      exits: false,
      cashFlows: false,
      ads: false,
      history: false,
    };

    const markLoaded = (key: keyof typeof loadedFlags) => {
      loadedFlags[key] = true;
      if (Object.values(loadedFlags).every(Boolean)) {
        setDataLoading(false);
      }
    };

    const profilePath = `users/${uid}/profile/settings`;
    const unsubProfile = onSnapshot(
      doc(db, 'users', uid, 'profile', 'settings'),
      (snap) => {
        if (snap.exists()) {
          setProfile(snap.data() as StoreProfile);
        } else {
          setProfile(null);
        }
        markLoaded('profile');
      },
      (err) => handleFirestoreError(err, OperationType.GET, profilePath)
    );

    const watchCollection = <T extends { id: string }>(
      colName: string,
      key: keyof typeof loadedFlags,
      setter: React.Dispatch<React.SetStateAction<T[]>>
    ) => {
      const path = `users/${uid}/${colName}`;
      const q = query(collection(db, 'users', uid, colName), where('ownerId', '==', uid));
      return onSnapshot(
        q,
        (snap) => {
          const items = snap.docs.map((d) => ({ ...(d.data() as T), id: d.id }));
          setter(items);
          markLoaded(key);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, path)
      );
    };

    const unsubProducts = watchCollection<Product>('products', 'products', setProducts);
    const unsubTransit = watchCollection<TransitOrder>('transitOrders', 'transit', setTransitOrders);
    const unsubEntries = watchCollection<StockEntry>('entries', 'entries', setEntries);
    const unsubExits = watchCollection<StockExit>('exits', 'exits', setExits);
    const unsubCash = watchCollection<CashFlow>('cashFlows', 'cashFlows', setCashFlows);
    const unsubAds = watchCollection<AdSpend>('adSpends', 'ads', setAdSpends);
    const unsubHistory = watchCollection<ActionHistoryItem>('actionHistory', 'history', setActionHistory);

    return () => {
      unsubProfile();
      unsubProducts();
      unsubTransit();
      unsubEntries();
      unsubExits();
      unsubCash();
      unsubAds();
      unsubHistory();
    };
  }, [user, emailVerified]);

  const sortedHistory = useMemo(
    () => [...actionHistory].sort((a, b) => b.clientSeq - a.clientSeq).slice(0, 5),
    [actionHistory]
  );

  const analytics = useMemo(
    () =>
      computeStoreAnalytics({
        products,
        transitOrders,
        entries,
        exits,
        cashFlows,
        adSpends,
        initialCash: profile?.initialCash ?? 0,
        periodFilter,
        chartYear,
      }),
    [products, transitOrders, entries, exits, cashFlows, adSpends, profile?.initialCash, periodFilter, chartYear]
  );

  const signInWithEmail: ZemoapContextValue['signInWithEmail'] = async (email, password) => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      throw new Error('Veuillez renseigner votre e-mail et votre mot de passe.');
    }
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      setEmailVerified(Boolean(cred.user.emailVerified));
    } catch (err) {
      const message = formatFirebaseAuthError(err);
      notify(message, 'error');
      throw new Error(message);
    }
  };

  const signUpWithEmail: ZemoapContextValue['signUpWithEmail'] = async ({
    firstName,
    lastName,
    email,
    password,
  }) => {
    const cleanFirst = firstName.trim();
    const cleanLast = lastName.trim();
    const cleanEmail = email.trim();
    if (!cleanFirst || !cleanLast) {
      throw new Error('Veuillez renseigner votre nom et votre prénom.');
    }
    if (!cleanEmail || password.length < 6) {
      throw new Error('Veuillez saisir un e-mail valide et un mot de passe d’au moins 6 caractères.');
    }
    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      const fullName = `${cleanFirst} ${cleanLast}`.trim();
      await updateAuthProfile(cred.user, { displayName: fullName });
      await cred.user.reload();
      await sendEmailVerification(cred.user);
      setUser(auth.currentUser);
      setEmailVerified(Boolean(cred.user.emailVerified));
      notify(`Compte créé pour ${fullName}. Un lien de vérification a été envoyé à ${cleanEmail}.`);
    } catch (err) {
      const message = formatFirebaseAuthError(err);
      notify(message, 'error');
      throw new Error(message);
    }
  };

  const sendPasswordReset: ZemoapContextValue['sendPasswordReset'] = async (email) => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      throw new Error('Veuillez saisir votre adresse e-mail.');
    }
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      notify(`Un e-mail de réinitialisation a été envoyé à ${cleanEmail}.`);
    } catch (err) {
      const message = formatFirebaseAuthError(err);
      notify(message, 'error');
      throw new Error(message);
    }
  };

  const resendVerificationEmail: ZemoapContextValue['resendVerificationEmail'] = async () => {
    if (!auth.currentUser) return;
    try {
      await sendEmailVerification(auth.currentUser);
      notify(`E-mail de vérification renvoyé à ${auth.currentUser.email ?? 'votre adresse'}.`);
    } catch (err) {
      const message = formatFirebaseAuthError(err);
      notify(message, 'error');
      throw new Error(message);
    }
  };

  const refreshEmailVerification: ZemoapContextValue['refreshEmailVerification'] = async () => {
    if (!auth.currentUser) return false;
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      const verified = Boolean(auth.currentUser.emailVerified);
      setUser(auth.currentUser);
      setEmailVerified(verified);
      if (!verified) {
        notify("Votre adresse e-mail n'est pas encore confirmée. Vérifiez votre boîte de réception.", 'info');
      }
      return verified;
    } catch (err) {
      const message = formatFirebaseAuthError(err);
      notify(message, 'error');
      return false;
    }
  };

  const logout = async () => {
    await signOut(auth);
    setEmailVerified(false);
  };

  const requireUid = (): string => {
    if (!user) throw new Error('Utilisateur non authentifié.');
    return user.uid;
  };

  const appendHistoryToBatch = (
    batch: ReturnType<typeof writeBatch>,
    uid: string,
    entry: {
      actionType: ActionHistoryItem['actionType'];
      label: string;
      targetCollection: ActionTargetCollection;
      targetDocId: string;
      beforeData: Record<string, unknown>;
      hasBefore: boolean;
      secondaryCollection?: string;
      secondaryDocId?: string;
      secondaryBeforeData?: Record<string, unknown>;
      hasSecondaryBefore?: boolean;
    }
  ) => {
    const actId = makeId('act');
    const actRef = doc(db, 'users', uid, 'actionHistory', actId);
    batch.set(actRef, {
      ownerId: uid,
      actionType: entry.actionType,
      label: entry.label.slice(0, 140),
      clientSeq: Date.now(),
      targetCollection: entry.targetCollection,
      targetDocId: entry.targetDocId,
      beforeData: entry.beforeData,
      hasBefore: entry.hasBefore,
      secondaryCollection: entry.secondaryCollection ?? '',
      secondaryDocId: entry.secondaryDocId ?? '',
      secondaryBeforeData: entry.secondaryBeforeData ?? {},
      hasSecondaryBefore: entry.hasSecondaryBefore ?? false,
      createdAt: serverTimestamp(),
    });

    const sorted = [...actionHistory].sort((a, b) => b.clientSeq - a.clientSeq);
    if (sorted.length >= 5) {
      sorted.slice(4).forEach((old) => {
        batch.delete(doc(db, 'users', uid, 'actionHistory', old.id));
      });
    }
  };

  const seedExampleToBatch = (batch: ReturnType<typeof writeBatch>, uid: string, suffix = '') => {
    const today = getTodayISO();
    const prodId = suffix ? `prod_gilet_${suffix}` : 'prod_gilet_hydratation';
    const entId = suffix ? `ent_gilet_${suffix}` : 'ent_gilet_initial';
    const cashId = suffix ? `cf_gilet_${suffix}` : 'cf_gilet_initial';
    const adId = suffix ? `ad_gilet_${suffix}` : 'ad_gilet_fb_01';

    batch.set(doc(db, 'users', uid, 'products', prodId), {
      ownerId: uid,
      reference: 'SPR-GHY-01',
      name: "Gilet d'hydratation de sport",
      category: 'Sport & Hydratation',
      origin: 'Chine',
      initialStock: 0,
      initialUnitCost: 0,
      alertThreshold: 5,
      standardSellingPrice: 8000,
      pricingNote: 'Prix standard 8 000 F ; modulable selon la quantité ou le client.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'users', uid, 'entries', entId), {
      ownerId: uid,
      receiptDate: today,
      lotNumber: 'LOT-CH-001',
      origin: 'Chine',
      productId: prodId,
      quantity: 20,
      unitPurchasePrice: 1650,
      cargoCustomsFee: 32000,
      sourceTransitOrderId: '',
      notes: 'Entrée produit : 20 unités à 1 650 F + 32 000 F douane et transport.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'users', uid, 'cashFlows', cashId), {
      ownerId: uid,
      flowDate: today,
      direction: 'out',
      category: 'achat_marchandise',
      label: "Achat & douane · Gilet d'hydratation (20 u)",
      amount: 65000,
      paymentMethod: 'Mobile Money (MTN/Moov)',
      productId: prodId,
      notes: '33 000 F marchandise + 32 000 F frais douane/transport',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'users', uid, 'adSpends', adId), {
      ownerId: uid,
      spendDate: today,
      platform: 'Facebook Ads',
      productId: prodId,
      campaignName: "Lancement Gilet d'hydratation",
      amount: 10000,
      paymentMethod: 'Mobile Money (MTN/Moov)',
      notes: 'Budget initial Facebook Ads',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  };

  const completeOnboarding: ZemoapContextValue['completeOnboarding'] = async (
    profileInput,
    includeExample
  ) => {
    const uid = requireUid();
    const path = `users/${uid}/profile/settings`;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'users', uid, 'profile', 'settings'), {
        ownerId: uid,
        storeName: profileInput.storeName.trim() || 'ZEMOAP',
        ownerName: profileInput.ownerName.trim() || user?.displayName || 'Gérant',
        logoDataUrl: profileInput.logoDataUrl || '',
        primaryColor: profileInput.primaryColor,
        secondaryColor: profileInput.secondaryColor,
        chartAccents: profileInput.chartAccents,
        initialCash: Math.max(0, Number(profileInput.initialCash) || 0),
        onboardingCompleted: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (includeExample) {
        seedExampleToBatch(batch, uid);
      }

      await batch.commit();
      notify('Boutique ZEMOAP configurée avec succès.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const updateProfile: ZemoapContextValue['updateProfile'] = async (updates) => {
    const uid = requireUid();
    if (!profile) return;
    const path = `users/${uid}/profile/settings`;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid, 'profile', 'settings'), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      notify('Paramètres enregistrés.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const addProduct: ZemoapContextValue['addProduct'] = async (input) => {
    const uid = requireUid();
    const id = makeId('prod');
    const path = `users/${uid}/products/${id}`;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'users', uid, 'products', id), {
        ...input,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      appendHistoryToBatch(batch, uid, {
        actionType: 'create',
        label: `Ajout produit · ${input.name}`,
        targetCollection: 'products',
        targetDocId: id,
        beforeData: {},
        hasBefore: false,
      });
      await batch.commit();
      notify(`Produit « ${input.name} » ajouté.`);
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const updateProduct: ZemoapContextValue['updateProduct'] = async (id, input) => {
    const uid = requireUid();
    const prev = products.find((p) => p.id === id);
    if (!prev) return;
    const path = `users/${uid}/products/${id}`;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid, 'products', id), {
        ...input,
        updatedAt: serverTimestamp(),
      });
      appendHistoryToBatch(batch, uid, {
        actionType: 'update',
        label: `Modification produit · ${input.name}`,
        targetCollection: 'products',
        targetDocId: id,
        beforeData: stripTimestamps(prev as unknown as Record<string, unknown>),
        hasBefore: true,
      });
      await batch.commit();
      notify(`Produit « ${input.name} » mis à jour.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const deleteProduct: ZemoapContextValue['deleteProduct'] = async (id) => {
    const uid = requireUid();
    const prev = products.find((p) => p.id === id);
    if (!prev) return;
    const path = `users/${uid}/products/${id}`;
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', uid, 'products', id));
      appendHistoryToBatch(batch, uid, {
        actionType: 'delete',
        label: `Suppression produit · ${prev.name}`,
        targetCollection: 'products',
        targetDocId: id,
        beforeData: stripTimestamps(prev as unknown as Record<string, unknown>),
        hasBefore: true,
      });
      await batch.commit();
      notify(`Produit « ${prev.name} » supprimé.`, 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const addTransitOrder: ZemoapContextValue['addTransitOrder'] = async (input) => {
    const uid = requireUid();
    const id = makeId('tr');
    const path = `users/${uid}/transitOrders/${id}`;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'users', uid, 'transitOrders', id), {
        ...input,
        ownerId: uid,
        transferredEntryId: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      appendHistoryToBatch(batch, uid, {
        actionType: 'create',
        label: `Commande transit · ${input.lotNumber}`,
        targetCollection: 'transitOrders',
        targetDocId: id,
        beforeData: {},
        hasBefore: false,
      });
      await batch.commit();
      notify(`Commande ${input.lotNumber} ajoutée en transit.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const updateTransitOrder: ZemoapContextValue['updateTransitOrder'] = async (id, input) => {
    const uid = requireUid();
    const prev = transitOrders.find((t) => t.id === id);
    if (!prev || prev.transferredEntryId) return;
    const path = `users/${uid}/transitOrders/${id}`;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid, 'transitOrders', id), {
        ...input,
        updatedAt: serverTimestamp(),
      });
      appendHistoryToBatch(batch, uid, {
        actionType: 'update',
        label: `Modification transit · ${input.lotNumber}`,
        targetCollection: 'transitOrders',
        targetDocId: id,
        beforeData: stripTimestamps(prev as unknown as Record<string, unknown>),
        hasBefore: true,
      });
      await batch.commit();
      notify(`Commande ${input.lotNumber} mise à jour.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const deleteTransitOrder: ZemoapContextValue['deleteTransitOrder'] = async (id) => {
    const uid = requireUid();
    const prev = transitOrders.find((t) => t.id === id);
    if (!prev) return;
    const path = `users/${uid}/transitOrders/${id}`;
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', uid, 'transitOrders', id));
      appendHistoryToBatch(batch, uid, {
        actionType: 'delete',
        label: `Suppression transit · ${prev.lotNumber}`,
        targetCollection: 'transitOrders',
        targetDocId: id,
        beforeData: stripTimestamps(prev as unknown as Record<string, unknown>),
        hasBefore: true,
      });
      await batch.commit();
      notify(`Commande ${prev.lotNumber} supprimée.`, 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const transferTransitToEntry: ZemoapContextValue['transferTransitToEntry'] = async (
    orderId,
    receiptDate
  ) => {
    const uid = requireUid();
    const order = transitOrders.find((t) => t.id === orderId);
    if (!order) return;
    if (order.transferredEntryId) {
      notify('Cette commande a déjà été transférée en stock.', 'error');
      return;
    }

    const entryId = makeId('ent');
    const path = `users/${uid}/transitOrders/${orderId}`;
    const today = getTodayISO();
    const effectiveDate = receiptDate || (order.expectedArrivalDate <= today ? order.expectedArrivalDate : today);

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'users', uid, 'entries', entryId), {
        ownerId: uid,
        receiptDate: effectiveDate,
        lotNumber: order.lotNumber,
        origin: order.origin,
        productId: order.productId,
        quantity: order.quantity,
        unitPurchasePrice: order.unitPurchasePrice,
        cargoCustomsFee: order.cargoCustomsFee,
        sourceTransitOrderId: orderId,
        notes: order.notes ? `Transféré du transit (${order.lotNumber}) — ${order.notes}` : `Transféré du transit (${order.lotNumber})`,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', uid, 'transitOrders', orderId), {
        transferredEntryId: entryId,
        updatedAt: serverTimestamp(),
      });
      appendHistoryToBatch(batch, uid, {
        actionType: 'transfer',
        label: `Transfert transit → entrée produit · ${order.lotNumber}`,
        targetCollection: 'transitOrders',
        targetDocId: orderId,
        beforeData: stripTimestamps(order as unknown as Record<string, unknown>),
        hasBefore: true,
        secondaryCollection: 'entries',
        secondaryDocId: entryId,
        secondaryBeforeData: {},
        hasSecondaryBefore: false,
      });
      await batch.commit();
      notify(`Lot ${order.lotNumber} transféré vers les Entrées de produits.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const addEntry: ZemoapContextValue['addEntry'] = async (
    input,
    alsoRecordCashOut = false,
    paymentMethod = 'Espèces'
  ) => {
    const uid = requireUid();
    const id = makeId('ent');
    const path = `users/${uid}/entries/${id}`;
    const totalLanded = input.quantity * input.unitPurchasePrice + input.cargoCustomsFee;
    const prodName = products.find((p) => p.id === input.productId)?.name || 'Produit';

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'users', uid, 'entries', id), {
        ...input,
        ownerId: uid,
        sourceTransitOrderId: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (alsoRecordCashOut && totalLanded > 0) {
        const cfId = makeId('cf');
        batch.set(doc(db, 'users', uid, 'cashFlows', cfId), {
          ownerId: uid,
          flowDate: input.receiptDate,
          direction: 'out',
          category: 'achat_marchandise',
          label: `Achat stock · ${prodName} (${input.lotNumber})`,
          amount: totalLanded,
          paymentMethod,
          productId: input.productId,
          notes: `Déduit automatiquement lors de l'entrée produit ${input.lotNumber}`,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      appendHistoryToBatch(batch, uid, {
        actionType: 'create',
        label: `Entrée produit · ${input.lotNumber} (${input.quantity} u)`,
        targetCollection: 'entries',
        targetDocId: id,
        beforeData: {},
        hasBefore: false,
      });
      await batch.commit();
      notify(`Entrée produit ${input.lotNumber} enregistrée.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const updateEntry: ZemoapContextValue['updateEntry'] = async (id, input) => {
    const uid = requireUid();
    const prev = entries.find((e) => e.id === id);
    if (!prev) return;
    const path = `users/${uid}/entries/${id}`;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid, 'entries', id), {
        ...input,
        updatedAt: serverTimestamp(),
      });
      appendHistoryToBatch(batch, uid, {
        actionType: 'update',
        label: `Modification entrée produit · ${input.lotNumber}`,
        targetCollection: 'entries',
        targetDocId: id,
        beforeData: stripTimestamps(prev as unknown as Record<string, unknown>),
        hasBefore: true,
      });
      await batch.commit();
      notify(`Entrée ${input.lotNumber} modifiée.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const deleteEntry: ZemoapContextValue['deleteEntry'] = async (id) => {
    const uid = requireUid();
    const prev = entries.find((e) => e.id === id);
    if (!prev) return;
    const path = `users/${uid}/entries/${id}`;
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', uid, 'entries', id));
      appendHistoryToBatch(batch, uid, {
        actionType: 'delete',
        label: `Suppression entrée produit · ${prev.lotNumber}`,
        targetCollection: 'entries',
        targetDocId: id,
        beforeData: stripTimestamps(prev as unknown as Record<string, unknown>),
        hasBefore: true,
      });
      await batch.commit();
      notify(`Entrée ${prev.lotNumber} supprimée.`, 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const addExit: ZemoapContextValue['addExit'] = async (input) => {
    const uid = requireUid();
    const id = makeId('ex');
    const path = `users/${uid}/exits/${id}`;
    const prodName = products.find((p) => p.id === input.productId)?.name || 'Produit';
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'users', uid, 'exits', id), {
        ...input,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      appendHistoryToBatch(batch, uid, {
        actionType: 'create',
        label: `Sortie produit · ${prodName} (${input.quantity} u)`,
        targetCollection: 'exits',
        targetDocId: id,
        beforeData: {},
        hasBefore: false,
      });
      await batch.commit();
      notify(`Sortie produit enregistrée (${input.quantity} × ${prodName}).`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const updateExit: ZemoapContextValue['updateExit'] = async (id, input) => {
    const uid = requireUid();
    const prev = exits.find((x) => x.id === id);
    if (!prev) return;
    const path = `users/${uid}/exits/${id}`;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid, 'exits', id), {
        ...input,
        updatedAt: serverTimestamp(),
      });
      appendHistoryToBatch(batch, uid, {
        actionType: 'update',
        label: `Modification sortie produit · ${input.quantity} u`,
        targetCollection: 'exits',
        targetDocId: id,
        beforeData: stripTimestamps(prev as unknown as Record<string, unknown>),
        hasBefore: true,
      });
      await batch.commit();
      notify('Sortie produit mise à jour.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const deleteExit: ZemoapContextValue['deleteExit'] = async (id) => {
    const uid = requireUid();
    const prev = exits.find((x) => x.id === id);
    if (!prev) return;
    const path = `users/${uid}/exits/${id}`;
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', uid, 'exits', id));
      appendHistoryToBatch(batch, uid, {
        actionType: 'delete',
        label: `Suppression sortie produit · ${prev.quantity} u`,
        targetCollection: 'exits',
        targetDocId: id,
        beforeData: stripTimestamps(prev as unknown as Record<string, unknown>),
        hasBefore: true,
      });
      await batch.commit();
      notify('Sortie produit supprimée.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const addCashFlow: ZemoapContextValue['addCashFlow'] = async (input) => {
    const uid = requireUid();
    const id = makeId('cf');
    const path = `users/${uid}/cashFlows/${id}`;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'users', uid, 'cashFlows', id), {
        ...input,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      appendHistoryToBatch(batch, uid, {
        actionType: 'create',
        label: `${input.direction === 'in' ? "Entrée d'argent" : "Sortie d'argent"} · ${input.label}`,
        targetCollection: 'cashFlows',
        targetDocId: id,
        beforeData: {},
        hasBefore: false,
      });
      await batch.commit();
      notify(
        `${input.direction === 'in' ? "Entrée d'argent" : "Sortie d'argent"} enregistrée.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const updateCashFlow: ZemoapContextValue['updateCashFlow'] = async (id, input) => {
    const uid = requireUid();
    const prev = cashFlows.find((c) => c.id === id);
    if (!prev) return;
    const path = `users/${uid}/cashFlows/${id}`;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid, 'cashFlows', id), {
        ...input,
        updatedAt: serverTimestamp(),
      });
      appendHistoryToBatch(batch, uid, {
        actionType: 'update',
        label: `Modification mouvement argent · ${input.label}`,
        targetCollection: 'cashFlows',
        targetDocId: id,
        beforeData: stripTimestamps(prev as unknown as Record<string, unknown>),
        hasBefore: true,
      });
      await batch.commit();
      notify("Mouvement d'argent mis à jour.");
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const deleteCashFlow: ZemoapContextValue['deleteCashFlow'] = async (id) => {
    const uid = requireUid();
    const prev = cashFlows.find((c) => c.id === id);
    if (!prev) return;
    const path = `users/${uid}/cashFlows/${id}`;
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', uid, 'cashFlows', id));
      appendHistoryToBatch(batch, uid, {
        actionType: 'delete',
        label: `Suppression mouvement argent · ${prev.label}`,
        targetCollection: 'cashFlows',
        targetDocId: id,
        beforeData: stripTimestamps(prev as unknown as Record<string, unknown>),
        hasBefore: true,
      });
      await batch.commit();
      notify("Mouvement d'argent supprimé.", 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const addAdSpend: ZemoapContextValue['addAdSpend'] = async (input) => {
    const uid = requireUid();
    const id = makeId('ad');
    const path = `users/${uid}/adSpends/${id}`;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'users', uid, 'adSpends', id), {
        ...input,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      appendHistoryToBatch(batch, uid, {
        actionType: 'create',
        label: `Publicité · ${input.platform} (${input.campaignName})`,
        targetCollection: 'adSpends',
        targetDocId: id,
        beforeData: {},
        hasBefore: false,
      });
      await batch.commit();
      notify(`Dépense publicitaire (${input.platform}) enregistrée.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const updateAdSpend: ZemoapContextValue['updateAdSpend'] = async (id, input) => {
    const uid = requireUid();
    const prev = adSpends.find((a) => a.id === id);
    if (!prev) return;
    const path = `users/${uid}/adSpends/${id}`;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid, 'adSpends', id), {
        ...input,
        updatedAt: serverTimestamp(),
      });
      appendHistoryToBatch(batch, uid, {
        actionType: 'update',
        label: `Modification pub · ${input.campaignName}`,
        targetCollection: 'adSpends',
        targetDocId: id,
        beforeData: stripTimestamps(prev as unknown as Record<string, unknown>),
        hasBefore: true,
      });
      await batch.commit();
      notify('Dépense publicitaire mise à jour.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const deleteAdSpend: ZemoapContextValue['deleteAdSpend'] = async (id) => {
    const uid = requireUid();
    const prev = adSpends.find((a) => a.id === id);
    if (!prev) return;
    const path = `users/${uid}/adSpends/${id}`;
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', uid, 'adSpends', id));
      appendHistoryToBatch(batch, uid, {
        actionType: 'delete',
        label: `Suppression pub · ${prev.campaignName}`,
        targetCollection: 'adSpends',
        targetDocId: id,
        beforeData: stripTimestamps(prev as unknown as Record<string, unknown>),
        hasBefore: true,
      });
      await batch.commit();
      notify('Dépense publicitaire supprimée.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const undoLastAction = async () => {
    const uid = requireUid();
    const latest = sortedHistory[0];
    if (!latest) return;
    const path = `users/${uid}/actionHistory/${latest.id}`;
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', uid, 'actionHistory', latest.id));

      if (latest.actionType === 'create') {
        batch.delete(doc(db, 'users', uid, latest.targetCollection, latest.targetDocId));
      } else if (latest.actionType === 'update' && latest.hasBefore) {
        batch.update(doc(db, 'users', uid, latest.targetCollection, latest.targetDocId), {
          ...latest.beforeData,
          updatedAt: serverTimestamp(),
        });
      } else if (latest.actionType === 'delete' && latest.hasBefore) {
        batch.set(doc(db, 'users', uid, latest.targetCollection, latest.targetDocId), {
          ...latest.beforeData,
          ownerId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else if (latest.actionType === 'transfer') {
        if (latest.secondaryDocId) {
          batch.delete(doc(db, 'users', uid, 'entries', latest.secondaryDocId));
        }
        batch.update(doc(db, 'users', uid, 'transitOrders', latest.targetDocId), {
          transferredEntryId: '',
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      notify(`Action annulée : ${latest.label}`, 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const resetAllData = async (includeBranding: boolean) => {
    const uid = requireUid();
    const path = `users/${uid}`;
    try {
      const refs = [
        ...transitOrders.map((d) => doc(db, 'users', uid, 'transitOrders', d.id)),
        ...entries.map((d) => doc(db, 'users', uid, 'entries', d.id)),
        ...exits.map((d) => doc(db, 'users', uid, 'exits', d.id)),
        ...cashFlows.map((d) => doc(db, 'users', uid, 'cashFlows', d.id)),
        ...adSpends.map((d) => doc(db, 'users', uid, 'adSpends', d.id)),
        ...products.map((d) => doc(db, 'users', uid, 'products', d.id)),
        ...actionHistory.map((d) => doc(db, 'users', uid, 'actionHistory', d.id)),
      ];

      for (let i = 0; i < refs.length; i += 350) {
        const batch = writeBatch(db);
        refs.slice(i, i + 350).forEach((r) => batch.delete(r));
        await batch.commit();
      }

      if (profile) {
        const batch = writeBatch(db);
        batch.update(doc(db, 'users', uid, 'profile', 'settings'), {
          initialCash: 0,
          ...(includeBranding
            ? {
                storeName: 'ZEMOAP',
                logoDataUrl: '',
                primaryColor: DEFAULT_PROFILE.primaryColor,
                secondaryColor: DEFAULT_PROFILE.secondaryColor,
                chartAccents: DEFAULT_CHART_ACCENTS,
              }
            : {}),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      }
      notify('Toutes les données commerciales ont été réinitialisées à zéro.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const loadSingleExample = async () => {
    const uid = requireUid();
    const path = `users/${uid}/products`;
    try {
      const batch = writeBatch(db);
      seedExampleToBatch(batch, uid, String(Date.now()).slice(-6));
      await batch.commit();
      notify("Exemple initial « Gilet d'hydratation de sport » chargé.");
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  return (
    <ZemoapContext.Provider
      value={{
        user,
        emailVerified,
        authLoading,
        dataLoading,
        profile,
        products,
        transitOrders,
        entries,
        exits,
        cashFlows,
        adSpends,
        actionHistory: sortedHistory,
        periodFilter,
        setPeriodFilter,
        chartYear,
        setChartYear,
        ...analytics,
        toasts,
        notify,
        signInWithEmail,
        signUpWithEmail,
        sendPasswordReset,
        resendVerificationEmail,
        refreshEmailVerification,
        logout,
        completeOnboarding,
        updateProfile,
        addProduct,
        updateProduct,
        deleteProduct,
        addTransitOrder,
        updateTransitOrder,
        deleteTransitOrder,
        transferTransitToEntry,
        addEntry,
        updateEntry,
        deleteEntry,
        addExit,
        updateExit,
        deleteExit,
        addCashFlow,
        updateCashFlow,
        deleteCashFlow,
        addAdSpend,
        updateAdSpend,
        deleteAdSpend,
        undoLastAction,
        resetAllData,
        loadSingleExample,
      }}
    >
      {children}
    </ZemoapContext.Provider>
  );
}

export function useZemoap(): ZemoapContextValue {
  const ctx = useContext(ZemoapContext);
  if (!ctx) throw new Error('useZemoap doit être utilisé à l’intérieur de ZemoapProvider.');
  return ctx;
}
