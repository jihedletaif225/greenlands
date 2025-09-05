
// This UI will be shown instantly on navigation
export default function Loading() {
  return (
    <div>
      {/* Skeleton for the results header */}
      <div className="my-2 h-8 w-1/3 animate-pulse rounded bg-gray-200"></div>
      <div className="grid md:grid-cols-5 md:gap-4">
        {/* Skeleton for filters */}
        <div className="hidden h-96 w-full animate-pulse rounded bg-gray-200 md:block"></div>
        {/* Skeleton for product grid */}
        <div className="md:col-span-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-96 w-full animate-pulse rounded-lg bg-gray-200" />
          ))}
        </div>
      </div>
    </div>
  );
}