import {
  getAllProducts,
} from '@/lib/actions/product.actions'
import { Product } from '@/types'
import dynamic from 'next/dynamic'

const ProductCard = dynamic(() => import('@/components/shared/product/product-card'))
const Pagination = dynamic(() => import('@/components/shared/pagination'))

interface SearchResultsProps {
  q: string
  category: string
  tag: string
  price: string
  rating: string
  sort:string
  page: string
}

export default async function SearchResults({
  q,
  category,
  tag,
  price,
  rating,
  sort,
  page,
}: SearchResultsProps) {
  const data = await getAllProducts({
    page: Number(page),
    query: q !== 'all' ? q : undefined,
    category: category !== 'all' ? category : undefined,
    tag: tag !== 'all' ? tag : undefined,
    min_price: price !== 'all' ? parseInt(price.split('-')[0]) : undefined,
    max_price: price !== 'all' ? parseInt(price.split('-')[1]) : undefined,
    sort: sort !== 'best-selling' ? sort : undefined,
  })

  if (!data) {
    return (
      <div className="md:col-span-4 text-center text-red-600">
        Failed to load products. Please try again later.
      </div>
    )
  }

  return (
    <div className='md:col-span-4 space-y-4'>
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'>
        {data.results.length === 0 && <div>No product found</div>}
        {data.results.map((product: Product) => (
          <ProductCard key={product.id} product={product} variant="search" />
        ))}
      </div>

      {Math.ceil(data.count / 20) > 1 && (
        <Pagination page={page} totalPages={Math.ceil(data.count / 20)} />
      )}
    </div>
  )
}
