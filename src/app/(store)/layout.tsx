import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import WhatsAppButton from "@/components/WhatsAppButton";
import { getSiteSettings } from "@/lib/site-settings";

export const dynamic = "force-dynamic";

export default async function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { logoUrl } = await getSiteSettings().catch(() => ({ logoUrl: null }));

  return (
    <div className="kp-store min-h-screen flex flex-col">
      <a href="#store-main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-3">Skip to products</a>
      <Header logoUrl={logoUrl} />
      <main id="store-main" className="flex-1">{children}</main>
      <Footer logoUrl={logoUrl} />
      <CartDrawer />
      <WhatsAppButton />
    </div>
  );
}
