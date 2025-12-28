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
    <div>
      <div className='my-2 bg-card md:border-b  flex-between flex-col md:flex-row '>
        <div className='flex items-center'>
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
              <Link href='/search'>{t('Search.Clear')}</Link>
            </Button>
          ) : null}
        </div>
        <div>
          <ProductSortSelector
            sortOrders={sortOrders}
            sort={sort}
            params={params}
          />
        </div>
      </div>
      <div className='bg-card grid md:grid-cols-5 md:gap-4'>
        <CollapsibleOnMobile title={t('Search.Filters')}>
          <div className='space-y-4'>
            <div>
              <div className='font-bold'>{t('Search.Department')}</div>
              <ul>
                <li>
                  <Link
                    className={`${
                      ('all' === category || '' === category) && 'text-primary'
                    }`}
                    href={getFilterUrl({ category: 'all', params })}
                  >
                    {t('Search.All')}
                  </Link>
                </li>
                {categories.map((c) => (
                  <li key={c.slug}>
                    <Link
                      className={`${c.slug === category && 'text-primary'}`}
                      href={getFilterUrl({ category: c.slug, params })}
                    >
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <PriceFilters currentPrice={price} params={params} />
            {/* <div>
              <div className='font-bold'>{t('Search.Customer Review')}</div>
              <ul>
                <li>
                  <Link
                    href={getFilterUrl({ rating: 'all', params })}
                    className={`${'all' === rating && 'text-primary'}`}
                  >
                     {t('Search.All')}
                  </Link>
                </li>

                <li>
                  <Link
                    href={getFilterUrl({ rating: '4', params })}
                    className={`${'4' === rating && 'text-primary'}`}
                  >
                    <div className='flex'>
                      <Rating size={4} rating={4} /> & Up
                    </div>
                  </Link>
                </li>
              </ul>
            </div> */}
            <div>
              <div className='font-bold'>{t('Search.Tag')}</div>
              <ul>
                <li>
                  <Link
                    className={`${
                      ('all' === tag || '' === tag) && 'text-primary'
                    }`}
                    href={getFilterUrl({ tag: 'all', params })}
                  >
                    {t('Search.All')}
                  </Link>
                </li>
                {tags.map((t: string) => (
                  <li key={t}>
                    <Link
                      className={`${toSlug(t) === tag && 'text-primary'}`}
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

        <div className='md:col-span-4 space-y-4'>
          <div>
            <div className='font-bold text-xl'>{t('Search.Results')}</div>
            <div>
              {t('Search.Check each product page for other buying options')}
            </div>
          </div>

          <div className='grid grid-cols-1 gap-4 md:grid-cols-2  lg:grid-cols-3  '>
            {data.results.length === 0 && (
              <div>{t('Search.No product found')}</div>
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