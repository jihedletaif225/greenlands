const SkeletonCard = () => (
  <div className="animate-pulse space-y-2 rounded-lg p-2">
    <div className="bg-muted h-48 rounded-md"></div>
    <div className="space-y-2 p-2">
      <div className="bg-muted h-4 w-3/4 rounded"></div>
      <div className="bg-muted h-4 w-1/2 rounded"></div>
      <div className="bg-muted h-6 w-1/3 rounded mt-2"></div>
    </div>
  </div>
)

export default function SearchResultsSkeleton() {
  return (
    <div className='md:col-span-4 space-y-4'>
      <div>
        <div className='font-bold text-xl'>Results</div>
        <div>Check each product page for other buying options</div>
      </div>
      <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
        {[...Array(6)].map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    </div>
  )
}
