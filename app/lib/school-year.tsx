import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import type { SchoolYear } from "../types/api";

// One school year is "selected" at a time. Every list and report asks the API
// for that year. The choice is stored in localStorage and first set from the
// active year.

const STORAGE_KEY = "kita_school_year_id";

interface SchoolYearContextValue {
  years: SchoolYear[];
  selected: SchoolYear | null;
  selectedId: number | null;
  setSelectedId: (id: number) => void;
  loading: boolean;
}

const SchoolYearContext = createContext<SchoolYearContextValue | null>(null);

export function SchoolYearProvider({ children }: { children: ReactNode }) {
  const { data: years = [], isLoading } = useQuery({
    queryKey: ["school-years"],
    queryFn: async () => (await api.get<SchoolYear[]>("/school-years")).data,
  });

  const [selectedId, setSelectedIdState] = useState<number | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? Number(raw) : null;
    } catch {
      return null;
    }
  });

  // First load (or the stored year no longer exists): fall back to the active year.
  useEffect(() => {
    if (years.length === 0) {
      return;
    }
    const stored =
      selectedId !== null && years.some((y) => y.id === selectedId)
        ? selectedId
        : null;
    if (stored === null) {
      const active = years.find((y) => y.is_active) ?? years[0];
      setSelectedIdState(active.id);
    }
  }, [years, selectedId]);

  const setSelectedId = useCallback((id: number) => {
    setSelectedIdState(id);
    try {
      localStorage.setItem(STORAGE_KEY, String(id));
    } catch {
      // Storage unavailable; the choice lives for this page load only.
    }
  }, []);

  const value = useMemo<SchoolYearContextValue>(() => {
    const selected = years.find((y) => y.id === selectedId) ?? null;
    return { years, selected, selectedId, setSelectedId, loading: isLoading };
  }, [years, selectedId, setSelectedId, isLoading]);

  return (
    <SchoolYearContext.Provider value={value}>
      {children}
    </SchoolYearContext.Provider>
  );
}

export function useSchoolYear(): SchoolYearContextValue {
  const ctx = useContext(SchoolYearContext);
  if (!ctx) {
    throw new Error("useSchoolYear must be used within SchoolYearProvider");
  }
  return ctx;
}
