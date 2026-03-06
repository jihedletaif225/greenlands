'use client'

import { Check } from 'lucide-react'

export default function AffiliateBenefits() {
  const benefits = [
    'Competitive commission rates up to 10%',
    'Monthly payments via PayPal or bank transfer',
    'Real-time tracking and reporting',
    'Marketing materials and product images',
    'Dedicated affiliate support team',
    'No minimum payout threshold',
    'Cookie duration of 30 days',
    'Access to exclusive promotions'
  ]

  return (
    <section className="py-16 bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold greenland-text-primary mb-4">
            Why Choose Our Affiliate Program?
          </h2>
          <p className="text-lg greenland-text-secondary">
            We provide everything you need to succeed as an affiliate partner
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {benefits.map((benefit, index) => (
            <div key={index} className="flex items-start space-x-3">
              <div className="bg-brand-primary/10 rounded-full p-1 mt-1">
                <Check className="w-4 h-4 text-brand-primary" />
              </div>
              <span className="greenland-text-secondary font-medium">{benefit}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

