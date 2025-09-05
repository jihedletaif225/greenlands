'use client'

import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import useCartStore from '@/hooks/use-cart-store'
import { AddToCartPayload, Product } from '@/types'
import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'

export default function AddToCart({
  product,
  variants,
  minimal = false,
}: {
  product: Product
  minimal?: boolean
  variants?: { size?: string; color?: string }
}) {
  const { addItem } = useCartStore()
  const router = useRouter()
  const [quantity, setQuantity] = useState(1)
  const stock = product.stock ?? 0

  const buildPayload = (): AddToCartPayload => ({
    product_id: product.id,
    name: product.title,
    slug: product.slug,
    price: product.current_price,
    image: product.images?.[0]?.image_url ?? '/placeholder.png',
    stock: product.stock,
    category: product.category?.name ?? '',
    size: variants?.size,
    color: variants?.color,
    sku: product.sku ?? undefined,
  })

  const handleAddToCart = async (qty: number) => {
    try {
      await addItem(buildPayload(), qty)
      toast.success(`${product.title} has been added to your cart.`)
    } catch (error: unknown) {
      if (error instanceof Error) {
        toast.error(error.message || 'Failed to add item to cart.')
      } else {
        toast.error('Failed to add item to cart.')
      }
    }
  }

  const handleBuyNow = async (qty: number) => {
    try {
      await addItem(buildPayload(), qty)
      router.push('/cart')
    } catch (error: unknown) {
      if (error instanceof Error) {
        toast.error(error.message || 'Failed to add item to cart.')
      } else {
        toast.error('Failed to add item to cart.')
      }
    }
  }
 const t = useTranslations()
  return minimal ? (
    
    <Button
      className='rounded-full w-auto'
      onClick={() => handleAddToCart(1)}
      
      disabled={stock === 0}
    >
      {stock === 0 ? t('Product.Out of Stock') : t('Product.Add to Cart')}
    </Button>
  ) : (
    <div className='w-full space-y-2'>
      <Select
        value={quantity.toString()}
        onValueChange={(i) => setQuantity(Number(i))}
        disabled={stock === 0}
      >
        <SelectTrigger className=''>
          <SelectValue> {t('Product.Quantity')}: {quantity}</SelectValue>
        </SelectTrigger>
        <SelectContent position='popper'>
          {Array.from({ length: product.stock }, (_, i) => (
            <SelectItem key={i + 1} value={`${i + 1}`}>
              {i + 1}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Button
        className='rounded-full w-full'
        type='button'
        disabled={stock === 0}
        onClick={() => handleAddToCart(quantity)}
      >
        {stock === 0 ? t('Product.Out of Stock') : t('Product.Add to Cart')}
      </Button>
      <Button
        variant='secondary'
        disabled={stock === 0}
        onClick={() => handleBuyNow(quantity)}
        className='w-full rounded-full '
      >
        {t('Product.Buy Now')}
      </Button>
    </div>
  )
}