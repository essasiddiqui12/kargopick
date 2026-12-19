import type { Product, ProductVariant } from "@/types";

export const facetNames = ["brand", "flavour", "size"] as const;
export type FacetName = (typeof facetNames)[number];
export type CatalogFacets = Record<FacetName, { value: string; label: string }[]>;

const aliases: Record<FacetName, string[]> = {
  brand: ["brand", "manufacturer"],
  flavour: ["flavour", "flavor"],
  size: ["pack size", "pack weight", "size", "weight", "net weight"],
};

const normalize = (value: string) => value.trim().toLowerCase().replace(/\s+/g, " ");
const attrKey = (value: string) => normalize(value).replace(/[-_]+/g, " ");

type Offer = {
  variant?: ProductVariant;
  price: number;
  stock: number;
  facets: Record<FacetName, string>;
};

export type CatalogQuery = {
  category?: string;
  subcategory?: string;
  q?: string;
  brand?: string;
  flavour?: string;
  size?: string;
  min?: number;
  max?: number;
  stock?: string;
  sort?: string;
};

function offersFor(product: Product): Offer[] {
  if (product.variants?.length) {
    return product.variants.filter((variant) => variant.isActive).map((variant) => {
      const entries = Object.entries(variant.attributes).filter((entry) => typeof entry[1] === "string");
      const find = (facet: FacetName) => {
        for (const alias of aliases[facet]) {
          const value = entries.find(([key]) => attrKey(key) === alias)?.[1].trim();
          if (value) return value;
        }
        return facet === "size" ? product.weight ?? "" : "";
      };
      return {
        variant,
        price: variant.price,
        stock: variant.stock,
        facets: { brand: find("brand"), flavour: find("flavour"), size: find("size") },
      };
    });
  }
  return [{
    price: product.price,
    stock: product.stock,
    facets: { brand: "", flavour: "", size: product.weight ?? "" },
  }];
}

export function catalogFacets(products: Product[]): CatalogFacets {
  const maps = { brand: new Map<string, string>(), flavour: new Map<string, string>(), size: new Map<string, string>() };
  for (const product of products) {
    for (const offer of offersFor(product)) {
      for (const facet of facetNames) {
        const label = offer.facets[facet].trim();
        const key = normalize(label);
        if (key && !maps[facet].has(key)) maps[facet].set(key, label);
      }
    }
  }
  return Object.fromEntries(facetNames.map((facet) => [
    facet,
    Array.from(maps[facet], ([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label, "en-IN", { numeric: true })),
  ])) as CatalogFacets;
}

export function discoverCatalog(products: Product[], filters: CatalogQuery) {
  const query = normalize(filters.q ?? "");
  const results = products.flatMap((product) => {
    if (filters.category && filters.category !== product.category) return [];
    if (filters.subcategory && filters.subcategory !== product.subcategory) return [];

    const productMatches = !query || [product.name, product.description, product.badge, product.weight]
      .some((value) => value && normalize(value).includes(query));

    const candidates = offersFor(product).filter((offer) => {
      if (filters.min != null && offer.price < filters.min) return false;
      if (filters.max != null && offer.price > filters.max) return false;
      if (filters.stock === "in" && offer.stock <= 0) return false;
      if (filters.stock === "out" && offer.stock > 0) return false;
      if (!facetNames.every((facet) => !filters[facet] || normalize(offer.facets[facet]) === normalize(filters[facet]))) return false;
      return productMatches || [offer.variant?.name, ...Object.values(offer.facets)]
        .some((value) => value && normalize(value).includes(query));
    });
    candidates.sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0) || a.price - b.price);
    if (!candidates.length) return [];
    const best = candidates[0];
    const displayProduct = {
      ...product,
      price: best.price,
      originalPrice: best.variant ? best.variant.originalPrice : product.originalPrice,
      stock: best.stock,
      inStock: best.stock > 0,
      weight: best.facets.size || product.weight,
    };
    return [{ product: displayProduct, variant: best.variant }];
  });

  switch (filters.sort) {
    case "price-asc": results.sort((a, b) => a.product.price - b.product.price); break;
    case "price-desc": results.sort((a, b) => b.product.price - a.product.price); break;
    case "name": results.sort((a, b) => a.product.name.localeCompare(b.product.name)); break;
    case "rating": results.sort((a, b) => b.product.rating - a.product.rating); break;
  }
  return results;
}

export function parsePriceBound(value: string | undefined) {
  if (!value || !/^\d+(?:\.\d{1,2})?$/.test(value)) return undefined;
  const price = Number(value);
  return Number.isFinite(price) && price >= 0 ? price : undefined;
}
