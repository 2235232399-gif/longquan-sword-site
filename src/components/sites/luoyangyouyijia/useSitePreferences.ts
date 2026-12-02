"use client";

import { useEffect, useState } from "react";
import {
  defaultCurrency,
  detectCurrencyByTimeZone,
  detectLang,
  isCurrency,
  isLang,
  type Currency,
  type Lang,
} from "./data";

const EU_COUNTRIES = (
  "AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK " +
  "AD MC ME RS BA BG CZ DK HU IS LI NO PL RO SE CH"
).split(" ");

export function useSitePreferences() {
  const [lang, setLangState] = useState<Lang>("hant");
  const [currency, setCurrencyState] = useState<Currency>("TWD");

  useEffect(() => {
    let savedLang: string | null = null;
    let savedCurrency: string | null = null;
    try {
      savedLang = localStorage.getItem("lang");
      savedCurrency = localStorage.getItem("cur");
    } catch {
      savedLang = null;
      savedCurrency = null;
    }

    const timeZoneCurrency = detectCurrencyByTimeZone();

    const applyDetected = setTimeout(() => {
      setLangState(isLang(savedLang) ? savedLang : detectLang());
      setCurrencyState(
        isCurrency(savedCurrency)
          ? savedCurrency
          : (timeZoneCurrency ?? defaultCurrency()),
      );
    }, 0);

    let controller: AbortController | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;

    if (!isCurrency(savedCurrency) && !timeZoneCurrency) {
      controller = new AbortController();
      timer = setTimeout(() => controller?.abort(), 4000);
      fetch("https://ipwho.is/", { signal: controller.signal })
        .then((response) => response.json())
        .then((data: { country_code?: string }) => {
          let stored: string | null = null;
          try {
            stored = localStorage.getItem("cur");
          } catch {
            stored = null;
          }
          if (isCurrency(stored)) return;

          const country = (data.country_code || "").toUpperCase();
          const regionMap: Record<string, Currency> = {
            TW: "TWD",
            HK: "HKD",
            MO: "HKD",
            SG: "SGD",
            MY: "MYR",
            CN: "CNY",
          };
          const detected =
            regionMap[country] ??
            (EU_COUNTRIES.includes(country) ? "EUR" : "USD");
          try {
            localStorage.setItem("cur", detected);
          } catch {
            return;
          }
          setCurrencyState(detected);
        })
        .catch(() => undefined)
        .finally(() => {
          if (timer) clearTimeout(timer);
        });
    }

    return () => {
      clearTimeout(applyDetected);
      if (timer) clearTimeout(timer);
      controller?.abort();
    };
  }, []);

  function setLang(next: Lang) {
    setLangState(next);
    try {
      localStorage.setItem("lang", next);
    } catch {
      return;
    }
  }

  function setCurrency(next: Currency) {
    setCurrencyState(next);
    try {
      localStorage.setItem("cur", next);
    } catch {
      return;
    }
  }

  return { lang, currency, setLang, setCurrency };
}
