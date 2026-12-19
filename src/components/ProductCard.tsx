"use client";

import Image from "next/image";
import Link from "next/link";
import { Star, ShoppingCart } from "lucide-react";
import { Product, ProductVariant } from "@/types";
import { formatPrice } from "@/data/products";
import { useCart } from "@/context/CartContext";

interface ProductCardProps {
  product: Product;
  matchingVariant?: ProductVariant;
}

export default function ProductCard({ product, matchingVariant }: ProductCardProps) {
  const { addToCart } = useCart();
  const productHref = `/products/${encodeURIComponent(product.id)}${matchingVariant ? `?variant=${encodeURIComponent(matchingVariant.id)}` : ""}`;

  const discount = product.originalPrice
    ? Math.round(
        ((product.originalPrice - product.price) / product.originalPrice) * 100
      )
    : 0;

  const hasVariants = product.variants && product.variants.length > 0;

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-surface-200 bg-white/80 backdrop-blur-sm shadow-sm transition-all hover:border-brand-300 hover:shadow-lg hover:shadow-brand-500/10">
      <Link href={productHref} className="relative aspect-square overflow-hidden bg-surface-100">
        <Image
          src={
            matchingVariant?.image || (hasVariants
              ? (product.variants!.find((v) => v.isDefault && v.isActive)?.image ||
                  product.variants!.find((v) => v.isActive)?.image ||
                  product.image)
              : product.image)
          }
          alt={product.name}
          fill
          className="object-contain bg-surface-100 transition-transform duration-500 group-hover:scale-105"
        />
        {product.badge && (
          <span className="absolute left-3 top-3 rounded-full bg-brand-500 px-3 py-1 text-xs font-semibold text-white shadow-sm">
            {product.badge}
          </span>
        )}
        {discount > 0 && (
          <span className="absolute right-3 top-3 rounded-full bg-rose-500 px-2 py-1 text-xs font-bold text-white">
            -{discount}%
          </span>
        )}
        {!product.inStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/70 backdrop-blur-sm">
            <span className="rounded-full bg-surface-200 px-4 py-2 text-sm font-medium text-surface-600">
              Out of Stock
            </span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <Link href={productHref}>
          <h3 className="font-semibold text-surface-900 group-hover:text-brand-600 transition-colors line-clamp-1">
            {product.name}
          </h3>
        </Link>

        <div className="mt-1 flex items-center gap-1">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          <span className="text-sm text-surface-700">{product.rating}</span>
          <span className="text-xs text-surface-400">({product.reviews})</span>
        </div>

        {matchingVariant && <p className="mt-1 text-xs text-surface-600">{matchingVariant.name}</p>}
        {product.weight && !matchingVariant && (
          <p className="mt-1 text-xs text-surface-400">{product.weight}</p>
        )}

         <div className="mt-auto pt-3 flex items-center justify-between gap-2">
           <div className="min-w-0">
             {hasVariants && !matchingVariant ? (
               <>
                 <span className="text-base sm:text-lg font-bold text-brand-600">
                   From {formatPrice(product.price)}
                 </span>
                 {product.originalPrice && product.originalPrice > product.price && (
                   <span className="ml-1 sm:ml-2 text-xs sm:text-sm text-surface-400 line-through">
                     {formatPrice(product.originalPrice)}
                   </span>
                 )}
               </>
             ) : (
               <>
                 <span className="text-base sm:text-lg font-bold text-brand-600">
                   {formatPrice(product.price)}
                 </span>
                 {product.originalPrice && product.originalPrice > product.price && (
                   <span className="ml-1 sm:ml-2 text-xs sm:text-sm text-surface-400 line-through">
                     {formatPrice(product.originalPrice)}
                   </span>
                 )}
               </>
             )}
           </div>

           {hasVariants ? (
             <Link
               href={productHref}
               className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-brand-500 text-white hover:bg-brand-600 active:scale-95 transition-colors shadow-sm shadow-brand-500/25"
               aria-label={`Select options for ${product.name}`}
             >
               <ShoppingCart className="h-4 w-4" />
             </Link>
           ) : (
             <button
               onClick={() => addToCart(product)}
               disabled={!product.inStock}
               className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-brand-500 text-white hover:bg-brand-600 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 transition-colors shadow-sm shadow-brand-500/25"
               aria-label={`Add ${product.name} to cart`}
             >
               <ShoppingCart className="h-4 w-4" />
             </button>
           )}
         </div>
       </div>
    </div>
  );
}
