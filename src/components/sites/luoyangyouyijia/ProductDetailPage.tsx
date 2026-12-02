"use client";

import { useEffect, useState, type SyntheticEvent } from "react";
import { useSitePreferences } from "./useSitePreferences";
import {
  CURRENCY_ORDER_EN,
  CURRENCY_ORDER_ZH,
  SITE,
  SYMBOLS,
  currencyLabel,
  formatNumber,
  isCurrency,
  isLang,
  priceFor,
  productDesc,
  productName,
  productSpecs,
  productTag,
  productWhatsAppLink,
  t,
  thumbPath,
  type Currency,
  type Lang,
  type Product,
} from "./data";

function handleImageError(event: SyntheticEvent<HTMLImageElement>) {
  event.currentTarget.onerror = null;
  event.currentTarget.src = "/sites/luoyangyouyijia/placeholder.svg";
}

export default function ProductDetailPage({ product }: { product: Product }) {
  const { lang, currency, setLang, setCurrency } = useSitePreferences();
  const [copied, setCopied] = useState(false);

  const name = productName(product, lang);
  const tag = productTag(product, lang);
  const desc = productDesc(product, lang);
  const specs = productSpecs(product, lang);
  const amount = priceFor(product.price_base, currency);
  const year = new Date().getFullYear();

  useEffect(() => {
    document.documentElement.lang =
      lang === "en" ? "en" : lang === "hans" ? "zh-Hans" : "zh-Hant";
    document.title = `${name} - ${t(SITE.BRAND, lang)}`;
  }, [lang, name]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  function handleLangChange(next: Lang) {
    setLang(next);
  }

  function handleCurrencyChange(next: Currency) {
    setCurrency(next);
  }

  async function copyWechat() {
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
    setCopied(true);
  }

  const contactButtons = (
    <div className="cta-row big-cta">
      <a
        className="cta wa"
        href={productWhatsAppLink(product, lang)}
        target="_blank"
        rel="noopener"
      >
        {t("WhatsApp 詢價", lang)}
      </a>
      <a
        className="cta line"
        href={SITE.CONTACT.line_link}
        target="_blank"
        rel="noopener"
      >
        {t("LINE：", lang)}
        {SITE.CONTACT.line}
      </a>
      <a
        className="cta wx"
        href="#"
        onClick={(event) => {
          event.preventDefault();
          void copyWechat();
        }}
      >
        {copied
          ? `${t("已複製：", lang)}${SITE.CONTACT.wechat}`
          : `${t("微信：", lang)}${SITE.CONTACT.wechat}`}
      </a>
    </div>
  );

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
            <a href="/baojian/">← {t("返回全部商品", lang)}</a>
          </nav>
        </div>
      </header>

      <main className="wrap">
        <div className="d-top">
          <div className="d-gal">
            <div className="g-main">
              <div className="g-track">
                <div className="g-item">
                  <img
                    src={thumbPath(product.image)}
                    alt={name}
                    onError={handleImageError}
                  />
                </div>
              </div>
            </div>
          </div>
          <div className="d-info">
            <h1>{name}</h1>
            {lang === "en" ? (
              <div className="d-orig">
                <span>
                  {tag ? `${tag} · ` : ""}Item {product.id}
                </span>
                <span className="d-orig-zh">{product.name}</span>
              </div>
            ) : null}
            <div className="price big">
              <span className="p-cur">{SYMBOLS[currency]}</span>
              <span className="p-num">{formatNumber(amount)}</span>
            </div>
            <p className="d-desc">{desc}</p>
            {contactButtons}
            <ul className="policy">
              {SITE.POLICY.map((item, index) => (
                <li key={index}>{t(item, lang)}</li>
              ))}
            </ul>
            <div className="d-note">
              {t(
                "價格已按你所在地區自動換算成當地貨幣，為暫定參考價。下單前請先加我們確認庫存與最終報價。",
                lang,
              )}
            </div>
          </div>
        </div>

        {specs.length ? (
          <div className="d-sec">
            <h2>{t("商品規格", lang)}</h2>
            <table className="spec">
              <tbody>
                {specs.map(([key, value], index) => (
                  <tr key={index}>
                    <th>{key}</th>
                    <td>{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        <div className="d-sec shot-sec">
          <h2>{t("這款的實拍細節", lang)}</h2>
          <p>
            {t(
              "刃口有沒有砂眼、裝具是純銅還是合金、鞘口的魚皮紋理、握把纏得緊不緊——這些照片我們都存著，一張張發給你看，看清楚了再決定。",
              lang,
            )}
          </p>
          <p className="shot-tip">
            {t(
              "也可以指定角度現拍：想讓刀刃對著光轉一圈、想看護手背面、想比對兩款的厚薄，跟我們說就行。出貨前拍給你看，不滿意直接不出。",
              lang,
            )}
          </p>
        </div>

        <div className="d-sec cta-sec">
          <h2>{t("想問價格 / 看實拍影片？", lang)}</h2>
          <p>
            {t(
              "直接加我們最快，告訴我型號就能報當地貨幣價、安排出貨。",
              lang,
            )}
          </p>
          {contactButtons}
        </div>
      </main>

      <footer className="site">
        <div className="wrap">
          <div className="copy">
            © {year}{" "}
            {t(
              "龍泉劍舖 · 本站為商品目錄，交易請透過 WhatsApp / LINE / 微信 確認",
              lang,
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
