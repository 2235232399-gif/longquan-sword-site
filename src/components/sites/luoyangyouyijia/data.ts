import productsData from "./data/products.json";
import enData from "./data/en.json";
import variantsData from "./data/variants.json";

export type Lang = "hant" | "hans" | "en";
export type Currency = "CNY" | "TWD" | "HKD" | "SGD" | "MYR" | "USD" | "EUR";
export type Spec = [string, string];

export type Product = {
  id: string;
  cat: string;
  name: string;
  price_base: number;
  image: string;
  tag: string;
  hot: number;
  desc: string;
  specs: Spec[];
};

export type Category = { id: string; name: string };

type SiteConfig = {
  RATES: Record<string, number>;
  DEFAULT_CUR: string;
  CONTACT: {
    whatsapp: string;
    wa_link: string;
    line: string;
    line_link: string;
    wechat: string;
  };
  BRAND: string;
  SLOGAN: string;
  POLICY: string[];
  DOCK_TIP_MS: number;
  DOCK_TIPS: string[];
  DOCK_PEEK: string;
};

type EnProduct = {
  t?: string;
  d?: string;
  sp?: Spec[];
  g?: string;
  k?: string;
  e?: string;
  l?: string;
  m?: string;
};

type EnData = {
  ui: Record<string, string>;
  products: Record<string, EnProduct>;
  policy: string[];
  dock: string[];
  peek: string;
  categories: Record<string, string>;
  currencies: Record<string, string>;
};

type VariantsData = { toHans: string; toHant: string };

export const SITE = productsData.config as unknown as SiteConfig;
export const CATEGORIES = productsData.categories as Category[];
export const PRODUCTS = productsData.products as unknown as Product[];
export const EN = enData as unknown as EnData;
const VARIANTS = variantsData as unknown as VariantsData;

export const RATES = SITE.RATES as Record<Currency, number>;

export const SYMBOLS: Record<Currency, string> = {
  CNY: "¥",
  TWD: "NT$",
  HKD: "HK$",
  SGD: "S$",
  MYR: "RM",
  USD: "US$",
  EUR: "€",
};

export const NAMES_ZH: Record<Currency, string> = {
  CNY: "人民幣",
  TWD: "新台幣",
  HKD: "港幣",
  SGD: "新幣",
  MYR: "馬幣",
  USD: "美元",
  EUR: "歐元",
};

export const CURRENCY_ORDER_ZH: Currency[] = [
  "TWD",
  "HKD",
  "SGD",
  "MYR",
  "CNY",
  "USD",
  "EUR",
];

export const CURRENCY_ORDER_EN: Currency[] = [
  "USD",
  "EUR",
  "TWD",
  "HKD",
  "SGD",
  "MYR",
  "CNY",
];

function buildVariantMap(source: string): Record<string, string> {
  const map: Record<string, string> = {};
  for (let i = 0; i < source.length; i += 2) {
    map[source.charAt(i)] = source.charAt(i + 1);
  }
  return map;
}

export const TO_HANS = buildVariantMap(VARIANTS.toHans);
export const TO_HANT = buildVariantMap(VARIANTS.toHant);

export function convert(text: string, map: Record<string, string>): string {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text.charAt(i);
    out += map[ch] || ch;
  }
  return out;
}

function flatten(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

const UI_KEYS: Record<string, string> = {};
for (const [key, value] of Object.entries(EN.ui)) {
  UI_KEYS[flatten(key)] = value;
  UI_KEYS[key.replace(/\s+/g, "")] = value;
}

function enPick(key: string): string | undefined {
  const flat = flatten(key);
  return UI_KEYS[flat] ?? UI_KEYS[flat.replace(/\s+/g, "")];
}

export function t(key: string, lang: Lang): string {
  if (lang === "en") return enPick(key) ?? key;
  if (lang === "hans") return convert(key, TO_HANS);
  return key;
}

export function categoryName(id: string, lang: Lang): string {
  if (lang === "en") {
    return EN.categories[id] ?? CATEGORIES.find((c) => c.id === id)?.name ?? id;
  }
  const name = CATEGORIES.find((c) => c.id === id)?.name ?? id;
  return lang === "hans" ? convert(name, TO_HANS) : name;
}

export function productName(product: Product, lang: Lang): string {
  if (lang === "en") return EN.products[product.id]?.t ?? product.name;
  return lang === "hans" ? convert(product.name, TO_HANS) : product.name;
}

export function productWhatsAppLink(product: Product, lang: Lang): string {
  if (!SITE.CONTACT.wa_link) return "#";
  const message =
    lang === "en"
      ? `Hello, I would like to ask the price and availability of “${productName(product, lang)}”.`
      : `你好，我想詢問「${productName(product, lang)}」的價格與庫存`;
  return `${SITE.CONTACT.wa_link}?text=${encodeURIComponent(message)}`;
}

export function productDesc(product: Product, lang: Lang): string {
  if (lang === "en") return EN.products[product.id]?.d ?? "";
  return lang === "hans" ? convert(product.desc, TO_HANS) : product.desc;
}

export function productTag(product: Product, lang: Lang): string {
  if (lang === "en") return EN.products[product.id]?.g ?? "";
  return lang === "hans" ? convert(product.tag, TO_HANS) : product.tag;
}

export function productMeta(product: Product, lang: Lang): string {
  return lang === "en" ? (EN.products[product.id]?.m ?? "") : "";
}

export function productSpecs(product: Product, lang: Lang): Spec[] {
  const enSpecs = EN.products[product.id]?.sp;
  if (lang === "en" && enSpecs && enSpecs.length) return enSpecs;
  if (lang === "hans") {
    return product.specs.map(([key, value]) => [
      convert(key, TO_HANS),
      convert(value, TO_HANS),
    ]);
  }
  return product.specs;
}

export function norm(text: string): string {
  return convert(text.toLowerCase(), TO_HANS);
}

const CATEGORY_BY_ID: Record<string, Category> = {};
for (const category of CATEGORIES) CATEGORY_BY_ID[category.id] = category;

const SITE_KEY = norm("龍泉 浙江麗水 " + (SITE.SLOGAN || "")) + " longquan";
const SEARCH_KEYS = new Map<string, string>();

export function getSearchKey(product: Product): string {
  const cached = SEARCH_KEYS.get(product.id);
  if (cached !== undefined) return cached;

  const spec = product.specs.map((row) => row[0] + row[1]).join(" ");
  let key =
    norm(
      [
        product.name,
        product.desc,
        product.tag,
        CATEGORY_BY_ID[product.cat]?.name ?? "",
        spec,
      ].join(" "),
    ) +
    " " +
    SITE_KEY;
  const en = EN.products[product.id];
  if (en?.k) key += " " + en.k;
  SEARCH_KEYS.set(product.id, key);
  return key;
}

export function priceFor(basePrice: number, currency: Currency): number {
  const value = (Number(basePrice) || 0) * (RATES[currency] || 1);
  return currency === "TWD"
    ? Math.round(value / 10) * 10
    : Math.round(value);
}

export function formatNumber(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function currencyLabel(currency: Currency, lang: Lang): string {
  if (lang === "en") return EN.currencies[currency] ?? currency;
  return NAMES_ZH[currency];
}

export function isLang(value: string | null): value is Lang {
  return value === "hant" || value === "hans" || value === "en";
}

export function isCurrency(value: string | null): value is Currency {
  return (
    value === "CNY" ||
    value === "TWD" ||
    value === "HKD" ||
    value === "SGD" ||
    value === "MYR" ||
    value === "USD" ||
    value === "EUR"
  );
}

export function detectLang(): Lang {
  try {
    const timeZone = (
      Intl.DateTimeFormat().resolvedOptions().timeZone || ""
    ).toLowerCase();
    if (/singapore|kuala_lumpur/.test(timeZone)) return "hans";
    if (/shanghai|chongqing|urumqi|harbin|beijing/.test(timeZone)) {
      return "hans";
    }
    if (/taipei|hong_kong|macau|macao/.test(timeZone)) return "hant";
  } catch {}

  try {
    const languages = navigator.languages || [navigator.language || ""];
    for (const entry of languages) {
      const code = String(entry || "").toLowerCase();
      if (code.startsWith("zh")) {
        return /cn|sg|hans/.test(code) ? "hans" : "hant";
      }
    }
    if (languages.length && languages[0]) return "en";
  } catch {}

  return "hant";
}

export function detectCurrencyByTimeZone(): Currency | null {
  try {
    const timeZone = (
      Intl.DateTimeFormat().resolvedOptions().timeZone || ""
    ).toLowerCase();
    if (timeZone.includes("taipei")) return "TWD";
    if (
      timeZone.includes("hong_kong") ||
      timeZone.includes("macau") ||
      timeZone.includes("macao")
    ) {
      return "HKD";
    }
    if (timeZone.includes("singapore")) return "SGD";
    if (timeZone.includes("kuala_lumpur")) return "MYR";
    if (
      timeZone.includes("shanghai") ||
      timeZone.includes("chongqing") ||
      timeZone.includes("urumqi")
    ) {
      return "CNY";
    }
  } catch {}
  return null;
}

export function defaultCurrency(): Currency {
  return isCurrency(SITE.DEFAULT_CUR) ? SITE.DEFAULT_CUR : "TWD";
}

export function thumbPath(image: string): string {
  const name = image.split("/").pop() || "placeholder.svg";
  if (name === "placeholder.svg") {
    return "/sites/luoyangyouyijia/placeholder.svg";
  }
  return `/sites/luoyangyouyijia/t/${name}`;
}

export function sourceProductUrl(id: string): string {
  return `https://luoyangyouyijia.com/baojian/product.html?id=${id}`;
}

export function byHot(a: Product, b: Product): number {
  return (b.hot || 0) - (a.hot || 0);
}

export function diversify<T extends { cat: string }>(
  list: T[],
  maxRun: number,
): T[] {
  const out: T[] = [];
  const pool = list.slice();
  while (pool.length) {
    let runCategory: string | null = null;
    let runLength = 0;
    if (out.length) {
      runCategory = out[out.length - 1].cat;
      for (let i = out.length - 1; i >= 0 && out[i].cat === runCategory; i--) {
        runLength++;
      }
    }
    let pick = 0;
    if (runLength >= maxRun) {
      for (let j = 0; j < pool.length; j++) {
        if (pool[j].cat !== runCategory) {
          pick = j;
          break;
        }
      }
    }
    out.push(pool.splice(pick, 1)[0]);
  }
  return out;
}

const HOT_WORDS = /熱銷|熱門|爆款|人氣/;

export function hotBadge(
  product: Product,
  lang: Lang,
): { className: string; label: string } | null {
  if (lang === "en") {
    if (EN.products[product.id]?.g) return null;
    if (product.hot >= 80) {
      return { className: "hb-1", label: t("熱銷", "en") };
    }
    if (product.hot >= 68) {
      return { className: "hb-2", label: t("人氣", "en") };
    }
    return null;
  }
  if (product.tag && HOT_WORDS.test(product.tag)) return null;
  if (product.hot >= 80) {
    return { className: "hb-1", label: t("熱銷", lang) };
  }
  if (product.hot >= 68) {
    return { className: "hb-2", label: t("人氣", lang) };
  }
  return null;
}

export function dockTips(lang: Lang): string[] {
  if (lang === "en" && EN.dock.length) return EN.dock;
  const tips =
    SITE.DOCK_TIPS && SITE.DOCK_TIPS.length
      ? SITE.DOCK_TIPS
      : ["掌櫃在線 · <b>報個預算</b>，我幫你挑最合適的一把"];
  return lang === "hans" ? tips.map((tip) => convert(tip, TO_HANS)) : tips;
}

export function peekHtml(lang: Lang): string {
  if (lang === "en" && EN.peek) return EN.peek;
  const peek = SITE.DOCK_PEEK || "問價<br>最快";
  return lang === "hans" ? convert(peek, TO_HANS) : peek;
}

export const HERO_WHATSAPP_MESSAGE = encodeURIComponent(
  "你好，我想詢問刀劍的價格與現貨",
);

export function heroWhatsAppLink(): string {
  return SITE.CONTACT.wa_link
    ? `${SITE.CONTACT.wa_link}?text=${HERO_WHATSAPP_MESSAGE}`
    : "#";
}
