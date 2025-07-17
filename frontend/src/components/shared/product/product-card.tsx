
import Image from 'next/image'
import Link from 'next/link'
import React from 'react'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { Product, ProductImage as ProductImageType } from '@/types'
import ProductPrice from './product-price'
import ImageHover from './image-hover'
import AddToCart from './add-to-cart'

// import Rating from './rating'
// import { formatNumber } from '@/lib/utils'

const ProductCard = ({
  product,
  hideBorder = false,
  hideDetails = false,
  hideAddToCart = false,
}: {
  product: Product
  hideDetails?: boolean
  hideBorder?: boolean
  hideAddToCart?: boolean
}) => {
  const getImageUrl = (image: ProductImageType | string): string => {
    if (typeof image === 'string') {
      return image
    }
    return image.image_url
  }

  const ProductImage = () => (
    <Link href={`/products/${product.slug}`}>
      <div className="relative h-52">
        {product.images && product.images.length > 1 ? (
          <ImageHover
            src={getImageUrl(product.images[0])}
            hoverSrc={getImageUrl(product.images[1])}
            alt={product.title  || 'Product image'}
          />
        ) : (
          <div className="relative h-52">
            <Image
              src={
                product.images?.[0]
                  ? getImageUrl(product.images[0])
                  : '/placeholder.jpg'
              }
              alt={product.title || 'Product image'}
              fill
              sizes="80vw"
              className="object-contain"
              placeholder="blur"
              blurDataURL="/placeholder.jpg"
            />
          </div>
        )}
      </div>
    </Link>
  )

  const ProductDetails = () => (
    <div className="flex-1 space-y-2">
      <p className="font-bold text-sm text-muted-foreground">
        {/* Vendor name can be an object or just an ID. Handle it safely. */}
        {/* {typeof product.vendor === 'object' && product.vendor !== null
          ? product.vendor.username
          : BRAND_CONFIG.NAME} */}
      </p>
      <Link
        href={`/products/${product.slug}`}
        className="overflow-hidden text-ellipsis"
        style={{
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
        }}
      >
        {product.title }
      </Link>
      <div className="flex gap-2 justify-center items-center">
        {/* Static rating and review count as requested */}
        {/* <Rating rating={4.5} /> */}
        {/* <span className="text-sm text-muted-foreground">({formatNumber(123)})</span> */}
      </div>
      <ProductPrice
        isDeal={product.tags?.includes('todays-deal')}
        price={product.current_price}
        listPrice={product.sale_price ? product.price : undefined}
        forListing
      />
    </div>
  )

  const AddButton = () => (
    <div className="w-full text-center">
      <AddToCart
        minimal
        product={product} // Pass the full product object
      />
    </div>
  )

  return hideBorder ? (
    <div className="flex flex-col">
      <ProductImage />
      {!hideDetails && (
        <>
          <div className="p-3 flex-1 text-center">
            <ProductDetails />
          </div>
          {!hideAddToCart && (
            <div className="p-3 pt-0"><AddButton /></div>
          )}
        </>
      )}
    </div>
  ) : (
    <Card className="flex flex-col">
      <CardHeader className="p-3">
        <ProductImage />
      </CardHeader>
      {!hideDetails && (
        <>
          <CardContent className="p-3 flex-1 text-center">
            <ProductDetails />
          </CardContent>
          <CardFooter className="p-3">
            {!hideAddToCart && (
              <AddButton />
            )}
          </CardFooter>
        </>
      )}
    </Card>
  )
}

export default ProductCard