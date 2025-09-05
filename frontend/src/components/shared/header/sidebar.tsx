// 'use client'

// import * as React from 'react'
// import Link from 'next/link'
// import { X, ChevronRight, UserCircle, MenuIcon } from 'lucide-react'
// import { Button } from '@/components/ui/button'
// import {
//   Drawer,
//   DrawerClose,
//   DrawerContent,
//   DrawerDescription,
//   DrawerHeader,
//   DrawerTitle,
//   DrawerTrigger,
// } from '@/components/ui/drawer'
// import { useAuth } from '@/contexts/AuthContext'
// import { getDirection } from '@/i18n-config'
// import { getLocale, getTranslations } from 'next-intl/server'

// export default function Sidebar({
//   categories,
// }: {
//   categories: { name: string; slug: string }[]
// }) {
//   const { user, logout } = useAuth()

//   const handleSignOut = () => {
//     logout()
//   }
//   const locale =  getLocale()

//   const t =  getTranslations()
//   return (
//     <Drawer direction={getDirection(locale) === 'rtl' ? 'right' : 'left'}>
//       <DrawerTrigger className='header-button flex items-center !p-2  '>
//         <MenuIcon className='h-5 w-5 mr-1' />
//         {t('Header.All')}
//       </DrawerTrigger>
//       <DrawerContent className='w-[350px] mt-0 top-0'>
//         <div className='flex flex-col h-full'>
//           {/* User Sign In Section */}
//           <div className='dark bg-gray-800 text-foreground flex items-center justify-between  '>
//             <DrawerHeader>
//               <DrawerTitle className='flex items-center'>
//                 <UserCircle className='h-6 w-6 mr-2' />
//                 {user ? (
//                   <DrawerClose asChild>
//                     <Link href='/account'>
//                       <span className='text-lg font-semibold'>
//                          {t('Header.Hello')}, {user.username}
//                       </span>
//                     </Link>
//                   </DrawerClose>
//                 ) : (
//                   <DrawerClose asChild>
//                     <Link href='/sign-in'>
//                       <span className='text-lg font-semibold'>
//                        {t('Header.Hello')}, {t('Header.sign in')}
//                       </span>
//                     </Link>
//                   </DrawerClose>
//                 )}
//               </DrawerTitle>
//               <DrawerDescription></DrawerDescription>
//             </DrawerHeader>
//             <DrawerClose asChild>
//               <Button variant='ghost' size='icon' className='mr-2'>
//                 <X className='h-5 w-5' />
//                 <span className='sr-only'>Close</span>
//               </Button>
//             </DrawerClose>
//           </div>

//           {/* Shop By Category */}
//           <div className='flex-1 overflow-y-auto'>
//             <div className='p-4 border-b'>
//               <h2 className='text-lg font-semibold'>
//                {t('Header.Shop By Department')}
//               </h2>
//             </div>
//             <nav className='flex flex-col'>
//               {categories.map((category) => (
//                 <DrawerClose asChild key={category.slug}>
//                   <Link
//                     href={`/search?category=${category.slug}`}
//                     className={`flex items-center justify-between item-button`}
//                   >
//                     <span>{category.name}</span>
//                     <ChevronRight className='h-4 w-4' />
//                   </Link>
//                 </DrawerClose>
//               ))}
//             </nav>
//           </div>

//           {/* Setting and Help */}
//           <div className='border-t flex flex-col '>
//             <div className='p-4'>
//               <h2 className='text-lg font-semibold'>
//                 {t('Header.Help & Settings')}
//               </h2>
//             </div>
//             <DrawerClose asChild>
//               <Link href='/account' className='item-button'>
//                 {t('Header.Your account')}
//               </Link>
//             </DrawerClose>{' '}
//             <DrawerClose asChild>
//               <Link href='/page/customer-service' className='item-button'>
//                 {t('Header.Customer Service')}
//               </Link>
//             </DrawerClose>
//             {user ? (
//                 <Button
//                 onClick={handleSignOut}
//                   className='w-full justify-start item-button text-base'
//                   variant='ghost'
//                 >
//                  {t('Header.Sign out')}
//                 </Button>
//             ) : (
//               <Link href='/sign-in' className='item-button'>
//                 {t('Header.Sign in')}
//               </Link>
//             )}
//           </div>
//         </div>
//       </DrawerContent>
//     </Drawer>
//   )
// }

'use client'

import * as React from 'react'
import Link from 'next/link'
import { X, ChevronRight, UserCircle, MenuIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer'
import { useAuth } from '@/contexts/AuthContext'
import { getDirection } from '@/i18n-config'
import { useLocale, useTranslations } from 'next-intl' // Corrected imports
import { useState, useEffect } from 'react'

export default function Sidebar({
  categories,
}: {
  categories: { name: string; slug: string }[]
}) {
  const { user, logout, isLoading } = useAuth()
  const [isMounted, setIsMounted] = useState(false)

  // Prevent hydration mismatch by only showing user state after mount
  useEffect(() => {
    setIsMounted(true)
  }, [])

  const handleSignOut = () => {
    logout()
  }

  // Use the client-side hooks to get locale and translations
  const locale = useLocale()
  const t = useTranslations()

  return (
    <Drawer direction={getDirection(locale) === 'rtl' ? 'right' : 'left'}>
      <DrawerTrigger className='header-button flex items-center !p-2  '>
        <MenuIcon className='h-5 w-5 mr-1' />
        {t('Header.All')}
      </DrawerTrigger>
      <DrawerContent className='w-[350px] mt-0 top-0'>
        <div className='flex flex-col h-full'>
          {/* User Sign In Section */}
          <div className='dark bg-gray-800 text-foreground flex items-center justify-between  '>
            <DrawerHeader>
              <DrawerTitle className='flex items-center'>
                <UserCircle className='h-6 w-6 mr-2' />
                {!isMounted || isLoading ? (
                  <DrawerClose asChild>
                    <Link href='/sign-in'>
                      <span className='text-lg font-semibold'>
                        {t('Header.Hello')}, {t('Header.sign in')}
                      </span>
                    </Link>
                  </DrawerClose>
                ) : user ? (
                  <DrawerClose asChild>
                    <Link href='/account'>
                      <span className='text-lg font-semibold'>
                        {t('Header.Hello')}, {user.username}
                      </span>
                    </Link>
                  </DrawerClose>
                ) : (
                  <DrawerClose asChild>
                    <Link href='/sign-in'>
                      <span className='text-lg font-semibold'>
                        {t('Header.Hello')}, {t('Header.sign in')}
                      </span>
                    </Link>
                  </DrawerClose>
                )}
              </DrawerTitle>
              <DrawerDescription></DrawerDescription>
            </DrawerHeader>
            <DrawerClose asChild>
              <Button variant='ghost' size='icon' className='mr-2'>
                <X className='h-5 w-5' />
                <span className='sr-only'>Close</span>
              </Button>
            </DrawerClose>
          </div>

          {/* Shop By Category */}
          <div className='flex-1 overflow-y-auto'>
            <div className='p-4 border-b'>
              <h2 className='text-lg font-semibold'>
                {t('Header.Shop By Department')}
              </h2>
            </div>
            <nav className='flex flex-col'>
              {categories.map((category) => (
                <DrawerClose asChild key={category.slug}>
                  <Link
                    href={`/search?category=${category.slug}`}
                    className={`flex items-center justify-between item-button`}
                  >
                    <span>{category.name}</span>
                    <ChevronRight className='h-4 w-4' />
                  </Link>
                </DrawerClose>
              ))}
            </nav>
          </div>

          {/* Setting and Help */}
          <div className='border-t flex flex-col '>
            <div className='p-4'>
              <h2 className='text-lg font-semibold'>
                {t('Header.Help & Settings')}
              </h2>
            </div>
            <DrawerClose asChild>
              <Link href='/account' className='item-button'>
                {t('Header.Your account')}
              </Link>
            </DrawerClose>{' '}
            <DrawerClose asChild>
              <Link href='/page/customer-service' className='item-button'>
                {t('Header.Customer Service')}
              </Link>
            </DrawerClose>
            {user ? (
              <Button
                onClick={handleSignOut}
                className='w-full justify-start item-button text-base'
                variant='ghost'
              >
                {t('Header.Sign out')}
              </Button>
            ) : (
              <Link href='/sign-in' className='item-button'>
                {t('Header.Sign in')}
              </Link>
            )}
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}