import React, { useEffect, useState } from 'react';
import { AlertTriangle, X, Check, Calendar } from 'lucide-react';
import { ComputedDay, DayEntry, RouteSettings } from '../types/routes';
import { formatBRL, formatDateBR, pad2 } from '../utils/holidays';

interface DayEditorSheetProps {
  day: ComputedDay | null;
  settings: RouteSettings;
  isFortnightPaid?: boolean;
  onClose: () => void;
  onSave: (dateISO: string, patch: Partial<DayEntry>) => void;
}

export const DayEditorSheet: React.FC<DayEditorSheetProps> = ({
  day,
  settings,
  isFortnightPaid = false,
  onClose,
  onSave,
}) => {
  const [route1, setRoute1] = useState<number>(0);
  const [route2, setRoute2] = useState<number>(0);
  const [extra, setExtra] = useState<number>(0);
  const [isManualHoliday, setIsManualHoliday] = useState<boolean>(false);
  const [holidayOverrideOff, setHolidayOverrideOff] = useState<boolean>(false);
  const [holidayLabel, setHolidayLabel] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [customR1, setCustomR1] = useState<boolean>(false);
  const [customR2, setCustomR2] = useState<boolean>(false);

  useEffect(() => {
    if (!day) return;
    setRoute1(day.entry.route1);
    setRoute2(day.entry.route2);
    setExtra(day.entry.extra);
    setIsManualHoliday(day.entry.isManualHoliday);
    setHolidayOverrideOff(day.entry.holidayOverrideOff);
    setHolidayLabel(day.entry.holidayLabel ?? '');
    setNotes(day.entry.notes ?? '');

    const isStd = (v: number) =>
      v === 0 ||
      v === settings.completeRouteValue ||
      v === settings.incompleteRouteValue;
    setCustomR1(!isStd(day.entry.route1));
    setCustomR2(!isStd(day.entry.route2));
  }, [day, settings.completeRouteValue, settings.incompleteRouteValue]);

  if (!day) return null;

  const now = new Date();
  const todayISO = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
  const isPastDay = day.dateISO < todayISO;

  const isAutoNationalHoliday = Boolean(day.holidayName && !day.entry.isManualHoliday && !day.entry.holidayOverrideOff);
  const effectiveIsHoliday = holidayOverrideOff
    ? false
    : isManualHoliday || (day.isHoliday && !day.entry.holidayOverrideOff);

  const routesSubtotal = route1 + route2 + extra;
  const hasBonusEligibility = day.isSunday || effectiveIsHoliday;

  let previewBonus = 0;
  if (hasBonusEligibility && routesSubtotal > 0) {
    if (settings.bonusMode === 'per_route') {
      const count = (route1 > 0 ? 1 : 0) + (route2 > 0 ? 1 : 0);
      previewBonus = settings.holidaySundayBonus * (count > 0 ? count : 1);
    } else {
      previewBonus = settings.holidaySundayBonus;
    }
  }
  const previewTotal = routesSubtotal + previewBonus;

  const handleSave = () => {
    onSave(day.dateISO, {
      route1: Math.max(0, Number(route1) || 0),
      route2: Math.max(0, Number(route2) || 0),
      extra: Math.max(0, Number(extra) || 0),
      isManualHoliday,
      holidayOverrideOff,
      holidayLabel: holidayLabel.trim(),
      notes: notes.trim(),
    });
    onClose();
  };

  const renderRouteSelector = (
    label: string,
    value: number,
    setValue: (v: number) => void,
    isCustom: boolean,
    setIsCustom: (b: boolean) => void
  ) => {
    const isComplete = !isCustom && value === settings.completeRouteValue;
    const isIncomplete = !isCustom && value === settings.incompleteRouteValue;
    const isZero = !isCustom && value === 0;

    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-800">{label}</span>
          <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
            {formatBRL(value)}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => {
              setIsCustom(false);
              setValue(settings.completeRouteValue);
            }}
            className={`min-h-[44px] rounded-xl px-2 py-2 text-xs font-medium transition-colors border whitespace-nowrap ${
              isComplete
                ? 'bg-blue-700 text-white border-blue-700'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <span className="block font-semibold">Completa</span>
            <span className="block font-mono text-[11px] opacity-90">
              {settings.completeRouteValue}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsCustom(false);
              setValue(settings.incompleteRouteValue);
            }}
            className={`min-h-[44px] rounded-xl px-2 py-2 text-xs font-medium transition-colors border whitespace-nowrap ${
              isIncomplete
                ? 'bg-amber-600 text-white border-amber-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <span className="block font-semibold">Incompl.</span>
            <span className="block font-mono text-[11px] opacity-90">
              {settings.incompleteRouteValue}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsCustom(false);
              setValue(0);
            }}
            className={`min-h-[44px] rounded-xl px-2 py-2 text-xs font-medium transition-colors border whitespace-nowrap ${
              isZero
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <span className="block font-semibold">Sem rota</span>
            <span className="block font-mono text-[11px] opacity-90">0</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCustom(true)}
            className={`min-h-[44px] rounded-xl px-2 py-2 text-xs font-medium transition-colors border whitespace-nowrap ${
              isCustom
                ? 'bg-blue-50 text-blue-800 border-blue-400'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <span className="block font-semibold">Outro</span>
            <span className="block text-[11px] opacity-80">Digitar</span>
          </button>
        </div>

        {isCustom && (
          <div className="pt-1">
            <label className="sr-only">Valor personalizado {label}</label>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step="10"
              value={value || ''}
              onChange={(e) => setValue(Number(e.target.value) || 0)}
              placeholder="Digite o valor em R$"
              className="w-full min-h-[44px] rounded-xl border border-blue-300 bg-white px-3.5 py-2 font-mono text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheet-title"
      onClick={onClose}
    >
      <div
        className="w-full md:max-w-lg bg-white rounded-t-3xl md:rounded-2xl shadow-2xl border border-slate-200 max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag Handle (mobile) */}
        <div className="md:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 bg-slate-300 rounded-full" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 pt-3 pb-4 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{formatDateBR(day.dateISO)}</span>
              <span aria-hidden="true">·</span>
              <span>{day.fortnight === 1 ? '1ª Quinzena' : '2ª Quinzena'}</span>
              {day.isSunday && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-amber-700">Domingo</span>
                </>
              )}
              {effectiveIsHoliday && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-amber-700">Feriado</span>
                </>
              )}
              {isPastDay && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-slate-600">Data passada</span>
                </>
              )}
            </div>
            <h2 id="sheet-title" className="text-lg font-bold text-slate-900 mt-0.5">
              {day.weekdayLong}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {isPastDay && (
            <div
              role="alert"
              className="rounded-xl border border-amber-300 bg-amber-50/90 px-3.5 py-3 flex items-start gap-2.5 text-xs text-amber-950"
            >
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <span className="font-semibold block">
                  Atenção: este dia já passou ({formatDateBR(day.dateISO)}).
                </span>
                <span className="text-amber-900/90 block mt-0.5">
                  {isFortnightPaid
                    ? `A ${day.fortnight}ª quinzena já está marcada como paga. Você pode alterar normalmente, mas lembre de ajustar o acerto.`
                    : `Você pode lançar ou alterar os valores normalmente, mas confira se impacta o fechamento da ${day.fortnight}ª quinzena.`}
                </span>
              </div>
            </div>
          )}

          {/* One-tap quick action */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCustomR1(false);
                setCustomR2(false);
                setRoute1(settings.completeRouteValue);
                setRoute2(settings.completeRouteValue);
                setExtra(0);
              }}
              className="flex-1 min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold px-3 py-2 transition-colors whitespace-nowrap"
            >
              2 Rotas Completas ({formatBRL(settings.completeRouteValue * 2)})
            </button>
            <button
              type="button"
              onClick={() => {
                setCustomR1(false);
                setCustomR2(false);
                setRoute1(0);
                setRoute2(0);
                setExtra(0);
              }}
              className="min-h-[44px] rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-medium px-3.5 py-2 transition-colors whitespace-nowrap"
            >
              Folga / Zerar
            </button>
          </div>

          {renderRouteSelector('Rota 1', route1, setRoute1, customR1, setCustomR1)}

          <div className="border-t border-slate-100 pt-4">
            {renderRouteSelector('Rota 2', route2, setRoute2, customR2, setCustomR2)}
          </div>

          {/* Extra & Holiday Controls */}
          <div className="border-t border-slate-100 pt-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Rota Extra / Ajuste (R$)
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="10"
                  value={extra || ''}
                  onChange={(e) => setExtra(Number(e.target.value) || 0)}
                  placeholder="0,00"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-600 mb-1.5">
                  Feriado (+{formatBRL(settings.holidaySundayBonus)})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (isAutoNationalHoliday || day.holidayName) {
                      setHolidayOverrideOff(!holidayOverrideOff);
                    } else {
                      setIsManualHoliday(!isManualHoliday);
                    }
                  }}
                  className={`w-full min-h-[44px] rounded-xl border px-3.5 py-2 text-xs font-semibold flex items-center justify-between transition-colors ${
                    effectiveIsHoliday
                      ? 'bg-amber-50 border-amber-400 text-amber-900'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{effectiveIsHoliday ? 'Sim, é feriado' : 'Dia normal'}</span>
                  <span
                    className={`w-5 h-5 rounded-md flex items-center justify-center ${
                      effectiveIsHoliday ? 'bg-amber-600 text-white' : 'bg-slate-200 text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </span>
                </button>
              </div>
            </div>

            {effectiveIsHoliday && (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Nome do feriado (opcional)
                </label>
                <input
                  type="text"
                  value={holidayLabel || (day.holidayName && !holidayOverrideOff ? day.holidayName : '')}
                  onChange={(e) => {
                    setIsManualHoliday(true);
                    setHolidayOverrideOff(false);
                    setHolidayLabel(e.target.value);
                  }}
                  placeholder="Ex.: Feriado Municipal"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Observações do dia
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex.: Entrega atrasada, chuva, cliente fechado..."
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>
        </div>

        {/* Sticky Bottom Preview & CTA */}
        <div className="border-t border-slate-200 bg-slate-50 px-5 py-3.5 pb-safe space-y-3">
          <div className="flex items-center justify-between text-sm">
            <div className="text-slate-600">
              <span>Rotas: </span>
              <span className="font-mono font-medium text-slate-900 tabular-nums">
                {formatBRL(routesSubtotal)}
              </span>
              {previewBonus > 0 && (
                <>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span className="text-amber-700 font-medium">
                    Adic. Dom/Fer: +{formatBRL(previewBonus)}
                  </span>
                </>
              )}
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-500 block">Total do Dia</span>
              <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                {formatBRL(previewTotal)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="w-full h-12 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm flex items-center justify-center transition-colors active:scale-[0.99]"
          >
            Salvar Lançamento
          </button>
        </div>
      </div>
    </div>
  );
};
