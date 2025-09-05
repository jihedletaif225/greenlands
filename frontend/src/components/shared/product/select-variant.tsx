// 'use client'
import { Button } from '@/components/ui/button'
import { Product } from '@/types'
import Link from 'next/link'
// import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server' 


export default async function SelectVariant({
  product,
  size,
  color,
}: {
  product: Product
  color?: string
  size?: string
}) {
  const selectedColor = color || product.colors?.[0] || ''
  const selectedSize = size || product.sizes?.[0] || ''
  const t = await getTranslations('Product')
  return (
    <>
      {product.colors && product.colors.length > 0 && (
        <div className='space-x-2 space-y-2'>
          <div>{t('Color')}:</div>
          {product.colors.map((x: string) => {
            const params: Record<string, string> = { color: x }
            if (selectedSize) params.size = selectedSize
            return (
              <Button
                asChild
                variant='outline'
                className={
                  selectedColor === x ? 'border-2 border-primary' : 'border-2'
                }
                key={x}
              >
                <Link
                  replace
                  scroll={false}
                  href={`?${new URLSearchParams(params)}`}
                  key={x}
                >
                  <div
                    style={{ backgroundColor: x || '#eee', minWidth: 24, minHeight: 24 }}
                    className='h-6 w-6 rounded-full border border-muted-foreground flex items-center justify-center'
                  >
                    {!x && <span className='text-xs text-muted-foreground'>N/A</span>}
                  </div>
                  {x}
                </Link>
              </Button>
            )
          })}
        </div>
      )}
      {product.sizes && product.sizes.length > 0 && (
        <div className='mt-2 space-x-2 space-y-2'>
          <div>{t('Size')}:</div>
          {product.sizes.map((x: string) => {
            const params: Record<string, string> = { size: x }
            if (selectedColor) params.color = selectedColor
            return (
              <Button
                asChild
                variant='outline'
                className={
                  selectedSize === x ? 'border-2  border-primary' : 'border-2  '
                }
                key={x}
              >
                <Link
                  replace
                  scroll={false}
                  href={`?${new URLSearchParams(params)}`}
                >
                  {x}
                </Link>
              </Button>
            )
          })}
        </div>
      )}
    </>
  )
}
