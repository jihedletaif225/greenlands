'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FiAlertCircle, FiArrowLeft } from 'react-icons/fi'

import GlobalLoadingSpinner from '@/components/GlobalLoadingSpinner'
import { useUser } from '@/components/providers/client-user-provider'
import { Alert, AlertDescription } from '@/components/ui/alert'
import useCartStore from '@/hooks/use-cart-store'
import { createOrder } from '@/lib/actions/checkout.actions'
import { CHECKOUT } from '@/lib/constants'
import { useLanguage } from '@/contexts/LanguageContext'
import { formatCurrency } from '@/lib/utils'
import { PaymentMethod } from '@/types'
import type { OrderCreatePayload } from '@/types/'
import { useTranslations } from 'next-intl'

import CheckoutForm from './checkout-form'
import OrderSummary from './order-summary'

const LOGIN_PATH = '/sign-in'

const getErrorMessage = (error: unknown, fallback: string): string => {
  if (!error || typeof error !== 'object') {
    return fallback
  }

  const maybeResponse = error as {
    response?: {
      data?: {
        detail?: string
      }
    }
  }

  return maybeResponse.response?.data?.detail || fallback
}

export default function CheckoutPage() {
  const { items, clearCart } = useCartStore()
  const { isAuthenticated, isLoading: isLoadingAuth } = useUser()
  const { currentCurrency } = useLanguage()
  const router = useRouter()
  const t = useTranslations('Checkout')

  const totalPrice = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  )

  const hasStockIssue = useMemo(
    () => items.some((item) => item.quantity > item.product.stock),
    [items]
  )

  const [fullName, setFullName] = useState('')
  const [street, setStreet] = useState('')
  const [city, setCity] = useState('')
  const [province, setProvince] = useState('')
  const [postalCode, setPostalCode] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [country, setCountry] = useState<string>(CHECKOUT.DEFAULT_COUNTRY)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD')
  const [useShippingForBilling, setUseShippingForBilling] = useState(true)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  useEffect(() => {
    if (!isLoadingAuth && !isAuthenticated) {
      router.push(`${LOGIN_PATH}?callbackUrl=${encodeURIComponent(window.location.pathname)}`)
    }
  }, [isAuthenticated, isLoadingAuth, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!paymentMethod) {
      setSubmitError(t('errors.selectPaymentMethod'))
      return
    }

    setIsSubmitting(true)
    setSubmitError(null)

    try {
      const payload: OrderCreatePayload = {
        paymentMethod,
        items: items.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
        })),
        shippingAddress: `${fullName}\n${street}\n${city}, ${province} ${postalCode}\n${country}`,
        phoneNumber,
      }

      const data = await createOrder(payload)

      if (paymentMethod === 'STRIPE' && data.stripeCheckoutUrl) {
        window.location.href = data.stripeCheckoutUrl
      } else {
        clearCart()
        router.push(`/checkout/${data.orderId}`)
      }
    } catch (error) {
      setSubmitError(getErrorMessage(error, t('errors.genericSubmit')))
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoadingAuth) return <GlobalLoadingSpinner />
  if (!isAuthenticated) return null

  if (items.length === 0) {
    return (
      <div className='mx-auto max-w-7xl px-greenland-xl py-greenland-4xl text-center'>
        <FiAlertCircle className='mx-auto mb-greenland h-12 w-12 text-muted-foreground' />
        <h1 className='mb-greenland text-greenland-2xl font-semibold'>{t('emptyCart.title')}</h1>
        <p className='mb-greenland-xl text-greenland-sm text-muted-foreground'>
          {t('emptyCart.description')}
        </p>
        <Link href='/' className='inline-flex items-center text-greenland-sm text-primary hover:underline'>
          <FiArrowLeft className='mr-greenland-sm' /> {t('emptyCart.cta')}
        </Link>
      </div>
    )
  }

  return (
    <main className='mx-auto max-w-7xl px-greenland-xl py-greenland-4xl'>
      <h1 className='mb-greenland-4xl text-greenland-2xl font-bold'>{t('title')}</h1>

      {(hasStockIssue || submitError) && (
        <div className='mb-greenland-xl space-y-greenland'>
          {hasStockIssue && (
            <Alert variant='destructive'>
              <FiAlertCircle className='h-4 w-4' />
              <AlertDescription>
                {t('errors.stockChanged')}
              </AlertDescription>
            </Alert>
          )}
          {submitError && (
            <Alert variant='destructive'>
              <FiAlertCircle className='h-4 w-4' />
              <AlertDescription>{submitError}</AlertDescription>
            </Alert>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className='grid gap-greenland-4xl lg:grid-cols-3'>
        <CheckoutForm
          formState={{
            fullName,
            street,
            city,
            province,
            country,
            postalCode,
            phoneNumber,
            useShippingForBilling,
            paymentMethod,
          }}
          setFormState={{
            setFullName,
            setStreet,
            setCity,
            setProvince,
            setCountry,
            setPostalCode,
            setPhoneNumber: (value: string | undefined) => setPhoneNumber(value || ''),
            setUseShippingForBilling,
            setPaymentMethod,
          }}
          isLoading={isSubmitting}
        />

        <OrderSummary
          items={items}
          totalPrice={totalPrice}
          formatCurrency={(amount) => formatCurrency(Number(amount), currentCurrency)}
          hasStockIssue={hasStockIssue}
          isLoading={isSubmitting}
          paymentMethod={paymentMethod}
          error={submitError}
        />
      </form>
    </main>
  )
}
