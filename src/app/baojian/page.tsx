import type { Metadata } from "next";
import BaijianPage from "@/components/sites/luoyangyouyijia/BaijianPage";
import "@/components/sites/luoyangyouyijia/site.css";

export const metadata: Metadata = {
  title: "龍泉劍舖 · 手工鍛打刀劍 · 收藏級",
  description:
    "龍泉手工鍛打刀劍，花紋鋼劍身、純銅裝具，收藏陳列與武術練習皆宜。全球皆可郵寄，7 天無條件退換。",
  icons: {
    icon: "/sites/luoyangyouyijia/favicon.ico",
    apple: "/sites/luoyangyouyijia/apple-touch-icon.png",
  },
};

export default function BaojianPage() {
  return <BaijianPage />;
}
