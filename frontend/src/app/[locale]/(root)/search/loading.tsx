import ProductCardSkeleton from "@/components/shared/product/product-card-skeleton";

export default function Loading() {
  return (
    <div className="md:col-span-4 space-y-4">
      {/* Breadcrumb Skeleton */}
      <div className="h-4 w-48 bg-gray-200 animate-pulse rounded md:hidden" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {[...Array(10)].map((_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}