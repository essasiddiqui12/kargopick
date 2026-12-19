import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Barcode, Box, Dumbbell, FlaskConical, Headphones, PackageCheck, Truck } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import BannerSlider from "@/components/BannerSlider";
import RecentlyViewed from "@/components/RecentlyViewed";
import { getProducts } from "@/lib/products";
import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function activeBanners() {
  try {
    const { data } = await createAdminClient().from("promotional_banners").select("id,cta_url,desktop_image,is_active,sort_order,start_date,end_date").eq("is_active", true).order("sort_order");
    const now = new Date().toISOString();
    return (data ?? []).filter(b => b.desktop_image && (!b.start_date || b.start_date <= now) && (!b.end_date || b.end_date >= now))
      .map(b => ({ id: b.id, cta_url: b.cta_url, image_url: b.desktop_image, is_active: b.is_active, sort_order: b.sort_order }));
  } catch { return []; }
}

const shelves = [
  { title:"Whey & protein", term:"whey", caption:"Compare flavour, pack size and price.", icon:Dumbbell, skin:"lime" },
  { title:"Creatine", term:"creatine", caption:"See products and options in the catalog.", icon:FlaskConical, skin:"sand" },
  { title:"Mass gainers", term:"gainer", caption:"Find packs and sizes in one place.", icon:Box, skin:"lilac" },
] as const;

export default async function HomePage() {
  const [catalog, banners] = await Promise.all([getProducts(), activeBanners()]);
  const featuredShelf = [...catalog].sort((a,b) => Number(b.inStock) - Number(a.inStock) || Number(Boolean(b.badge)) - Number(Boolean(a.badge))).slice(0, 8);

  return (
    <div className="kp-home">
      <section className="kp-wrap kp-hero" aria-labelledby="store-title">
        <div className="kp-hero-copy">
          <p className="kp-eyebrow kp-hero-kicker"><span /> KargoPick · Sports nutrition</p>
          <h1 id="store-title">Fuel your<br />next session<span>.</span></h1>
          <p>Shop whey, creatine and gym essentials. Compare the options and check delivery before you pay.</p>
          <div className="kp-hero-links">
            <Link className="kp-button kp-button-light" href="/products">Shop the catalog <ArrowRight size={17} aria-hidden /></Link>
            <Link className="kp-subtle-link" href="/track-order">Track an order <ArrowUpRight size={15} aria-hidden /></Link>
          </div>
        </div>
        <div className="kp-hero-visual">
          <div className="kp-spotlight kp-hero-directory">
            <div className="kp-directory-heading">
              <p className="kp-eyebrow"><span /> The training edit</p>
              <p>Find what you came for.</p>
            </div>
            <div className="kp-directory-links" aria-label="Quick shop">
              {shelves.map(({title,term,icon:Icon},index) => <Link href={`/products?q=${term}`} key={term}>
                <span className="kp-directory-index">0{index+1}</span><Icon size={22} strokeWidth={1.7} aria-hidden />
                <strong>{title}</strong><ArrowUpRight aria-hidden size={18} />
              </Link>)}
            </div>
          </div>
        </div>
      </section>

      <section className="kp-wrap kp-section" aria-labelledby="shop-shelves">
        <div className="kp-section-heading">
          <div><p className="kp-eyebrow">Find your essentials</p><h2 id="shop-shelves">Shop by category</h2></div>
          <Link className="kp-text-link" href="/products">View all <ArrowUpRight size={17} aria-hidden /></Link>
        </div>
        <div className="kp-shelves">
          {shelves.map(({title,term,caption,icon:Icon,skin}) => (
            <Link className={`kp-shelf kp-${skin}`} key={term} href={`/products?q=${term}`}>
              <Icon size={46} strokeWidth={1.4} aria-hidden />
              <span><strong>{title}</strong><small>{caption}</small></span>
              <ArrowDownRight size={19} aria-hidden />
            </Link>
          ))}
        </div>
      </section>

      {banners.length > 0 && <section className="kp-wrap kp-section" aria-label="Offers from KargoPick"><BannerSlider banners={banners} /></section>}

      {featuredShelf.length > 0 && (
        <section className="kp-wrap kp-section" aria-labelledby="featured">
          <div className="kp-section-heading">
            <div><p className="kp-eyebrow">On the shelf</p><h2 id="featured">Featured products</h2></div>
            <Link className="kp-text-link" href="/products">Browse all <ArrowUpRight size={17} aria-hidden /></Link>
          </div>
          <div className="kp-grid">{featuredShelf.map(product => <ProductCard key={product.id} product={product} />)}</div>
        </section>
      )}

      <section className="kp-wrap kp-section" aria-labelledby="before-order">
        <div className="kp-service">
          <div><p className="kp-eyebrow"><span /> Shop with confidence</p><h2 id="before-order">Know before you order.</h2></div>
          <Link href="/contact"><Barcode aria-hidden /><strong>Check the label</strong><small>Ask for details from the current batch.</small></Link>
          <Link href="/contact"><Truck aria-hidden /><strong>Confirm delivery</strong><small>Check charges and timing for your PIN code.</small></Link>
          <Link href="/track-order"><PackageCheck aria-hidden /><strong>Track your order</strong><small>Use your order number and checkout phone.</small></Link>
        </div>
      </section>
      <RecentlyViewed />
      <div className="kp-wrap kp-bottom-help">
        <span><Headphones size={17} aria-hidden /> Need help choosing a product?</span>
        <Link className="kp-text-link" href="/contact">Contact KargoPick <ArrowRight size={16} aria-hidden /></Link>
      </div>
    </div>
  );
}
