'use client'

import { ShoppingCartIcon } from 'lucide-react'
import Link from 'next/link'
import useIsMounted from '@/hooks/use-is-mounted'
import useShowSidebar from '@/hooks/use-cart-sidebar'
import useCartStore from '@/hooks/use-cart-store'
import { useMantineColorScheme } from '@mantine/core'
import useColorStore from '@/hooks/use-color-store'

export default function CartButton() {
  const isMounted = useIsMounted()
  const { items } = useCartStore()
  const cartItemsCount = items.reduce((sum, item) => sum + item.quantity, 0)
  const showSidebar = useShowSidebar()
  const { colorScheme } = useMantineColorScheme()
  const { cssColors } = useColorStore(colorScheme)

  return (
    <Link href='/cart' className='px-1 header-button'>
      <div className='flex items-end text-xs relative'>
        <ShoppingCartIcon className='h-8 w-8' />

        {isMounted && (
          <span
            className={`bg-black px-1 rounded-full text-base font-bold absolute left-[10px] top-[-4px] z-10`}
            style={{ color: `hsl(${cssColors['--primary']})` }}
          >
            {cartItemsCount}
          </span>
        )}
        <span className='font-bold'>Cart</span>

        {showSidebar && (
          <div
            className={`absolute top-[20px] right-[-16px] rotate-[-90deg] z-10 w-0 h-0 border-l-[7px] border-r-[7px] border-b-[8px] border-transparent border-b-background`}
          ></div>
        )}
      </div>
    </Link>
  )
}
