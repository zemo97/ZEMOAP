import React from 'react';
import { Calendar, RotateCcw } from 'lucide-react';
import { useZemoap } from '../context/ZemoapContext';
import {
  addDaysISO,
  formatMonthLabelFR,
  formatPeriodLabel,
  getTodayISO,
} from '../utils/calculations';

interface PeriodFilterBarProps {
  compact?: boolean;
  rightSlot?: React.ReactNode;
}

export function PeriodFilterBar({ compact = false, rightSlot }: PeriodFilterBarProps) {
  const { periodFilter, setPeriodFilter, availableYears, availableMonths } = useZemoap();
  const today = getTodayISO();
  const currentMonth = today.slice(0, 7);
  const currentYear = Number(today.slice(0, 4));

  const last30Start = addDaysISO(today, -29);
  const isLast30 =
    periodFilter.mode === 'custom' &&
    periodFilter.startDate === last30Start &&
    periodFilter.endDate === today;

  return (
    <div
      className={`bg-white border border-slate-200/80 rounded-xl ${
        compact ? 'p-4' : 'p-4 sm:px-5 sm:py-4'
      } flex flex-col md:flex-row md:flex-wrap md:items-center md:justify-between gap-3.5 zemoap-card-hover zemoap-card-pad`}
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span>Période :</span>
        </div>

        {/* Boutons de sélection rapide au clic */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setPeriodFilter((prev) => ({ ...prev, mode: 'all' }))}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap zemoap-tab-btn ${
              periodFilter.mode === 'all'
                ? 'is-active bg-white text-slate-900 shadow-xs font-semibold'
                : 'text-slate-600'
            }`}
          >
            Toutes
          </button>

          <button
            type="button"
            onClick={() =>
              setPeriodFilter((prev) => ({
                ...prev,
                mode: 'month',
                monthKey: currentMonth,
              }))
            }
            className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap zemoap-tab-btn ${
              periodFilter.mode === 'month' && periodFilter.monthKey === currentMonth
                ? 'is-active bg-white text-slate-900 shadow-xs font-semibold'
                : 'text-slate-600'
            }`}
          >
            Ce mois
          </button>

          <button
            type="button"
            onClick={() =>
              setPeriodFilter((prev) => ({
                ...prev,
                mode: 'custom',
                startDate: last30Start,
                endDate: today,
              }))
            }
            className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap zemoap-tab-btn ${
              isLast30
                ? 'is-active bg-white text-slate-900 shadow-xs font-semibold'
                : 'text-slate-600'
            }`}
          >
            30 derniers j.
          </button>

          <button
            type="button"
            onClick={() =>
              setPeriodFilter((prev) => ({
                ...prev,
                mode: 'year',
                year: prev.year || currentYear,
              }))
            }
            className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap zemoap-tab-btn ${
              periodFilter.mode === 'year'
                ? 'is-active bg-white text-slate-900 shadow-xs font-semibold'
                : 'text-slate-600'
            }`}
          >
            Année
          </button>

          <button
            type="button"
            onClick={() =>
              setPeriodFilter((prev) => ({
                ...prev,
                mode: 'custom',
                startDate: prev.startDate || `${currentMonth}-01`,
                endDate: prev.endDate || today,
              }))
            }
            className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap zemoap-tab-btn ${
              periodFilter.mode === 'custom' && !isLast30
                ? 'is-active bg-white text-slate-900 shadow-xs font-semibold'
                : 'text-slate-600'
            }`}
          >
            Personnalisée
          </button>
        </div>

        {/* Sélecteur contextuel : Année */}
        {periodFilter.mode === 'year' && (
          <select
            value={periodFilter.year}
            onChange={(e) =>
              setPeriodFilter((prev) => ({
                ...prev,
                mode: 'year',
                year: Number(e.target.value),
              }))
            }
            aria-label="Choisir l'année"
            className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200/80 rounded-lg text-slate-800 cursor-pointer transition-colors hover:bg-[var(--brand-primary-tint)] hover:border-[var(--brand-primary-border)]"
          >
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
        )}

        {/* Sélecteur contextuel : Mois */}
        {periodFilter.mode === 'month' && (
          <select
            value={periodFilter.monthKey}
            onChange={(e) =>
              setPeriodFilter((prev) => ({
                ...prev,
                mode: 'month',
                monthKey: e.target.value,
              }))
            }
            aria-label="Choisir le mois"
            className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200/80 rounded-lg text-slate-800 cursor-pointer transition-colors hover:bg-[var(--brand-primary-tint)] hover:border-[var(--brand-primary-border)]"
          >
            {availableMonths.map((mk) => (
              <option key={mk} value={mk}>
                {formatMonthLabelFR(mk)}
              </option>
            ))}
          </select>
        )}

        {/* Sélecteur contextuel : Plage de dates personnalisée */}
        {periodFilter.mode === 'custom' && (
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <span>Du</span>
              <input
                type="date"
                value={periodFilter.startDate}
                onChange={(e) =>
                  setPeriodFilter((prev) => ({
                    ...prev,
                    mode: 'custom',
                    startDate: e.target.value,
                  }))
                }
                aria-label="Date de début"
                className="px-3 py-1.5 text-xs font-mono-num bg-slate-50 border border-slate-200/80 rounded-lg text-slate-800 cursor-pointer transition-colors hover:bg-[var(--brand-primary-tint)] hover:border-[var(--brand-primary-border)]"
              />
            </label>
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <span>au</span>
              <input
                type="date"
                value={periodFilter.endDate}
                onChange={(e) =>
                  setPeriodFilter((prev) => ({
                    ...prev,
                    mode: 'custom',
                    endDate: e.target.value,
                  }))
                }
                aria-label="Date de fin"
                className="px-3 py-1.5 text-xs font-mono-num bg-slate-50 border border-slate-200/80 rounded-lg text-slate-800 cursor-pointer transition-colors hover:bg-[var(--brand-primary-tint)] hover:border-[var(--brand-primary-border)]"
              />
            </label>
          </div>
        )}

        {periodFilter.mode !== 'all' && (
          <button
            type="button"
            onClick={() => setPeriodFilter((prev) => ({ ...prev, mode: 'all' }))}
            title="Réinitialiser sur toutes les périodes"
            className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-medium text-slate-600 rounded-lg cursor-pointer zemoap-btn-secondary border border-transparent"
          >
            <RotateCcw className="w-3 h-3" />
            Réinit.
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 pt-1 md:pt-0 border-t md:border-t-0 border-slate-100">
        <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
          {formatPeriodLabel(periodFilter)}
        </span>
        {rightSlot}
      </div>
    </div>
  );
}
