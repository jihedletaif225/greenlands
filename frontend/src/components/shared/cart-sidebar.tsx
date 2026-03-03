'use client' // Keep this if it's a client component

import { cn } from '@/lib/utils'
import Link from 'next/link'
import React from 'react'
import { Button, buttonVariants } from '../ui/button'
import { Separator } from '../ui/separator'
import { ScrollArea } from '../ui/scroll-area'
import Image from 'next/image'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select'
import { TrashIcon } from 'lucide-react'
import useCartStore from '@/hooks/use-cart-store'
import ProductPrice from './product/product-price'
import { getDirection } from '@/i18n-config'
import { useLocale, useTranslations } from 'next-intl'
// import useSettingStore from '@/hooks/use-setting-store' // This is already commented out, good!
import { BRAND, SHIPPING } from '@/lib/constants'

export default function CartSidebar() {
  const {
    items,
    updateItem,
    removeItem,
  } = useCartStore()

  const itemsPrice = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const freeShippingMinPrice = SHIPPING.FREE_SHIPPING_MIN_PRICE

  // Decide on a default direction for now (e.g., assuming LTR for most cases)
  // If you need RTL for testing, you can hardcode 'rtl'
  // Set to true if you want to temporarily see RTL styling, otherwise false
  const t = useTranslations()
  const locale = useLocale()
  return (
    <div className='w-32 overflow-y-auto bg-white border-l border-amazon-border-light'>
      <div
        className={cn(
          'w-32 fixed h-full bg-white',
          getDirection(locale) === 'rtl' ? 'left-0 border-r' : 'right-0 border-l'
        )}
      >
        <div className='p-amazon-sm h-full flex flex-col gap-amazon-sm justify-center items-center'>
          <div className='text-center space-y-2'>
            <div className='text-amazon-xs text-amazon-text-primary'> {t('Cart.Subtotal')} </div>
            <div className='text-amazon-base font-amazon-weight-bold'>
              <ProductPrice price={itemsPrice} plain />
            </div>
            {itemsPrice >= freeShippingMinPrice && (
              <div className='text-center text-[10px] text-amazon-green font-medium leading-tight'>
                {t('Cart.Your order qualifies for FREE Shipping')}
              </div>
            )}

            <Link
              className={cn(
                buttonVariants({ variant: 'outline' }),
                'rounded-full hover:no-underline w-full bg-brand-primary hover:bg-brand-secondary border-brand-primary text-brand-primary-foreground text-amazon-sm px-amazon-sm py-amazon-xs h-auto font-medium'
              )}
              href='/cart'
            >
              {t('Cart.Go to Cart')}
            </Link>
            <Separator className='mt-3' />
          </div>

          <ScrollArea className='flex-1  w-full'>
            {items.map((item) => (
              <div key={item.id}>
                <div className='my-3'>
                  <Link href={`/products/${item.product.slug}`}>
                    <div className='relative h-24'>
                      <Image
                        src={item.image || '/placeholder.png'}
                        alt={item.name}
                        fill
                        sizes='20vw'
                        className='object-contain'
                      />
                    </div>
                  </Link>
                  <div className='text-sm text-center font-bold'>
                    <ProductPrice price={item.price} plain />
                  </div>
                  <div className='flex gap-amazon-sm mt-amazon-sm'>
                    <Select
                      value={item.quantity.toString()}
                      onValueChange={(value) => {
                        updateItem({
                          productId: item.product.id,
                          name: item.name,
                          slug: item.product.slug,
                          price: item.price,
                          image: item.image || '',
                          stock: item.product.stock,
                          category: item.product.category?.name || '',
                          size: item.size,
                          color: item.color,
                          sku: item.sku ?? undefined,
                        }, Number(value))
                      }}
                    >
                      <SelectTrigger className='text-amazon-xs w-12 h-8 bg-amazon-bg-light border-amazon-border-light'>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: Math.min(item.product.stock || 1, 10) }).map(
                          (_, i) => (
                            <SelectItem value={(i + 1).toString()} key={i + 1}>
                              {i + 1}
                            </SelectItem>
                          )
                        )}
                      </SelectContent>
                    </Select>
                    <Button
                      variant='outline'
                      size='sm'
                      className='h-8 w-8 p-0 border-amazon-border-light hover:bg-red-50 hover:text-amazon-red hover:border-amazon-red transition-colors'
                      onClick={() => {
                        removeItem({
                          productId: item.product.id,
                          name: item.name,
                          slug: item.product.slug,
                          price: item.price,
                          image: item.image || '',
                          stock: item.product.stock,
                          category: item.product.category?.name || '',
                          size: item.size,
                          color: item.color,
                          sku: item.sku ?? undefined,
                        })
                      }}
                    >
                      <TrashIcon className='w-3.5 h-3.5' />
                    </Button>
                  </div>
                </div>
                <Separator className='bg-amazon-border-light' />
              </div>
            ))}
          </ScrollArea>
        </div>
      </div>
    </div>
  )
}