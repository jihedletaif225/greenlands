
'use client'
import { ChevronUp, Phone, MessageCircle, Mail, Facebook, Instagram, Twitter, Linkedin, Youtube } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'

import { Button } from '@/components/ui/button'
import { BRAND_CONFIG } from '@/lib/constants'

export default function Footer() {
  // Site configuration using brand constants
  const site = {
    name: BRAND_CONFIG.NAME,
    copyright: `2024, ${BRAND_CONFIG.NAME}.com, Inc. or its affiliates`,
    address: '123 Green Way, Eco City, 12345',
    phone: '+1 (555) 123-4567',
    email: 'contact@greenlands.com',
    whatsapp: '+1234567890',
  }

  // Social media and contact links
  const socialLinks = [
    {
      name: 'Facebook',
      href: 'https://www.facebook.com/greenlands',
      icon: Facebook,
      color: 'hover:text-blue-500',
    },
    {
      name: 'Instagram',
      href: 'https://www.instagram.com/greenlands',
      icon: Instagram,
      color: 'hover:text-pink-500',
    },
    {
      name: 'Twitter',
      href: 'https://twitter.com/greenlands',
      icon: Twitter,
      color: 'hover:text-blue-400',
    },
    {
      name: 'LinkedIn',
      href: 'https://www.linkedin.com/company/greenlands',
      icon: Linkedin,
      color: 'hover:text-blue-600',
    },
    {
      name: 'YouTube',
      href: 'https://www.youtube.com/greenlands',
      icon: Youtube,
      color: 'hover:text-red-500',
    },
  ]

  const contactMethods = [
    {
      name: 'Phone',
      href: `tel:${site.phone}`,
      icon: Phone,
      color: 'bg-green-600 hover:bg-green-700',
    },
    {
      name: 'WhatsApp',
      href: `https://wa.me/${site.whatsapp.replace(/\D/g, '')}`,
      icon: MessageCircle,
      color: 'bg-green-500 hover:bg-green-600',
    },
    {
      name: 'Email',
      href: `mailto:${site.email}`,
      icon: Mail,
      color: 'bg-blue-600 hover:bg-blue-700',
    },
  ]

  return (
    <footer className='bg-amazon-primary text-white'>
      {/* Back to Top Button */}
      <Button
        variant='ghost'
        className='bg-amazon-secondary w-full rounded-none hover:bg-gray-700'
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      >
        <ChevronUp className='mr-2 h-4 w-4' /> Back to top
      </Button>

      {/* Social Media Section - Top */}
      <div className='bg-amazon-secondary py-6'>
        <div className='max-w-7xl mx-auto px-4'>
          <div className='flex flex-wrap justify-center gap-4'>
            {socialLinks.map((social) => {
              const IconComponent = social.icon
              return (
                <a
                  key={social.name}
                  href={social.href}
                  target='_blank'
                  rel='noopener noreferrer'
                  className={`inline-flex items-center justify-center w-12 h-12 rounded-full bg-gray-700 text-white ${social.color} transition-all duration-200 hover:scale-110`}
                  title={social.name}
                  aria-label={`Follow us on ${social.name}`}
                >
                  <IconComponent className='w-6 h-6' />
                </a>
              )
            })}
          </div>
        </div>
      </div>

      {/* Main Footer Content */}
      <div className='py-8'>
        <div className='max-w-7xl mx-auto px-4'>
          <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8'>
            {/* Information Column */}
            <div>
              <h3 className='font-bold text-lg mb-4 text-primary'>INFORMATION</h3>
              <ul className='space-y-2 text-sm'>
                <li>
                  <Link href='/page/about-us' className='hover:text-primary transition-colors'>
                    About Us
                  </Link>
                </li>
                <li>
                  <Link href='/page/terms' className='hover:text-primary transition-colors'>
                    Terms & Conditions
                  </Link>
                </li>
                <li>
                  <Link href='/page/privacy-policy' className='hover:text-primary transition-colors'>
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href='/page/shipping' className='hover:text-primary transition-colors'>
                    Shipping & Returns
                  </Link>
                </li>
                <li>
                  <Link href='/page/secure-shopping' className='hover:text-primary transition-colors'>
                    Secure Shopping
                  </Link>
                </li>
                <li>
                  <Link href='/page/order-status' className='hover:text-primary transition-colors'>
                    Order Status
                  </Link>
                </li>
                <li>
                  <Link href='/page/payment-methods' className='hover:text-primary transition-colors'>
                    Payment Methods
                  </Link>
                </li>
                <li>
                  <Link href='/page/careers' className='hover:text-primary transition-colors'>
                    Careers
                  </Link>
                </li>
              </ul>
            </div>

            {/* Services Column */}
            <div>
              <h3 className='font-bold text-lg mb-4 text-primary'>OUR SERVICES</h3>
              <ul className='space-y-2 text-sm'>
                <li>
                  <Link href='/page/stores' className='hover:text-primary transition-colors'>
                    Our Stores
                  </Link>
                </li>
                <li>
                  <Link href='/page/business-service' className='hover:text-primary transition-colors'>
                    Business Service
                  </Link>
                </li>
                <li>
                  <Link href='/page/customer-service' className='hover:text-primary transition-colors'>
                    Customer Service
                  </Link>
                </li>
                <li>
                  <Link href='/page/drive-service' className='hover:text-primary transition-colors'>
                    Drive Service
                  </Link>
                </li>
                <li>
                  <Link href='/page/delivery' className='hover:text-primary transition-colors'>
                    Delivery Service
                  </Link>
                </li>
                <li>
                  <Link href='/page/after-sales' className='hover:text-primary transition-colors'>
                    After Sales Service
                  </Link>
                </li>
                <li>
                  <Link href='/contact' className='hover:text-primary transition-colors'>
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link href='/page/track-order' className='hover:text-primary transition-colors'>
                    Track Your Order
                  </Link>
                </li>
              </ul>
            </div>

            {/* Contact Information Column */}
            <div>
              <h3 className='font-bold text-lg mb-4 text-primary'>CONTACT INFORMATION</h3>
              <div className='space-y-3 text-sm'>
                <div className='flex items-start gap-3'>
                  <div className='w-5 h-5 mt-0.5'>
                    <svg className='w-5 h-5 text-primary' fill='currentColor' viewBox='0 0 20 20'>
                      <path fillRule='evenodd' d='M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z' clipRule='evenodd' />
                    </svg>
                  </div>
                  <p>{site.address}</p>
                </div>
                <div className='flex items-center gap-3'>
                  <Phone className='w-5 h-5 text-primary' />
                  <a href={`tel:${site.phone}`} className='hover:text-primary transition-colors'>
                    {site.phone}
                  </a>
                </div>
                <div className='flex items-center gap-3'>
                  <Mail className='w-5 h-5 text-primary' />
                  <a href={`mailto:${site.email}`} className='hover:text-primary transition-colors'>
                    {site.email}
                  </a>
                </div>
                <div className='space-y-1'>
                  <p className='font-medium'>Business Hours:</p>
                  <p>Monday - Saturday: 8:00 AM - 7:00 PM</p>
                  <p>Sunday: 9:00 AM - 3:00 PM</p>
                </div>
              </div>
            </div>

            {/* Newsletter Column */}
            <div>
              <h3 className='font-bold text-lg mb-4 text-primary'>NEWSLETTER</h3>
              <div className='space-y-4'>
                <p className='text-sm'>Subscribe to our newsletter for updates and offers</p>
                <form className='space-y-3'>
                  <div>
                    <label htmlFor='newsletter-email' className='sr-only'>
                      Email address
                    </label>
                    <input
                      type='email'
                      id='newsletter-email'
                      placeholder='Enter your email'
                      className='w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent'
                    />
                  </div>
                  <button
                    type='submit'
                    className='w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium py-2 px-4 rounded-md transition-colors duration-200'
                  >
                    Subscribe
                  </button>
                </form>

                {/* Contact Methods */}
                <div className='pt-4'>
                  <p className='text-sm font-medium mb-3'>Quick Contact:</p>
                  <div className='flex gap-2'>
                    {contactMethods.map((method) => {
                      const IconComponent = method.icon
                      return (
                        <a
                          key={method.name}
                          href={method.href}
                          className={`inline-flex items-center justify-center w-10 h-10 rounded-full ${method.color} text-white transition-all duration-200 hover:scale-110`}
                          title={method.name}
                          aria-label={method.name}
                        >
                          <IconComponent className='w-5 h-5' />
                        </a>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section */}
      <div className='border-t border-gray-800 py-6'>
        <div className='max-w-7xl mx-auto px-4'>
          <div className='flex flex-col md:flex-row items-center justify-between gap-4'>
            <div className='flex items-center space-x-4'>
              <img
                src={BRAND_CONFIG.LOGO}
                alt={`${site.name} logo`}
                width={40}
                height={40}
                className='w-10 h-10'
              />
              <div className='text-sm'>
                <p>© {site.copyright}</p>
              </div>
            </div>
            <div className='flex flex-wrap justify-center gap-4 text-sm'>
              <Link href='/page/conditions-of-use' className='hover:text-primary transition-colors'>
                Conditions of Use
              </Link>
              <Link href='/page/privacy-policy' className='hover:text-primary transition-colors'>
                Privacy Notice
              </Link>
              <Link href='/page/help' className='hover:text-primary transition-colors'>
                Help
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}