import { HelpCircle } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import React from 'react'
import { BRAND_CONFIG } from '@/lib/constants'

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className='min-h-screen bg-gray-50'>
      {/* Minimal Checkout Header */}
      <header className='bg-white border-b border-gray-200 shadow-sm'>
        <div className='max-w-6xl mx-auto px-4 py-3'>
          <div className='flex items-center justify-between'>
            {/* Logo - Left */}
            <Link href='/' className='flex items-center gap-2 hover:opacity-80 transition-opacity'>
              <Image
                src={BRAND_CONFIG.LOGO_BLACK}
                alt={`${BRAND_CONFIG.NAME} logo`}
                width={32}
                height={32}
                className='w-8 h-8'
              />
              <span className='font-bold text-xl text-gray-900'>{BRAND_CONFIG.NAME}</span>
            </Link>

            {/* Help - Right */}
            <Link 
              href='/page/help' 
              className='flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors'
            >
              <HelpCircle className='w-5 h-5' />
              <span className='hidden sm:inline text-sm'>Help</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className='p-4'>
        {children}
      </main>
    </div>
  )
}
