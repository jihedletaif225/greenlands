'use client'

import { AlertCircle } from 'lucide-react'

export default function AffiliateRequirements() {
  const requirements = [
    'Active website, blog, or social media presence',
    'Quality content that aligns with our brand values',
    'Genuine audience engagement (no fake followers)',
    'Compliance with FTC disclosure guidelines',
    'No spam or unethical marketing practices'
  ]

  return (
    <section className="py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold greenland-text-primary mb-4">
            Application Requirements
          </h2>
          <p className="text-lg greenland-text-secondary">
            To ensure quality partnerships, we have the following requirements
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
          <div className="flex items-start space-x-3 mb-4">
            <AlertCircle className="w-6 h-6 text-brand-primary mt-1" />
            <div>
              <h3 className="text-lg font-bold greenland-text-primary mb-2">
                Before You Apply
              </h3>
              <p className="greenland-text-secondary mb-4">
                Please ensure you meet these requirements:
              </p>
            </div>
          </div>

          <ul className="space-y-3">
            {requirements.map((requirement, index) => (
              <li key={index} className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-brand-primary rounded-full mt-2"></div>
                <span className="greenland-text-secondary">{requirement}</span>
              </li>
            ))}
          </ul>

          <div className="mt-6 p-4 bg-gray-50 border-t border-gray-100">
            <p className="text-sm greenland-text-secondary">
              <strong>Note:</strong> Applications are typically reviewed within 2-3 business days.
              We'll notify you via email once your application has been processed.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}