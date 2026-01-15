
// Change C: Force dynamic rendering for pages with searchParams
export const dynamic = 'force-dynamic';

// Change A: Revalidate cache every hour
export const revalidate = 3600; // revalidate at most every hour

import { notFound } from 'next/navigation'
import AddToCart from '@/components/shared/product/add-to-cart'
import { Card, CardContent } from '@/components/ui/card'
import {
  getProductBySlug,
  getRelatedProductsByCategory,
  getAllProductSlugs, // <-- Add this import
} from '@/lib/actions/product.actions'

import SelectVariant from '@/components/shared/product/select-variant'
import ProductPrice from '@/components/shared/product/product-price'
import ProductGallery from '@/components/shared/product/product-gallery'
import AddToBrowsingHistory from '@/components/shared/product/add-to-browsing-history'
import { Separator } from '@/components/ui/separator'
import BrowsingHistoryList from '@/components/shared/browsing-history-list'
import ProductSlider from '@/components/shared/product/product-slider'
import Rating from '@/components/shared/product/rating' // Import Rating
import { ProductImage } from '@/types';
import { getTranslations } from 'next-intl/server'


export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const t = await getTranslations()
  const { slug } = await params


  const product = await getProductBySlug(slug)
  if (!product) {
    return { title: t('Product.Product not found') }
  }
  return { title: product.title }
}

// Add SSG: generateStaticParams
export async function generateStaticParams() {
  const slugs = await getAllProductSlugs(); // Should return array of { slug: string }
  return slugs.map((p: { slug: string }) => ({ slug: p.slug }));
}

// Change B: Allow dynamic rendering for slugs not pre-generated
export const dynamicParams = true;

import ProductBreadcrumbs from "@/components/shared/product/product-breadcrumbs";
import { getCategoryBySlug } from "@/lib/actions/product.actions";

// ... existing imports

import ErrorBoundary from '@/components/shared/error-boundary'

export default async function ProductDetails({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ color?: string; size?: string }>
}) {

  const { color = '', size = '' } = await searchParams
  const { slug } = await params

  const product = await getProductBySlug(slug)

  if (!product) {
    notFound()
  }

  // Fetch full category details (including breadcrumbs) if available
  let breadcrumbs: any[] = [];
  if (product.category && typeof product.category !== 'number') {
    const categoryData = await getCategoryBySlug(product.category.slug);
    if (categoryData && categoryData.breadcrumbs) {
      breadcrumbs = categoryData.breadcrumbs;
    }
  }

  const relatedProducts = product.category && typeof product.category !== 'number' && product.category !== null
    ? await getRelatedProductsByCategory({
      categorySlug: product.category.slug,
      productId: String(product.id),
    })
    : null;

  // ✅ BEST PRACTICE: Only show if we have meaningful related products (2+ products)
  const hasRelatedProducts = relatedProducts &&
    Array.isArray(relatedProducts) &&
    relatedProducts.length >= 2;
  const t = await getTranslations()

  return (
    <div>
      <ProductBreadcrumbs breadcrumbs={breadcrumbs} />
      <AddToBrowsingHistory
        id={String(product.id)}
        category={typeof product.category === 'object' && product.category !== null ? product.category.name : 'Uncategorized'}
      />
      <section>
        <div className='grid grid-cols-1 md:grid-cols-5'>
          <div className='col-span-2'>
            <ErrorBoundary sectionName="Product Gallery">
              <ProductGallery images={Array.isArray(product.images) && typeof product.images[0] !== 'string' ? product.images as ProductImage[] : []} />
            </ErrorBoundary>
          </div>

          <div className='flex w-full flex-col gap-2 md:p-5 col-span-2'>
            <ErrorBoundary sectionName="Product Info">
              <div className='flex flex-col gap-3'>
                {/* Only show brand/category if they exist */}
                {(typeof product.brand === 'object' && product.brand !== null) || (typeof product.category === 'object' && product.category !== null) ? (
                  <p className='p-medium-16 rounded-full bg-grey-500/10 text-grey-500'>
                    {typeof product.brand === 'object' && product.brand !== null ? product.brand.name : ''}{' '}
                    {typeof product.category === 'object' && product.category !== null ? `/ ${product.category.name}` : ''}
                  </p>
                ) : null}

                <h1 className='font-bold text-lg lg:text-xl'>{product.title}</h1>
                <div className="flex items-center gap-2">
                  <Rating rating={4.5} count={12} colorClass="text-amazon-star fill-amazon-star" />
                  <a href="#reviews" className="text-sm text-amazon-link hover:underline hover:text-amazon-orange">
                    12 ratings
                  </a>
                </div>

                <Separator className='bg-gray-300 h-px' />
                <div className='flex flex-col gap-3 sm:flex-row sm:items-center'>
                  <div className='flex gap-3'>
                    <ProductPrice
                      price={product.current_price}
                      listPrice={product.sale_price ? product.price : undefined}
                      isDeal={Array.isArray(product.tags) && product.tags.includes('todays-deal')}
                      forListing={false}
                    />
                  </div>
                </div>
              </div>
              <div>
                {(product.sizes?.length || product.colors?.length) ? (
                  <SelectVariant
                    product={product}
                    size={size}
                    color={color}
                  />
                ) : null}
              </div>
              <Separator className='my-2 bg-gray-300 h-px' />
              {/* Only show description if it exists */}
              {product.description && (
                <div className='flex flex-col gap-2'>
                  <p className='p-bold-20 text-grey-600'>
                    {t('Product.Description')}
                  </p>
                  <p className='p-medium-16 lg:p-regular-18'>
                    {product.description}
                  </p>
                </div>
              )}
            </ErrorBoundary>
          </div>
          <div>
            <ErrorBoundary sectionName="Buy Box">
              <Card>
                <CardContent className='p-4 flex flex-col gap-4'>
                  <ProductPrice
                    price={product.current_price}
                    listPrice={product.sale_price ? product.price : undefined}
                  />

                  {/* Only show stock warning if stock is low */}
                  {typeof product.stock === 'number' && product.stock > 0 && product.stock <= 3 && (
                    <div className='text-destructive font-bold'>
                      {t('Product.Only X left in stock - order soon', {
                        count: product.stock,
                      })}
                    </div>
                  )}

                  {/* Only show stock status if stock is defined */}
                  {typeof product.stock === 'number' && (
                    product.stock > 0 ? (
                      <div className='amazon-product-stock-in text-xl'>
                        {t('Product.In Stock')}
                      </div>
                    ) : (
                      <div className='amazon-product-stock-out text-xl'>
                        {t('Product.Out of Stock')}
                      </div>
                    )
                  )}

                  {/* Only show add to cart if stock is available */}
                  {typeof product.stock === 'number' && product.stock !== 0 && (
                    <div className='flex justify-center items-center'>
                      <AddToCart
                        product={product}
                        variants={{
                          size: size || product.sizes?.[0],
                          color: color || product.colors?.[0],
                        }}
                      />

                    </div>
                  )}
                </CardContent>
              </Card>
            </ErrorBoundary>
          </div>
        </div>
      </section>

      {/* Only show reviews section if reviews are implemented */}
      {/* <section className='mt-10'>
        <h2 className='h2-bold mb-2' id='reviews'>
           {t('Product.Customer Reviews')}
        </h2>
        {product && product.id ? (
          <ReviewList product={product} />
        ) : (
          <div className='text-center py-8 text-gray-500'>
            Product data not available for reviews
          </div>
        )}
      </section> */}

      {/* ✅ BEST PRACTICE: Only show related products if we have meaningful recommendations (2+ products) */}
      {hasRelatedProducts && (
        <section className='mt-10'>
          <ProductSlider
            products={relatedProducts}
            title={t('Product.Best Sellers in', {
              name: typeof product.category === 'object' && product.category !== null ? product.category.name : 'Related Items',
            })}
          />
        </section>
      )}

      {/* Only show browsing history if there are items */}
      <section>
        <BrowsingHistoryList className='mt-10' />
      </section>
    </div>
  )
}