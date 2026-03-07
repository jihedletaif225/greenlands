'use client'

import { ShoppingCartIcon } from 'lucide-react'
import Link from 'next/link'
import useIsMounted from '@/hooks/use-is-mounted'
import useCartStore from '@/hooks/use-cart-store'
import { useTranslations } from 'next-intl'

interface CartButtonProps {
  onClose?: () => void
}

export default function CartButton({ onClose }: CartButtonProps) {
  const isMounted = useIsMounted()
  const { items } = useCartStore()
  const cartItemsCount = items.reduce((sum, item) => sum + item.quantity, 0)
  const t = useTranslations()

  const handleClick = () => {
    onClose?.()
  }

  return (
    <Link href='/cart' className='header-button flex h-10 items-center gap-1 px-2' onClick={handleClick}>
      <div className='relative'>
        <ShoppingCartIcon className='h-6 w-6' />
        {isMounted && cartItemsCount > 0 && (
          <span className='absolute -top-2 -right-2 bg-primary text-primary-foreground text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center min-w-[20px]'>
            {cartItemsCount > 99 ? '99+' : cartItemsCount}
          </span>
        )}
      </div>
      <div className='flex flex-col text-sm'>
        <span className='text-sm leading-none'>{t('Header.Cart')}</span>
      </div>
    </Link>
  )
}
