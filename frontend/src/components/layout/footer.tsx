'use client'
import { ChevronUp } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'

import { Button } from '@/components/ui/button'
import { BRAND_CONFIG } from '@/lib/constants'

export default function Footer() {
  const site = {
    name: BRAND_CONFIG.NAME,
    copyright: `2024, ${BRAND_CONFIG.NAME}.com, Inc. or its affiliates`,
    address: '123 Green Way, Eco City, 12345',
    phone: '+1 (555) 123-4567',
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
    { href: '/page/conditions-of-use', label: 'Conditions of Use' },
    { href: '/page/privacy-policy', label: 'Privacy Notice' },
    { href: '/page/help', label: 'Help' },
  ]

  return (
    <footer className='border-t border-amazon-footer-divider bg-amazon-footer-main text-amazon-footer-text'>
      <div className='w-full'>
        <Button
          variant='ghost'
          className='w-full rounded-none bg-amazon-footer-top py-amazon-lg text-amazon-sm text-white hover:opacity-90'
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <ChevronUp className='mr-2 h-4 w-4' /> Back to top
        </Button>

        <div className='mx-auto grid max-w-7xl grid-cols-1 gap-amazon-4xl px-amazon-xl py-amazon-4xl sm:grid-cols-2 lg:grid-cols-4'>
          {sections.map((section) => (
            <div key={section.title}>
              <h3 className='mb-amazon text-amazon-sm font-semibold tracking-wide text-white'>
                {section.title}
              </h3>
              <ul className='space-y-amazon-sm'>
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className='text-amazon-sm text-amazon-footer-link transition-colors hover:text-amazon-footer-link-hover'
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className='border-t border-amazon-footer-divider bg-amazon-footer-main'>
          <div className='mx-auto flex max-w-7xl flex-col items-center gap-amazon-lg px-amazon-xl py-amazon-3xl'>
            <div className='flex flex-wrap items-center justify-center gap-3'>
              <Image
                src={BRAND_CONFIG.LOGO}
                alt={`${site.name} logo`}
                width={48}
                height={48}
                className='h-12 w-auto'
              />
              <span className='text-amazon-base font-medium text-white'>{site.name}</span>
            </div>
          </div>
        </div>
      </div>

      <div className='border-t border-amazon-footer-divider bg-amazon-footer-bottom px-amazon-xl py-amazon-xl'>
        <div className='mx-auto flex max-w-7xl flex-col items-center gap-amazon text-amazon-sm'>
          <div className='flex flex-wrap justify-center gap-amazon text-amazon-footer-link'>
            {legalLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className='transition-colors hover:text-amazon-footer-link-hover'
              >
                {link.label}
              </Link>
            ))}
          </div>
          <div className='text-center text-amazon-sm text-amazon-footer-text'>
            <p>(c) {site.copyright}</p>
          </div>
          <div className='text-center text-amazon-xs text-amazon-footer-text'>
            {site.address} | {site.phone}
          </div>
        </div>
      </div>
    </footer>
  )
}
