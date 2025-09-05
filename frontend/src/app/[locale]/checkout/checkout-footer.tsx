import useSettingStore from '@/hooks/use-setting-store'
import Link from 'next/link'
import React from 'react'

export default function CheckoutFooter() {
  const {
    setting: { site },
  } = useSettingStore()
  return (
    <div className='border-t-2 border-border space-y-2 my-4 py-4 text-muted-foreground'>
      <p>
        Need help? Check our <Link href='/page/help' className='text-primary hover:text-primary/80'>Help Center</Link> or{' '}
        <Link href='/page/contact-us' className='text-primary hover:text-primary/80'>Contact Us</Link>{' '}
      </p>
      <p>
        For an item ordered from {site.name}: When you click the &apos;Place
        Your Order&apos; button, we will send you an e-mail acknowledging
        receipt of your order. Your contract to purchase an item will not be
        complete until we send you an e-mail notifying you that the item has
        been shipped to you. By placing your order, you agree to {site.name}
        &apos;s <Link href='/page/privacy-policy' className='text-primary hover:text-primary/80'>privacy notice</Link> and
        <Link href='/page/conditions-of-use' className='text-primary hover:text-primary/80'> conditions of use</Link>.
      </p>
      <p>
        Within 30 days of delivery, you may return new, unopened merchandise in
        its original condition. Exceptions and restrictions apply.{' '}
        <Link href='/page/returns-policy' className='text-primary hover:text-primary/80'>
          See {site.name}&apos;s Returns Policy.
        </Link>
      </p>
    </div>
  )
}
