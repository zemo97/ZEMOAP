import React, { useState } from 'react';
import type { MonthlyBucket, PeriodFilter } from '../../types/zemoap';
import { formatFCFA } from '../../utils/calculations';

interface EvolutionChartProps {
  buckets: MonthlyBucket[];
  targetYear: number;
  availableYears: number[];
  onChangeYear: (year: number) => void;
  periodFilter: PeriodFilter;
  onSelectMonth: (monthKey: string | null) => void;
}

type SeriesKey = 'all' | 'netRevenue' | 'netProfit' | 'totalMoneyOut';

export function EvolutionChart({
  buckets,
  targetYear,
  availableYears,
  onChangeYear,
  periodFilter,
  onSelectMonth,
}: EvolutionChartProps) {
  const [seriesFilter, setSeriesFilter] = useState<SeriesKey>('all');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [hoverLegend, setHoverLegend] = useState<'netRevenue' | 'netProfit' | 'totalMoneyOut' | null>(null);

  const selectedMonthKey = periodFilter.mode === 'month' ? periodFilter.monthKey : '';

  const width = 760;
  const height = 270;
  const padLeft = 64;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 38;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const valuesForScale: number[] = [0];
  buckets.forEach((b) => {
    if (seriesFilter === 'all' || seriesFilter === 'netRevenue') valuesForScale.push(b.netRevenue);
    if (seriesFilter === 'all' || seriesFilter === 'netProfit') valuesForScale.push(b.netProfit);
    if (seriesFilter === 'all' || seriesFilter === 'totalMoneyOut') valuesForScale.push(b.totalMoneyOut);
  });

  const rawMax = Math.max(...valuesForScale, 10000);
  const rawMin = Math.min(...valuesForScale, 0);
  const span = Math.max(10000, rawMax - rawMin);
  const yMax = rawMax + span * 0.12;
  const yMin = rawMin < 0 ? rawMin - span * 0.1 : 0;
  const ySpan = Math.max(1, yMax - yMin);

  const yFor = (val: number) => padTop + plotH - ((val - yMin) / ySpan) * plotH;
  const zeroY = yFor(0);

  const stepX = plotW / Math.max(1, buckets.length);
  const xCenter = (idx: number) => padLeft + stepX * idx + stepX / 2;

  const buildLinePath = (getter: (b: MonthlyBucket) => number) => {
    return buckets
      .map((b, i) => `${i === 0 ? 'M' : 'L'} ${xCenter(i).toFixed(1)} ${yFor(getter(b)).toFixed(1)}`)
      .join(' ');
  };

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => yMin + ySpan * ratio);
  const hovered = hoverIdx !== null ? buckets[hoverIdx] : null;

  return (
    <div className="zemoap-glass rounded-3xl p-5 sm:p-6 flex flex-col justify-between h-full zemoap-card-pad">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-base font-semibold text-[#1A1B23]">
            Évolution ({targetYear})
          </h2>
          <p className="text-xs font-normal text-[#434655] mt-0.5">
            Ventes, Bénéfice Net et Sorties d’argent
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={targetYear}
            onChange={(e) => onChangeYear(Number(e.target.value))}
            aria-label="Année du graphique"
            className="px-3.5 py-1.5 text-xs font-semibold bg-white/80 border border-slate-200/80 rounded-full text-[#1A1B23] cursor-pointer transition-colors hover:bg-[var(--brand-primary-tint)] hover:border-[var(--brand-primary-border)]"
          >
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100/80 rounded-full">
            {(
              [
                { key: 'all', label: 'Vue globale' },
                { key: 'netRevenue', label: 'CA Ventes' },
                { key: 'netProfit', label: 'Bénéfice Net' },
                { key: 'totalMoneyOut', label: "Sorties d'argent" },
              ] as const
            ).map((tab) => {
              const active = seriesFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setSeriesFilter(tab.key)}
                  style={
                    active
                      ? { backgroundColor: 'var(--brand-primary)', color: '#ffffff' }
                      : undefined
                  }
                  className={`px-3 py-1 text-xs rounded-full whitespace-nowrap shrink-0 cursor-pointer zemoap-tab-btn ${
                    active
                      ? 'is-active font-semibold shadow-xs'
                      : 'text-[#434655] font-medium'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="relative w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[540px] h-auto select-none"
          role="img"
          aria-label={`Graphique d'évolution ${targetYear}`}
        >
          {yTicks.map((val, idx) => {
            const y = yFor(val);
            const label =
              Math.abs(val) >= 1000000
                ? `${(val / 1000000).toFixed(1)}M`
                : Math.abs(val) >= 1000
                  ? `${Math.round(val / 1000)}k`
                  : `${Math.round(val)}`;
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke={Math.abs(val) < 1 ? '#cbd5e1' : '#f1f5f9'}
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] font-medium font-mono-num"
                >
                  {label}
                </text>
              </g>
            );
          })}

          {buckets.map((b, i) => {
            const cx = xCenter(i);
            const isSelected = selectedMonthKey === b.monthKey;
            const isHovered = hoverIdx === i;
            const barWidth = Math.min(18, stepX * 0.34);

            const revY = yFor(b.netRevenue);
            const revH = Math.max(0, zeroY - revY);
            const outY = yFor(b.totalMoneyOut);
            const outH = Math.max(0, zeroY - outY);

            const revDimmed =
              (hoverIdx !== null && !isHovered) ||
              (hoverLegend !== null && hoverLegend !== 'netRevenue');
            const outDimmed =
              (hoverIdx !== null && !isHovered) ||
              (hoverLegend !== null && hoverLegend !== 'totalMoneyOut');

            return (
              <g
                key={b.monthKey}
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
                onClick={() =>
                  onSelectMonth(selectedMonthKey === b.monthKey ? null : b.monthKey)
                }
                className="cursor-pointer"
              >
                <rect
                  x={padLeft + stepX * i + 2}
                  y={padTop}
                  width={Math.max(0, stepX - 4)}
                  height={plotH}
                  rx={6}
                  fill={
                    isSelected
                      ? 'var(--brand-primary-soft)'
                      : isHovered
                        ? 'var(--brand-primary-tint)'
                        : 'transparent'
                  }
                  stroke={isHovered || isSelected ? 'var(--brand-primary-border)' : 'transparent'}
                  strokeWidth={1}
                  style={{ transition: 'fill 150ms ease, stroke 150ms ease' }}
                />

                {(seriesFilter === 'all' || seriesFilter === 'netRevenue') && (
                  <rect
                    x={seriesFilter === 'all' ? cx - barWidth - 1.5 : cx - barWidth / 2}
                    y={revY}
                    width={barWidth}
                    height={Math.max(2, revH)}
                    rx={3}
                    fill="var(--chart-1)"
                    opacity={revDimmed ? 0.32 : isHovered || hoverLegend === 'netRevenue' ? 1 : 0.88}
                    style={{
                      transition: 'opacity 150ms ease, filter 150ms ease',
                      filter: isHovered || hoverLegend === 'netRevenue' ? 'brightness(1.12)' : 'none',
                    }}
                  />
                )}

                {(seriesFilter === 'all' || seriesFilter === 'totalMoneyOut') && (
                  <rect
                    x={seriesFilter === 'all' ? cx + 1.5 : cx - barWidth / 2}
                    y={outY}
                    width={barWidth}
                    height={Math.max(2, outH)}
                    rx={3}
                    fill="var(--chart-4)"
                    opacity={outDimmed ? 0.3 : isHovered || hoverLegend === 'totalMoneyOut' ? 1 : 0.78}
                    style={{
                      transition: 'opacity 150ms ease, filter 150ms ease',
                      filter: isHovered || hoverLegend === 'totalMoneyOut' ? 'brightness(1.12)' : 'none',
                    }}
                  />
                )}

                <text
                  x={cx}
                  y={height - 12}
                  textAnchor="middle"
                  fill={isHovered || isSelected ? 'var(--brand-primary)' : '#64748b'}
                  className={`text-[10px] transition-colors duration-150 ${
                    isSelected || isHovered ? 'font-bold' : 'font-medium'
                  }`}
                >
                  {b.shortLabel}
                </text>
              </g>
            );
          })}

          {(seriesFilter === 'all' || seriesFilter === 'netProfit') && (
            <>
              <path
                d={buildLinePath((b) => b.netProfit)}
                fill="none"
                stroke="var(--chart-2)"
                strokeWidth={hoverLegend === 'netProfit' ? 3.4 : 2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={hoverLegend !== null && hoverLegend !== 'netProfit' ? 0.3 : 1}
                className="pointer-events-none transition-all duration-150"
              />
              {buckets.map((b, i) => {
                const isPointHovered = hoverIdx === i;
                return (
                  <g key={`pt-${b.monthKey}`} className="pointer-events-none">
                    {isPointHovered && (
                      <circle
                        cx={xCenter(i)}
                        cy={yFor(b.netProfit)}
                        r={10}
                        fill="var(--chart-2)"
                        opacity={0.2}
                      />
                    )}
                    <circle
                      cx={xCenter(i)}
                      cy={yFor(b.netProfit)}
                      r={isPointHovered ? 5.8 : 3.2}
                      fill={isPointHovered ? 'var(--chart-2)' : '#ffffff'}
                      stroke={isPointHovered ? '#ffffff' : 'var(--chart-2)'}
                      strokeWidth={2.2}
                      opacity={hoverLegend !== null && hoverLegend !== 'netProfit' ? 0.35 : 1}
                      className="transition-all duration-150"
                    />
                  </g>
                );
              })}
            </>
          )}
        </svg>

        {hovered && (
          <div className="mt-3 px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="font-bold" style={{ color: 'var(--brand-primary)' }}>
              {hovered.label}
            </div>
            <div className="flex flex-wrap items-center gap-4 font-mono-num">
              <span className="text-slate-700 font-normal">
                CA Ventes : <strong className="font-bold text-slate-900">{formatFCFA(hovered.netRevenue)}</strong>
              </span>
              <span className="text-slate-700 font-normal">
                Bénéfice Net :{' '}
                <strong className={`font-bold ${hovered.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                  {formatFCFA(hovered.netProfit)}
                </strong>
              </span>
              <span className="text-slate-700 font-normal">
                Sorties argent :{' '}
                <strong className="font-bold text-rose-600">{formatFCFA(hovered.totalMoneyOut)}</strong>
              </span>
              <span className="text-slate-500 font-light">{hovered.unitsSold} u vendues</span>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-2 font-medium">
          <button
            type="button"
            onMouseEnter={() => setHoverLegend('netRevenue')}
            onMouseLeave={() => setHoverLegend(null)}
            onClick={() => setSeriesFilter((s) => (s === 'netRevenue' ? 'all' : 'netRevenue'))}
            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md transition-colors cursor-pointer ${
              hoverLegend === 'netRevenue' || seriesFilter === 'netRevenue'
                ? 'bg-slate-100 text-slate-900'
                : 'hover:bg-slate-100/80'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: 'var(--chart-1)' }} />
            Ventes / CA Net
          </button>
          <button
            type="button"
            onMouseEnter={() => setHoverLegend('netProfit')}
            onMouseLeave={() => setHoverLegend(null)}
            onClick={() => setSeriesFilter((s) => (s === 'netProfit' ? 'all' : 'netProfit'))}
            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md transition-colors cursor-pointer ${
              hoverLegend === 'netProfit' || seriesFilter === 'netProfit'
                ? 'bg-slate-100 text-slate-900'
                : 'hover:bg-slate-100/80'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: 'var(--chart-2)' }} />
            Bénéfice Net Réel
          </button>
          <button
            type="button"
            onMouseEnter={() => setHoverLegend('totalMoneyOut')}
            onMouseLeave={() => setHoverLegend(null)}
            onClick={() => setSeriesFilter((s) => (s === 'totalMoneyOut' ? 'all' : 'totalMoneyOut'))}
            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md transition-colors cursor-pointer ${
              hoverLegend === 'totalMoneyOut' || seriesFilter === 'totalMoneyOut'
                ? 'bg-slate-100 text-slate-900'
                : 'hover:bg-slate-100/80'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: 'var(--chart-4)' }} />
            Sorties d’argent
          </button>
        </div>
        {periodFilter.mode !== 'all' && (
          <button
            type="button"
            onClick={() => onSelectMonth(null)}
            className="text-xs font-semibold px-2 py-1 rounded-md hover:bg-[var(--brand-primary-tint)] cursor-pointer transition-colors"
            style={{ color: 'var(--brand-primary)' }}
          >
            Afficher toutes les périodes
          </button>
        )}
      </div>
    </div>
  );
}
