import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
  ReactNode,
} from "react";
import * as Crypto from "expo-crypto";
import {
  ScanRecord,
  AppSettings,
  defaultSettings,
  detectScanType,
  loadHistory,
  saveHistory,
  loadSettings,
  saveSettings,
} from "./storage";

interface ScanContextValue {
  history: ScanRecord[];
  settings: AppSettings;
  isLoading: boolean;
  addScan: (data: string) => ScanRecord;
  deleteScan: (id: string) => void;
  clearHistory: () => void;
  toggleFavorite: (id: string) => void;
  togglePin: (id: string) => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
}

const ScanContext = createContext<ScanContextValue | null>(null);

export function ScanProvider({ children }: { children: ReactNode }) {
  const [history, setHistory] = useState<ScanRecord[]>([]);
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [h, s] = await Promise.all([loadHistory(), loadSettings()]);
      setHistory(h);
      setSettings(s);
      setIsLoading(false);
    })();
  }, []);

  useEffect(() => {
    if (!isLoading) saveHistory(history);
  }, [history, isLoading]);

  useEffect(() => {
    if (!isLoading) saveSettings(settings);
  }, [settings, isLoading]);

  const addScan = useCallback((data: string): ScanRecord => {
    const record: ScanRecord = {
      id: Crypto.randomUUID(),
      type: detectScanType(data),
      data: data,
      timestamp: Date.now(),
      isFavorite: false,
      isPinned: false,
    };
    setHistory((prev) => [record, ...prev]);
    return record;
  }, []);

  const deleteScan = useCallback((id: string) => {
    setHistory((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    setHistory((prev) =>
      prev.map((r) => (r.id === id ? { ...r, isFavorite: !r.isFavorite } : r))
    );
  }, []);

  const togglePin = useCallback((id: string) => {
    setHistory((prev) =>
      prev.map((r) => (r.id === id ? { ...r, isPinned: !r.isPinned } : r))
    );
  }, []);

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const value = useMemo(
    () => ({
      history,
      settings,
      isLoading,
      addScan,
      deleteScan,
      clearHistory,
      toggleFavorite,
      togglePin,
      updateSettings,
    }),
    [
      history,
      settings,
      isLoading,
      addScan,
      deleteScan,
      clearHistory,
      toggleFavorite,
      togglePin,
      updateSettings,
    ]
  );

  return <ScanContext.Provider value={value}>{children}</ScanContext.Provider>;
}

export function useScan() {
  const context = useContext(ScanContext);
  if (!context) throw new Error("useScan must be used within ScanProvider");
  return context;
}
