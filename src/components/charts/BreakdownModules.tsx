import React, { useMemo, useState } from 'react';
import type { ComputedExit, ComputedProduct } from '../../types/zemoap';
import { EXIT_TYPE_META, formatFCFA } from '../../utils/calculations';

interface BreakdownModulesProps {
  filteredSales: ComputedExit[];
  filteredExits: ComputedExit[];
  computedProducts: ComputedProduct[];
  onInspectProduct?: (productId: string) => void;
}

type BreakdownTab = 'channel' | 'origin' | 'exitType';

export function BreakdownModules({
  filteredSales,
  filteredExits,
  computedProducts,
  onInspectProduct,
}: BreakdownModulesProps) {
  const [tab, setTab] = useState<BreakdownTab>('origin');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const productOriginMap = useMemo(() => {
    const map = new Map<string, string>();
    computedProducts.forEach((p) => map.set(p.id, p.origin));
    return map;
  }, [computedProducts]);

  const segments = useMemo(() => {
    const palette = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', '#64748b'];
    const map = new Map<string, number>();

    if (tab === 'channel') {
      filteredSales.forEach((s) => {
        map.set(s.channel, (map.get(s.channel) || 0) + s.netRevenue);
      });
    } else if (tab === 'origin') {
      if (filteredSales.length > 0) {
        filteredSales.forEach((s) => {
          const orig = productOriginMap.get(s.productId) || 'Autre';
          map.set(orig, (map.get(orig) || 0) + s.netRevenue);
        });
      } else {
        computedProducts.forEach((p) => {
          map.set(p.origin, (map.get(p.origin) || 0) + p.stockValue);
        });
      }
    } else {
      filteredExits.forEach((x) => {
        const label = EXIT_TYPE_META[x.exitType]?.shortLabel || x.exitType;
        const val = x.isSale ? x.netRevenue : x.lossCost;
        map.set(label, (map.get(label) || 0) + val);
      });
    }

    const list = Array.from(map.entries())
      .filter(([, v]) => v > 0)
      .sort((a, b) => b[1] - a[1]);
    const total = list.reduce((acc, [, v]) => acc + v, 0);

    return list.map(([label, value], i) => ({
      label,
      value,
      pct: total > 0 ? (value / total) * 100 : 0,
      color: palette[i % palette.length],
    }));
  }, [tab, filteredSales, filteredExits, computedProducts, productOriginMap]);

  const totalValue = segments.reduce((acc, s) => acc + s.value, 0);

  // Donut géométrie
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;

  const topProducts = useMemo(() => {
    return [...computedProducts]
      .sort((a, b) => (b.totalGrossMargin || b.stockValue) - (a.totalGrossMargin || a.stockValue))
      .slice(0, 4);
  }, [computedProducts]);

  const maxMetric = Math.max(
    1,
    ...topProducts.map((p) => (p.totalNetRevenue > 0 ? p.totalNetRevenue : p.stockValue))
  );

  return (
    <div className="space-y-5 flex flex-col h-full zemoap-view-stack">
      {/* Module 1 : Anneau interactif */}
      <div className="zemoap-glass rounded-3xl p-5 sm:p-6 flex-1 zemoap-card-pad">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-sm font-semibold text-[#1A1B23]">Répartition</h2>
          <div className="flex items-center gap-0.5 p-1 bg-slate-100/80 rounded-full">
            {(
              [
                { key: 'origin', label: 'Provenance' },
                { key: 'channel', label: 'Canaux' },
                { key: 'exitType', label: 'Tarifs' },
              ] as const
            ).map((item) => {
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setTab(item.key);
                    setHoveredIdx(null);
                  }}
                  style={
                    active
                      ? { backgroundColor: 'var(--brand-primary)', color: '#ffffff' }
                      : undefined
                  }
                  className={`px-2.5 py-1 text-[11px] rounded-full whitespace-nowrap cursor-pointer zemoap-tab-btn ${
                    active ? 'is-active shadow-xs font-semibold' : 'text-[#434655] font-medium'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {segments.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            Aucune donnée sur cette période pour cette répartition.
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row xl:flex-col items-center gap-4">
            <div className="relative w-36 h-36 shrink-0">
              <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="#f1f5f9"
                  strokeWidth="16"
                />
                {segments.map((seg, i) => {
                  const segLen = (seg.pct / 100) * circumference;
                  const offset = runningOffset;
                  runningOffset += segLen;
                  const isSegHovered = hoveredIdx === i;
                  const isDimmed = hoveredIdx !== null && !isSegHovered;
                  return (
                    <circle
                      key={seg.label}
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={isSegHovered ? 22 : 16}
                      strokeDasharray={`${Math.max(0, segLen - 1.5)} ${circumference}`}
                      strokeDashoffset={-offset}
                      opacity={isDimmed ? 0.32 : 1}
                      onMouseEnter={() => setHoveredIdx(i)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      style={{
                        transition: 'stroke-width 150ms ease, opacity 150ms ease, filter 150ms ease',
                        filter: isSegHovered ? 'brightness(1.12)' : 'none',
                      }}
                      className="cursor-pointer"
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2 pointer-events-none">
                <span
                  className="text-[10px] truncate max-w-[92px] font-medium transition-colors"
                  style={{ color: hoveredIdx !== null ? 'var(--brand-primary)' : '#64748b' }}
                >
                  {hoveredIdx !== null && segments[hoveredIdx]
                    ? segments[hoveredIdx].label
                    : tab === 'origin' && filteredSales.length === 0
                      ? 'Valeur stock'
                      : 'Total'}
                </span>
                <span className="text-xs font-bold font-mono-num text-slate-900">
                  {hoveredIdx !== null && segments[hoveredIdx]
                    ? `${segments[hoveredIdx].pct.toFixed(0)}%`
                    : formatFCFA(totalValue)}
                </span>
              </div>
            </div>

            <div className="w-full space-y-1.5">
              {segments.map((seg, i) => {
                const active = hoveredIdx === i;
                return (
                  <div
                    key={seg.label}
                    onMouseEnter={() => setHoveredIdx(i)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className={`flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg border transition-all duration-150 cursor-pointer ${
                      active
                        ? 'bg-[var(--brand-primary-tint)] border-[var(--brand-primary-border)] translate-x-0.5'
                        : 'border-transparent hover:bg-[var(--brand-primary-tint)]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 transition-transform duration-150 ${
                          active ? 'scale-125' : ''
                        }`}
                        style={{ backgroundColor: seg.color }}
                      />
                      <span
                        className={`truncate transition-colors ${
                          active ? 'font-semibold text-slate-900' : 'text-slate-700'
                        }`}
                      >
                        {seg.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-mono-num shrink-0">
                      <span className="text-slate-900 font-semibold">{formatFCFA(seg.value)}</span>
                      <span
                        className={`w-10 text-right font-semibold transition-colors ${
                          active ? 'text-[var(--brand-primary)]' : 'text-slate-400'
                        }`}
                      >
                        {seg.pct.toFixed(0)}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Module 2 : Performance Produits */}
      <div className="zemoap-glass rounded-3xl p-5 sm:p-6 zemoap-card-pad">
        <h2 className="text-sm font-semibold text-[#1A1B23] mb-4">
          Performance produits
        </h2>
        {topProducts.length === 0 ? (
          <p className="text-xs text-slate-500">Aucun produit enregistré.</p>
        ) : (
          <div className="space-y-1.5">
            {topProducts.map((p, idx) => {
              const displayVal = p.totalNetRevenue > 0 ? p.totalNetRevenue : p.stockValue;
              const widthPct = Math.max(8, Math.round((displayVal / maxMetric) * 100));
              const accent = idx === 0 ? 'var(--chart-1)' : idx === 1 ? 'var(--chart-2)' : 'var(--chart-3)';
              return (
                <div
                  key={p.id}
                  onClick={() => onInspectProduct?.(p.id)}
                  role={onInspectProduct ? 'button' : undefined}
                  tabIndex={onInspectProduct ? 0 : undefined}
                  onKeyDown={(e) => {
                    if (onInspectProduct && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      onInspectProduct(p.id);
                    }
                  }}
                  className={`group space-y-1.5 p-2 -mx-2 rounded-lg border border-transparent transition-all duration-150 hover:bg-[var(--brand-primary-tint)] hover:border-[var(--brand-primary-border)] ${
                    onInspectProduct ? 'cursor-pointer' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-800 group-hover:text-[var(--brand-primary)] transition-colors truncate">
                      {p.name}
                    </span>
                    <span className="font-mono-num font-semibold text-slate-700 group-hover:text-slate-900 shrink-0">
                      {p.totalSoldQty > 0
                        ? `Marge ${formatFCFA(p.totalGrossMargin)}`
                        : `Marge u. ${formatFCFA(p.standardUnitMargin)}`}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 group-hover:bg-slate-200/80 rounded-full overflow-hidden transition-colors">
                    <div
                      className="h-full rounded-full transition-all duration-200 group-hover:brightness-110"
                      style={{ width: `${widthPct}%`, backgroundColor: accent }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      {p.origin} · Stock {p.availableStock} u
                    </span>
                    <span className="font-mono-num font-medium group-hover:text-slate-800 transition-colors">
                      {p.standardMarginPct.toFixed(0)}% marge std
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
