'use client'

import { useState } from 'react'
import { Menu as MenuIcon } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import CartButton from './cart-button'
import UserButton from './user-button'
import LanguageSwitcher from './language-switcher'

const Menu = ({ forAdmin = false }: { forAdmin?: boolean }) => {
  const [isOpen, setIsOpen] = useState(false)

  const closeSheet = () => setIsOpen(false)

  return (
    <div className='flex items-center'>
      {/* Desktop Menu */}
      <nav className='hidden md:flex items-center gap-1 lg:gap-2'>
        <LanguageSwitcher />
        <UserButton />
        {!forAdmin && <CartButton />}
      </nav>

      {/* Mobile Menu */}
      <nav className='md:hidden'>
        <Sheet open={isOpen} onOpenChange={setIsOpen}>
          <SheetTrigger className='header-button'>
            <MenuIcon className='h-6 w-6' />
          </SheetTrigger>
          <SheetContent className='bg-greenland-primary text-white border-greenland-secondary'>
            <SheetHeader className='text-left'>
              <SheetTitle className='text-white text-greenland-lg'>Menu</SheetTitle>
              <SheetDescription className='text-greenland-text-muted'>
                Access your account and preferences
              </SheetDescription>
            </SheetHeader>
            <div className='flex flex-col gap-4 mt-6'>
              <LanguageSwitcher onClose={closeSheet} />
              <UserButton onClose={closeSheet} />
              {!forAdmin && <CartButton onClose={closeSheet} />}
            </div>
          </SheetContent>
        </Sheet>
      </nav>
    </div>
  )
}

export default Menu
