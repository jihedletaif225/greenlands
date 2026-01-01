'use client'

import { Button } from '@/components/ui/button'
import { TrendingUp, Users, DollarSign } from 'lucide-react'

export default function AffiliateHero() {
  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto text-center">
        <h1 className="text-4xl md:text-6xl font-bold amazon-text-primary mb-6">
          Join Our Affiliate Program
        </h1>
        <p className="text-xl amazon-text-secondary mb-8 max-w-2xl mx-auto">
          Earn competitive commissions by promoting quality products to your audience.
          Join thousands of successful affiliates worldwide.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-12">
          <div className="text-center">
            <div className="bg-blue-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <DollarSign className="w-8 h-8 text-[var(--amazon-blue)]" />
            </div>
            <h3 className="text-xl font-bold amazon-text-primary mb-2">High Commissions</h3>
            <p className="amazon-text-secondary">Earn up to 10% commission on every sale you generate</p>
          </div>

          <div className="text-center">
            <div className="bg-green-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <TrendingUp className="w-8 h-8 text-[var(--amazon-green)]" />
            </div>
            <h3 className="text-xl font-bold amazon-text-primary mb-2">Real-time Tracking</h3>
            <p className="amazon-text-secondary">Monitor your performance with detailed analytics</p>
          </div>

          <div className="text-center">
            <div className="bg-[var(--amazon-orange)]/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-[var(--amazon-orange)]" />
            </div>
            <h3 className="text-xl font-bold amazon-text-primary mb-2">Dedicated Support</h3>
            <p className="amazon-text-secondary">Get help from our affiliate success team</p>
          </div>
        </div>
      </div>
    </section>
  )
}