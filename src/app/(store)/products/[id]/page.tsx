import { notFound } from "next/navigation";
import ProductDetailClient from "./ProductDetailClient";
import { getProductById, getRelatedProducts } from "@/lib/products";

export default async function ProductDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ variant?: string | string[] }>;
}) {
  const [{ id }, { variant }] = await Promise.all([params, searchParams]);
  const product = await getProductById(id);
  if (!product) notFound();

  const related = await getRelatedProducts(product.id, product.category);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10 w-full overflow-x-hidden">
      <ProductDetailClient product={product} related={related} initialVariantId={typeof variant === "string" ? variant : undefined} />
    </div>
  );
}
