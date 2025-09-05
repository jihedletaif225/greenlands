'use client'
import useBrowsingHistory from '@/hooks/use-browsing-history'
import React, { useEffect, useState } from 'react'
import ProductSlider from './product/product-slider'
import { Separator } from '../ui/separator'
import { cn } from '@/lib/utils'
import { getProductsByIds, getProductsByCategories } from '@/lib/actions/product.actions'
import { Product } from '@/types'
import { useTranslations } from 'next-intl'

export default function BrowsingHistoryList({
  className,
}: {
  className?: string
}) {
  const { products } = useBrowsingHistory()
  const t = useTranslations('Home')
  return (
    products.length !== 0 && (
      <div className='bg-background'>
        <Separator className={cn('mb-4', className)} />
        <ProductList
          title={t("Related to items that you've viewed")}
          type='related'
        />
        <Separator className='mb-4' />
        <ProductList
          title={t('Your browsing history')}
          hideDetails
          type='history'
        />
      </div>
    )
  )
}

function ProductList({
  title,
  type = 'history',
  hideDetails = false,
  excludeId = '',
}: {
  title: string
  type: 'history' | 'related'
  excludeId?: string
  hideDetails?: boolean
}) {
  const { products } = useBrowsingHistory()
  const [data, setData] = useState<Product[]>([])

  useEffect(() => {
    const fetchProducts = async () => {
      if (products.length === 0) {
        setData([])
        return
      }

      try {
        if (type === 'history') {
          // For history, get the actual products from browsing history IDs
          const productIds = products.map(product => product.id).filter(id => id !== excludeId)
          if (productIds.length > 0) {
            const productsData = await getProductsByIds(productIds.join(','))
            setData(productsData)
          }
        } else if (type === 'related') {
          // For related, get products from the same categories
          const categories = [...new Set(products.map(product => product.category))].filter(Boolean)
          if (categories.length > 0) {
            const productsData = await getProductsByCategories(categories.join(','), excludeId)
            setData(productsData)
          }
        }
      } catch (error) {
        console.error('Error fetching browsing history products:', error)
        setData([])
      }
    }

    fetchProducts()
  }, [excludeId, products, type])

  return (
    data.length > 0 && (
      <ProductSlider title={title} products={data} hideDetails={hideDetails} />
    )
  )
}
