"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, Menu, Search, ShoppingBag, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import SiteLogo from "@/components/SiteLogo";

const navigation = [
  { href:"/products", label:"Shop" },
  { href:"/track-order", label:"Track order" },
  { href:"/contact", label:"Help" },
];
const menu = [
  ...navigation,
  { href:"/products?q=whey", label:"Whey & protein" },
  { href:"/products?q=creatine", label:"Creatine" },
  { href:"/products?q=gainer", label:"Mass gainers" },
  { href:"/about", label:"About KargoPick" },
];

function StoreSearch({ mobile = false }: { mobile?: boolean }) {
  return (
    <form action="/products" method="get" role="search" className={`kp-search ${mobile ? "kp-search-mobile" : "kp-search-desktop"}`}>
      <input type="search" name="q" maxLength={120} aria-label="Search products" placeholder="Search whey, creatine, brands…" />
      <button type="submit" aria-label="Search catalog"><Search size={18} aria-hidden /></button>
    </form>
  );
}

export default function Header({ logoUrl }: { logoUrl?: string | null }) {
  const path = usePathname();
  const { totalItems, setIsCartOpen } = useCart();
  const [open, setOpen] = useState(false);
  return (
    <header className="kp-header" onKeyDown={e => { if (e.key === "Escape") setOpen(false); }}>
      <div className="kp-top-note"><span /> Sports nutrition & gym essentials <span /></div>
      <div className="kp-wrap kp-header-main">
        <Link href="/" onClick={() => setOpen(false)} aria-label="KargoPick home"><SiteLogo logoUrl={logoUrl} size="sm" /></Link>
        <nav aria-label="Main navigation" className="kp-header-nav">
          {navigation.map(({href,label}) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>)}
        </nav>
        <StoreSearch />
        <div className="kp-header-actions">
          <button className="kp-icon-button" type="button" onClick={() => {setOpen(false);setIsCartOpen(true);}} aria-label={`Open cart${totalItems ? `, ${totalItems} items` : ""}`}>
            <ShoppingBag size={20} aria-hidden /><span className="kp-bag-label">Bag</span>{totalItems > 0 && <span className="kp-bag-count">{totalItems}</span>}
          </button>
          <button className="kp-icon-button kp-mobile-toggle" type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="kp-mobile-menu" onClick={() => setOpen(!open)}>
            {open ? <X size={21} aria-hidden /> : <Menu size={21} aria-hidden />}
          </button>
        </div>
      </div>
      <div className="kp-wrap kp-mobile-search-row"><StoreSearch mobile /></div>
      {open && <nav className="kp-wrap kp-mobile-menu" id="kp-mobile-menu" aria-label="Mobile navigation">
        {menu.map(({href,label}) => <Link key={href} href={href} onClick={() => setOpen(false)}>{label}<ArrowUpRight size={16} aria-hidden /></Link>)}
      </nav>}
    </header>
  );
}
