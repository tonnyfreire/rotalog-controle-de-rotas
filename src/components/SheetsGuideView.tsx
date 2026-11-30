import React, { useState } from 'react';
import { Check, Copy, Download, FileSpreadsheet, Smartphone } from 'lucide-react';
import { MonthSummary, RouteSettings } from '../types/routes';
import { MONTH_NAMES_PT } from '../utils/holidays';
import { exportMonthToCsv, exportMonthToXlsx } from '../utils/xlsxExport';

interface SheetsGuideViewProps {
  summary: MonthSummary;
  settings: RouteSettings;
}

interface FormulaSnippet {
  id: string;
  title: string;
  description: string;
  formula: string;
}

export const SheetsGuideView: React.FC<SheetsGuideViewProps> = ({
  summary,
  settings,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const formulas: FormulaSnippet[] = [
    {
      id: 'bonus',
      title: 'Adicional automático de Domingo ou Feriado',
      description:
        'Soma +' +
        settings.holidaySundayBonus +
        ' se a data em A4 for Domingo (DIA.DA.SEMANA=1) OU se C4 estiver marcado como "SIM", apenas quando houver valor de rota lançado.',
      formula: `=SE(E(OU(DIA.DA.SEMANA(A4)=1;C4="SIM");(D4+E4+F4)>0);${settings.holidaySundayBonus};0)`,
    },
    {
      id: 'total_day',
      title: 'Total do Dia',
      description: 'Soma Rota 1 (D4), Rota 2 (E4), Extra (F4) e Adicional (G4).',
      formula: '=D4+E4+F4+G4',
    },
    {
      id: 'q1',
      title: 'Total da 1ª Quinzena (Dias 01 a 15)',
      description: 'Soma os totais diários das linhas 4 até 18.',
      formula: '=SOMA(H4:H18)',
    },
    {
      id: 'q2',
      title: 'Total da 2ª Quinzena (Dias 16 ao fim do mês)',
      description: 'Soma os totais diários da linha 19 até o último dia do mês (ex.: linha 34).',
      formula: '=SOMA(H19:H34)',
    },
  ];

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleExportXlsx = async () => {
    setExporting(true);
    try {
      await exportMonthToXlsx(summary, settings);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Primary Export Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <div className="text-xs font-medium text-blue-700">
              Pronta para Google Planilhas no celular
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              Exportar Planilha de {MONTH_NAMES_PT[summary.month]} {summary.year}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              O arquivo <span className="font-mono text-xs font-semibold">.xlsx</span> já vai montado com 3 abas (<span className="font-medium text-slate-800">Controle Mensal</span>, <span className="font-medium text-slate-800">Resumo Quinzenal</span> e <span className="font-medium text-slate-800">Config</span>), cabeçalho congelado, colunas estreitas para tela vertical e todas as fórmulas de domingo, feriado e quinzena funcionando automaticamente.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <button
              type="button"
              onClick={handleExportXlsx}
              disabled={exporting}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white px-5 py-3 text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4" />
              {exporting ? 'Gerando...' : 'Baixar Planilha (.xlsx)'}
            </button>

            <button
              type="button"
              onClick={() => exportMonthToCsv(summary)}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-4 py-3 text-sm font-medium transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Baixar CSV
            </button>
          </div>
        </div>
      </section>

      {/* Two-column Grid: Mobile Steps + Practical Tips */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* How to open in Google Sheets on Mobile */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Smartphone className="w-5 h-5 text-blue-700" aria-hidden="true" />
            <h3 className="text-lg font-bold text-slate-900">
              Como abrir no Google Sheets do celular
            </h3>
          </div>

          <ol className="space-y-3.5 text-sm text-slate-700">
            <li className="flex gap-3">
              <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                01
              </span>
              <div>
                <span className="font-semibold text-slate-900 block">
                  Baixe o arquivo .xlsx acima
                </span>
                Toque em <span className="font-medium">Baixar Planilha (.xlsx)</span>. O arquivo será salvo na pasta Downloads do seu celular.
              </div>
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                02
              </span>
              <div>
                <span className="font-semibold text-slate-900 block">
                  Abra com o app Google Planilhas
                </span>
                Toque no arquivo baixado e escolha <span className="font-medium">Planilhas (Google Sheets)</span>. No menu <span className="font-mono text-xs">⋮</span>, toque em <span className="font-medium">Salvar como Planilha Google</span> para editar na nuvem.
              </div>
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                03
              </span>
              <div>
                <span className="font-semibold text-slate-900 block">
                  Fixe na tela inicial do celular
                </span>
                No Google Planilhas, toque nos três pontinhos da planilha e selecione <span className="font-medium">Adicionar à tela inicial</span>. Fica igual a um aplicativo para lançar as rotas todo fim de dia.
              </div>
            </li>
          </ol>
        </section>

        {/* Tips & Suggestions */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <h3 className="text-lg font-bold text-slate-900">
            Dicas e sugestões para o dia a dia
          </h3>

          <ul className="space-y-3 text-sm text-slate-700 divide-y divide-slate-100">
            <li className="pt-1">
              <span className="font-semibold text-slate-900 block">
                1. Use Lista Suspensa (Chips) nas colunas Rota 1 e Rota 2
              </span>
              No Google Sheets, selecione as células de Rota 1 e Rota 2 e ative <span className="font-medium">Validação de dados → Lista suspensa</span> com as opções <span className="font-mono text-xs">460</span>, <span className="font-mono text-xs">430</span> e <span className="font-mono text-xs">0</span>. No celular, você preenche com 1 toque sem precisar digitar.
            </li>
            <li className="pt-3">
              <span className="font-semibold text-slate-900 block">
                2. Aba &ldquo;Resumo Quinzenal&rdquo; para consulta rápida no celular
              </span>
              Em vez de rolar 30 linhas para ver o total do dia 15 ou do dia 30, deixe a aba <span className="font-medium">Resumo Quinzenal</span> sempre pronta para bater o olho antes do pagamento.
            </li>
            <li className="pt-3">
              <span className="font-semibold text-slate-900 block">
                3. Feriado que cai no domingo não dobra o adicional
              </span>
              Com a fórmula usando <span className="font-mono text-xs">OU(Domingo; Feriado)</span>, se um feriado cair no domingo (como 15/11/2026), soma R$ {settings.holidaySundayBonus} uma única vez corretamente.
            </li>
            <li className="pt-3">
              <span className="font-semibold text-slate-900 block">
                4. Controle de vales e despesas extras
              </span>
              Anote adiantamentos, chapas ou pedágios pagos por fora no campo de descontos da quinzena para evitar divergência na conferência com a transportadora.
            </li>
          </ul>
        </section>
      </div>

      {/* Copyable Portuguese Formulas */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="text-lg font-bold text-slate-900">
            Fórmulas prontas em Português (Google Planilhas)
          </h3>
          <p className="text-sm text-slate-600 mt-0.5">
            Se quiser montar ou ajustar uma planilha do zero direto no Google Sheets, copie as fórmulas abaixo:
          </p>
        </div>

        <div className="divide-y divide-slate-100">
          {formulas.map((item) => {
            const isCopied = copiedId === item.id;
            return (
              <div
                key={item.id}
                className="py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="text-sm font-semibold text-slate-900">
                    {item.title}
                  </div>
                  <p className="text-xs text-slate-500">{item.description}</p>
                  <code className="block mt-1.5 rounded-lg bg-slate-100 px-3 py-2 font-mono text-xs text-slate-800 overflow-x-auto">
                    {item.formula}
                  </code>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopy(item.id, item.formula)}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                >
                  {isCopied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      Copiada
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copiar fórmula
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
