'use client'

import { Button } from '@/components/ui/button'
import { TrendingUp, Users, DollarSign } from 'lucide-react'

export default function AffiliateHero() {
  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto text-center">
        <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
          Join Our Affiliate Program
        </h1>
        <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
          Earn competitive commissions by promoting quality products to your audience. 
          Join thousands of successful affiliates worldwide.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-12">
          <div className="text-center">
            <div className="bg-blue-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <DollarSign className="w-8 h-8 text-blue-600" />
            </div>
            <h3 className="text-xl font-semibold mb-2">High Commissions</h3>
            <p className="text-gray-600">Earn up to 10% commission on every sale you generate</p>
          </div>
          
          <div className="text-center">
            <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <TrendingUp className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Real-time Tracking</h3>
            <p className="text-gray-600">Monitor your performance with detailed analytics</p>
          </div>
          
          <div className="text-center">
            <div className="bg-purple-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-purple-600" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Dedicated Support</h3>
            <p className="text-gray-600">Get help from our affiliate success team</p>
          </div>
        </div>
      </div>
    </section>
  )
}