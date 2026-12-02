import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductDetailPage from "@/components/sites/luoyangyouyijia/ProductDetailPage";
import {
  PRODUCTS,
  productName,
} from "@/components/sites/luoyangyouyijia/data";
import "@/components/sites/luoyangyouyijia/site.css";

type ProductPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { id } = await params;
  const product = PRODUCTS.find((item) => item.id === id);
  if (!product) return { title: "商品詳情 - 龍泉劍舖" };
  return {
    title: `${productName(product, "hant")} - 龍泉劍舖`,
    description: product.desc,
    icons: {
      icon: "/sites/luoyangyouyijia/favicon.ico",
      apple: "/sites/luoyangyouyijia/apple-touch-icon.png",
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params;
  const product = PRODUCTS.find((item) => item.id === id);
  if (!product) notFound();
  return <ProductDetailPage product={product} />;
}
