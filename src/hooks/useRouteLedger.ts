import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DayEntry,
  FortnightControl,
  MonthSummary,
  RouteSettings,
} from '../types/routes';
import {
  computeMonthSummary,
  createEmptyDayEntry,
  DEFAULT_FORTNIGHT_CONTROL,
  DEFAULT_SETTINGS,
} from '../utils/calculations';
import { formatDateISO, getDaysCountInMonth, getMonthKey } from '../utils/holidays';

const STORAGE_SETTINGS_KEY = 'rotalog_settings_v1';
const STORAGE_ENTRIES_KEY = 'rotalog_entries_v1';
const STORAGE_FORTNIGHT_KEY = 'rotalog_fortnights_v1';
const STORAGE_MONTH_RATES_KEY = 'rotalog_month_rates_v1';

function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getFilledMonthKeys(entries: Record<string, DayEntry>): string[] {
  const keys = new Set<string>();
  for (const entry of Object.values(entries)) {
    if (entry.route1 > 0 || entry.route2 > 0 || entry.extra > 0) {
      keys.add(entry.dateISO.slice(0, 7));
    }
  }
  return Array.from(keys);
}

function monthHasFilledRoutes(entries: Record<string, DayEntry>, monthKey: string): boolean {
  const prefix = `${monthKey}-`;
  for (const [dateISO, entry] of Object.entries(entries)) {
    if (dateISO.startsWith(prefix) && (entry.route1 > 0 || entry.route2 > 0 || entry.extra > 0)) {
      return true;
    }
  }
  return false;
}

export function useRouteLedger() {
  const now = new Date();
  const [year, setYear] = useState<number>(now.getFullYear());
  const [monthIndex, setMonthIndex] = useState<number>(now.getMonth());

  const [settings, setSettingsState] = useState<RouteSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadJSON<Partial<RouteSettings>>(STORAGE_SETTINGS_KEY, {}),
  }));

  const [entriesByDate, setEntriesByDate] = useState<Record<string, DayEntry>>(() =>
    loadJSON<Record<string, DayEntry>>(STORAGE_ENTRIES_KEY, {})
  );

  const [fortnightByMonth, setFortnightByMonth] = useState<Record<string, FortnightControl>>(() =>
    loadJSON<Record<string, FortnightControl>>(STORAGE_FORTNIGHT_KEY, {})
  );

  const [monthRatesByMonth, setMonthRatesByMonth] = useState<Record<string, RouteSettings>>(() => {
    const savedRates = loadJSON<Record<string, RouteSettings>>(STORAGE_MONTH_RATES_KEY, {});
    const initialEntries = loadJSON<Record<string, DayEntry>>(STORAGE_ENTRIES_KEY, {});
    const initialSettings: RouteSettings = {
      ...DEFAULT_SETTINGS,
      ...loadJSON<Partial<RouteSettings>>(STORAGE_SETTINGS_KEY, {}),
    };
    const next = { ...savedRates };
    for (const mKey of getFilledMonthKeys(initialEntries)) {
      if (!next[mKey]) {
        next[mKey] = { ...initialSettings };
      }
    }
    return next;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ENTRIES_KEY, JSON.stringify(entriesByDate));
    } catch {
      // ignore storage quota errors
    }
  }, [entriesByDate]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FORTNIGHT_KEY, JSON.stringify(fortnightByMonth));
    } catch {
      // ignore storage quota errors
    }
  }, [fortnightByMonth]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_MONTH_RATES_KEY, JSON.stringify(monthRatesByMonth));
    } catch {
      // ignore storage quota errors
    }
  }, [monthRatesByMonth]);

  const monthKey = getMonthKey(year, monthIndex);
  const currentFortnightControl = fortnightByMonth[monthKey] ?? DEFAULT_FORTNIGHT_CONTROL;

  const lockedMonthRates = monthRatesByMonth[monthKey];
  const effectiveSettings: RouteSettings = useMemo(() => {
    if (!lockedMonthRates) return settings;
    return {
      ...lockedMonthRates,
      driverName: settings.driverName,
      truckPlate: settings.truckPlate,
    };
  }, [lockedMonthRates, settings]);

  const isMonthRatesLocked = Boolean(lockedMonthRates);
  const isMonthRatesDifferentFromGlobal = Boolean(
    lockedMonthRates &&
      (lockedMonthRates.completeRouteValue !== settings.completeRouteValue ||
        lockedMonthRates.incompleteRouteValue !== settings.incompleteRouteValue ||
        lockedMonthRates.holidaySundayBonus !== settings.holidaySundayBonus ||
        lockedMonthRates.bonusMode !== settings.bonusMode)
  );

  const summary: MonthSummary = useMemo(
    () =>
      computeMonthSummary(
        year,
        monthIndex,
        entriesByDate,
        effectiveSettings,
        currentFortnightControl
      ),
    [year, monthIndex, entriesByDate, effectiveSettings, currentFortnightControl]
  );

  const goToPrevMonth = useCallback(() => {
    setMonthIndex((prev) => {
      if (prev === 0) {
        setYear((y) => y - 1);
        return 11;
      }
      return prev - 1;
    });
  }, []);

  const goToNextMonth = useCallback(() => {
    setMonthIndex((prev) => {
      if (prev === 11) {
        setYear((y) => y + 1);
        return 0;
      }
      return prev + 1;
    });
  }, []);

  const updateDayEntry = useCallback(
    (dateISO: string, patch: Partial<DayEntry>) => {
      const entryMonthKey = dateISO.slice(0, 7);
      const existing = entriesByDate[dateISO] ?? createEmptyDayEntry(dateISO);
      const updatedEntry: DayEntry = {
        ...existing,
        ...patch,
        dateISO,
      };
      const nextEntries = {
        ...entriesByDate,
        [dateISO]: updatedEntry,
      };
      const hasRoutes = monthHasFilledRoutes(nextEntries, entryMonthKey);

      setEntriesByDate(nextEntries);
      setMonthRatesByMonth((prevRates) => {
        if (hasRoutes && !prevRates[entryMonthKey]) {
          return { ...prevRates, [entryMonthKey]: { ...settings } };
        }
        if (!hasRoutes && prevRates[entryMonthKey]) {
          const copy = { ...prevRates };
          delete copy[entryMonthKey];
          return copy;
        }
        return prevRates;
      });
    },
    [entriesByDate, settings]
  );

  const updateFortnightControl = useCallback(
    (patch: Partial<FortnightControl>) => {
      setFortnightByMonth((prev) => {
        const existing = prev[monthKey] ?? DEFAULT_FORTNIGHT_CONTROL;
        return {
          ...prev,
          [monthKey]: {
            ...existing,
            ...patch,
          },
        };
      });
    },
    [monthKey]
  );

  const clearCurrentMonth = useCallback(() => {
    const daysCount = getDaysCountInMonth(year, monthIndex);
    setEntriesByDate((prev) => {
      const next = { ...prev };
      for (let d = 1; d <= daysCount; d++) {
        const dateISO = formatDateISO(year, monthIndex, d);
        delete next[dateISO];
      }
      return next;
    });
    setMonthRatesByMonth((prevRates) => {
      if (!prevRates[monthKey]) return prevRates;
      const copy = { ...prevRates };
      delete copy[monthKey];
      return copy;
    });
  }, [year, monthIndex, monthKey]);

  const setSettings = useCallback(
    (nextSettings: RouteSettings) => {
      // Freeze previous settings onto any filled months before applying new global defaults
      const filledKeys = getFilledMonthKeys(entriesByDate);
      if (filledKeys.length > 0) {
        setMonthRatesByMonth((prevRates) => {
          let changed = false;
          const nextRates = { ...prevRates };
          for (const mKey of filledKeys) {
            if (!nextRates[mKey]) {
              nextRates[mKey] = { ...settings };
              changed = true;
            }
          }
          return changed ? nextRates : prevRates;
        });
      }
      setSettingsState(nextSettings);
    },
    [entriesByDate, settings]
  );

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, [setSettings]);

  return {
    year,
    monthIndex,
    settings,
    effectiveSettings,
    isMonthRatesLocked,
    isMonthRatesDifferentFromGlobal,
    setSettings,
    resetSettings,
    summary,
    fortnightControl: currentFortnightControl,
    goToPrevMonth,
    goToNextMonth,
    updateDayEntry,
    updateFortnightControl,
    clearCurrentMonth,
  };
}
