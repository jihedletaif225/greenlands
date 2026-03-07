import Image from 'next/image'
import Link from 'next/link'
import { fetchCategories } from '@/lib/actions/product.actions'
import { getSession } from '@/lib/actions/auth.actions'
import Menu from '@/components/shared/header/menu'
import Search from '@/components/shared/header/search'
import Sidebar from '@/components/shared/header/sidebar'
import { BRAND, ROUTES } from '@/lib/constants'
import { getTranslations } from 'next-intl/server'

export default async function Header() {
  const categories = await fetchCategories()
  // const categories: any[] = [] // Temporary fix for debugging loop
  const user = await getSession()
  const t = await getTranslations('Header')

  // Base menu items from central constants
  const headerMenuItems: { id: string; href: string }[] = [...ROUTES.HEADER_MENU_ITEMS]

  if (user) {
    if (user.role === 'AFFILIATE') {
      headerMenuItems.splice(4, 0, { id: 'Affiliate Dashboard', href: '/account/affiliate/dashboard' })
    } else if (!user.affiliateStatus || user.affiliateStatus === 'NONE') {
      headerMenuItems.splice(4, 0, { id: 'Become an Affiliate', href: '/affiliate/apply' })
    }
  } else {
    headerMenuItems.splice(4, 0, { id: 'Become an Affiliate', href: '/affiliate/apply' })
  }

  return (
    <header className='bg-greenland-primary text-white'>
      {/* Main Navigation Bar */}
      <div className='px-4 py-2 sm:px-6'>
        <div className='max-w-screen-2xl mx-auto flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 lg:gap-6'>

          {/* Top Row: Logo and Menu (Mobile) */}
          <div className='flex items-center justify-between w-full sm:w-auto lg:min-w-[300px]'>
            {/* Logo */}
            <div className='flex-shrink-0'>
              <Link
                href='/'
                className='flex items-center gap-2 hover:outline hover:outline-1 hover:outline-white p-1 rounded-sm transition-all duration-150'
              >
                <Image
                  src={BRAND.LOGO_WHITE}
                  width={320}
                  height={52}
                  alt={`${BRAND.NAME} logo`}
                  className='h-11 sm:h-12 w-auto object-contain'
                  priority
                />
              </Link>
            </div>

            {/* Account & Cart - Visible on mobile next to logo */}
            <div className='flex-shrink-0 sm:hidden'>
              <Menu />
            </div>
          </div>

          {/* Search Bar - Full width on mobile, Center on Desktop */}
          <div className='w-full sm:flex-1 sm:min-w-0 lg:flex-[1.2]'>
            <Search />
          </div>

          {/* Account & Cart - Desktop Only */}
          <div className='hidden sm:block flex-shrink-0'>
            <Menu />
          </div>
        </div>
      </div>

      {/* Secondary Navigation Bar */}
      <div className='bg-greenland-secondary px-6 py-1'>
        <div className='max-w-screen-2xl mx-auto flex items-center gap-2'>
          <Sidebar categories={categories.map(c => ({ name: c.name, slug: c.slug }))} />
          <div className='flex items-center gap-2 overflow-x-auto scrollbar-hide'>
            {headerMenuItems.map((menu) => (
              <Link
                href={menu.href}
                key={menu.href}
                className='whitespace-nowrap rounded px-3 py-2 text-sm transition-colors hover:bg-white/10 hover:text-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/50'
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
