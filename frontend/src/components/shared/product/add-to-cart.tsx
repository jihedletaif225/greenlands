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
import { Check, Loader2, ShoppingCart } from 'lucide-react'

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
  const [isAdding, setIsAdding] = useState(false)
  const [isAdded, setIsAdded] = useState(false)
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
    setIsAdding(true)
    try {
      await addItem(buildPayload(), qty)
      setIsAdding(false)
      setIsAdded(true)
      toast.success(`${product.title} has been added to your cart.`)

      // Reset "Added" state after 2 seconds
      setTimeout(() => setIsAdded(false), 2000)
    } catch (error: unknown) {
      setIsAdding(false)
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

  const AddToCartContent = () => {
    if (isAdded) {
      return (
        <>
          <Check className="mr-2 h-4 w-4" />
          {t('Product.Added')}
        </>
      )
    }
    if (isAdding) {
      return (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          {t('Product.Adding')}
        </>
      )
    }
    return stock === 0 ? t('Product.Out of Stock') : t('Product.Add to Cart')
  }

  return minimal ? (

    <Button
      className={`rounded-full w-auto ${isAdded ? 'bg-green-600 hover:bg-green-700' : ''}`}
      onClick={() => handleAddToCart(1)}
      disabled={stock === 0 || isAdding}
    >
      <AddToCartContent />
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
        className={`rounded-full w-full ${isAdded ? 'bg-green-600 hover:bg-green-700' : ''}`}
        type='button'
        disabled={stock === 0 || isAdding}
        onClick={() => handleAddToCart(quantity)}
      >
        <AddToCartContent />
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