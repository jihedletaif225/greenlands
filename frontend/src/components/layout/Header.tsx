import Image from 'next/image'
import Link from 'next/link'
import { fetchCategories } from '@/lib/actions/product.actions'
import Menu from '@/components/shared/header/menu'
import Search from '@/components/shared/header/search'
import data from '@/lib/data'
import Sidebar from '@/components/shared/header/sidebar'
import { BRAND_CONFIG } from '@/lib/constants'

import { getTranslations } from 'next-intl/server'


export default async function Header() {
  const categories = await fetchCategories(); // returns array of { name, slug, ... }
  const t = await getTranslations('Header')


  const headerMenuItems = [
    { id: 'Today\'s Deal', href: '/search?tag=todays-deal' },
    { id: 'New Arrivals', href: '/search?tag=new-arrival' },
    { id: 'Featured Products', href: '/search?tag=featured' },
    { id: 'Best Sellers', href: '/search?tag=best-seller' },
    { id: 'Browsing History', href: '/#browsing-history' },
    { id: 'Your Orders', href: '/account/customer/orders' },
    { id: 'Affiliate Products', href: '/account/affiliate/products' },
    { id: 'Customer Service', href: '/page/customer-service' },
    { id: 'About Us', href: '/page/about-us' },
    { id: 'Help', href: '/page/help' },
  ]
  return (
    <header className='bg-black  text-white'>
      <div className='px-2'>
        <div className='flex items-center justify-between'>
          <div className='flex items-center'>
            <Link
              href='/'
              className='flex items-center header-button font-extrabold text-2xl m-1 '
            >
          <Image
                src={BRAND_CONFIG.LOGO}
                width={40}
                height={40}
                alt={`${BRAND_CONFIG.NAME} logo`}
              />
              {BRAND_CONFIG.NAME}
        </Link>
      </div>

          <div className='hidden md:block flex-1 max-w-xl' >
            <Search />
          </div>
          <Menu />
        </div>
        <div className='md:hidden block py-2' >
          <Search />
        </div>
      </div>
      <div className='flex items-center px-3 mb-[1px]  bg-gray-800'>
        <Sidebar categories={categories.map(c => ({ name: c.name, slug: c.slug }))} />
        <div className='flex items-center flex-wrap gap-3 overflow-hidden   max-h-[42px]'>
          {/* {data.headerMenus.map((menu) => (
          <Link
              href={menu.href}
              key={menu.href}
              className='header-button !p-2 '
            >
              {menu.name}
          </Link>
          ))} */}
           {headerMenuItems.map((menu) => (
            <Link
              href={menu.href}
              key={menu.href}
              className='header-button !p-2'
            >
              {t(menu.id)}
            </Link>
          ))}
          </div>
      </div>
    </header>
  )
}