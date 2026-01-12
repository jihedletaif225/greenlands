import Image from 'next/image'
import Link from 'next/link'
import { fetchCategories } from '@/lib/actions/product.actions'
import { getSession } from '@/lib/actions/auth.actions'
import Menu from '@/components/shared/header/menu'
import Search from '@/components/shared/header/search'
import Sidebar from '@/components/shared/header/sidebar'
import { BRAND_CONFIG } from '@/lib/constants'
import { getTranslations } from 'next-intl/server'

export default async function Header() {
  const categories = await fetchCategories()
  // const categories: any[] = [] // Temporary fix for debugging loop
  const user = await getSession()
  const t = await getTranslations('Header')

  // Base menu items for secondary nav
  const baseMenuItems = [
    { id: 'Today\'s Deal', href: '/search?tag=todays-deal' },
    { id: 'New Arrivals', href: '/search?tag=new-arrival' },
    { id: 'Featured Products', href: '/search?tag=featured' },
    { id: 'Best Sellers', href: '/search?tag=best-seller' },
  ]

  // Add affiliate-related menu items based on user status
  const headerMenuItems = [...baseMenuItems]

  if (user) {
    if (user.role === 'AFFILIATE') {
      headerMenuItems.splice(4, 0, { id: 'Affiliate Dashboard', href: '/account/affiliate/dashboard' })
    } else if (!user.affiliate_status || user.affiliate_status === 'NONE') {
      headerMenuItems.splice(4, 0, { id: 'Become an Affiliate', href: '/affiliate/apply' })
    }
  } else {
    headerMenuItems.splice(4, 0, { id: 'Become an Affiliate', href: '/affiliate/apply' })
  }

  return (
    <header className='bg-amazon-primary text-white'>
      {/* Main Navigation Bar */}
      <div className='px-4 py-2 sm:px-6'>
        <div className='max-w-full mx-auto flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-6'>

          {/* Top Row: Logo and Menu (Mobile) */}
          <div className='flex items-center justify-between w-full sm:w-auto'>
            {/* Logo */}
            <div className='flex-shrink-0'>
              <Link
                href='/'
                className='flex items-center gap-2 hover:outline hover:outline-1 hover:outline-white p-1 rounded-sm transition-all duration-150'
              >
                <img
                  src={`${BRAND_CONFIG.LOGO_WHITE}?v=${new Date().getTime()}`}
                  width={32}
                  height={32}
                  alt={`${BRAND_CONFIG.NAME} logo`}
                  className='w-8 h-8'
                />
                <span className='font-bold text-xl hidden sm:block'>{BRAND_CONFIG.NAME}</span>
              </Link>
            </div>

            {/* Account & Cart - Visible on mobile next to logo */}
            <div className='flex-shrink-0 sm:hidden'>
              <Menu />
            </div>
          </div>

          {/* Search Bar - Full width on mobile, Center on Desktop */}
          <div className='w-full sm:flex-1 sm:max-w-3xl'>
            <Search />
          </div>

          {/* Account & Cart - Desktop Only */}
          <div className='hidden sm:block flex-shrink-0'>
            <Menu />
          </div>
        </div>
      </div>

      {/* Secondary Navigation Bar */}
      <div className='bg-amazon-secondary px-6 py-1'>
        <div className='max-w-full mx-auto flex items-center gap-1'>
          <Sidebar categories={categories.map(c => ({ name: c.name, slug: c.slug }))} />
          <div className='flex items-center gap-1 overflow-x-auto scrollbar-hide'>
            {headerMenuItems.map((menu) => (
              <Link
                href={menu.href}
                key={menu.href}
                className='whitespace-nowrap px-3 py-2 text-sm hover:text-amazon-green rounded transition-colors'
              >
                {t(menu.id)}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </header>
  )
}