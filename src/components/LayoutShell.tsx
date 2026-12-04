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
  const ownerInitials = (profile?.ownerName || user?.displayName || profile?.storeName || 'Z')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.slice(0, 1).toUpperCase())
    .join('') || storeInitial;
  const dockUsesDarkInk = isLightHexColor(profile?.primaryColor);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1A1B23] flex flex-col">
      {/* En-tête minimaliste (maquette) */}
      <header className="relative z-30 max-w-5xl w-full mx-auto px-5 sm:px-6 pt-5 sm:pt-6 pb-2 flex items-center justify-between gap-3 zemoap-page-container">
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          title={profile?.storeName || 'ZEMOAP'}
          className="flex items-center gap-2.5 sm:gap-3 min-w-0 text-left cursor-pointer group"
        >
          {profile?.logoDataUrl ? (
            <img
              src={profile.logoDataUrl}
              alt={profile.storeName}
              className="w-10 h-10 rounded-2xl object-contain border border-slate-200/70 bg-white p-0.5 shrink-0 shadow-sm transition-transform duration-150 group-hover:scale-105"
            />
          ) : (
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-sm transition-transform duration-150 group-hover:scale-105"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              {storeInitial}
            </div>
          )}
          <div className="min-w-0">
            <span className="block text-sm sm:text-base font-semibold text-[#1A1B23] leading-tight truncate">
              {profile?.storeName || 'ZEMOAP'}
            </span>
            <span className="block text-xs text-[#434655] truncate">
              {VIEW_TITLES[activeView]}
            </span>
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <div className="relative hidden lg:block w-52">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher..."
              className="w-full pl-8 pr-3 py-1.5 text-xs zemoap-glass rounded-full focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary-ring)]"
            />
            {searchResults.length > 0 && (
              <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden z-40">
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

          {actionHistory.length > 0 && (
            <button
              type="button"
              disabled={undoBusy}
              onClick={handleUndo}
              title={`Annuler : ${actionHistory[0].label}`}
              aria-label="Annuler la dernière action"
              className="relative w-9 h-9 rounded-full zemoap-glass flex items-center justify-center text-slate-600 hover:text-[var(--brand-primary)] disabled:opacity-40 cursor-pointer zemoap-icon-btn"
            >
              <Undo2 className="w-4 h-4" />
              <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full text-[10px] font-bold bg-slate-800 text-white flex items-center justify-center font-mono-num">
                {actionHistory.length}
              </span>
            </button>
          )}

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen(false);
                setAlertsOpen((o) => !o);
              }}
              className="relative w-9 h-9 rounded-full zemoap-glass flex items-center justify-center text-slate-600 hover:text-[var(--brand-primary)] cursor-pointer zemoap-icon-btn"
              aria-label="Alertes stock et transit"
            >
              <Bell className="w-4 h-4" />
              {alertCount > 0 && (
                <span
                  className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full text-[10px] font-bold text-white flex items-center justify-center font-mono-num"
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
                <div className="absolute right-0 mt-2 w-[min(20rem,calc(100vw-48px))] zemoap-glass bg-white/95 rounded-2xl shadow-xl z-40 p-3.5 space-y-2">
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

          {/* Pilule Profil minimaliste (maquette) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setAlertsOpen(false);
                setProfileOpen((o) => !o);
              }}
              aria-haspopup="menu"
              aria-expanded={profileOpen}
              aria-label="Profil de la boutique"
              className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 rounded-full zemoap-glass hover:bg-white transition-colors cursor-pointer"
            >
              {profile?.logoDataUrl ? (
                <img
                  src={profile.logoDataUrl}
                  alt={profile.storeName || 'Logo boutique'}
                  className="w-8 h-8 rounded-full object-contain border border-slate-200/70 bg-white p-0.5 shrink-0"
                />
              ) : (
                <span
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-semibold shrink-0"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  {ownerInitials}
                </span>
              )}
              <span className="hidden sm:inline text-xs font-semibold text-[#1A1B23] max-w-[120px] truncate">
                {profile?.ownerName || user?.displayName || 'Gérant'}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[#434655] transition-transform duration-150 shrink-0 ${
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
                  className="absolute right-0 mt-2 w-[min(17rem,calc(100vw-48px))] zemoap-glass bg-white/95 rounded-3xl p-4 shadow-xl z-40"
                >
                  <div className="pb-3 mb-2 border-b border-slate-200/60 flex items-center gap-3 min-w-0">
                    {profile?.logoDataUrl ? (
                      <img
                        src={profile.logoDataUrl}
                        alt={profile.storeName || 'Logo boutique'}
                        className="w-10 h-10 rounded-xl object-contain border border-slate-200/80 bg-white p-0.5 shrink-0"
                      />
                    ) : (
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0"
                        style={{ backgroundColor: 'var(--brand-primary)' }}
                      >
                        {storeInitial}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1A1B23] truncate">
                        {profile?.ownerName || user?.displayName || 'Gérant'}
                      </p>
                      <p className="text-xs text-[#434655] truncate">
                        {profile?.storeName || 'ZEMOAP'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileOpen(false);
                        onNavigate('settings');
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold transition-colors cursor-pointer ${
                        activeView === 'settings'
                          ? 'bg-slate-100 text-[var(--brand-primary)]'
                          : 'text-[#1A1B23] hover:bg-slate-100/80'
                      }`}
                    >
                      <Settings className="w-4 h-4 text-[#434655] shrink-0" />
                      <span>Paramètres</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold text-[#BA1A1A] hover:bg-[#FFDAD6]/50 transition-colors cursor-pointer"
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

      {/* Contenu principal centré max-w-5xl avec respiration généreuse au-dessus du Dock */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-5 sm:px-6 pt-4 sm:pt-6 pb-32 zemoap-main-content">
        {children}
      </main>

      {/* Dock flottant Liquid Glass arrondi (4 rubriques maquette) */}
      <div className="fixed bottom-4 inset-x-0 z-40 flex justify-center px-4 pointer-events-none zemoap-dock-wrap">
        <nav
          aria-label="Navigation principale"
          className="pointer-events-auto zemoap-dock rounded-full px-3 sm:px-4 py-2 grid grid-cols-4 gap-1 sm:gap-4 max-w-md w-full"
        >
          {dockItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.isActive;
            const textColor = dockUsesDarkInk
              ? isActive
                ? 'text-slate-950'
                : 'text-slate-900/75 hover:text-slate-950'
              : isActive
                ? 'text-white'
                : 'text-white/80 hover:text-white';
            const activeBg = dockUsesDarkInk
              ? 'bg-slate-900/15'
              : 'bg-white/20';

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`zemoap-dock-item flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-full cursor-pointer active:scale-95 transition-colors ${
                  isActive ? activeBg : ''
                } ${textColor}`}
              >
                <span className="relative inline-flex items-center justify-center">
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  {item.badge !== undefined && (
                    <span
                      className={`absolute -top-1.5 -right-2 min-w-[14px] h-[14px] px-1 rounded-full text-[9px] font-bold font-mono-num flex items-center justify-center ${
                        dockUsesDarkInk
                          ? 'bg-slate-900 text-white'
                          : 'bg-white text-slate-900'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </span>
                <span className="text-[11px] font-semibold whitespace-nowrap leading-[14px]">
                  {item.label}
                </span>
              </button>
            );
          })}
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
