'use client'
import { ChevronUp, Globe, DollarSign } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import useSettingStore from '@/hooks/use-setting-store'
import { Select, SelectContent, SelectItem, SelectTrigger } from '../ui/select'
import { SelectValue } from '@radix-ui/react-select'
import { useLocale, useTranslations } from 'next-intl'
import { usePathname, useRouter } from '@/i18n/navigation'
import { i18n } from '@/i18n-config'
import { BRAND_CONFIG } from '@/lib/constants'

export default function Footer() {
  const router = useRouter()
  const pathname = usePathname()

  const {
    setting: { availableCurrencies, currency },
    setCurrency,
  } = useSettingStore()

  const { locales } = i18n
  const locale = useLocale()
  const t = useTranslations()

  return (
    <footer className='bg-greenland-primary text-white' suppressHydrationWarning>
      {/* Back to Top Button */}
      <Button
        variant='ghost'
        className='bg-greenland-secondary hover:bg-gray-700 w-full rounded-none py-3 text-white border-none text-greenland-sm'
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      >
        <ChevronUp className='mr-2 h-4 w-4' />
        Back to top
      </Button>

      {/* Main Footer - Single Row */}
      <div className='px-6 py-6'>
        <div className='max-w-full mx-auto'>
          <div className='flex flex-col md:flex-row items-center justify-between gap-6'>

            {/* Logo and Brand */}
            <div className='flex items-center gap-3'>
              <img
                src={BRAND_CONFIG.LOGO_WHITE}
                alt={`${BRAND_CONFIG.NAME} logo`}
                width={32}
                height={32}
                className='w-8 h-8'
              />
              <span className='font-bold text-lg text-white'>{BRAND_CONFIG.NAME}</span>
            </div>

            {/* Quick Links */}
            <div className='flex flex-wrap items-center gap-6 text-sm'>
              <Link
                href='/page/help'
                className='text-greenland-text-muted hover:text-greenland-green transition-colors'
              >
                Help
              </Link>
              <Link
                href='/page/shipping'
                className='text-greenland-text-muted hover:text-greenland-green transition-colors'
              >
                Shipping
              </Link>
              <Link
                href='/page/returns-policy'
                className='text-greenland-text-muted hover:text-greenland-green transition-colors'
              >
                Returns
              </Link>
              <Link
                href='/page/about-us'
                className='text-greenland-text-muted hover:text-greenland-green transition-colors'
              >
                About
              </Link>
            </div>

            {/* Settings */}
            <div className='flex items-center gap-3'>
              {/* Language Switcher */}
              <Select
                value={locale}
                onValueChange={(value) => {
                  router.push(pathname, { locale: value })
                }}
              >
                <SelectTrigger className='w-auto h-8 bg-greenland-secondary border-gray-700 text-white hover:bg-gray-700 text-greenland-sm px-3'>
                  <Globe className='w-4 h-4 mr-1' />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className='bg-greenland-secondary border-gray-700'>
                  {locales.map((lang, index) => (
                    <SelectItem
                      key={index}
                      value={lang.code}
                      className='text-white hover:bg-gray-700 focus:bg-gray-700 text-greenland-sm'
                    >
                      <span className='flex items-center gap-2'>
                        <span>{lang.icon}</span>
                        <span>{lang.name}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Currency Switcher */}
              <Select
                value={currency}
                onValueChange={(value) => {
                  setCurrency(value)
                }}
              >
                <SelectTrigger className='w-auto h-8 bg-greenland-secondary border-gray-700 text-white hover:bg-gray-700 text-greenland-sm px-3'>
                  <DollarSign className='w-4 h-4 mr-1' />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className='bg-greenland-secondary border-gray-700'>
                  {availableCurrencies
                    .filter((x) => x.code)
                    .map((currency, index) => (
                      <SelectItem
                        key={index}
                        value={currency.code}
                        className='text-white hover:bg-gray-700 focus:bg-gray-700 text-greenland-sm'
                      >
                        {currency.code}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className='border-t border-greenland-secondary bg-greenland-secondary px-6 py-4'>
        <div className='max-w-full mx-auto flex flex-col md:flex-row items-center justify-between gap-3'>

          {/* Copyright */}
          <div className='text-greenland-xs text-greenland-text-muted'>
            © {new Date().getFullYear()} {BRAND_CONFIG.NAME}. All rights reserved.
          </div>

          {/* Legal Links */}
          <div className='flex items-center gap-4 text-greenland-xs'>
            <Link
              href='/page/privacy-policy'
              className='text-greenland-text-muted hover:text-greenland-green transition-colors'
            >
              Privacy
            </Link>
            <Link
              href='/page/conditions-of-use'
              className='text-greenland-text-muted hover:text-greenland-green transition-colors'
            >
              Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}