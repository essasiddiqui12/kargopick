"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { ChevronRight, Star, MessageCircle } from "lucide-react";
import { Product } from "@/types";
import { categories, formatPrice } from "@/data/products";
import AddToCartButton from "@/components/AddToCartButton";
import WhatsAppShareButton from "@/components/WhatsAppShareButton";
import ProductDescription from "@/components/ProductDescription";

function stockPill(stock: number) {
  if (stock <= 0) {
    return (
      <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
        Out of Stock
      </span>
    );
  }
  return (
    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
      In Stock
    </span>
  );
}

export default function ProductDetailInfo({
  product,
  onVariantImageChange,
  initialVariantId,
}: {
  product: Product;
  onVariantImageChange?: (url?: string) => void;
  initialVariantId?: string;
}) {
  const category = categories.find((c) => c.id === product.category);
  const variants = product.variants?.filter((variant) => variant.isActive) ?? [];
  const hasVariants = Boolean(product.variants?.length);
  const initialVariant = variants.find((variant) => variant.id === initialVariantId)
    ?? variants.find((variant) => variant.isDefault && variant.stock > 0)
    ?? variants.find((variant) => variant.stock > 0)
    ?? variants.find((variant) => variant.isDefault)
    ?? variants[0];
  const [choice, setChoice] = useState("");
  const selectedVariant = variants.find((variant) => variant.id === choice) ?? initialVariant;

  const displayPrice = selectedVariant?.price ?? product.price;
  const displayOriginalPrice = selectedVariant ? selectedVariant.originalPrice : product.originalPrice;
  const displayStock = selectedVariant?.stock ?? (hasVariants ? 0 : product.stock);

  useEffect(() => {
    onVariantImageChange?.(selectedVariant?.image);
  }, [selectedVariant?.image, onVariantImageChange]);

  const hasDiscount = displayOriginalPrice != null && displayOriginalPrice > displayPrice;
  const discount = hasDiscount
    ? Math.round(
        ((displayOriginalPrice! - displayPrice) / displayOriginalPrice!) * 100
      )
    : 0;

  return (
    <div className="static lg:sticky lg:top-24 lg:self-start">
      <div className="rounded-2xl border border-surface-200 bg-white p-4 shadow-sm sm:p-6 lg:p-8">
        <div className="flex flex-wrap items-center gap-2">
          {category && (
            <Link
              href={`/products?category=${product.category}`}
              className="rounded-full bg-surface-100 px-3 py-1 text-xs font-medium text-surface-600 hover:bg-brand-50 hover:text-brand-700 transition-colors"
            >
              {category.icon} {category.name}
            </Link>
          )}
          {product.badge && (
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
              {product.badge}
            </span>
          )}
          {stockPill(displayStock)}
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-surface-900 sm:text-3xl break-words">
          {product.name}
        </h1>

        <div className="mt-3 flex items-center gap-2">
          <div className="flex items-center gap-0.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={`h-4 w-4 ${
                  i < Math.floor(product.rating)
                    ? "fill-amber-400 text-amber-400"
                    : "text-surface-200"
                }`}
              />
            ))}
          </div>
          <span className="text-sm text-surface-500">
            {product.rating} · {product.reviews} reviews
          </span>
        </div>

        {variants.length > 0 && (
          <div className="mt-6">
            <label htmlFor="product-option" className="mb-2 block text-sm font-semibold text-surface-700">Choose flavour or pack</label>
            <select id="product-option" value={selectedVariant?.id ?? ""} onChange={(event) => setChoice(event.target.value)}
              className="min-h-12 w-full rounded-xl border border-surface-300 bg-white px-3 py-2 text-sm text-surface-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100">
              {variants.map((variant) => (
                <option key={variant.id} value={variant.id}>
                  {variant.name} · {formatPrice(variant.price)}{variant.stock <= 0 ? " · Out of stock" : ""}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="mt-6 border-t border-surface-100 pt-6">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-3xl font-bold text-brand-600" id="product-price">
              {formatPrice(displayPrice)}
            </span>
            {hasDiscount && (
              <>
                <span className="text-lg text-surface-400 line-through">
                  {formatPrice(displayOriginalPrice!)}
                </span>
                <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-sm font-semibold text-rose-600">
                  {discount}% OFF
                </span>
              </>
            )}
          </div>
          {selectedVariant && <p className="mt-1.5 text-sm text-surface-600">Price for the selected option.</p>}
        </div>

        <div className="mt-4 sm:mt-6">
          <ProductDescription text={product.description} />
        </div>

        <section aria-labelledby="product-facts" className="mt-6 rounded-xl border border-surface-200 bg-surface-50 p-4">
          <h2 id="product-facts" className="font-semibold text-surface-900">Product details</h2>
          {(selectedVariant || product.weight || product.origin) && (
            <dl className="mt-3 grid gap-3 sm:grid-cols-2">
              {selectedVariant && <div><dt className="text-xs font-semibold text-surface-600">Selected option</dt><dd className="text-sm text-surface-900">{selectedVariant.name}</dd></div>}
              {Object.entries(selectedVariant?.attributes ?? {}).filter(([, value]) => typeof value === "string" && value.trim()).map(([key, value]) => (
                <div key={key}><dt className="text-xs font-semibold capitalize text-surface-600">{key.replace(/[-_]+/g, " ")}</dt><dd className="text-sm text-surface-900">{value}</dd></div>
              ))}
              {!selectedVariant && product.weight && <div><dt className="text-xs font-semibold text-surface-600">Pack size</dt><dd className="text-sm text-surface-900">{product.weight}</dd></div>}
              {product.origin && <div><dt className="text-xs font-semibold text-surface-600">Origin</dt><dd className="text-sm text-surface-900">{product.origin}</dd></div>}
            </dl>
          )}
          <p className="mt-3 text-sm leading-relaxed text-surface-700">
            Need the ingredient list, allergen details, nutrition label or batch expiry for this pack? Ask for the current label before ordering.
          </p>
          <Link href="/contact" className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand-700 underline">
            <MessageCircle aria-hidden="true" className="h-4 w-4" /> Ask a product question
          </Link>
        </section>

        <div className="mt-6 sm:mt-8 space-y-3 border-t border-surface-100 pt-4 sm:pt-6">
          {(!hasVariants || selectedVariant) && <AddToCartButton
            product={product}
            fullWidth
            variantId={selectedVariant?.id}
            variantName={selectedVariant?.name}
          />}
          <WhatsAppShareButton product={product} fullWidth />
        </div>
      </div>
    </div>
  );
}

export function ProductBreadcrumbs({
  productName,
  categoryId,
}: {
  productName: string;
  categoryId: string;
}) {
  const category = categories.find((c) => c.id === categoryId);

  return (
    <nav
      aria-label="Breadcrumb"
      className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-surface-500 min-w-0"
    >
      <Link href="/" className="hover:text-brand-600 transition-colors">
        Home
      </Link>
      <ChevronRight className="h-4 w-4" />
      <Link href="/products" className="hover:text-brand-600 transition-colors">
        Products
      </Link>
      {category && (
        <>
          <ChevronRight className="h-4 w-4" />
          <Link
            href={`/products?category=${category.id}`}
            className="hover:text-brand-600 transition-colors"
          >
            {category.name}
          </Link>
        </>
      )}
      <ChevronRight className="h-4 w-4" />
      <span className="text-surface-800 font-medium truncate">{productName}</span>
    </nav>
  );
}
