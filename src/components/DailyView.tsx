import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { ComputedDay, DayEntry, MonthSummary, RouteSettings } from '../types/routes';
import { formatBRL, formatDateBR, MONTH_NAMES_PT, pad2 } from '../utils/holidays';

type DailyFilter = 'all' | 'upcoming' | 'q1' | 'q2' | 'special';

interface DailyViewProps {
  summary: MonthSummary;
  settings: RouteSettings;
  isMonthRatesDifferentFromGlobal?: boolean;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onSelectDay: (day: ComputedDay) => void;
  onUpdateDay: (dateISO: string, patch: Partial<DayEntry>) => void;
  onClearMonth: () => void;
}

export const DailyView: React.FC<DailyViewProps> = ({
  summary,
  settings,
  isMonthRatesDifferentFromGlobal = false,
  onPrevMonth,
  onNextMonth,
  onSelectDay,
  onUpdateDay,
  onClearMonth,
}) => {
  const [filter, setFilter] = useState<DailyFilter>('all');
  const [confirmClear, setConfirmClear] = useState(false);
  const [pastEditWarningDate, setPastEditWarningDate] = useState<string | null>(null);

  const todayISO = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }, []);

  const handleInlineUpdate = (day: ComputedDay, patch: Partial<DayEntry>) => {
    onUpdateDay(day.dateISO, patch);
    if (day.dateISO < todayISO) {
      setPastEditWarningDate(day.dateISO);
    }
  };

  const filteredDays = useMemo(() => {
    switch (filter) {
      case 'upcoming':
        return summary.days.filter((d) => d.dateISO >= todayISO);
      case 'q1':
        return summary.days.filter((d) => d.fortnight === 1);
      case 'q2':
        return summary.days.filter((d) => d.fortnight === 2);
      case 'special':
        return summary.days.filter((d) => d.isSunday || d.isHoliday);
      default:
        return summary.days;
    }
  }, [summary.days, filter, todayISO]);

  const handleOpenToday = () => {
    const foundToday = summary.days.find((d) => d.dateISO === todayISO);
    onSelectDay(foundToday ?? summary.days[0]);
  };

  const renderInlineRouteCell = (
    day: ComputedDay,
    field: 'route1' | 'route2',
    value: number
  ) => {
    const isComplete = value === settings.completeRouteValue;
    const isIncomplete = value === settings.incompleteRouteValue;
    const isPast = day.dateISO < todayISO;
    const isToday = day.dateISO === todayISO;

    return (
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() =>
            handleInlineUpdate(day, {
              [field]: isComplete ? 0 : settings.completeRouteValue,
            })
          }
          title={`Marcar ${settings.completeRouteValue}`}
          className={`px-2 py-1 text-[11px] font-mono font-medium rounded-md border transition-colors whitespace-nowrap ${
            isToday
              ? isComplete
                ? 'bg-white text-blue-800 border-white font-bold'
                : 'bg-blue-800/70 text-white border-blue-400/70 hover:bg-blue-600'
              : isComplete
              ? 'bg-blue-700 text-white border-blue-700'
              : isPast
              ? 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-white'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
          }`}
        >
          {settings.completeRouteValue}
        </button>
        <button
          type="button"
          onClick={() =>
            handleInlineUpdate(day, {
              [field]: isIncomplete ? 0 : settings.incompleteRouteValue,
            })
          }
          title={`Marcar ${settings.incompleteRouteValue}`}
          className={`px-2 py-1 text-[11px] font-mono font-medium rounded-md border transition-colors whitespace-nowrap ${
            isToday
              ? isIncomplete
                ? 'bg-amber-400 text-slate-950 border-amber-300 font-bold'
                : 'bg-blue-800/70 text-white border-blue-400/70 hover:bg-blue-600'
              : isIncomplete
              ? 'bg-amber-600 text-white border-amber-600'
              : isPast
              ? 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-white'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
          }`}
        >
          {settings.incompleteRouteValue}
        </button>
        <input
          type="number"
          min={0}
          step="10"
          aria-label={`${field === 'route1' ? 'Rota 1' : 'Rota 2'} dia ${day.dayNumber}`}
          value={value || ''}
          placeholder="0"
          onChange={(e) =>
            handleInlineUpdate(day, {
              [field]: Math.max(0, Number(e.target.value) || 0),
            })
          }
          className={`w-16 rounded-md border px-2 py-1 text-right font-mono text-xs tabular-nums focus:outline-none focus:ring-2 ${
            isToday
              ? 'bg-white text-slate-900 border-white/80 focus:ring-white'
              : isPast
              ? 'border-slate-200 bg-slate-50 text-slate-600 focus:bg-white focus:ring-blue-600'
              : 'border-slate-200 bg-white text-slate-900 focus:ring-blue-600'
          }`}
        />
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <section aria-label="Resumo financeiro do mês" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">
            1ª Quinzena · 01 a 15
          </div>
          <div className="mt-1.5 font-mono text-xl sm:text-2xl font-bold text-slate-900 tabular-nums">
            {formatBRL(summary.firstHalf.grossTotal)}
          </div>
          <div className="mt-1 text-xs text-slate-600 tabular-nums">
            {summary.firstHalf.totalRoutes} rotas
            {summary.firstHalf.bonusTotal > 0 && (
              <>
                <span className="mx-1" aria-hidden="true">·</span>
                <span className="text-amber-700 font-medium">
                  +{formatBRL(summary.firstHalf.bonusTotal)} adic.
                </span>
              </>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">
            2ª Quinzena · 16 a {summary.days.length}
          </div>
          <div className="mt-1.5 font-mono text-xl sm:text-2xl font-bold text-slate-900 tabular-nums">
            {formatBRL(summary.secondHalf.grossTotal)}
          </div>
          <div className="mt-1 text-xs text-slate-600 tabular-nums">
            {summary.secondHalf.totalRoutes} rotas
            {summary.secondHalf.bonusTotal > 0 && (
              <>
                <span className="mx-1" aria-hidden="true">·</span>
                <span className="text-amber-700 font-medium">
                  +{formatBRL(summary.secondHalf.bonusTotal)} adic.
                </span>
              </>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">
            Total Bruto · {MONTH_NAMES_PT[summary.month]}
          </div>
          <div className="mt-1.5 font-mono text-xl sm:text-2xl font-bold text-blue-700 tabular-nums">
            {formatBRL(summary.grossTotal)}
          </div>
          <div className="mt-1 text-xs text-slate-600 tabular-nums">
            {summary.totalDaysWorked} dias lançados
            <span className="mx-1" aria-hidden="true">·</span>
            Média {formatBRL(summary.averagePerWorkedDay)}/dia
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">
            Rotas e Adicionais
          </div>
          <div className="mt-1.5 font-mono text-xl sm:text-2xl font-bold text-slate-900 tabular-nums">
            {summary.totalRoutes} rotas
          </div>
          <div className="mt-1 text-xs text-slate-600 tabular-nums">
            {summary.completeRoutes} compl.
            <span className="mx-1" aria-hidden="true">·</span>
            {summary.incompleteRoutes} incompl.
            <span className="mx-1" aria-hidden="true">·</span>
            {summary.bonusDaysCount} dom/fer
          </div>
        </div>
      </section>

      {/* Month & Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between sm:justify-start gap-3">
          {/* Month switcher */}
          <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1">
            <button
              type="button"
              onClick={onPrevMonth}
              aria-label="Mês anterior"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-700 hover:bg-white hover:shadow-xs transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="px-3 text-sm font-bold text-slate-900 whitespace-nowrap min-w-[140px] text-center">
              {MONTH_NAMES_PT[summary.month]} {summary.year}
            </span>
            <button
              type="button"
              onClick={onNextMonth}
              aria-label="Próximo mês"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-700 hover:bg-white hover:shadow-xs transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Primary launch action */}
          <button
            type="button"
            onClick={handleOpenToday}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Lançar Dia
          </button>
        </div>

        {/* Filters + Quick fill */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto max-w-full">
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'upcoming', label: 'Hoje+' },
                { id: 'q1', label: '1ª Quinz.' },
                { id: 'q2', label: '2ª Quinz.' },
                { id: 'special', label: 'Dom / Fer' },
              ] as { id: DailyFilter; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  filter === item.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {summary.totalRoutes > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (confirmClear) {
                    onClearMonth();
                    setConfirmClear(false);
                  } else {
                    setConfirmClear(true);
                    setTimeout(() => setConfirmClear(false), 3500);
                  }
                }}
                className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  confirmClear
                    ? 'border-red-300 bg-red-50 text-red-700'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                {confirmClear ? 'Confirmar limpar' : 'Limpar mês'}
              </button>
            )}
          </div>
        </div>
      </div>

      {isMonthRatesDifferentFromGlobal && (
        <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
          <span>
            Mês preservado com os valores originais da época do preenchimento: Completa{' '}
            <span className="font-mono font-semibold text-slate-900">
              {formatBRL(settings.completeRouteValue)}
            </span>{' '}
            · Incompleta{' '}
            <span className="font-mono font-semibold text-slate-900">
              {formatBRL(settings.incompleteRouteValue)}
            </span>{' '}
            · Adic. Dom/Fer{' '}
            <span className="font-mono font-semibold text-slate-900">
              +{formatBRL(settings.holidaySundayBonus)}
            </span>
          </span>
        </div>
      )}

      {/* Empty prompt helper when month has 0 routes */}
      {summary.totalRoutes === 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-slate-900">
            Nenhuma rota lançada em {MONTH_NAMES_PT[summary.month]} ainda
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Toque em qualquer dia abaixo para preencher Rota 1 e Rota 2 ({formatBRL(settings.completeRouteValue)} completa / {formatBRL(settings.incompleteRouteValue)} incompleta). Domingos e feriados somam +{formatBRL(settings.holidaySundayBonus)} automaticamente.
          </p>
        </div>
      )}

      {pastEditWarningDate && (
        <div
          role="alert"
          className="bg-amber-50 border border-amber-300 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-xs text-amber-950"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
            <span>
              <span className="font-semibold">Atenção:</span> você alterou o dia{' '}
              <span className="font-mono font-semibold">{formatDateBR(pastEditWarningDate)}</span>, que já passou (data vencida). Confira o fechamento da quinzena.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setPastEditWarningDate(null)}
            aria-label="Fechar aviso"
            className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-amber-800 hover:bg-amber-100 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* MOBILE LIST LAYOUT (< md) */}
      <div className="md:hidden bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between text-xs font-medium text-slate-500">
          <span>Toque em um dia para lançar ou editar</span>
          <span>Total dia</span>
        </div>

        <div className="divide-y divide-slate-200/70">
          {filteredDays.map((day) => {
            const isSpecial = day.isSunday || day.isHoliday;
            const isToday = day.dateISO === todayISO;
            const isPast = day.dateISO < todayISO;
            const hasValues = day.routesSubtotal > 0;

            return (
              <button
                key={day.dateISO}
                type="button"
                onClick={() => onSelectDay(day)}
                className={`w-full min-h-[68px] px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors ${
                  isToday
                    ? 'bg-blue-700 text-white hover:bg-blue-800 active:bg-blue-900'
                    : isPast
                    ? 'bg-slate-100/80 hover:bg-slate-100 active:bg-slate-200/70'
                    : isSpecial
                    ? 'bg-amber-50/45 hover:bg-amber-50/70 active:bg-slate-200/70'
                    : 'bg-white hover:bg-slate-50 active:bg-slate-200/70'
                }`}
              >
                {/* Left: Day & Weekday */}
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-xl flex flex-col items-center justify-center shrink-0 border ${
                      isToday
                        ? 'bg-white text-blue-800 border-white'
                        : isPast
                        ? 'bg-slate-200/75 text-slate-500 border-slate-300/70'
                        : isSpecial
                        ? 'bg-amber-100/70 text-amber-900 border-amber-200'
                        : 'bg-slate-50 text-slate-800 border-slate-200'
                    }`}
                  >
                    <span className="font-mono text-sm font-bold leading-none tabular-nums">
                      {pad2(day.dayNumber)}
                    </span>
                    <span className="text-[10px] font-medium leading-none mt-1">
                      {day.weekdayShort}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <div
                      className={`flex items-center gap-1.5 text-sm font-semibold truncate ${
                        isToday
                          ? 'text-white'
                          : isPast
                          ? 'text-slate-600'
                          : 'text-slate-900'
                      }`}
                    >
                      <span>
                        {hasValues
                          ? `${day.activeRoutesCount} ${day.activeRoutesCount === 1 ? 'rota' : 'rotas'}`
                          : 'Sem lançamento'}
                      </span>
                      {isToday && (
                        <span className="text-xs font-bold text-blue-100">
                          · Hoje
                        </span>
                      )}
                      {day.isHoliday && (
                        <span
                          className={`text-xs font-medium truncate ${
                            isToday
                              ? 'text-amber-200'
                              : isPast
                              ? 'text-slate-500'
                              : 'text-amber-700'
                          }`}
                        >
                          · {day.holidayName || 'Feriado'}
                        </span>
                      )}
                      {!day.isHoliday && day.isSunday && (
                        <span
                          className={`text-xs font-medium ${
                            isToday
                              ? 'text-amber-200'
                              : isPast
                              ? 'text-slate-500'
                              : 'text-amber-700'
                          }`}
                        >
                          · Domingo
                        </span>
                      )}
                      {isPast && (
                        <span className="text-[11px] font-normal text-slate-400">
                          · Passada
                        </span>
                      )}
                    </div>

                    <div
                      className={`text-xs mt-0.5 truncate font-mono tabular-nums ${
                        isToday
                          ? 'text-blue-100'
                          : isPast
                          ? 'text-slate-400'
                          : 'text-slate-500'
                      }`}
                    >
                      {hasValues ? (
                        <>
                          R1: {day.entry.route1}
                          <span className="mx-1.5 font-sans" aria-hidden="true">·</span>
                          R2: {day.entry.route2}
                          {day.entry.extra > 0 && (
                            <>
                              <span className="mx-1.5 font-sans" aria-hidden="true">·</span>
                              Ext: {day.entry.extra}
                            </>
                          )}
                          {day.entry.notes && (
                            <span className="font-sans"> · {day.entry.notes}</span>
                          )}
                        </>
                      ) : (
                        <span className="font-sans">
                          {day.entry.notes || (isSpecial ? `Adicional +R$ ${settings.holidaySundayBonus} se trabalhar` : 'Toque para preencher')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: Day Total */}
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <div
                      className={`font-mono text-sm font-bold tabular-nums ${
                        isToday
                          ? 'text-white'
                          : day.dayTotal > 0
                          ? isPast
                            ? 'text-slate-600'
                            : 'text-slate-900'
                          : 'text-slate-400'
                      }`}
                    >
                      {day.dayTotal > 0 ? formatBRL(day.dayTotal) : '—'}
                    </div>
                    {day.bonusAmount > 0 && (
                      <div
                        className={`font-mono text-[11px] font-medium tabular-nums ${
                          isToday
                            ? 'text-amber-200'
                            : isPast
                            ? 'text-slate-500'
                            : 'text-amber-700'
                        }`}
                      >
                        +{day.bonusAmount} adic.
                      </div>
                    )}
                  </div>
                  <ChevronRight
                    className={`w-4 h-4 ${isToday ? 'text-white/90' : 'text-slate-400'}`}
                    aria-hidden="true"
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* DESKTOP SPREADSHEET GRID (>= md) */}
      <div className="hidden md:block bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-slate-900 text-white text-xs font-semibold">
                <th className="py-3 px-3 whitespace-nowrap">Data</th>
                <th className="py-3 px-2.5 whitespace-nowrap">Dia</th>
                <th className="py-3 px-2.5 text-center whitespace-nowrap">Feriado</th>
                <th className="py-3 px-3 whitespace-nowrap">Rota 1 (R$)</th>
                <th className="py-3 px-3 whitespace-nowrap">Rota 2 (R$)</th>
                <th className="py-3 px-2.5 whitespace-nowrap">Extra (R$)</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Adic. Dom/Fer</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Total Dia</th>
                <th className="py-3 px-3 whitespace-nowrap">Observações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 text-sm">
              {filteredDays.map((day) => {
                const isSpecial = day.isSunday || day.isHoliday;
                const isToday = day.dateISO === todayISO;
                const isPast = day.dateISO < todayISO;

                return (
                  <tr
                    key={day.dateISO}
                    className={`transition-colors ${
                      isToday
                        ? 'bg-blue-700 text-white'
                        : isPast
                        ? 'bg-slate-100/85 hover:bg-slate-100 text-slate-500'
                        : isSpecial
                        ? 'bg-amber-50/55 hover:bg-amber-50'
                        : 'hover:bg-slate-50/90'
                    }`}
                  >
                    <td className="py-2 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectDay(day)}
                        className={`font-mono text-xs font-semibold hover:underline tabular-nums flex items-center gap-1.5 ${
                          isToday
                            ? 'text-white hover:text-blue-100'
                            : isPast
                            ? 'text-slate-500 hover:text-blue-700'
                            : 'text-slate-900 hover:text-blue-700'
                        }`}
                      >
                        <span>{formatDateBR(day.dateISO)}</span>
                        {isToday && (
                          <span className="font-sans text-[11px] font-bold text-blue-100">
                            Hoje
                          </span>
                        )}
                        {isPast && (
                          <span className="font-sans text-[11px] font-normal text-slate-400">
                            Passada
                          </span>
                        )}
                      </button>
                    </td>

                    <td className="py-2 px-2.5 whitespace-nowrap">
                      <span
                        className={`text-xs font-medium ${
                          isToday
                            ? 'text-white font-semibold'
                            : isPast
                            ? 'text-slate-500'
                            : day.isSunday
                            ? 'text-amber-800 font-semibold'
                            : 'text-slate-700'
                        }`}
                      >
                        {day.weekdayShort}
                      </span>
                      <span
                        className={`text-[11px] ml-1.5 ${
                          isToday ? 'text-blue-200' : 'text-slate-400'
                        }`}
                      >
                        {day.fortnight}ªQ
                      </span>
                    </td>

                    <td className="py-2 px-2.5 text-center whitespace-nowrap">
                      <input
                        type="checkbox"
                        aria-label={`Feriado dia ${day.dayNumber}`}
                        checked={day.isHoliday}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          if (!checked && day.isHoliday && !day.entry.isManualHoliday) {
                            handleInlineUpdate(day, { holidayOverrideOff: true, isManualHoliday: false });
                          } else {
                            handleInlineUpdate(day, {
                              isManualHoliday: checked,
                              holidayOverrideOff: false,
                            });
                          }
                        }}
                        className="w-4 h-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
                      />
                    </td>

                    <td className="py-2 px-3 whitespace-nowrap">
                      {renderInlineRouteCell(day, 'route1', day.entry.route1)}
                    </td>

                    <td className="py-2 px-3 whitespace-nowrap">
                      {renderInlineRouteCell(day, 'route2', day.entry.route2)}
                    </td>

                    <td className="py-2 px-2.5 whitespace-nowrap">
                      <input
                        type="number"
                        min={0}
                        step="10"
                        aria-label={`Extra dia ${day.dayNumber}`}
                        value={day.entry.extra || ''}
                        placeholder="0"
                        onChange={(e) =>
                          handleInlineUpdate(day, {
                            extra: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className={`w-16 rounded-md border px-2 py-1 text-right font-mono text-xs tabular-nums focus:outline-none focus:ring-2 ${
                          isToday
                            ? 'bg-white text-slate-900 border-white/80 focus:ring-white'
                            : isPast
                            ? 'border-slate-200 bg-slate-50 text-slate-600 focus:bg-white focus:ring-blue-600'
                            : 'border-slate-200 bg-white text-slate-900 focus:ring-blue-600'
                        }`}
                      />
                    </td>

                    <td className="py-2 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      {day.bonusAmount > 0 ? (
                        <span
                          className={`font-semibold ${
                            isToday
                              ? 'text-amber-200'
                              : isPast
                              ? 'text-slate-500'
                              : 'text-amber-700'
                          }`}
                        >
                          +{formatBRL(day.bonusAmount)}
                        </span>
                      ) : isSpecial ? (
                        <span
                          className={
                            isToday
                              ? 'text-amber-200/90'
                              : isPast
                              ? 'text-slate-400'
                              : 'text-amber-600/70'
                          }
                        >
                          +{settings.holidaySundayBonus} se ativo
                        </span>
                      ) : (
                        <span className={isToday ? 'text-blue-200' : 'text-slate-300'}>—</span>
                      )}
                    </td>

                    <td
                      className={`py-2 px-3 text-right font-mono text-sm font-bold tabular-nums whitespace-nowrap ${
                        isToday
                          ? 'text-white'
                          : isPast
                          ? 'text-slate-600'
                          : 'text-slate-900'
                      }`}
                    >
                      {day.dayTotal > 0 ? (
                        formatBRL(day.dayTotal)
                      ) : (
                        <span className={isToday ? 'text-blue-200 font-normal' : 'text-slate-300 font-normal'}>
                          —
                        </span>
                      )}
                    </td>

                    <td className="py-2 px-3 min-w-[160px]">
                      <input
                        type="text"
                        aria-label={`Observações dia ${day.dayNumber}`}
                        value={day.entry.notes}
                        onChange={(e) =>
                          handleInlineUpdate(day, { notes: e.target.value })
                        }
                        placeholder={day.holidayName ? day.holidayName : 'Anotação...'}
                        className={`w-full rounded-md border px-2 py-1 text-xs placeholder:text-slate-400 focus:outline-none ${
                          isToday
                            ? 'border-white/60 bg-white/95 text-slate-900 focus:bg-white'
                            : isPast
                            ? 'border-transparent hover:border-slate-200 focus:border-blue-400 bg-transparent focus:bg-white text-slate-500 focus:text-slate-900'
                            : 'border-transparent hover:border-slate-200 focus:border-blue-400 bg-transparent focus:bg-white text-slate-700'
                        }`}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>

            <tfoot className="border-t-2 border-slate-200 bg-slate-50 text-xs font-semibold">
              <tr>
                <td colSpan={6} className="py-3 px-3 text-slate-700">
                  1ª Quinzena (Dias 01 a 15) · {summary.firstHalf.totalRoutes} rotas
                </td>
                <td className="py-3 px-3 text-right font-mono text-amber-700 tabular-nums">
                  {formatBRL(summary.firstHalf.bonusTotal)}
                </td>
                <td className="py-3 px-3 text-right font-mono text-slate-900 tabular-nums">
                  {formatBRL(summary.firstHalf.grossTotal)}
                </td>
                <td className="py-3 px-3 text-slate-500 font-normal">
                  Fechamento dia 15
                </td>
              </tr>
              <tr className="border-t border-slate-200">
                <td colSpan={6} className="py-3 px-3 text-slate-700">
                  2ª Quinzena (Dias 16 a {summary.days.length}) · {summary.secondHalf.totalRoutes} rotas
                </td>
                <td className="py-3 px-3 text-right font-mono text-amber-700 tabular-nums">
                  {formatBRL(summary.secondHalf.bonusTotal)}
                </td>
                <td className="py-3 px-3 text-right font-mono text-slate-900 tabular-nums">
                  {formatBRL(summary.secondHalf.grossTotal)}
                </td>
                <td className="py-3 px-3 text-slate-500 font-normal">
                  Fechamento dia {summary.days.length}
                </td>
              </tr>
              <tr className="border-t border-slate-300 bg-blue-50/70 text-sm">
                <td colSpan={6} className="py-3.5 px-3 font-bold text-slate-900">
                  TOTAL MENSAL ({MONTH_NAMES_PT[summary.month]})
                </td>
                <td className="py-3.5 px-3 text-right font-mono font-bold text-amber-700 tabular-nums">
                  {formatBRL(summary.bonusTotal)}
                </td>
                <td className="py-3.5 px-3 text-right font-mono font-bold text-blue-800 tabular-nums">
                  {formatBRL(summary.grossTotal)}
                </td>
                <td className="py-3.5 px-3 text-xs text-slate-600 font-medium">
                  {summary.totalRoutes} rotas no mês
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};
