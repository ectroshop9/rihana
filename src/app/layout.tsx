import type { Metadata } from "next";
import { Cairo, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import { UIProvider } from "@/context/UIContext";

const cairo = Cairo({ 
  subsets: ["arabic", "latin"],
  weight: ["400", "600", "700", "800"],
  variable: "--font-cairo"
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["700"],
  style: ["italic", "normal"],
  variable: "--font-cormorant"
});

export const metadata: Metadata = {
  title: "ريحانة للصحة والجمال | Rihana Santé & Beauté",
  description: "متجر ريحانة للصحة والجمال - منتجات أصلية، توصيل سريع، الدفع عند الاستلام",
  manifest: "/manifest.json", // <--- هذا هو السطر الجديد الذي يربط الـ PWA
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className={`${cairo.variable} ${cormorant.variable} font-sans`}>
        <CartProvider>
          <UIProvider>
            {children}
          </UIProvider>
        </CartProvider>
      </body>
    </html>
  );
}
