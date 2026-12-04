import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Bell,
  Boxes,
  CalendarRange,
  LogOut,
  Megaphone,
  Menu,
  Search,
  Settings,
  Truck,
  Undo2,
  Wallet,
  X,
} from 'lucide-react';
import { useZemoap } from '../context/ZemoapContext';
import type { AppView } from '../types/zemoap';
import { formatFCFA, formatTodayLongFR } from '../utils/calculations';

interface LayoutShellProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onInspectProduct: (productId: string) => void;
  children: React.ReactNode;
}

const VIEW_TITLES: Record<AppView, string> = {
  dashboard: 'Tableau de bord',
  stock: 'Stock & Catalogue produits',
  transit: 'Commandes en cours (Transit)',
  movements: 'Entrées & Sorties de produits',
  cashflows: "Entrées & Sorties d'argent (Caisse)",
  ads: 'Publicité Ads (FCFA)',
  reports: 'Rapports & Export PDF',
  settings: 'Paramètres, Thème & Sécurité',
};

export function LayoutShell({
  activeView,
  onNavigate,
  onInspectProduct,
  children,
}: LayoutShellProps) {
  const {
    user,
    profile,
    computedProducts,
    computedTransit,
    summary,
    actionHistory,
    undoLastAction,
    logout,
    toasts,
  } = useZemoap();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [undoBusy, setUndoBusy] = useState(false);

  const arrivedWaiting = useMemo(
    () => computedTransit.filter((t) => t.status === 'ARRIVÉ'),
    [computedTransit]
  );

  const lowStockItems = useMemo(
    () => computedProducts.filter((p) => p.stockStatus !== 'En stock'),
    [computedProducts]
  );

  const alertCount = arrivedWaiting.length + lowStockItems.length;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return computedProducts
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.reference.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.origin.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [searchQuery, computedProducts]);

  const handleUndo = async () => {
    if (actionHistory.length === 0 || undoBusy) return;
    setUndoBusy(true);
    try {
      await undoLastAction();
    } finally {
      setUndoBusy(false);
    }
  };

  const navGroups: Array<{
    title: string;
    items: Array<{
      id: AppView;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: number;
    }>;
  }> = [
    {
      title: 'MENU',
      items: [
        { id: 'dashboard', label: 'Tableau de bord', icon: BarChart3 },
        { id: 'stock', label: 'Stock & Produits', icon: Boxes },
      ],
    },
    {
      title: 'FLUX PRODUITS (STOCK)',
      items: [
        {
          id: 'transit',
          label: 'Commandes en cours',
          icon: Truck,
          badge: arrivedWaiting.length > 0 ? arrivedWaiting.length : undefined,
        },
        { id: 'movements', label: 'Entrées & Sorties produits', icon: ArrowUpRight },
      ],
    },
    {
      title: "FLUX D'ARGENT (CAISSE)",
      items: [
        { id: 'cashflows', label: "Entrées & Sorties d'argent", icon: Wallet },
        { id: 'ads', label: 'Publicité Ads', icon: Megaphone },
        { id: 'reports', label: 'Rapports', icon: CalendarRange },
      ],
    },
    {
      title: 'OUTILS & PARAMÈTRES',
      items: [{ id: 'settings', label: 'Paramètres & Thème', icon: Settings }],
    },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/80 w-64 select-none">
      {/* Logo & Nom Entreprise */}
      <div className="px-5 py-5 border-b border-slate-100 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            onNavigate('dashboard');
            setMobileOpen(false);
          }}
          className="flex items-center gap-3 min-w-0 text-left cursor-pointer group"
        >
          {profile?.logoDataUrl ? (
            <img
              src={profile.logoDataUrl}
              alt={profile.storeName}
              className="w-10 h-10 rounded-xl object-contain border border-slate-200/80 bg-white p-0.5 shrink-0 transition-transform duration-150 group-hover:scale-105"
            />
          ) : (
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-extrabold text-lg shrink-0 transition-transform duration-150 group-hover:scale-105"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              {(profile?.storeName || 'Z').slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900 truncate tracking-tight">
              {profile?.storeName || 'ZEMOAP'}
            </div>
            <div className="text-[11px] font-normal text-slate-500 truncate">
              Gestion & Rentabilité
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          aria-label="Fermer le menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3.5 py-5 space-y-6">
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1.5">
            <div className="px-3 text-[10px] font-semibold tracking-wider text-slate-400">
              {group.title}
            </div>
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id);
                    setMobileOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-all duration-150 cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'text-white font-semibold shadow-xs hover:brightness-95'
                      : 'text-slate-600 font-medium hover:text-[var(--brand-primary)] hover:bg-[var(--brand-primary-tint)] hover:translate-x-0.5'
                  }`}
                  style={isActive ? { backgroundColor: 'var(--brand-primary)' } : undefined}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded-md font-semibold ${
                        isActive ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Bloc résumé & Annulation rapide en bas */}
      <div className="p-4 border-t border-slate-100 space-y-3">
        <button
          type="button"
          onClick={() => {
            onNavigate('cashflows');
            setMobileOpen(false);
          }}
          className="w-full text-left rounded-xl bg-slate-50/80 border border-slate-200/80 p-3.5 space-y-1 cursor-pointer zemoap-card-interactive"
        >
          <div className="text-[11px] font-normal text-slate-500">Point Total en Caisse</div>
          <div
            className={`text-base font-extrabold font-mono-num ${
              summary.cashBalance >= 0 ? 'text-slate-900' : 'text-rose-600'
            }`}
          >
            {formatFCFA(summary.cashBalance)}
          </div>
          <div className="text-[11px] font-normal text-slate-500 font-mono-num">
            Stock : {formatFCFA(summary.availableStockValue)}
          </div>
        </button>

        <button
          type="button"
          disabled={actionHistory.length === 0 || undoBusy}
          onClick={handleUndo}
          title={
            actionHistory[0]
              ? `Annuler : ${actionHistory[0].label}`
              : 'Aucune action récente à annuler'
          }
          className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border border-slate-200/80 text-xs font-medium text-slate-700 bg-white disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer zemoap-btn-secondary"
        >
          <span className="inline-flex items-center gap-1.5 truncate">
            <Undo2 className="w-3.5 h-3.5 shrink-0" />
            <span>{undoBusy ? 'Annulation...' : 'Annuler action'}</span>
          </span>
          <span className="font-mono-num font-semibold text-[11px] text-slate-500 shrink-0">
            {actionHistory.length}/5
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200/75 px-5 sm:px-7 lg:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2.5 rounded-xl border border-slate-200/80 text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
              aria-label="Ouvrir le menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate tracking-tight">
                {VIEW_TITLES[activeView]}
              </h1>
              <p className="text-xs font-normal text-slate-500 capitalize truncate">
                {formatTodayLongFR()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div className="relative hidden md:block w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un produit..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-slate-400"
              />
              {searchResults.length > 0 && (
                <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-40">
                  {searchResults.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onInspectProduct(p.id);
                        setSearchQuery('');
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-[var(--brand-primary-tint)] transition-colors flex items-center justify-between gap-2 text-xs border-b border-slate-100 last:border-0 cursor-pointer group"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 group-hover:text-[var(--brand-primary)] transition-colors truncate">
                          {p.name}
                        </div>
                        <div className="text-[11px] font-light text-slate-500">
                          {p.reference} · {p.origin}
                        </div>
                      </div>
                      <span className="font-mono-num font-semibold text-slate-700 shrink-0">
                        {p.availableStock} u
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setAlertsOpen((o) => !o)}
                className="relative p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-[var(--brand-primary-tint)] hover:border-[var(--brand-primary-border)] hover:text-[var(--brand-primary)] cursor-pointer zemoap-icon-btn"
                aria-label="Alertes stock et transit"
              >
                <Bell className="w-4 h-4" />
                {alertCount > 0 && (
                  <span
                    className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold text-white flex items-center justify-center font-mono-num"
                    style={{ backgroundColor: 'var(--brand-primary)' }}
                  >
                    {alertCount}
                  </span>
                )}
              </button>

              {alertsOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setAlertsOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-lg z-40 p-3 space-y-2">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-semibold text-slate-900">
                        Alertes opérationnelles ({alertCount})
                      </span>
                      <button
                        type="button"
                        onClick={() => setAlertsOpen(false)}
                        className="text-xs text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        Fermer
                      </button>
                    </div>
                    {alertCount === 0 ? (
                      <p className="text-xs font-light text-slate-500 px-1 py-3">
                        Tout est nominal : aucune rupture ni commande en attente de transfert.
                      </p>
                    ) : (
                      <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                        {arrivedWaiting.map((tr) => (
                          <button
                            key={tr.id}
                            type="button"
                            onClick={() => {
                              setAlertsOpen(false);
                              onNavigate('transit');
                            }}
                            className="w-full text-left py-2 px-1.5 hover:bg-slate-50 rounded-lg cursor-pointer"
                          >
                            <div className="text-xs font-semibold text-amber-700">
                              Arrivage prêt à transférer · {tr.lotNumber}
                            </div>
                            <div className="text-[11px] font-light text-slate-600">
                              {tr.productName} ({tr.quantity} u)
                            </div>
                          </button>
                        ))}
                        {lowStockItems.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setAlertsOpen(false);
                              onInspectProduct(p.id);
                            }}
                            className="w-full text-left py-2 px-1.5 hover:bg-slate-50 rounded-lg cursor-pointer"
                          >
                            <div
                              className={`text-xs font-semibold ${
                                p.stockStatus === 'Rupture' ? 'text-rose-600' : 'text-amber-700'
                              }`}
                            >
                              {p.stockStatus} · {p.name}
                            </div>
                            <div className="text-[11px] text-slate-600 font-mono-num">
                              Disponible : {p.availableStock} u (seuil : {p.alertThreshold})
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={profile?.ownerName || 'Profil'}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover border border-slate-200"
                />
              ) : (
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold"
                  style={{ backgroundColor: 'var(--brand-secondary)' }}
                >
                  {(profile?.ownerName || 'U').slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="hidden sm:block text-left max-w-[130px]">
                <div className="text-xs font-semibold text-slate-900 truncate">
                  {profile?.ownerName || user?.displayName || 'Gérant'}
                </div>
                <div className="text-[11px] font-light text-slate-500 truncate">{user?.email}</div>
              </div>
              <button
                type="button"
                onClick={logout}
                title="Se déconnecter"
                aria-label="Se déconnecter"
                className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer zemoap-icon-btn"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-5 py-6 sm:px-7 sm:py-7 lg:px-8 lg:py-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {toasts.length > 0 && (
        <div className="fixed bottom-5 left-5 right-5 sm:left-auto sm:right-6 z-50 flex flex-col gap-2 sm:max-w-sm">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`px-4 py-3 rounded-xl border text-xs font-medium shadow-md bg-white ${
                t.tone === 'error'
                  ? 'border-rose-200 text-rose-700'
                  : t.tone === 'info'
                    ? 'border-slate-200 text-slate-800'
                    : 'border-emerald-200 text-emerald-800'
              }`}
            >
              {t.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
