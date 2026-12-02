import { memo, type SyntheticEvent } from "react";
import {
  SYMBOLS,
  formatNumber,
  hotBadge,
  priceFor,
  productMeta,
  productName,
  productTag,
  t,
  thumbPath,
  type Currency,
  type Lang,
  type Product,
} from "./data";

type ProductCardProps = {
  product: Product;
  lang: Lang;
  currency: Currency;
};

function handleImageError(event: SyntheticEvent<HTMLImageElement>) {
  event.currentTarget.onerror = null;
  event.currentTarget.src = "/sites/luoyangyouyijia/placeholder.svg";
}

function ProductCard({ product, lang, currency }: ProductCardProps) {
  const name = productName(product, lang);
  const tag = productTag(product, lang);
  const meta = productMeta(product, lang);
  const badge = hotBadge(product, lang);
  const amount = priceFor(product.price_base, currency);

  return (
    <a className="card" href={`/baojian/product/${product.id}/`}>
      <div className="thumb">
        {tag ? <span className="tag">{tag}</span> : null}
        <img
          src={thumbPath(product.image)}
          alt={name}
          loading="lazy"
          onError={handleImageError}
        />
      </div>
      <div className="info">
        <div className="nm">{name}</div>
        {meta ? <div className="meta">{meta}</div> : null}
        <div className="prow">
          <div className="price">
            <span className="p-cur">{SYMBOLS[currency]}</span>
            <span className="p-num">{formatNumber(amount)}</span>
          </div>
          {badge ? (
            <span className={`hot-badge ${badge.className}`}>{badge.label}</span>
          ) : null}
        </div>
        <span className="more">{t("查看詳情 >", lang)}</span>
      </div>
    </a>
  );
}

export default memo(ProductCard);
