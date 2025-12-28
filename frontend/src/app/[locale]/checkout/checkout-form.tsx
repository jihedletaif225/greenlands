'use client'

import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FiMapPin, FiUser, FiCreditCard, FiCheck, FiShoppingCart } from 'react-icons/fi';
import { PaymentMethod } from '@/types';
import { TunisianPhoneInput } from '../tunisian-phone-input';

// ✅ TUNISIA GOVERNORATES
const TUNISIA_GOVERNORATES = [
  'Ariana', 'Beja', 'Ben Arous', 'Bizerte', 'Gabes', 'Gafsa', 
  'Jendouba', 'Kairouan', 'Kasserine', 'Kebili', 'Kef', 'Mahdia', 
  'Manouba', 'Medenine', 'Monastir', 'Nabeul', 'Sfax', 'Sidi Bouzid', 
  'Siliana', 'Sousse', 'Tataouine', 'Tozeur', 'Tunis', 'Zaghouan'
];

interface CheckoutFormProps {
  formState: {
    fullName: string;
    street: string;
    city: string;
    province: string;
    country: string;
    postalCode: string;
    phoneNumber: string;
    useShippingForBilling: boolean;
    paymentMethod: PaymentMethod;
  };
  setFormState: {
    setFullName: React.Dispatch<React.SetStateAction<string>>;
    setStreet: React.Dispatch<React.SetStateAction<string>>;
    setCity: React.Dispatch<React.SetStateAction<string>>;
    setProvince: React.Dispatch<React.SetStateAction<string>>;
    setCountry: React.Dispatch<React.SetStateAction<string>>;
    setPostalCode: React.Dispatch<React.SetStateAction<string>>;
    setPhoneNumber: (value: string | undefined) => void;
    setUseShippingForBilling: React.Dispatch<React.SetStateAction<boolean>>;
    setPaymentMethod: React.Dispatch<React.SetStateAction<PaymentMethod>>;
  };
  isLoading: boolean;
}

export default function CheckoutForm({
  formState,
  setFormState,
  isLoading
}: CheckoutFormProps) {
  const {
    fullName,
    street,
    city,
    province,
    country,
    postalCode,
    phoneNumber,
    useShippingForBilling,
    paymentMethod
  } = formState;

  const {
    setFullName,
    setStreet,
    setCity,
    setProvince,
    setCountry,
    setPostalCode,
    setPhoneNumber,
    setUseShippingForBilling,
    setPaymentMethod
  } = setFormState;

  return (
    <div className="lg:col-span-2 space-y-6">
      {/* Shipping Information */}
      <Card className="overflow-hidden border-border">
        <CardHeader className="px-6 py-4 border-b border-border bg-muted">
          <div className="flex items-center">
            <div className="flex-shrink-0 w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
              <FiMapPin className="h-4 w-4 text-primary" />
            </div>
            <CardTitle className="ml-3 text-lg font-semibold text-foreground">Shipping Information</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-6 space-y-6">
          {/* Full Name */}
          <div>
            <Label htmlFor="fullName" className="text-sm font-medium text-foreground">
              Full Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="fullName"
              type="text"
              placeholder="Enter your full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              disabled={isLoading}
              className="mt-2 bg-background border-border text-foreground"
            />
          </div>

          {/* Street Address */}
          <div>
            <Label htmlFor="street" className="text-sm font-medium text-foreground">
              Street Address <span className="text-destructive">*</span>
            </Label>
            <Input
              id="street"
              type="text"
              placeholder="Enter your street address"
              value={street}
              onChange={(e) => setStreet(e.target.value)}
              required
              disabled={isLoading}
              className="mt-2 bg-background border-border text-foreground"
            />
          </div>

          {/* City, Province, Country Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="city" className="text-sm font-medium text-foreground">
                City <span className="text-destructive">*</span>
              </Label>
              <Input
                id="city"
                type="text"
                placeholder="Enter city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
                disabled={isLoading}
                className="mt-2 bg-background border-border text-foreground"
              />
            </div>
            <div>
              <Label htmlFor="province" className="text-sm font-medium text-foreground">
                Governorate <span className="text-destructive">*</span>
              </Label>
              <Select
                value={province}
                onValueChange={setProvince}
                disabled={isLoading}
              >
                <SelectTrigger className="mt-2 bg-background border-border text-foreground">
                  <SelectValue placeholder="Select governorate" />
                </SelectTrigger>
                <SelectContent>
                  {TUNISIA_GOVERNORATES.map((gov) => (
                    <SelectItem key={gov} value={gov}>
                      {gov}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="country" className="text-sm font-medium text-foreground">
                Country <span className="text-destructive">*</span>
              </Label>
              <Input
                id="country"
                type="text"
                placeholder="Enter country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                required
                disabled={isLoading}
                className="mt-2 bg-background border-border text-foreground"
              />
            </div>
          </div>

          {/* Postal Code and Phone Number Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="postalCode" className="text-sm font-medium text-foreground">
                Postal Code <span className="text-destructive">*</span>
              </Label>
              <Input
                id="postalCode"
                type="text"
                placeholder="Enter postal code"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                required
                disabled={isLoading}
                className="mt-2 bg-background border-border text-foreground"
              />
            </div>
            <div>
              <Label htmlFor="phoneNumberInput" className="text-sm font-medium text-foreground">
                Phone Number <span className="text-destructive">*</span>
              </Label>
               <TunisianPhoneInput
              id="phoneNumberInput"
              placeholder="Enter phone number"
              value={phoneNumber}
              onValueChange={setPhoneNumber}
              disabled={isLoading}
            />
              <p className="mt-2 text-xs text-muted-foreground">Needed for delivery confirmation</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Billing Information */}
      <Card className="overflow-hidden border-border">
        <CardHeader className="px-6 py-4 border-b border-border bg-muted">
          <div className="flex items-center">
            <div className="flex-shrink-0 w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
              <FiUser className="h-4 w-4 text-primary" />
            </div>
            <CardTitle className="ml-3 text-lg font-semibold text-foreground">Billing Information</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          <div className="flex items-start mb-4">
            <input
              id="useShippingForBilling"
              name="useShippingForBilling"
              type="checkbox"
              className="h-4 w-4 text-primary focus:ring-primary border-border rounded mt-1"
              checked={useShippingForBilling}
              onChange={(e) => setUseShippingForBilling(e.target.checked)}
              disabled={isLoading}
            />
            <Label htmlFor="useShippingForBilling" className="ml-3 text-sm text-foreground">
              Billing address is the same as shipping address
            </Label>
          </div>

          {!useShippingForBilling && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">Billing address fields would go here if different from shipping</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payment Method */}
      <Card className="overflow-hidden border-border">
        <CardHeader className="px-6 py-4 border-b border-border bg-muted">
          <div className="flex items-center">
            <div className="flex-shrink-0 w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
              <FiCreditCard className="h-4 w-4 text-primary" />
            </div>
            <CardTitle className="ml-3 text-lg font-semibold text-foreground">Payment Method</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          <RadioGroup
            value={paymentMethod}
            onValueChange={(value) => setPaymentMethod(value as PaymentMethod)}
            className="space-y-4"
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
            <div 
              className={`relative p-4 border-2 rounded-lg cursor-pointer transition-all duration-200 ${
                paymentMethod === 'COD' 
                  ? 'border-primary bg-primary/5 ring-2 ring-primary/20' 
                  : 'border-border hover:border-muted-foreground hover:bg-muted'
              }`}
              onClick={() => !isLoading && setPaymentMethod('COD')}
            >
              <div className="flex items-center">
                <RadioGroupItem
                  value="COD"
                  id="cod"
                  className="h-4 w-4 text-primary focus:ring-primary border-border"
                  disabled={isLoading}
                />
                <Label htmlFor="cod" className="ml-3 flex items-center cursor-pointer">
                  <FiShoppingCart className="h-5 w-5 mr-2 text-muted-foreground" />
                  <span className="font-medium text-foreground">Cash on Delivery</span>
                </Label>
              </div>
              {paymentMethod === 'COD' && (
                <div className="absolute top-2 right-2">
                  <FiCheck className="h-5 w-5 text-primary" />
                </div>
              )}
            </div>
          </RadioGroup>
        </CardContent>
      </Card>
    </div>
  );
}