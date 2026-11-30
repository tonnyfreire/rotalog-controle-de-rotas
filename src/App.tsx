import { useState } from 'react';
import {
  CalendarDays,
  FileSpreadsheet,
  SlidersHorizontal,
  Wallet,
} from 'lucide-react';
import { DayEditorSheet } from './components/DayEditorSheet';
import { DailyView } from './components/DailyView';
import { FortnightView } from './components/FortnightView';
import { SettingsView } from './components/SettingsView';
import { SheetsGuideView } from './components/SheetsGuideView';
import { useRouteLedger } from './hooks/useRouteLedger';
import { AppTab, ComputedDay } from './types/routes';
import { exportMonthToXlsx } from './utils/xlsxExport';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('daily');
  const [editingDayISO, setEditingDayISO] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const {
    settings,
    effectiveSettings,
    isMonthRatesDifferentFromGlobal,
    setSettings,
    resetSettings,
    summary,
    fortnightControl,
    goToPrevMonth,
    goToNextMonth,
    updateDayEntry,
    updateFortnightControl,
    clearCurrentMonth,
  } = useRouteLedger();

  const editingDay: ComputedDay | null =
    editingDayISO ? summary.days.find((d) => d.dateISO === editingDayISO) ?? null : null;

  const handleQuickExport = async () => {
    setExporting(true);
    try {
      await exportMonthToXlsx(summary, effectiveSettings);
    } finally {
      setExporting(false);
    }
  };

  const navItems: { id: AppTab; label: string; mobileLabel: string; icon: typeof CalendarDays }[] = [
    { id: 'daily', label: 'Diário', mobileLabel: 'Diário', icon: CalendarDays },
    { id: 'fortnights', label: 'Quinzenas', mobileLabel: 'Quinzenas', icon: Wallet },
    { id: 'sheets', label: 'Sheets e Dicas', mobileLabel: 'Sheets', icon: FileSpreadsheet },
    { id: 'settings', label: 'Valores', mobileLabel: 'Valores', icon: SlidersHorizontal },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Desktop Top Navigation Bar (Strict 3-zone contract) */}
      <header className="hidden md:flex sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-6 lg:px-8 h-16 items-center justify-between gap-8">
        {/* Zone 1: Single text wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('daily')}
          className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          RotaLog
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Navegação principal" className="flex items-center gap-7">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-2 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  isActive
                    ? 'border-blue-700 text-blue-700 font-semibold'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary CTA */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={handleQuickExport}
            disabled={exporting}
            className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            {exporting ? 'Gerando...' : 'Exportar Sheets'}
          </button>
        </div>
      </header>

      {/* Mobile Compact Top Bar (48px, within 15% mobile sticky cap combined with 60px bottom bar) */}
      <header className="md:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 h-12 flex items-center justify-between gap-4">
        <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          RotaLog
        </span>

        <button
          type="button"
          onClick={handleQuickExport}
          disabled={exporting}
          className="min-h-[34px] px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 active:bg-blue-800 rounded-lg whitespace-nowrap shrink-0"
        >
          {exporting ? 'Gerando...' : 'Exportar .xlsx'}
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 pb-24 md:pb-10">
        {activeTab === 'daily' && (
          <DailyView
            summary={summary}
            settings={effectiveSettings}
            isMonthRatesDifferentFromGlobal={isMonthRatesDifferentFromGlobal}
            onPrevMonth={goToPrevMonth}
            onNextMonth={goToNextMonth}
            onSelectDay={(day) => setEditingDayISO(day.dateISO)}
            onUpdateDay={updateDayEntry}
            onClearMonth={clearCurrentMonth}
          />
        )}

        {activeTab === 'fortnights' && (
          <FortnightView
            summary={summary}
            settings={effectiveSettings}
            fortnightControl={fortnightControl}
            onUpdateControl={updateFortnightControl}
          />
        )}

        {activeTab === 'sheets' && (
          <SheetsGuideView summary={summary} settings={effectiveSettings} />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            onChange={setSettings}
            onReset={resetSettings}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (60px + safe area) */}
      <nav
        aria-label="Menu inferior"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-4 h-[60px] items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[48px] h-full flex flex-col items-center justify-center gap-1 transition-colors ${
                  isActive ? 'text-blue-700' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={isActive ? 2.25 : 1.75} />
                <span className="text-[11px] font-medium leading-none tracking-tight whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile Bottom Sheet / Day Editor */}
      <DayEditorSheet
        day={editingDay}
        settings={effectiveSettings}
        isFortnightPaid={
          editingDay
            ? editingDay.fortnight === 1
              ? fortnightControl.firstHalfPaid
              : fortnightControl.secondHalfPaid
            : false
        }
        onClose={() => setEditingDayISO(null)}
        onSave={updateDayEntry}
      />
    </div>
  );
}
