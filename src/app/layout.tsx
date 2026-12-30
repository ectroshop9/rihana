import type { Metadata } from "next";
import { Cairo, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import { UIProvider } from "@/context/UIContext";
import { getPixelSettings } from "@/lib/pixel-settings";
import { PixelTracker } from "@/components/pixels/PixelTracker";
import { Suspense } from "react";

const cairo = Cairo({ subsets: ["arabic", "latin"], weight: ["400", "600", "700", "800"], variable: "--font-cairo" });
const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["700"], style: ["italic", "normal"], variable: "--font-cormorant" });

export const metadata: Metadata = {
  metadataBase: new URL("https://www.rihana-beauty.store"),
  title: "ريحانة للصحة والجمال | Rihana Santé & Beauté",
  description: "متجر ريحانة للصحة والجمال - منتجات أصلية، توصيل سريع، الدفع عند الاستلام",
  manifest: "/manifest.json",
  alternates: { canonical: "/" },
  verification: { google: "kkuF7c-NCAJC0BeL_Md_Qy8GQbtGQPnJtHhHlsu6qq4" },
  openGraph: {
    title: "ريحانة للصحة والجمال | Rihana Santé & Beauté",
    description: "متجر ريحانة للصحة والجمال - منتجات أصلية، توصيل سريع، الدفع عند الاستلام",
    url: "https://www.rihana-beauty.store/",
    siteName: "ريحانة للصحة والجمال",
    locale: "ar_DZ",
    type: "website",
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const pixelSettings = await getPixelSettings();

  return (
    <html lang="ar" dir="rtl">
      <body className={`${cairo.variable} ${cormorant.variable} font-sans`}>
        <Suspense fallback={null}>
          <PixelTracker settings={pixelSettings} />
        </Suspense>
        <CartProvider>
          <UIProvider>
            {children}
          </UIProvider>
        </CartProvider>
      </body>
    </html>
  );
}
