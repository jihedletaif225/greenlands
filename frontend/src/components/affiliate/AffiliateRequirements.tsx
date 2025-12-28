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
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Application Requirements
          </h2>
          <p className="text-lg text-gray-600">
            To ensure quality partnerships, we have the following requirements
          </p>
        </div>
        
        <div className="bg-blue-50 rounded-lg p-6">
          <div className="flex items-start space-x-3 mb-4">
            <AlertCircle className="w-6 h-6 text-blue-600 mt-1" />
            <div>
              <h3 className="text-lg font-semibold text-blue-900 mb-2">
                Before You Apply
              </h3>
              <p className="text-blue-800 mb-4">
                Please ensure you meet these requirements:
              </p>
            </div>
          </div>
          
          <ul className="space-y-3">
            {requirements.map((requirement, index) => (
              <li key={index} className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
                <span className="text-blue-800">{requirement}</span>
              </li>
            ))}
          </ul>
          
          <div className="mt-6 p-4 bg-blue-100 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>Note:</strong> Applications are typically reviewed within 2-3 business days. 
              We'll notify you via email once your application has been processed.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}