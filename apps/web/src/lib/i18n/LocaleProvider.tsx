"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { Locale, Messages } from "./types";
import { catalogs, defaultLocale, isLocale } from "./catalog";

interface LocaleContextValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  messages: Messages;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

const STORAGE_KEY = "bb:locale";

function readInitial(): Locale {
  if (typeof document === "undefined") return defaultLocale;
  const cookie = document.cookie
    .split("; ")
    .find((c) => c.startsWith("bb:locale="))
    ?.split("=")[1];
  if (cookie && isLocale(cookie)) return cookie;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && isLocale(stored)) return stored;
  } catch {
    /* localStorage unavailable; fall back to default */
  }
  return defaultLocale;
}

export function LocaleProvider({ children, initial }: { children: React.ReactNode; initial?: Locale }) {
  const [locale, setLocaleState] = useState<Locale>(initial ?? defaultLocale);

  useEffect(() => {
    const persisted = readInitial();
    if (persisted !== locale) setLocaleState(persisted);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setLocale = (l: Locale) => {
    setLocaleState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      /* ignore */
    }
    document.cookie = `bb:locale=${l}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    document.documentElement.lang = l;
  };

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo<LocaleContextValue>(
    () => ({ locale, setLocale, messages: catalogs[locale] }),
    [locale],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocale must be used within LocaleProvider");
  return ctx;
}

export function useT(): Messages {
  return useLocale().messages;
}