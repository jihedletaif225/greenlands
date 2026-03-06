'use client'

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { FiMapPin, FiUser, FiCreditCard, FiCheck, FiShoppingCart } from 'react-icons/fi'
import { PaymentMethod } from '@/types'
import { TunisianPhoneInput } from '../tunisian-phone-input'
import { CHECKOUT } from '@/lib/constants'
import { useTranslations } from 'next-intl'

interface CheckoutFormProps {
  formState: {
    fullName: string
    street: string
    city: string
    province: string
    country: string
    postalCode: string
    phoneNumber: string
    useShippingForBilling: boolean
    paymentMethod: PaymentMethod
  }
  setFormState: {
    setFullName: React.Dispatch<React.SetStateAction<string>>
    setStreet: React.Dispatch<React.SetStateAction<string>>
    setCity: React.Dispatch<React.SetStateAction<string>>
    setProvince: React.Dispatch<React.SetStateAction<string>>
    setCountry: React.Dispatch<React.SetStateAction<string>>
    setPostalCode: React.Dispatch<React.SetStateAction<string>>
    setPhoneNumber: (value: string | undefined) => void
    setUseShippingForBilling: React.Dispatch<React.SetStateAction<boolean>>
    setPaymentMethod: React.Dispatch<React.SetStateAction<PaymentMethod>>
  }
  isLoading: boolean
}

export default function CheckoutForm({
  formState,
  setFormState,
  isLoading,
}: CheckoutFormProps) {
  const t = useTranslations('Checkout')
  const {
    fullName,
    street,
    city,
    province,
    country,
    postalCode,
    phoneNumber,
    useShippingForBilling,
    paymentMethod,
  } = formState

  const {
    setFullName,
    setStreet,
    setCity,
    setProvince,
    setCountry,
    setPostalCode,
    setPhoneNumber,
    setUseShippingForBilling,
    setPaymentMethod,
  } = setFormState

  return (
    <div className='space-y-greenland-xl lg:col-span-2'>
      <Card className='overflow-hidden border-border'>
        <CardHeader className='border-b border-border bg-muted px-greenland-xl py-greenland-lg'>
          <div className='flex items-center'>
            <div className='flex h-greenland-4xl w-greenland-4xl flex-shrink-0 items-center justify-center rounded-full bg-primary/10'>
              <FiMapPin className='h-4 w-4 text-primary' />
            </div>
            <CardTitle className='ml-greenland text-greenland-lg font-semibold text-foreground'>
              {t('shipping.title')}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className='mt-greenland space-y-greenland-xl p-greenland-xl'>
          <div className='space-y-greenland'>
            <Label htmlFor='fullName' className='text-greenland-sm font-medium text-foreground'>
              {t('shipping.fullName.label')} <span className='text-destructive'>*</span>
            </Label>
            <Input
              id='fullName'
              type='text'
              placeholder={t('shipping.fullName.placeholder')}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              disabled={isLoading}
              className='border-border bg-background text-foreground'
            />
          </div>

          <div className='space-y-greenland-sm'>
            <Label htmlFor='street' className='text-greenland-sm font-medium text-foreground'>
              {t('shipping.street.label')} <span className='text-destructive'>*</span>
            </Label>
            <Input
              id='street'
              type='text'
              placeholder={t('shipping.street.placeholder')}
              value={street}
              onChange={(e) => setStreet(e.target.value)}
              required
              disabled={isLoading}
              className='mt-greenland-sm border-border bg-background text-foreground'
            />
          </div>

          <div className='grid grid-cols-1 gap-greenland-lg md:grid-cols-3'>
            <div className='space-y-greenland-sm'>
              <Label htmlFor='city' className='text-greenland-sm font-medium text-foreground'>
                {t('shipping.city.label')} <span className='text-destructive'>*</span>
              </Label>
              <Input
                id='city'
                type='text'
                placeholder={t('shipping.city.placeholder')}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
                disabled={isLoading}
                className='mt-greenland-sm border-border bg-background text-foreground'
              />
            </div>
            <div className='space-y-greenland-sm'>
              <Label htmlFor='province' className='text-greenland-sm font-medium text-foreground'>
                {t('shipping.province.label')} <span className='text-destructive'>*</span>
              </Label>
              <Select value={province} onValueChange={setProvince} disabled={isLoading}>
                <SelectTrigger className='mt-greenland-sm border-border bg-background text-foreground'>
                  <SelectValue placeholder={t('shipping.province.placeholder')} />
                </SelectTrigger>
                <SelectContent>
                  {(CHECKOUT.GOVERNORATES_BY_COUNTRY[country as keyof typeof CHECKOUT.GOVERNORATES_BY_COUNTRY] ||
                    CHECKOUT.GOVERNORATES_BY_COUNTRY[CHECKOUT.DEFAULT_COUNTRY]).map((gov) => (
                      <SelectItem key={gov} value={gov}>
                        {gov}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className='space-y-greenland-sm'>
              <Label htmlFor='country' className='text-greenland-sm font-medium text-foreground'>
                {t('shipping.country.label')} <span className='text-destructive'>*</span>
              </Label>
              <Input
                id='country'
                type='text'
                placeholder={t('shipping.country.placeholder')}
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                required
                disabled={isLoading}
                className='mt-greenland-sm border-border bg-background text-foreground'
              />
            </div>
          </div>

          <div className='grid grid-cols-1 gap-greenland-lg md:grid-cols-2'>
            <div className='space-y-greenland-sm'>
              <Label htmlFor='postalCode' className='text-greenland-sm font-medium text-foreground'>
                {t('shipping.postalCode.label')} <span className='text-destructive'>*</span>
              </Label>
              <Input
                id='postalCode'
                type='text'
                placeholder={t('shipping.postalCode.placeholder')}
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                required
                disabled={isLoading}
                className='mt-greenland-sm border-border bg-background text-foreground'
              />
            </div>
            <div className='space-y-greenland-sm'>
              <Label htmlFor='phoneNumberInput' className='text-greenland-sm font-medium text-foreground'>
                {t('shipping.phone.label')} <span className='text-destructive'>*</span>
              </Label>
              <TunisianPhoneInput
                id='phoneNumberInput'
                placeholder={t('shipping.phone.placeholder')}
                value={phoneNumber}
                onValueChange={setPhoneNumber}
                disabled={isLoading}
              />
              <p className='mt-greenland-sm text-greenland-xs text-muted-foreground'>
                {t('shipping.phone.hint')}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className='overflow-hidden border-border'>
        <CardHeader className='border-b border-border bg-muted px-greenland-xl py-greenland-lg'>
          <div className='flex items-center'>
            <div className='flex h-greenland-4xl w-greenland-4xl flex-shrink-0 items-center justify-center rounded-full bg-primary/10'>
              <FiUser className='h-4 w-4 text-primary' />
            </div>
            <CardTitle className='ml-greenland text-greenland-lg font-semibold text-foreground'>
              {t('billing.title')}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className='mt-greenland space-y-greenland-lg p-greenland-xl'>
          <div className='flex items-start gap-greenland-sm rounded-md border border-border bg-background p-greenland-lg transition-colors hover:bg-muted/40'>
            <Checkbox
              id='useShippingForBilling'
              checked={useShippingForBilling}
              onCheckedChange={(checked) => setUseShippingForBilling(Boolean(checked))}
              disabled={isLoading}
            />
            <div className='space-y-greenland-xs'>
              <Label htmlFor='useShippingForBilling' className='text-greenland-sm text-foreground'>
                {t('billing.sameAsShipping')}
              </Label>
              <p className='text-greenland-xs text-muted-foreground'>
                {t('billing.sameAsShippingHint', { default: 'Use the same address to speed up checkout.' })}
              </p>
            </div>
          </div>

          {!useShippingForBilling && (
            <div className='space-y-greenland border-t border-border pt-greenland'>
              <p className='text-greenland-sm text-muted-foreground'>
                {t('billing.comingSoon')}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className='overflow-hidden border-border'>
        <CardHeader className='border-b border-border bg-muted px-greenland-xl py-greenland-lg'>
          <div className='flex items-center'>
            <div className='flex h-greenland-4xl w-greenland-4xl flex-shrink-0 items-center justify-center rounded-full bg-primary/10'>
              <FiCreditCard className='h-4 w-4 text-primary' />
            </div>
            <CardTitle className='ml-greenland text-greenland-lg font-semibold text-foreground'>
              Payment Method
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className='mt-greenland p-greenland-xl'>
          <RadioGroup
            value={paymentMethod}
            onValueChange={(value) => setPaymentMethod(value as PaymentMethod)}
            className='space-y-greenland'
          >
            {/* Stripe option commented out but preserved */}
            {/* <div 
              className={`relative p-4 border-2 rounded-lg cursor-pointer transition-all duration-200 ${
                paymentMethod === 'STRIPE' 
                  ? 'border-primary bg-primary/5 ring-2 ring-primary/20' 
                  : 'border-border hover:border-muted-foreground hover:bg-muted'
              }`}
              onClick={() => !isLoading && setPaymentMethod('STRIPE')}
            >
              <div className="flex items-center">
                <RadioGroupItem
                  value="STRIPE"
                  id="stripe"
                  className="h-4 w-4 text-primary focus:ring-primary border-border"
                  disabled={isLoading}
                />
                <Label htmlFor="stripe" className="ml-3 flex items-center cursor-pointer">
                  <FiCreditCard className="h-5 w-5 mr-2 text-muted-foreground" />
                  <span className="font-medium text-foreground">Pay securely with Credit Card (via Stripe)</span>
                </Label>
              </div>
              {paymentMethod === 'STRIPE' && (
                <div className="absolute top-2 right-2">
                  <FiCheck className="h-5 w-5 text-primary" />
                </div>
              )}
            </div> */}

            {/* COD Payment Option */}
            <Label
              htmlFor='cod'
              className={`relative flex cursor-pointer items-center rounded-lg border-2 p-greenland-lg transition-all duration-200 ${paymentMethod === 'COD'
                  ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                  : 'border-border hover:border-muted-foreground hover:bg-muted'
                }`}
            >
              <RadioGroupItem
                value='COD'
                id='cod'
                className='h-4 w-4 border-border text-primary focus:ring-primary'
                disabled={isLoading}
              />
              <div className='ml-greenland flex items-center'>
                <FiShoppingCart className='mr-2 h-5 w-5 text-muted-foreground' />
                <span className='font-medium text-foreground'>Cash on Delivery</span>
              </div>
              {paymentMethod === 'COD' && (
                <div className='absolute right-2 top-2'>
                  <FiCheck className='h-5 w-5 text-primary' />
                </div>
              )}
            </Label>
          </RadioGroup>
        </CardContent>
      </Card>
    </div>
  )
}
