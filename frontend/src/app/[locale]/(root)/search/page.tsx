import Link from 'next/link'
import dynamic from 'next/dynamic'
// import { Suspense } from 'react'



// Lazy load heavy components
const Pagination = dynamic(() => import('@/components/shared/pagination'), {
  loading: () => <div>Loading pagination...</div>
})

const ProductCard = dynamic(() => import('@/components/shared/product/product-card'), {
  loading: () => <div className="animate-pulse bg-gray-200 h-64 rounded"></div>
})

const ProductSortSelector = dynamic(() => import('@/components/shared/product/product-sort-selector'), {
  loading: () => <div>Loading sort options...</div>
})

const PriceFilters = dynamic(() => import('@/components/shared/price-filters'), {
  loading: () => <div>Loading price filters...</div>
})

const CollapsibleOnMobile = dynamic(() => import('@/components/shared/collapsible-on-mobile'), {
  loading: () => <div>Loading filters...</div>
})

import { Button } from '@/components/ui/button'
import {
  getAllProducts,
} from '@/lib/actions/product.actions'
import { fetchCategories } from '@/lib/actions/product.actions'
import { Product } from '@/types'
import { getFilterUrl, toSlug } from '@/lib/utils'
import PriceDisplay from '@/components/shared/price-display'
import { getTranslations } from 'next-intl/server'



// Add caching for better performance
export const revalidate = 300; // Revalidate every 5 minutes
// const t = await getTranslations('Product');


// Mock tags for now - you can replace this with actual API call later
const mockTags = ['new-arrival', 'best-seller', 'featured', 'todays-deal']

export async function generateMetadata(props: {
  searchParams: Promise<{
    q: string
    category: string
    tag: string
    price: string
    rating: string
    sort: string
    page: string
  }>
}) {
  const searchParams = await props.searchParams
  const t = await getTranslations()
  

  // New translated sortOrders array
  const {
    q = 'all',
    category = 'all',
    tag = 'all',
    price = 'all',
    rating = 'all',
  } = searchParams

  if (
    (q !== 'all' && q !== '') ||
    category !== 'all' ||
    tag !== 'all' ||
    rating !== 'all' ||
    price !== 'all'
  ) {
    return {
       title: `${t('Search.Search')} ${q !== 'all' ? q : ''}
          ${category !== 'all' ? ` : ${t('Search.Category')} ${category}` : ''}
          ${tag !== 'all' ? ` : ${t('Search.Tag')} ${tag}` : ''}
          ${price !== 'all' ? ` : ${t('Search.Price')} ${price}` : ''}
          ${rating !== 'all' ? ` : ${t('Search.Rating')} ${rating}` : ''}`,
    }
  } else {
    return {
      title: t('Search.Search Products'),
    }
  }
}

export default async function SearchPage(props: {

  
  searchParams: Promise<{
    q: string
    category: string
    tag: string
    price: string
    rating: string
    sort: string
    page: string
  }>
}) {

  const t = await getTranslations()

  // New translated sortOrders array
  const sortOrders = [
    { value: 'price-low-to-high', name: t('Product.Price: Low to High') },
    { value: 'price-high-to-low', name: t('Product.Price: High to Low') },
    { value: 'newest-arrivals', name: t('Product.Newest arrivals') },
    { value: 'avg-customer-review', name: t('Product.Avg customer review') },
    { value: 'best-selling', name: t('Product.Best selling') },
  ]

  const searchParams = await props.searchParams

  const {
    q = 'all',
    category = 'all',
    tag = 'all',
    price = 'all',
    rating = 'all',
    sort = 'best-selling',
    page = '1',
  } = searchParams

  const params = { q, category, tag, price, rating, sort, page }

  const categories = await fetchCategories(); // returns array of { name, slug, ... }
  const tags = mockTags // Using mock tags for now
  const data = await getAllProducts({
    page: Number(page),
    query: q !== 'all' ? q : undefined,
    category: category !== 'all' ? category : undefined,
    tag: tag !== 'all' ? tag : undefined,
    min_price: price !== 'all' ? parseInt(price.split('-')[0]) : undefined,
    max_price: price !== 'all' ? parseInt(price.split('-')[1]) : undefined,
    sort: sort !== 'best-selling' ? sort : undefined,
  })
  
  // Handle the case where data might be null
  if (!data) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center text-red-600">
          Failed to load products. Please try again later.
        </div>
      </div>
    )
  }
  
  return (
    <div className="amazon-container amazon-p-md">
      <div className='my-2 bg-card md:border-b amazon-p-sm'>
        <div className='flex flex-col md:flex-row md:items-center md:justify-between gap-4'>
          <div className='flex-1 amazon-text-secondary amazon-results-text'>
            {data.count === 0
              ? t('Search.No')
              : `${((Number(page) - 1) * 20) + 1}-${Math.min(Number(page) * 20, data.count)} ${t('Search.of')} ${
                  data.count
                }`}{' '}
            {t('Search.results')}
            {(q !== 'all' && q !== '') ||
            (category !== 'all' && category !== '') ||
            (tag !== 'all' && tag !== '') ||
            rating !== 'all' ||
            price !== 'all'
              ? ` ${t('Search.for')} `
              : null}
            {q !== 'all' && q !== '' && '"' + q + '"'}
            {category !== 'all' &&
              category !== '' &&
              `   ${t('Search.Category')}: ` + category}
            {tag !== 'all' && tag !== '' && `   ${t('Search.Tag')}: ` + tag}
            {price !== 'all' && <PriceDisplay priceRange={price} />}
            {rating !== 'all' &&
              `    ${t('Search.Rating')}: ` + rating + ` & ${t('Search.up')}`}
            &nbsp;
            {(q !== 'all' && q !== '') ||
            (category !== 'all' && category !== '') ||
            (tag !== 'all' && tag !== '') ||
            rating !== 'all' ||
            price !== 'all' ? (
              <Button variant={'link'} asChild>
                <Link href='/search' className="amazon-link">{t('Search.Clear')}</Link>
              </Button>
            ) : null}
          </div>
          <div className='flex items-center justify-end amazon-sort-container'>
            <ProductSortSelector
              sortOrders={sortOrders}
              sort={sort}
              params={params}
            />
          </div>
        </div>
      </div>
      <div className='bg-card grid md:grid-cols-5 md:gap-4 amazon-grid'>
        <CollapsibleOnMobile title={t('Search.Filters')}>
          <div className='space-y-4 amazon-p-sm'>
            <div>
              <div className='font-bold amazon-text-primary amazon-p-xs'>{t('Search.Department')}</div>
              <ul className='space-y-1'>
                <li>
                  <Link
                    className={`amazon-filter-link ${
                      ('all' === category || '' === category) && 'active'
                    }`}
                    href={getFilterUrl({ category: 'all', params })}
                  >
                    {t('Search.All')}
                  </Link>
                </li>
                {categories.map((c) => (
                  <li key={c.slug}>
                    <Link
                      className={`amazon-filter-link ${c.slug === category && 'active'}`}
                      href={getFilterUrl({ category: c.slug, params })}
                    >
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <PriceFilters currentPrice={price} params={params} />
            <div>
              <div className='font-bold amazon-text-primary amazon-p-xs'>{t('Search.Tag')}</div>
              <ul className='space-y-1'>
                <li>
                  <Link
                    className={`amazon-filter-link ${
                      ('all' === tag || '' === tag) && 'active'
                    }`}
                    href={getFilterUrl({ tag: 'all', params })}
                  >
                    {t('Search.All')}
                  </Link>
                </li>
                {tags.map((t: string) => (
                  <li key={t}>
                    <Link
                      className={`amazon-filter-link ${toSlug(t) === tag && 'active'}`}
                      href={getFilterUrl({ tag: t, params })}
                    >
                      {t}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </CollapsibleOnMobile>

        <div className='md:col-span-4 space-y-4 amazon-p-sm'>
          <div className="amazon-p-sm">
            <div className='font-bold text-xl amazon-text-primary'>{t('Search.Results')}</div>
            <div className="amazon-text-secondary">
              {t('Search.Check each product page for other buying options')}
            </div>
          </div>

          <div className='amazon-grid amazon-grid-cols-1 amazon-grid-sm-2 amazon-grid-md-3 amazon-grid-lg-4 amazon-grid-xl-5'>
            {data.results.length === 0 && (
              <div className="amazon-text-primary">{t('Search.No product found')}</div>
            )}
            {data.results.map((product: Product) => (
              <ProductCard key={product.id} product={product} variant="search" />
            ))}
          </div>
          {Math.ceil(data.count / 20) > 1 && (
            <Pagination page={page} totalPages={Math.ceil(data.count / 20)} />
          )}
        </div>
      </div>
    </div>
  )
}