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
import { getDirection } from '@/i18n-config'
import { useLocale, useTranslations } from 'next-intl'

// ✅ NEW AUTH SYSTEM
import { useUser } from '@/components/providers/client-user-provider'

export default function Sidebar({
  categories,
}: {
  categories: { name: string; slug: string }[]
}) {
  const { user, signOut } = useUser() // ✅ No manual Server Action needed
  const t = useTranslations()
  const locale = useLocale()

  // ✅ CONTROLLED DRAWER STATE
  const [open, setOpen] = React.useState(false)

  const handleSignOut = async () => {
    await signOut() // ✅ Simple call, no manual Server Action
    setOpen(false) // ✅ auto-close drawer
  }

  return (
    <div suppressHydrationWarning>
      <Drawer
        open={open}
        onOpenChange={setOpen}
        direction={getDirection(locale) === 'rtl' ? 'right' : 'left'}
      >
        {/* Trigger */}
        <DrawerTrigger asChild>
          <button
            className="header-button flex items-center !p-2"
            onClick={() => setOpen(true)}
          >
            <MenuIcon className="h-5 w-5 sm:mr-1" />
            <span className="hidden sm:inline">{t('Header.All')}</span>

          </button>
        </DrawerTrigger>

        {/* Content */}
        <DrawerContent className="w-[280px] sm:w-[320px] md:w-[350px] mt-0 top-0">

          <div className="flex flex-col h-full">

            {/* User Header */}
            <div className="bg-greenland-secondary text-white flex items-center justify-between shadow-greenland">
              <DrawerHeader>
                <DrawerTitle className="flex items-center">
                  <UserCircle className="h-6 w-6 mr-2 text-greenland-bg-hover" />

                  {user ? (
                    <DrawerClose asChild>
                      <Link href="/account">
                        <span className="text-greenland-lg font-greenland-weight-bold">
                          {t('Header.Hello')}, {user.username}
                        </span>
                      </Link>
                    </DrawerClose>
                  ) : (
                    <DrawerClose asChild>
                      <Link href="/sign-in">
                        <span className="text-greenland-lg font-greenland-weight-bold">
                          {t('Header.Hello')}, {t('Header.sign in')}
                        </span>
                      </Link>
                    </DrawerClose>
                  )}
                </DrawerTitle>
                <DrawerDescription />
              </DrawerHeader>

              <DrawerClose asChild>
                <Button variant="ghost" size="icon" className="mr-2 hover:bg-white/10 text-white">
                  <X className="h-5 w-5" />
                  <span className="sr-only">Close</span>
                </Button>
              </DrawerClose>
            </div>

            {/* Categories */}
            <div className="flex-1 overflow-y-auto bg-white">
              <div className="p-greenland-xl border-b border-greenland-border-light">
                <h2 className="text-greenland-lg font-greenland-weight-bold text-greenland-text-primary">
                  {t('Header.Shop By Department')}
                </h2>
              </div>

              <nav className="flex flex-col py-greenland-sm">
                {categories.map((category) => (
                  <DrawerClose asChild key={category.slug}>
                    <Link
                      href={`/search?category=${category.slug}`}
                      className="flex items-center justify-between px-greenland-xl py-greenland-lg hover:bg-greenland-bg-light transition-colors text-greenland-text-primary font-medium"
                    >
                      <span>{category.name}</span>
                      <ChevronRight className="h-4 w-4 text-greenland-text-muted" />
                    </Link>
                  </DrawerClose>
                ))}
              </nav>
            </div>

            {/* Help & Settings */}
            <div className="border-t border-greenland-border-light flex flex-col bg-white">
              <div className="p-greenland-xl">
                <h2 className="text-greenland-lg font-greenland-weight-bold text-greenland-text-primary">
                  {t('Header.Help & Settings')}
                </h2>
              </div>

              <DrawerClose asChild>
                <Link href="/account" className="px-greenland-xl py-greenland-lg hover:bg-greenland-bg-light transition-colors text-greenland-text-primary font-medium">
                  {t('Header.Your account')}
                </Link>
              </DrawerClose>

              <DrawerClose asChild>
                <Link href="/page/customer-service" className="px-greenland-xl py-greenland-lg hover:bg-greenland-bg-light transition-colors text-greenland-text-primary font-medium">
                  {t('Header.Customer Service')}
                </Link>
              </DrawerClose>

              {user ? (
                <DrawerClose asChild>
                  <Button
                    onClick={handleSignOut}
                    className="w-full justify-start px-greenland-xl py-greenland-lg hover:bg-greenland-bg-light transition-colors text-greenland-text-primary font-medium text-base rounded-none"
                    variant="ghost"
                  >
                    {t('Header.Sign out')}
                  </Button>
                </DrawerClose>
              ) : (

                <DrawerClose asChild>
                  <Link href="/sign-in" className="px-greenland-xl py-greenland-lg hover:bg-greenland-bg-light transition-colors text-greenland-text-primary font-medium">
                    {t('Header.Sign in')}
                  </Link>
                </DrawerClose>
              )}
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  )
}
