"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Package, Plus, Star } from "lucide-react";
import { Product, ProductVariant } from "@/types";
import { formatPrice } from "@/data/products";
import { useCart } from "@/context/CartContext";

export default function ProductCard({ product, matchingVariant }: { product: Product; matchingVariant?: ProductVariant }) {
  const { addToCart, setIsCartOpen } = useCart();
  const options = product.variants?.filter(v => v.isActive) ?? [];
  const available = options.filter(v => v.stock > 0);
  const varied = options.length > 0;
  const inStock = matchingVariant ? matchingVariant.stock > 0 : varied ? available.length > 0 : product.inStock && product.stock > 0;
  const representative = matchingVariant || available.find(v => v.isDefault) || available[0] || options[0];
  const href = `/products/${encodeURIComponent(product.id)}${matchingVariant ? `?variant=${encodeURIComponent(matchingVariant.id)}` : ""}`;
  const candidates = available.length ? available : options;
  const price = matchingVariant?.price ?? (varied ? Math.min(...candidates.map(v => v.price)) : product.price);
  const original = matchingVariant ? matchingVariant.originalPrice : varied ? undefined : product.originalPrice;
  const image = representative?.image || product.image;
  const discounted = !!original && original > price;

  return (
    <article className="kp-product-card group">
      <Link href={href} className="kp-card-image" aria-label={`View ${product.name}`}>
        {image ? <Image unoptimized src={image} alt={product.name} fill sizes="(max-width: 620px) 45vw, (max-width: 860px) 31vw, 22vw" className="object-contain" /> : <Package size={45} strokeWidth={1.4} aria-hidden />}
        {!inStock && <span className="kp-card-badge">Out of stock</span>}
        {inStock && discounted && <span className="kp-card-badge kp-card-sale">Save {formatPrice(original - price)}</span>}
      </Link>
      <div className="kp-card-copy">
        <Link href={href}><h3>{product.name}</h3></Link>
        <span className="kp-card-detail">{matchingVariant?.name || product.weight || (product.reviews > 0 ? <><Star size={14} aria-hidden /> {product.rating} ({product.reviews})</> : "\u00a0")}</span>
        <div className="kp-card-price">
          {varied && !matchingVariant && <small>From </small>}{formatPrice(price)}
          {discounted && <del>{formatPrice(original)}</del>}
        </div>
        {varied ? (
          <Link className="kp-card-action" href={href} aria-label={`Choose options for ${product.name}`}>Choose options <ArrowUpRight size={16} aria-hidden /></Link>
        ) : (
          <button type="button" className="kp-card-action" disabled={!inStock} onClick={() => { addToCart(product); setIsCartOpen(true); }} aria-label={`Add ${product.name} to cart`}>
            {inStock ? "Add to bag" : "Out of stock"}{inStock && <Plus size={16} aria-hidden />}
          </button>
        )}
      </div>
    </article>
  );
}
