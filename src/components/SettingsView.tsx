import React from 'react';
import { RotateCcw } from 'lucide-react';
import { BonusMode, RouteSettings } from '../types/routes';
import { formatBRL } from '../utils/holidays';

interface SettingsViewProps {
  settings: RouteSettings;
  onChange: (next: RouteSettings) => void;
  onReset: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onChange,
  onReset,
}) => {
  const update = (patch: Partial<RouteSettings>) => {
    onChange({ ...settings, ...patch });
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Valores Padrão das Rotas
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Ajuste os valores para novos meses e lançamentos. Meses já preenchidos permanecem inalterados com os valores originais.
            </p>
          </div>
          <button
            type="button"
            onClick={onReset}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restaurar padrão (460 / 430 / 50)
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="complete-val"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Rota Completa (R$)
            </label>
            <input
              id="complete-val"
              type="number"
              inputMode="decimal"
              min={0}
              step="10"
              value={settings.completeRouteValue}
              onChange={(e) =>
                update({ completeRouteValue: Math.max(0, Number(e.target.value) || 0) })
              }
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-base font-semibold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label
              htmlFor="incomplete-val"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Rota Não Completa (R$)
            </label>
            <input
              id="incomplete-val"
              type="number"
              inputMode="decimal"
              min={0}
              step="10"
              value={settings.incompleteRouteValue}
              onChange={(e) =>
                update({ incompleteRouteValue: Math.max(0, Number(e.target.value) || 0) })
              }
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-base font-semibold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label
              htmlFor="bonus-val"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Adicional Dom / Feriado (R$)
            </label>
            <input
              id="bonus-val"
              type="number"
              inputMode="decimal"
              min={0}
              step="5"
              value={settings.holidaySundayBonus}
              onChange={(e) =>
                update({ holidaySundayBonus: Math.max(0, Number(e.target.value) || 0) })
              }
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-base font-semibold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4 space-y-2.5">
          <span className="block text-xs font-semibold text-slate-700">
            Como aplicar o adicional de +{formatBRL(settings.holidaySundayBonus)} em Domingos e Feriados
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              [
                {
                  id: 'per_day',
                  title: 'Por dia trabalhado',
                  desc: `Soma +${formatBRL(settings.holidaySundayBonus)} uma vez ao total do dia quando cair em domingo ou feriado.`,
                },
                {
                  id: 'per_route',
                  title: 'Por rota feita no dia',
                  desc: `Soma +${formatBRL(settings.holidaySundayBonus)} para cada rota realizada no domingo ou feriado (ex.: 2 rotas = +${formatBRL(settings.holidaySundayBonus * 2)}).`,
                },
              ] as { id: BonusMode; title: string; desc: string }[]
            ).map((opt) => {
              const active = settings.bonusMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update({ bonusMode: opt.id })}
                  className={`min-h-[44px] text-left rounded-xl border p-3.5 transition-colors ${
                    active
                      ? 'bg-blue-50 border-blue-600 text-slate-900'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-sm font-semibold text-slate-900">{opt.title}</div>
                  <p className="text-xs text-slate-600 mt-1">{opt.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="driver-name"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Nome do Motorista (opcional, vai para a planilha)
            </label>
            <input
              id="driver-name"
              type="text"
              value={settings.driverName}
              onChange={(e) => update({ driverName: e.target.value })}
              placeholder="Ex.: Carlos Silva"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label
              htmlFor="truck-plate"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Placa / Caminhão (opcional)
            </label>
            <input
              id="truck-plate"
              type="text"
              value={settings.truckPlate}
              onChange={(e) => update({ truckPlate: e.target.value })}
              placeholder="Ex.: ABC-1D23"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 uppercase focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
