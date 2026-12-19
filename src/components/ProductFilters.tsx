"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { categories } from "@/data/products";
import { facetNames } from "@/lib/catalog-discovery";
import type { CatalogFacets, FacetName } from "@/lib/catalog-discovery";
import type { SubcategoryInfo } from "@/types";

const labels: Record<FacetName, string> = { brand: "Brand", flavour: "Flavour", size: "Pack size / weight" };
const selectClass = "min-h-11 w-full rounded-lg border border-surface-300 bg-white px-3 text-sm text-surface-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100";
const labelClass = "mb-1 block text-sm font-medium text-surface-700";
const notableCategories = ["whey-protein", "creatine", "mass-gainer"];

export default function ProductFilters({
  facets,
  subcategories,
}: {
  facets: CatalogFacets;
  subcategories: SubcategoryInfo[];
}) {
  const params = useSearchParams();
  const category = params.get("category") ?? "";
  const subcategory = params.get("subcategory") ?? "";
  const quick = notableCategories.flatMap((id) => {
    const found = subcategories.find((item) => item.id === id);
    return found ? [found] : [];
  });
  const scoped = subcategories.filter((item) => item.parent_category === category);
  const priceInputs = [["min", "Min price (₹)"], ["max", "Max price (₹)"]] as const;
  const filtersActive = ["brand", "flavour", "size", "min", "max", "stock", "sort"].some((key) => !!params.get(key));
  const clearVisible = [category, subcategory, params.get("q")].some(Boolean) || filtersActive;

  function categoryHref(next: string, sub = "") {
    const search = new URLSearchParams();
    const q = params.get("q");
    if (q) search.set("q", q);
    if (next) search.set("category", next);
    if (sub) search.set("subcategory", sub);
    return search.size ? `/products?${search}` : "/products";
  }

  return (
    <section aria-label="Product search and filters" className="mb-8 space-y-4">
      <nav aria-label="Product categories" className="flex flex-wrap gap-2">
        {[{ id: "", name: "All products" }, ...categories].map((item) => {
          const selected = item.id === category;
          return (
            <Link key={item.id} href={categoryHref(item.id)} aria-current={selected && !subcategory ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold ${selected ? "border-brand-500 bg-brand-50 text-brand-700" : "border-surface-200 bg-white text-surface-700 hover:border-brand-300"}`}>
              {item.name}
            </Link>
          );
        })}
      </nav>
      {(category ? scoped : quick).length > 0 && (
        <nav aria-label={category ? "Subcategories" : "Popular supplement categories"} className="flex flex-wrap gap-2">
          {(category ? scoped : quick).map((item) => (
            <Link key={item.id} href={categoryHref(item.parent_category, item.id)} aria-current={item.id === subcategory ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium ${item.id === subcategory ? "border-brand-500 bg-brand-50 text-brand-700" : "border-surface-200 bg-white text-surface-700 hover:border-brand-300"}`}>
              {item.name}
            </Link>
          ))}
        </nav>
      )}

      <form key={params.toString()} method="get" action="/products" className="space-y-3">
        {category && <input type="hidden" name="category" value={category} />}
        {subcategory && <input type="hidden" name="subcategory" value={subcategory} />}
        <div className="flex flex-wrap items-end gap-2">
          <div className="relative min-w-36 flex-1">
            <label htmlFor="catalog-search" className={labelClass}>Search products</label>
            <Search aria-hidden="true" className="pointer-events-none absolute bottom-3.5 left-3 h-4 w-4 text-surface-500" />
            <input id="catalog-search" name="q" type="search" defaultValue={params.get("q") ?? ""} maxLength={120} placeholder="Try whey or chocolate" className={`${selectClass} pl-9`} />
          </div>
          <button type="submit" className="min-h-11 rounded-lg bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700">
            Search
          </button>
        </div>

        <details open={filtersActive || undefined} className="rounded-xl border border-surface-200 bg-white">
          <summary className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-semibold text-surface-800">
            <SlidersHorizontal aria-hidden="true" className="h-4 w-4" /> Filters and sorting
          </summary>
          <div className="space-y-4 border-t border-surface-200 p-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {facetNames.map((facet) => {
                const current = params.get(facet);
                if (!facets[facet].length && !current) return null;
                return (
                  <div key={facet}>
                    <label htmlFor={`catalog-${facet}`} className={labelClass}>{labels[facet]}</label>
                    <select id={`catalog-${facet}`} name={facet} defaultValue={current ?? ""} className={selectClass}>
                      <option value="">Any</option>
                      {current && !facets[facet].some((choice) => choice.value === current) && <option value={current}>{current}</option>}
                      {facets[facet].map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
                    </select>
                  </div>
                );
              })}
              {priceInputs.map(([key, label]) => (
                <div key={key}>
                  <label htmlFor={`catalog-${key}`} className={labelClass}>{label}</label>
                  <input id={`catalog-${key}`} name={key} type="number" inputMode="decimal" min="0" step=".01" defaultValue={params.get(key) ?? ""} className={selectClass} />
                </div>
              ))}
              <div>
                <label htmlFor="catalog-stock" className={labelClass}>Availability</label>
                <select id="catalog-stock" name="stock" defaultValue={params.get("stock") ?? ""} className={selectClass}>
                  <option value="">Any</option><option value="in">In stock</option><option value="out">Out of stock</option>
                </select>
              </div>
              <div>
                <label htmlFor="catalog-sort" className={labelClass}>Sort by</label>
                <select id="catalog-sort" name="sort" defaultValue={params.get("sort") ?? ""} className={selectClass}>
                  <option value="">Default</option><option value="price-asc">Price: low to high</option>
                  <option value="price-desc">Price: high to low</option><option value="name">Name A–Z</option><option value="rating">Highest rated</option>
                </select>
              </div>
            </div>
            <button type="submit" className="min-h-11 rounded-lg bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700">Apply filters</button>
          </div>
        </details>
      </form>

      {clearVisible && (
        <Link href="/products" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand-700 underline">
          <X aria-hidden="true" className="h-4 w-4" /> Clear all
        </Link>
      )}
    </section>
  );
}
