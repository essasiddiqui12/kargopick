import assert from "node:assert/strict";
import test from "node:test";
import { catalogFacets, discoverCatalog, parsePriceBound } from "../src/lib/catalog-discovery.ts";

const variant = (id, price, stock, attributes, isActive = true) =>
  ({ id, productId: "whey", name: id, price, stock, attributes, isActive, isDefault: false, sortOrder: 0 });
const whey = {
  id: "whey", name: "Test whey", description: "Browse fixture", category: "gym-essentials", subcategory: "whey-protein",
  price: 300, rating: 0, reviews: 0, stock: 2, inStock: true, image: "/placeholder.png", images: [],
  variants: [
    variant("chocolate", 700, 2, { flavor: "Chocolate", "pack-size": "1 kg", brand: "Example" }),
    variant("vanilla", 500, 0, { flavour: "Vanilla", size: "2 kg", brand: "example" }),
    variant("retired", 300, 3, { flavour: "Coffee", size: "3 kg" }, false),
  ],
};
test("filters match a single active option, not different options on the same product", () => {
  assert.equal(discoverCatalog([whey], { flavour: "chocolate", size: "2 kg" }).length, 0);
  assert.equal(discoverCatalog([whey], { flavour: "chocolate", max: 600 }).length, 0);
  assert.equal(discoverCatalog([whey], { flavour: "coffee" }).length, 0);
  const [result] = discoverCatalog([whey], { flavour: "CHOCOLATE", size: "1 kg", stock: "in", brand: "EXAMPLE" });
  assert.equal(result.variant?.id, "chocolate");
  assert.equal(result.product.price, 700);
});
test("out of stock view shows the exact matching option and its price", () => {
  const [result] = discoverCatalog([whey], { stock: "out", max: 550 });
  assert.equal(result.variant?.id, "vanilla");
  assert.equal(result.product.inStock, false);
  assert.equal(result.product.price, 500);
});
test("facets preserve an entered label, merging casing and omitting inactive options", () => {
  const facets = catalogFacets([whey]);
  assert.deepEqual(facets.brand, [{ value: "example", label: "Example" }]);
  assert.deepEqual(facets.flavour.map((x) => x.label), ["Chocolate", "Vanilla"]);
  assert.deepEqual(facets.size.map((x) => x.label), ["1 kg", "2 kg"]);
});
test("price bounds reject nondecimal and malformed input", () => {
  assert.equal(parsePriceBound("1999.25"), 1999.25);
  for (const value of ["", "1e2", "-5", "20oops", "1.234", undefined]) assert.equal(parsePriceBound(value), undefined);
});
