"use client";

import "./site.css";

import { useEffect, useMemo, useState } from "react";
import ProductCard from "./ProductCard";
import { useSitePreferences } from "./useSitePreferences";
import {
  CATEGORIES,
  CURRENCY_ORDER_EN,
  CURRENCY_ORDER_ZH,
  PRODUCTS,
  SITE,
  SYMBOLS,
  TO_HANS,
  byHot,
  categoryName,
  convert,
  currencyLabel,
  diversify,
  dockTips,
  getSearchKey,
  heroWhatsAppLink,
  isCurrency,
  isLang,
  norm,
  peekHtml,
  t,
  type Currency,
  type Lang,
} from "./data";

type SortMode = "" | "hot" | "asc" | "desc";

export default function BaijianPage() {
  const { lang, currency, setLang, setCurrency } = useSitePreferences();
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortMode>("");
  const [dockHidden, setDockHidden] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);
  const [tipOut, setTipOut] = useState(false);
  const [copied, setCopied] = useState<"dock" | "mid" | "footer" | null>(
    null,
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedCategory = params.get("cat");
    if (
      requestedCategory &&
      CATEGORIES.some((item) => item.id === requestedCategory)
    ) {
      const timer = setTimeout(() => setCategory(requestedCategory), 0);
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang =
      lang === "en" ? "en" : lang === "hans" ? "zh-Hans" : "zh-Hant";
    document.title =
      lang === "en"
        ? `${t("龍泉劍舖", "en")} · ${t("手工鍛打 · 收藏級刀劍", "en")}`
        : "龍泉劍舖 · 手工鍛打刀劍 · 收藏級";
  }, [lang]);

  const tips = useMemo(() => dockTips(lang), [lang]);
  const peek = useMemo(() => peekHtml(lang), [lang]);

  useEffect(() => {
    if (dockHidden || tips.length <= 1) return;
    const intervalMs = Number(SITE.DOCK_TIP_MS) || 4200;
    let fade: ReturnType<typeof setTimeout> | undefined;
    const interval = setInterval(() => {
      if (document.hidden) return;
      setTipOut(true);
      fade = setTimeout(() => {
        setTipIndex((index) => (index + 1) % tips.length);
        setTipOut(false);
      }, 320);
    }, intervalMs);

    return () => {
      clearInterval(interval);
      if (fade) clearTimeout(fade);
    };
  }, [dockHidden, tips.length]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(
      () => setCopied(null),
      copied === "dock" ? 1600 : 1800,
    );
    return () => clearTimeout(timer);
  }, [copied]);

  const trimmedQuery = query.trim();
  const visible = useMemo(() => {
    let list = PRODUCTS.slice();
    if (category && category !== "all") {
      list = list.filter((product) => product.cat === category);
    }

    if (trimmedQuery) {
      const base = list;
      const tokens = norm(trimmedQuery)
        .split(/[\s,，、/]+/)
        .filter(Boolean);
      let hit = base.filter((product) => {
        const key = getSearchKey(product);
        return tokens.every((token) => key.includes(token));
      });

      if (!hit.length) {
        const chars = norm(trimmedQuery)
          .replace(/[\s,，、/]+/g, "")
          .split("");
        if (chars.length > 1) {
          hit = base.filter((product) => {
            const key = getSearchKey(product);
            return chars.every((char) => key.includes(char));
          });
        }
      }

      list = hit;
      if (!list.length) return [];
    }

    if (sort === "asc") {
      list.sort((a, b) => a.price_base - b.price_base);
    } else if (sort === "desc") {
      list.sort((a, b) => b.price_base - a.price_base);
    } else if (sort === "hot") {
      list.sort(byHot);
    } else {
      list.sort(byHot);
      if (!trimmedQuery) list = diversify(list, 2);
    }

    return list;
  }, [category, trimmedQuery, sort]);

  const emptyMessage = trimmedQuery
    ? lang === "en"
      ? `Nothing found for “${trimmedQuery}”. Try a shorter keyword (e.g. han sword, katana, pattern steel) or message us and ask.`
      : lang === "hans"
        ? convert(
            `找不到「${trimmedQuery}」，換個短一點的關鍵字試試（例如「漢劍」「唐刀」「花紋鋼」），或直接加我們問現貨。`,
            TO_HANS,
          )
        : `找不到「${trimmedQuery}」，換個短一點的關鍵字試試（例如「漢劍」「唐刀」「花紋鋼」），或直接加我們問現貨。`
    : t("暫無符合的商品", lang);

  const whatsappLink = heroWhatsAppLink();
  const activeTip = tips.length ? tips[tipIndex % tips.length] : "";
  const year = new Date().getFullYear();

  function handleLangChange(next: Lang) {
    setLang(next);
    setTipIndex(0);
    setTipOut(false);
  }

  function handleCurrencyChange(next: Currency) {
    setCurrency(next);
  }

  async function copyWechat(target: "dock" | "mid" | "footer") {
    const value = SITE.CONTACT.wechat;
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = value;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      } catch {}
    }
    setCopied(target);
  }

  return (
    <div className={`lq-site${lang === "en" ? " lang-en" : ""}`}>
      <div className="topbar">
        <div className="wrap">
          <span className="tl">
            {t("龍泉鍛造刀劍 · 全球皆可郵寄", lang)}
          </span>
          <div className="cur-switch">
            <select
              aria-label={t("幣種", lang)}
              value={currency}
              onChange={(event) => {
                if (isCurrency(event.target.value)) {
                  handleCurrencyChange(event.target.value);
                }
              }}
            >
              {(lang === "en" ? CURRENCY_ORDER_EN : CURRENCY_ORDER_ZH).map(
                (code) => (
                  <option key={code} value={code}>
                    {currencyLabel(code, lang)} {SYMBOLS[code]}
                  </option>
                ),
              )}
            </select>
            <span className="cur-note">
              {t("已按你的地區自動切換", lang)}
            </span>
          </div>
          <div className="lang-switch">
            <select
              aria-label={t("語言", lang)}
              value={lang}
              onChange={(event) => {
                if (isLang(event.target.value)) {
                  handleLangChange(event.target.value);
                }
              }}
            >
              <option value="hant">繁體中文</option>
              <option value="hans">简体中文</option>
              <option value="en">English</option>
            </select>
          </div>
        </div>
      </div>

      <header className="site">
        <div className="wrap">
          <a className="logo" href="/baojian/">
            <span className="brand-name">{t(SITE.BRAND, lang)}</span>
            <span className="brand-slogan">{t(SITE.SLOGAN, lang)}</span>
          </a>
          <nav className="nav">
            <a href="/baojian/">{t("全部商品", lang)}</a>
            <a href="/baojian/?cat=jian">{t("劍類", lang)}</a>
            <a href="/baojian/?cat=dao">{t("刀類", lang)}</a>
            <a href="/baojian/?cat=qiangji">{t("槍 · 戟", lang)}</a>
            <a href="/baojian/?cat=shoucang">{t("收藏級", lang)}</a>
          </nav>
        </div>
      </header>

      <section className="hero">
        <div className="wrap">
          <div>
            <h1>{t("手工鍛打 · 收藏級刀劍", lang)}</h1>
            <p>
              {t("龍泉古法工藝，花紋鋼摺疊鍛打，純銅裝具手工雕刻。", lang)}
              <br />
              {t("每把皆有現貨實拍，可先看細節再決定。", lang)}
            </p>
            <div className="badges">
              <span>{t("全球皆可郵寄", lang)}</span>
              <span>{t("7–10 工作天到貨", lang)}</span>
              <span>{t("7 天無條件退換", lang)}</span>
            </div>
          </div>
          <div className="hero-cta">
            <a className="cta wa" href={whatsappLink}>
              {t("WhatsApp 詢價", lang)}
            </a>
            <a className="cta line" href={SITE.CONTACT.line_link}>
              {t("加 LINE 看實拍", lang)}
            </a>
          </div>
        </div>
      </section>

      <section className="wrap">
        <div className="steps">
          <div className="step">
            <span className="num">1</span>
            <div>
              <b>{t("挑款式", lang)}</b>
              <br />
              {t("點進去看實拍與規格", lang)}
            </div>
          </div>
          <div className="step">
            <span className="num">2</span>
            <div>
              <b>{t("加我們", lang)}</b>
              <br />
              {t("LINE / WhatsApp / 微信", lang)}
            </div>
          </div>
          <div className="step">
            <span className="num">3</span>
            <div>
              <b>{t("報價出貨", lang)}</b>
              <br />
              {t("當地貨幣報價 · 7–10 天到貨", lang)}
            </div>
          </div>
        </div>
        <p className="steps-note">
          {t("本站只做商品目錄，", lang)}
          <b>{t("不提供線上結帳", lang)}</b>
          {t("。加我們確認庫存、拿到實拍影片後再下單，更安全。", lang)}
        </p>
      </section>

      <main className="wrap">
        <div className="toolbar">
          <select
            id="cat"
            aria-label={t("分類", lang)}
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            {CATEGORIES.map((item) => (
              <option key={item.id} value={item.id}>
                {categoryName(item.id, lang)}
              </option>
            ))}
          </select>
          <input
            id="q"
            type="search"
            value={query}
            placeholder={t(
              "搜尋刀劍名稱、材質…（簡體繁體都行，可空格分開）",
              lang,
            )}
            aria-label={t("搜尋", lang)}
            onChange={(event) => setQuery(event.target.value)}
          />
          <select
            id="sort"
            aria-label={t("排序", lang)}
            value={sort}
            onChange={(event) => {
              const value = event.target.value;
              if (
                value === "" ||
                value === "hot" ||
                value === "asc" ||
                value === "desc"
              ) {
                setSort(value);
              }
            }}
          >
            <option value="">{t("推薦排序", lang)}</option>
            <option value="hot">{t("人氣熱銷", lang)}</option>
            <option value="asc">{t("價格由低到高", lang)}</option>
            <option value="desc">{t("價格由高到低", lang)}</option>
          </select>
          <span className="cnt">
            {lang === "en" ? (
              <>
                <b>{visible.length}</b> items
              </>
            ) : (
              <>
                共 <b>{visible.length}</b> 件
              </>
            )}
          </span>
        </div>

        <div className="grid" id="grid">
          {visible.length ? (
            visible.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                lang={lang}
                currency={currency}
              />
            ))
          ) : (
            <div className="empty">{emptyMessage}</div>
          )}
        </div>

        <div className="d-sec cta-sec" style={{ marginBottom: 40 }}>
          <h2>{t("找不到想要的款式？", lang)}</h2>
          <p>
            {t(
              "告訴我們用途（收藏 / 送禮 / 練習）、預算與想要的形制，我們按你的需求幫你配，不合適的我們直說。",
              lang,
            )}
          </p>
          <div className="cta-row big-cta" style={{ justifyContent: "center" }}>
            <a className="cta wa" href={whatsappLink}>
              {t("WhatsApp 詢價", lang)}
            </a>
            <a className="cta line" href={SITE.CONTACT.line_link}>
              {t("LINE 詢價", lang)}
            </a>
            <a
              className="cta wx"
              href="#"
              onClick={(event) => {
                event.preventDefault();
                void copyWechat("mid");
              }}
            >
              {copied === "mid"
                ? `${t("已複製：", lang)}${SITE.CONTACT.wechat}`
                : t("微信", lang)}
            </a>
          </div>
        </div>
      </main>

      <footer className="site">
        <div className="wrap">
          <div className="cols">
            <div>
              <h4>{t("關於我們", lang)}</h4>
              <p className="ft-about">
                {t(
                  "我們只做手工鍛打的刀劍。鋼坯進窯燒到通紅，出爐上砧，一錘一錘把料打實打勻，反覆折疊數十次火，把雜質和氣孔逼出去。刀身的韌性和花紋全在這一關定下來，機器衝壓做不出這種效果。",
                  lang,
                )}
              </p>
              <p className="ft-about">
                {t(
                  "刃口走覆土燒刃，只淬刃不淬背，出來刃硬背韌；再回火去應力、手工研磨開鋒。裝具用純銅或黃銅，鞘選黑檀、魚皮，重心按手感配。",
                  lang,
                )}
                <br />
                {t("每件出貨前都拍實物照給你確認，看到滿意再發。", lang)}
              </p>
            </div>
            <div>
              <h4>{t("聯繫方式", lang)}</h4>
              <a href={SITE.CONTACT.wa_link}>
                {t("WhatsApp：", lang)}
                <span className="contact-val">{SITE.CONTACT.whatsapp}</span>
              </a>
              <a href={SITE.CONTACT.line_link}>
                {t("LINE：", lang)}
                <span className="contact-val">{SITE.CONTACT.line}</span>
              </a>
              <a
                href="#"
                onClick={(event) => {
                  event.preventDefault();
                  void copyWechat("footer");
                }}
              >
                {copied === "footer" ? (
                  `${t("已複製：", lang)}${SITE.CONTACT.wechat}`
                ) : (
                  <>
                    {t("微信：", lang)}
                    <span className="contact-val">{SITE.CONTACT.wechat}</span>
                  </>
                )}
              </a>
            </div>
            <div>
              <h4>{t("購買說明", lang)}</h4>
              <a href="#" onClick={(event) => event.preventDefault()}>
                {t("全球皆可郵寄", lang)}
              </a>
              <a href="#" onClick={(event) => event.preventDefault()}>
                {t("7–10 個工作天到貨", lang)}
              </a>
              <a href="#" onClick={(event) => event.preventDefault()}>
                {t("7 天無條件退換", lang)}
              </a>
            </div>
          </div>
          <div className="copy">
            © {year}{" "}
            {t(
              "龍泉劍舖 · 本站為商品目錄，交易請透過 WhatsApp / LINE / 微信 確認",
              lang,
            )}
          </div>
        </div>
      </footer>

      <div className={`dock${dockHidden ? " hide" : ""}`} id="dock">
        <div className="dock-in">
          <div className="dock-tip">
            <span className="dot" />
            <span className="tx-wrap">
              <span
                className={`tx${tipOut ? " out" : ""}`}
                dangerouslySetInnerHTML={{ __html: activeTip }}
              />
            </span>
            <button
              className="x"
              type="button"
              aria-label={lang === "en" ? "Hide" : "收起"}
              onClick={() => {
                setDockHidden(true);
                setTipOut(false);
              }}
            >
              ✕
            </button>
          </div>
          <div className="dock-btns">
            <a
              className="l"
              href={SITE.CONTACT.line_link}
              target="_blank"
              rel="noopener"
            >
              <span className="lb">LINE</span>
              <span className="vl">{SITE.CONTACT.line}</span>
            </a>
            <a
              className="w"
              href={SITE.CONTACT.wa_link}
              target="_blank"
              rel="noopener"
            >
              <span className="lb">WhatsApp</span>
              <span className="vl">{SITE.CONTACT.whatsapp}</span>
            </a>
            <a
              className="x"
              href="#"
              onClick={(event) => {
                event.preventDefault();
                void copyWechat("dock");
              }}
            >
              <span className="lb">
                {lang === "en" ? "WeChat" : t("微信", lang)}
              </span>
              <span className="vl">
                {copied === "dock"
                  ? t("已複製 ✓", lang)
                  : SITE.CONTACT.wechat}
              </span>
            </a>
          </div>
        </div>
      </div>
      <button
        className="peek"
        type="button"
        aria-label={
          lang === "en"
            ? "Show contact options"
            : lang === "hans"
              ? convert("展開聯絡方式", TO_HANS)
              : "展開聯絡方式"
        }
        onClick={() => setDockHidden(false)}
        dangerouslySetInnerHTML={{ __html: peek }}
      />
    </div>
  );
}
