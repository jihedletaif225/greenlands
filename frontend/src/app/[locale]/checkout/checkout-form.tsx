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

// validation
import { useFormContext, Controller } from 'react-hook-form'
import { CheckoutFormSchema } from '@/lib/validator'
import * as z from 'zod'

interface CheckoutFormProps {
  isLoading: boolean
}

export default function CheckoutForm({
  isLoading,
}: CheckoutFormProps) {
  const t = useTranslations('Checkout')
  const { register, control, watch, formState: { errors } } = useFormContext<z.infer<typeof CheckoutFormSchema>>()

  const country = watch('country')
  const useShippingForBilling = watch('useShippingForBilling')
  const paymentMethod = watch('paymentMethod')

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
              {...register('fullName')}
              disabled={isLoading}
              className='border-border bg-background text-foreground'
            />
            {errors.fullName && <p className="text-destructive text-sm mt-1">{errors.fullName.message}</p>}
          </div>

          <div className='space-y-greenland-sm'>
            <Label htmlFor='street' className='text-greenland-sm font-medium text-foreground'>
              {t('shipping.street.label')} <span className='text-destructive'>*</span>
            </Label>
            <Input
              id='street'
              type='text'
              placeholder={t('shipping.street.placeholder')}
              {...register('street')}
              disabled={isLoading}
              className='mt-greenland-sm border-border bg-background text-foreground'
            />
            {errors.street && <p className="text-destructive text-sm mt-1">{errors.street.message}</p>}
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
                {...register('city')}
                disabled={isLoading}
                className='mt-greenland-sm border-border bg-background text-foreground'
              />
              {errors.city && <p className="text-destructive text-sm mt-1">{errors.city.message}</p>}
            </div>
            <div className='space-y-greenland-sm'>
              <Label htmlFor='province' className='text-greenland-sm font-medium text-foreground'>
                {t('shipping.province.label')} <span className='text-destructive'>*</span>
              </Label>
              <Controller
                control={control}
                name="province"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange} disabled={isLoading}>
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
                )}
              />
              {errors.province && <p className="text-destructive text-sm mt-1">{errors.province.message}</p>}
            </div>
            <div className='space-y-greenland-sm'>
              <Label htmlFor='country' className='text-greenland-sm font-medium text-foreground'>
                {t('shipping.country.label')} <span className='text-destructive'>*</span>
              </Label>
              <Input
                id='country'
                type='text'
                placeholder={t('shipping.country.placeholder')}
                {...register('country')}
                disabled={isLoading}
                className='mt-greenland-sm border-border bg-background text-foreground'
              />
              {errors.country && <p className="text-destructive text-sm mt-1">{errors.country.message}</p>}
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
                {...register('postalCode')}
                disabled={isLoading}
                className='mt-greenland-sm border-border bg-background text-foreground'
              />
              {errors.postalCode && <p className="text-destructive text-sm mt-1">{errors.postalCode.message}</p>}
            </div>
            <div className='space-y-greenland-sm'>
              <Label htmlFor='phoneNumberInput' className='text-greenland-sm font-medium text-foreground'>
                {t('shipping.phone.label')} <span className='text-destructive'>*</span>
              </Label>
              <Controller
                control={control}
                name="phoneNumber"
                render={({ field }) => (
                  <TunisianPhoneInput
                    id='phoneNumberInput'
                    placeholder={t('shipping.phone.placeholder')}
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={isLoading}
                  />
                )}
              />
              {errors.phoneNumber && <p className="text-destructive text-sm mt-1">{errors.phoneNumber.message}</p>}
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
          <div className='flex items-start gap-greenland-sm rounded-xl border border-border bg-background p-greenland-lg transition-all duration-200 hover:border-primary/50 hover:shadow-sm cursor-pointer'>
            <Controller
              control={control}
              name="useShippingForBilling"
              render={({ field }) => (
                <Checkbox
                  id='useShippingForBilling'
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={isLoading}
                />
              )}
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
          <Controller
            control={control}
            name="paymentMethod"
            render={({ field }) => (
              <RadioGroup
                value={field.value}
                onValueChange={field.onChange}
                className='space-y-greenland'
              >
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
            )}
          />
        </CardContent>
      </Card>
    </div>
  )
}
