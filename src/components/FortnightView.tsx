import React from 'react';
import { CheckCircle2, Clock } from 'lucide-react';
import { FortnightControl, FortnightSummary, MonthSummary, RouteSettings } from '../types/routes';
import { formatBRL, MONTH_NAMES_PT } from '../utils/holidays';

interface FortnightViewProps {
  summary: MonthSummary;
  settings: RouteSettings;
  fortnightControl: FortnightControl;
  onUpdateControl: (patch: Partial<FortnightControl>) => void;
}

export const FortnightView: React.FC<FortnightViewProps> = ({
  summary,
  settings,
  fortnightControl,
  onUpdateControl,
}) => {
  const renderFortnightCard = (
    fn: FortnightSummary,
    isPaidKey: 'firstHalfPaid' | 'secondHalfPaid',
    paidDateKey: 'firstHalfPaidDate' | 'secondHalfPaidDate',
    deductionKey: 'firstHalfDeduction' | 'secondHalfDeduction'
  ) => {
    const todayFormatted = new Date().toLocaleDateString('pt-BR');

    return (
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs text-slate-500">
                {fn.rangeLabel} · {MONTH_NAMES_PT[summary.month]} {summary.year}
              </div>
              <h3 className="text-xl font-bold text-slate-900 mt-0.5">{fn.label}</h3>
            </div>

            <div className="text-right">
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                  fn.isPaid ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {fn.isPaid ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Pago {fn.paidDate ? `em ${fn.paidDate}` : ''}
                  </>
                ) : (
                  <>
                    <Clock className="w-4 h-4" />
                    A receber
                  </>
                )}
              </span>
            </div>
          </div>

          {/* Breakdown lines */}
          <div className="divide-y divide-slate-100 text-sm">
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-slate-600">
                Rotas realizadas ({fn.totalRoutes} rotas em {fn.daysWorked} dias)
              </span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatBRL(fn.routesSubtotal)}
              </span>
            </div>

            <div className="py-2.5 flex items-center justify-between text-xs text-slate-500">
              <span>
                Detalhamento: {fn.completeRoutes} compl. ({formatBRL(settings.completeRouteValue)}) ·{' '}
                {fn.incompleteRoutes} incompl. ({formatBRL(settings.incompleteRouteValue)})
                {fn.customRoutes > 0 ? ` · ${fn.customRoutes} outro valor` : ''}
              </span>
            </div>

            <div className="py-2.5 flex items-center justify-between">
              <span className="text-slate-600">
                Adicional Domingos e Feriados ({fn.bonusDaysCount} {fn.bonusDaysCount === 1 ? 'dia' : 'dias'})
              </span>
              <span className="font-mono font-semibold text-amber-700 tabular-nums">
                +{formatBRL(fn.bonusTotal)}
              </span>
            </div>

            <div className="py-2.5 flex items-center justify-between font-medium">
              <span className="text-slate-800">Total Bruto da Quinzena</span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">
                {formatBRL(fn.grossTotal)}
              </span>
            </div>

            <div className="py-3 flex items-center justify-between gap-4">
              <label
                htmlFor={deductionKey}
                className="text-slate-600 text-sm"
              >
                Vales / Descontos / Adiantamentos (R$)
              </label>
              <input
                id={deductionKey}
                type="number"
                inputMode="decimal"
                min={0}
                step="10"
                value={fortnightControl[deductionKey] || ''}
                placeholder="0,00"
                onChange={(e) =>
                  onUpdateControl({
                    [deductionKey]: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-32 min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3 py-1.5 text-right font-mono text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-200 space-y-3">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-semibold text-slate-700">
              Valor Líquido a Receber
            </span>
            <span className="font-mono text-2xl font-bold text-blue-700 tabular-nums">
              {formatBRL(fn.netTotal)}
            </span>
          </div>

          <button
            type="button"
            onClick={() =>
              onUpdateControl({
                [isPaidKey]: !fn.isPaid,
                [paidDateKey]: !fn.isPaid ? todayFormatted : undefined,
              })
            }
            className={`w-full min-h-[46px] rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
              fn.isPaid
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            {fn.isPaid ? 'Pagamento Confirmado (Desmarcar)' : 'Marcar Quinzena como Paga'}
          </button>
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500">
            Fechamento Quinzenal · {MONTH_NAMES_PT[summary.month]} {summary.year}
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-0.5">
            Controle de Pagamentos (15 em 15 dias)
          </h2>
        </div>

        <div className="text-left sm:text-right">
          <div className="text-xs text-slate-500">Total Líquido no Mês</div>
          <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {formatBRL(summary.netTotal)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {renderFortnightCard(
          summary.firstHalf,
          'firstHalfPaid',
          'firstHalfPaidDate',
          'firstHalfDeduction'
        )}
        {renderFortnightCard(
          summary.secondHalf,
          'secondHalfPaid',
          'secondHalfPaidDate',
          'secondHalfDeduction'
        )}
      </div>
    </div>
  );
};
