'use client'
import { ChevronUp } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'

import { Button } from '@/components/ui/button'
import { BRAND_CONFIG } from '@/lib/constants'

export default function Footer() {
  const site = {
    name: BRAND_CONFIG.NAME,
    copyright: `2025-2026, ${BRAND_CONFIG.NAME}.com, Inc. or its affiliates`,
    address: 'Monastir, Tunisia',
    phone: '+216 70 123 456',
  }

  const sections = [
    {
      title: 'Get to Know Us',
      links: [
        { href: '/page/careers', label: 'Careers' },
        { href: '/page/blog', label: 'Blog' },
        { href: '/page/about-us', label: `About ${site.name}` },
        { href: '/page/press', label: 'Press & News' },
      ],
    },
    {
      title: 'Make Money with Us',
      links: [
        { href: '/page/sell', label: `Sell products on ${site.name}` },
        { href: '/page/become-affiliate', label: 'Become an Affiliate' },
        { href: '/page/advertise', label: 'Advertise Your Products' },
        { href: '/page/vendor', label: 'Vendor Central' },
      ],
    },
    {
      title: 'Payment & Delivery',
      links: [
        { href: '/page/shipping', label: 'Shipping Rates & Policies' },
        { href: '/page/returns-policy', label: 'Returns & Replacements' },
        { href: '/page/payment', label: 'Payment Methods' },
        { href: '/page/delivery', label: 'Track Your Order' },
      ],
    },
    {
      title: 'Let Us Help You',
      links: [
        { href: '/page/help', label: 'Help & Support' },
        { href: '/page/contact-us', label: 'Contact Us' },
        { href: '/page/faq', label: 'FAQs' },
        { href: '/page/accessibility', label: 'Accessibility' },
      ],
    },
  ]

  const legalLinks = [
    { href: '/page/conditions-of-use', label: 'Conditions of Use & Sale' },
    { href: '/page/privacy-policy', label: 'Privacy Notice' },
    { href: '/page/cookies-notice', label: 'Cookies Notice' },
    { href: '/page/interest-based-ads', label: 'Interest-Based Ads Notice' },
  ]

  return (
    <footer className='border-t border-greenland-footer-divider bg-greenland-footer-main text-greenland-footer-text'>
      <div className='w-full'>
        <Button
          variant='ghost'
          className='w-full rounded-none bg-greenland-footer-top py-greenland-lg text-greenland-sm text-white hover:opacity-90'
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <ChevronUp className='mr-2 h-4 w-4' /> Back to top
        </Button>

        <div className='mx-auto grid max-w-7xl grid-cols-1 gap-greenland-4xl px-greenland-xl py-greenland-4xl sm:grid-cols-2 lg:grid-cols-4'>
          {sections.map((section) => (
            <div key={section.title}>
              <h3 className='mb-greenland text-greenland-sm font-semibold tracking-wide text-white'>
                {section.title}
              </h3>
              <ul className='space-y-greenland-sm'>
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className='text-greenland-sm text-greenland-footer-link transition-colors hover:text-greenland-footer-link-hover'
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className='border-t border-greenland-footer-divider bg-greenland-footer-main'>
          <div className='mx-auto flex max-w-7xl flex-col items-center gap-greenland-lg px-greenland-xl py-greenland-3xl'>
            <div className='flex flex-wrap items-center justify-center gap-3'>
              <Image
                src={BRAND_CONFIG.LOGO}
                alt={`${site.name} logo`}
                width={48}
                height={48}
                className='h-12 w-auto'
              />
              <span className='text-greenland-base font-medium text-white'>{site.name}</span>
            </div>
          </div>
        </div>
      </div>

      <div className='border-t border-greenland-footer-divider bg-greenland-footer-bottom px-greenland-xl py-greenland-3xl'>
        <div className='mx-auto flex max-w-7xl flex-col items-center gap-greenland-lg text-greenland-sm'>
          <div className='flex flex-wrap justify-center gap-greenland-xl text-greenland-footer-link'>
            {legalLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className='transition-colors hover:text-brand-primary hover:underline'
              >
                {link.label}
              </Link>
            ))}
          </div>
          <div className='text-center text-greenland-sm text-greenland-footer-text mt-greenland-sm'>
            <p className="text-greenland-footer-text">© {site.copyright}</p>
          </div>
          <div className='text-center text-greenland-xs text-greenland-footer-text opacity-80'>
            {site.address} | {site.phone}
          </div>
        </div>
      </div>
    </footer>
  )
}
