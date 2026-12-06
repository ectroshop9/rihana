import Header from "@/components/layout/Header";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import HeroSection from "@/components/home/HeroSection";
import CategoryGrid from "@/components/home/CategoryGrid";
import TrustBar from "@/components/home/TrustBar";
import ProductSection from "@/components/home/ProductSection";
import BrandBanner from "@/components/home/BrandBanner";
import CartDrawer from "@/components/ui/CartDrawer";
import WishlistDrawer from "@/components/ui/WishlistDrawer";
import AppModal from "@/components/ui/AppModal";
import Toast from "@/components/ui/Toast";
import BackToTop from "@/components/ui/BackToTop";
import ChatWidget from "@/components/ui/ChatWidget";

export default function Home() {
  return (
    <>
      <Header />
      <Navbar />
      <main>
        <HeroSection />
        <CategoryGrid />
        <TrustBar />
        <ProductSection />
        <BrandBanner />
      </main>
      <Footer />
      <CartDrawer />
      <WishlistDrawer />
      <AppModal />
      <Toast />
      <BackToTop />
      <ChatWidget />
    </>
  );
}
