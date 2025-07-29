'use client'
import { ChevronUp } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'

import { Button } from '@/components/ui/button'
import useSettingStore from '@/hooks/use-setting-store'
import { Select, SelectContent, SelectItem, SelectTrigger } from '../ui/select'

import { SelectValue } from '@radix-ui/react-select'
// Comment out or remove these lines if you're not using i18n yet
// import { usePathname, useRouter } from '@/i18n/routing'
// import { i18n } from '../../../i18n-config'

export default function Footer() {
  // Comment out or remove these lines
  // const router = useRouter()
  // const pathname = usePathname()

  const {
    setting: { site, availableCurrencies, currency },
    setCurrency,
  } = useSettingStore()

  // Comment out or remove this line
  // const { locales } = i18n

  return (
    <footer className='bg-black text-white underline-link'>
      <div className='w-full'>
        <Button
          variant='ghost'
          className='bg-gray-800 w-full rounded-none '
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <ChevronUp className='mr-2 h-4 w-4' />
          {/* {t('Footer.Back to top')} */}
          Back to top {/* Replace with static text for now */}
        </Button>
        <div className='grid grid-cols-1 md:grid-cols-3 gap-6 p-6 max-w-7xl mx-auto'>
          <div>
            <h3 className='font-bold mb-2'>{/* {t('Footer.Get to Know Us')} */}Get to Know Us</h3>
            <ul className='space-y-2'>
              <li>
                <Link href='/page/careers'>Careers</Link>
              </li>
              <li>
                <Link href='/page/blog'>Blog</Link>
              </li>
              <li>
                <Link href='/page/about-us'>
                  About {site.name} {/* Use site.name directly */}
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className='font-bold mb-2'>{/* {t('Footer.Make Money with Us')} */}Make Money with Us</h3>
            <ul className='space-y-2'>
              <li>
                <Link href='/page/sell'>
                  Sell products on {site.name} {/* Use site.name directly */}
                </Link>
              </li>
              <li>
                <Link href='/page/become-affiliate'>
                  Become an Affiliate
                </Link>
              </li>
              <li>
                <Link href='/page/advertise'>
                  Advertise Your Products
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className='font-bold mb-2'>{/* {t('Footer.Let Us Help You')} */}Let Us Help You</h3>
            <ul className='space-y-2'>
              <li>
                <Link href='/page/shipping'>
                  Shipping Rates & Policies
                </Link>
              </li>
              <li>
                <Link href='/page/returns-policy'>
                  Returns & Replacements
                </Link>
              </li>
              <li>
                <Link href='/page/help'>Help</Link>
              </li>
            </ul>
          </div>
        </div>
        <div className='border-t border-gray-800'>
          <div className='max-w-7xl mx-auto py-8 px-4 flex flex-col items-center space-y-4'>
            <div className='flex items-center space-x-4 flex-wrap md:flex-nowrap'>
              <Image
                src='/icons/logo.svg'
                alt={`${site.name} logo`}
                width={48}
                height={48}
                className='w-14'
                style={{
                  maxWidth: '100%',
                  height: 'auto',
                }}
              />{' '}
              {/* This is the language switcher. Comment it out or remove it */}
              {/*
              <Select
                value={locale} // 'locale' would also need to be defined
                onValueChange={(value) => {
                  router.push(pathname, { locale: value })
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a language" />
                </SelectTrigger>
                <SelectContent>
                  {locales.map((lang, index) => (
                    <SelectItem key={index} value={lang.code}>
                      <Link
                        className='w-full flex items-center gap-1'
                        href={pathname}
                        locale={lang.code}
                      >
                        <span className='text-lg'>{lang.icon}</span> {lang.name}
                      </Link>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              */}
              <Select
                value={currency}
                onValueChange={(value) => {
                  setCurrency(value)
                  window.scrollTo(0, 0)
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a currency" /> {/* Static placeholder */}
                </SelectTrigger>
                <SelectContent>
                  {availableCurrencies
                    .filter((x) => x.code)
                    .map((currency, index) => (
                      <SelectItem key={index} value={currency.code}>
                        {currency.name} ({currency.code})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>
      <div className='p-4'>
        <div className='flex justify-center gap-3 text-sm'>
          <Link href='/page/conditions-of-use'>
            Conditions of Use
          </Link>
          <Link href='/page/privacy-policy'>Privacy Notice</Link>
          <Link href='/page/help'>Help</Link>
        </div>
        <div className='flex justify-center text-sm'>
          <p> © {site.copyright}</p>
        </div>
        <div className='mt-8 flex justify-center text-sm text-gray-400'>
          {site.address} | {site.phone}
        </div>
      </div>
    </footer>
  )
}