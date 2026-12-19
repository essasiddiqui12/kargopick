import { Suspense } from "react";
import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import ProductFilters from "@/components/ProductFilters";
import { categories } from "@/data/products";
import { getProducts } from "@/lib/products";
import { getAllSubcategories } from "@/lib/categories";
import { catalogFacets, discoverCatalog, parsePriceBound } from "@/lib/catalog-discovery";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const read = (key: string) => typeof params[key] === "string" ? params[key].trim().slice(0, 120) : undefined;
  const category = read("category");
  const subcategory = read("subcategory");
  const q = read("q");
  const min = parsePriceBound(read("min"));
  const max = parsePriceBound(read("max"));
  const [catalog, allSubcategories] = await Promise.all([getProducts(), getAllSubcategories()]);
  const subcategories = allSubcategories.filter((entry) => entry.is_active);
  const relatedCategory = categories.find((entry) => entry.id === category);
  const relatedSubcategory = subcategories.find((entry) => entry.id === subcategory);
  const inverted = min != null && max != null && min > max;
  const products = inverted ? [] : discoverCatalog(catalog, {
    category: category === "all" ? undefined : category,
    subcategory,
    q,
    min,
    max,
    stock: read("stock"),
    sort: read("sort"),
    brand: read("brand"),
    flavour: read("flavour"),
    size: read("size"),
  });
  const scoped = catalog.filter((product) =>
    (!category || category === "all" || product.category === category) &&
    (!subcategory || product.subcategory === subcategory)
  );

  return (
    <div className="kp-wrap py-6 sm:py-9">
      <div className="kp-catalog-head mb-5">
        <p className="kp-eyebrow mb-2">KargoPick catalog</p>
        <h1 className="break-words text-3xl font-bold text-surface-900">
          {q ? `Results for “${q}”` : relatedSubcategory?.name ?? relatedCategory?.name ?? "Shop all products"}
        </h1>
        <p className="mt-2 text-surface-600" role="status">
          {products.length} product{products.length !== 1 ? "s" : ""} found
        </p>
      </div>

      <Suspense fallback={<div className="h-20" />}>
        <ProductFilters facets={catalogFacets(scoped)} subcategories={subcategories} />
      </Suspense>

      {products.length === 0 ? (
        <div className="rounded-2xl border border-surface-200 bg-white px-5 py-12 text-center">
          <p className="text-surface-700">{inverted ? "Minimum price must not be higher than maximum price." : "No products match these filters."}</p>
          <Link href="/products" className="mt-3 inline-block font-semibold text-brand-700 underline">Browse all products</Link>
        </div>
      ) : (
        <div className="kp-grid">
          {products.map(({ product, variant }) => (
            <ProductCard key={product.id} product={product} matchingVariant={variant} />
          ))}
        </div>
      )}
    </div>
  );
}
