import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  Boxes,
  CalendarRange,
  ChevronDown,
  LogOut,
  Search,
  Settings,
  Undo2,
} from 'lucide-react';
import { useZemoap } from '../context/ZemoapContext';
import type { AppView } from '../types/zemoap';
import { formatTodayLongFR } from '../utils/calculations';

interface LayoutShellProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onInspectProduct: (productId: string) => void;
  children: React.ReactNode;
}

const VIEW_TITLES: Record<AppView, string> = {
  dashboard: 'Tableau de bord',
  stock: 'Stock & Transit',
  transit: 'Stock & Transit',
  movements: 'Flux & Caisse',
  cashflows: 'Flux & Caisse',
  ads: 'Flux & Caisse',
  reports: 'Rapports',
  settings: 'Paramètres',
};

function isLightHexColor(hex?: string): boolean {
  if (!hex) return false;
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  if ([r, g, b].some(Number.isNaN)) return false;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.62;
}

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
    actionHistory,
    undoLastAction,
    logout,
    toasts,
  } = useZemoap();

  const [searchQuery, setSearchQuery] = useState('');
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [undoBusy, setUndoBusy] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAlertsOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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

  const dockItems: Array<{
    id: AppView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    isActive: boolean;
    badge?: number;
  }> = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: BarChart3,
      isActive: activeView === 'dashboard',
    },
    {
      id: 'stock',
      label: 'Stock & Transit',
      icon: Boxes,
      isActive: activeView === 'stock' || activeView === 'transit',
      badge: arrivedWaiting.length > 0 ? arrivedWaiting.length : undefined,
    },
    {
      id: 'movements',
      label: 'Flux & Caisse',
      icon: ArrowLeftRight,
      isActive:
        activeView === 'movements' || activeView === 'cashflows' || activeView === 'ads',
    },
    {
      id: 'reports',
      label: 'Rapports',
      icon: CalendarRange,
      isActive: activeView === 'reports',
    },
  ];

  const storeInitial = (profile?.storeName || 'Z').slice(0, 1).toUpperCase();
  const dockUsesDarkInk = isLightHexColor(profile?.primaryColor);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Bandeau supérieur épuré */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/75 px-5 sm:px-7 lg:px-8 py-3.5 flex items-center justify-between gap-4 zemoap-page-container">
        <div className="flex items-center gap-3.5 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            title={profile?.storeName || 'ZEMOAP'}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer group"
          >
            {profile?.logoDataUrl ? (
              <img
                src={profile.logoDataUrl}
                alt={profile.storeName}
                className="w-9 h-9 rounded-xl object-contain border border-slate-200/80 bg-white p-0.5 shrink-0 transition-transform duration-150 group-hover:scale-105"
              />
            ) : (
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-extrabold text-sm shrink-0 transition-transform duration-150 group-hover:scale-105 shadow-xs"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                {storeInitial}
              </div>
            )}
          </button>

          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate tracking-tight">
              {VIEW_TITLES[activeView]}
            </h1>
            <p className="text-xs font-normal text-slate-500 capitalize truncate">
              {profile?.storeName || 'ZEMOAP'} · {formatTodayLongFR()}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <div className="relative hidden md:block w-60 lg:w-64">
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

          <button
            type="button"
            disabled={actionHistory.length === 0 || undoBusy}
            onClick={handleUndo}
            title={
              actionHistory[0]
                ? `Annuler : ${actionHistory[0].label}`
                : 'Aucune action récente à annuler'
            }
            aria-label="Annuler la dernière action"
            className="relative p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-[var(--brand-primary-tint)] hover:border-[var(--brand-primary-border)] hover:text-[var(--brand-primary)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer zemoap-icon-btn"
          >
            <Undo2 className="w-4 h-4" />
            {actionHistory.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full text-[10px] font-bold bg-slate-800 text-white flex items-center justify-center font-mono-num">
                {actionHistory.length}
              </span>
            )}
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen(false);
                setAlertsOpen((o) => !o);
              }}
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
                <div className="absolute right-0 mt-2 w-[min(20rem,calc(100vw-48px))] bg-white border border-slate-200 rounded-xl shadow-lg z-40 p-3 space-y-2">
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

          {/* Bouton Profil minimaliste en haut à droite */}
          <div className="relative pl-1.5 sm:pl-2 border-l border-slate-200/80">
            <button
              type="button"
              onClick={() => {
                setAlertsOpen(false);
                setProfileOpen((o) => !o);
              }}
              aria-haspopup="menu"
              aria-expanded={profileOpen}
              aria-label="Profil de la boutique"
              className={`inline-flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full border transition-colors cursor-pointer ${
                profileOpen || activeView === 'settings'
                  ? 'bg-[var(--brand-primary-tint)] border-[var(--brand-primary-border)]'
                  : 'bg-white border-slate-200/90 hover:bg-slate-50 hover:border-slate-300'
              }`}
            >
              {profile?.logoDataUrl ? (
                <img
                  src={profile.logoDataUrl}
                  alt={profile.storeName || 'Logo boutique'}
                  className="w-7 h-7 rounded-full object-contain border border-slate-200/70 bg-white p-0.5 shrink-0"
                />
              ) : (
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                  style={{ backgroundColor: 'var(--brand-secondary)' }}
                >
                  {storeInitial}
                </div>
              )}
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-150 shrink-0 ${
                  profileOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {profileOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setProfileOpen(false)}
                  aria-hidden="true"
                />
                <div
                  role="menu"
                  aria-label="Menu profil de la boutique"
                  className="absolute right-0 mt-2 w-[min(17.5rem,calc(100vw-48px))] bg-white border border-slate-200 rounded-2xl shadow-xl z-40 overflow-hidden"
                >
                  <div className="px-4 py-3.5 bg-slate-50/75 border-b border-slate-100 space-y-2.5">
                    <div className="text-[11px] font-medium text-slate-400">
                      Profil de la boutique
                    </div>
                    <div className="flex items-center gap-3 min-w-0">
                      {profile?.logoDataUrl ? (
                        <img
                          src={profile.logoDataUrl}
                          alt={profile.storeName || 'Logo boutique'}
                          className="w-10 h-10 rounded-xl object-contain border border-slate-200/80 bg-white p-0.5 shrink-0"
                        />
                      ) : (
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-extrabold text-sm shrink-0"
                          style={{ backgroundColor: 'var(--brand-primary)' }}
                        >
                          {storeInitial}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 truncate">
                          {profile?.storeName || 'ZEMOAP'}
                        </div>
                        <div className="text-xs font-medium text-slate-600 truncate">
                          {profile?.ownerName || user?.displayName || 'Gérant'}
                        </div>
                        {user?.email && (
                          <div className="text-[11px] font-light text-slate-400 truncate">
                            {user.email}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="p-1.5 space-y-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileOpen(false);
                        onNavigate('settings');
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                        activeView === 'settings'
                          ? 'bg-[var(--brand-primary-tint)] text-[var(--brand-primary)] font-semibold'
                          : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <Settings className="w-4 h-4 shrink-0" />
                      <span>Paramètres</span>
                    </button>

                    <div className="my-1 border-t border-slate-100" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 shrink-0" />
                      <span>Se déconnecter</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Contenu principal avec padding-bottom suffisant pour ne rien masquer sous le Dock */}
      <main className="flex-1 px-5 pt-6 pb-28 sm:px-7 sm:pt-7 sm:pb-28 lg:px-8 lg:pt-8 lg:pb-28 max-w-[1440px] w-full mx-auto zemoap-main-content">
        {children}
      </main>

      {/* Dock flottant Liquid Glass teinté couleur principale */}
      <div className="fixed bottom-4 sm:bottom-6 left-4 right-4 z-40 flex justify-center pointer-events-none zemoap-dock-wrap">
        <nav
          aria-label="Navigation principale"
          className="zemoap-dock pointer-events-auto max-w-full overflow-x-auto sm:overflow-visible zemoap-no-scrollbar px-2 py-1.5 sm:px-3.5 sm:py-2"
        >
          <div className="flex items-center justify-center gap-0.5 sm:gap-2 w-max">
            {dockItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.isActive;
              const activeTextClass = dockUsesDarkInk ? 'text-slate-950' : 'text-white';
              const inactiveTextClass = dockUsesDarkInk
                ? 'text-slate-800/80 hover:text-slate-950 hover:bg-black/[0.08]'
                : 'text-white/80 hover:text-white hover:bg-white/[0.14]';
              const activePillStyle = dockUsesDarkInk
                ? {
                    backgroundColor: 'rgba(15, 23, 42, 0.12)',
                    boxShadow:
                      'inset 0 1px 0 rgba(255, 255, 255, 0.45), 0 4px 12px -4px rgba(15, 23, 42, 0.18)',
                    border: '1px solid rgba(15, 23, 42, 0.18)',
                  }
                : {
                    backgroundColor: 'rgba(255, 255, 255, 0.22)',
                    boxShadow:
                      'inset 0 1px 0 rgba(255, 255, 255, 0.42), 0 6px 16px -6px rgba(15, 23, 42, 0.28)',
                    border: '1px solid rgba(255, 255, 255, 0.34)',
                  };

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`zemoap-dock-item group relative flex flex-col items-center justify-center gap-1 px-2.5 py-2 sm:px-4 sm:py-2 rounded-2xl cursor-pointer active:scale-95 shrink-0 min-h-[48px] ${
                    isActive ? activeTextClass : inactiveTextClass
                  }`}
                  style={
                    isActive
                      ? activePillStyle
                      : {
                          border: '1px solid transparent',
                        }
                  }
                >
                  <span className="relative inline-flex items-center justify-center">
                    <span className="inline-flex items-center justify-center transition-transform duration-150 sm:group-hover:-translate-y-0.5 sm:group-hover:scale-110">
                      <Icon className="w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" />
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-1 rounded-full text-[9px] font-bold font-mono-num flex items-center justify-center shadow-xs ${
                          dockUsesDarkInk
                            ? 'bg-slate-900 text-white'
                            : 'bg-white text-slate-900'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </span>

                  <span
                    className={`text-[11px] sm:text-[12px] font-medium whitespace-nowrap leading-none tracking-[-0.01em] ${
                      isActive
                        ? dockUsesDarkInk
                          ? 'text-slate-950'
                          : 'text-white drop-shadow-[0_1px_1px_rgba(15,23,42,0.18)]'
                        : dockUsesDarkInk
                          ? 'text-slate-800/80 group-hover:text-slate-950'
                          : 'text-white/80 group-hover:text-white'
                    }`}
                  >
                    {item.label}
                  </span>

                  {/* Indicateur lumineux sous le titre actif */}
                  <span
                    aria-hidden="true"
                    className={`h-1 rounded-full transition-all duration-200 ${
                      isActive ? 'w-4 opacity-100' : 'w-0 opacity-0'
                    }`}
                    style={
                      isActive
                        ? dockUsesDarkInk
                          ? {
                              backgroundColor: '#0f172a',
                              boxShadow: '0 0 6px rgba(15, 23, 42, 0.35)',
                            }
                          : {
                              backgroundColor: '#ffffff',
                              boxShadow: '0 0 8px rgba(255, 255, 255, 0.9)',
                            }
                        : undefined
                    }
                  />
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Notifications positionnées au-dessus du Dock */}
      {toasts.length > 0 && (
        <div className="fixed bottom-24 sm:bottom-28 left-6 right-6 sm:left-auto sm:right-6 z-50 flex flex-col gap-2 sm:max-w-sm">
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
