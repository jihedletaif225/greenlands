'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { submitAffiliateApplication } from '@/lib/actions/affiliate.actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AffiliateStatus } from '@/types'

interface Props {
  currentStatus: AffiliateStatus
}

export default function AffiliateApplicationForm({ currentStatus }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    website_urls: [''],
    traffic_source: '',
    content_type: '',
    phone_number: '',
    payee_name: ''
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      // Filter out empty URLs
      const cleanedUrls = formData.website_urls.filter(url => url.trim() !== '')
      
      const result = await submitAffiliateApplication({
        ...formData,
        website_urls: cleanedUrls
      })

      if (result.error) {
        setError(result.error)
      } else {
        setError(null)
        alert('Application submitted successfully! You will receive an email notification once reviewed.')
        router.push('/')
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  const handleUrlChange = (index: number, value: string) => {
    const newUrls = [...formData.website_urls]
    newUrls[index] = value
    setFormData(prev => ({
      ...prev,
      website_urls: newUrls
    }))
  }

  const addUrlField = () => {
    setFormData(prev => ({
      ...prev,
      website_urls: [...prev.website_urls, '']
    }))
  }

  const removeUrlField = (index: number) => {
    if (formData.website_urls.length > 1) {
      const newUrls = formData.website_urls.filter((_, i) => i !== index)
      setFormData(prev => ({
        ...prev,
        website_urls: newUrls
      }))
    }
  }

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>
          {currentStatus === 'REJECTED' ? 'Reapply for' : 'Apply for'} Affiliate Program
        </CardTitle>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Website URLs - Required, Multiple */}
          <div>
            <Label>Website/Social Media URLs <span className="text-red-500">*</span></Label>
            <p className="text-sm text-gray-600 mb-3">
              Add your website, Facebook page, YouTube channel, Instagram, or other social media links
            </p>
            {formData.website_urls.map((url, index) => (
              <div key={index} className="flex gap-2 mb-2">
                <Input
                  type="url"
                  value={url}
                  onChange={(e) => handleUrlChange(index, e.target.value)}
                  placeholder="https://facebook.com/yourpage or https://youtube.com/yourchannel"
                  required={index === 0}
                  className="flex-1"
                />
                {formData.website_urls.length > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => removeUrlField(index)}
                    className="px-3"
                  >
                    Remove
                  </Button>
                )}
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addUrlField}
              className="mt-2"
            >
              Add Another URL
            </Button>
          </div>

          {/* Traffic Source - Radio buttons */}
          <div>
            <Label>Primary Traffic Source <span className="text-red-500">*</span></Label>
            <div className="grid grid-cols-2 gap-3 mt-3">
              {[
                { value: 'FACEBOOK', label: 'Facebook' },
                { value: 'YOUTUBE', label: 'YouTube' },
                { value: 'INSTAGRAM', label: 'Instagram' },
                { value: 'TIKTOK', label: 'TikTok' },
                { value: 'TWITTER', label: 'Twitter/X' },
                { value: 'WEBSITE', label: 'Website/Blog' },
                { value: 'EMAIL', label: 'Email Marketing' },
                { value: 'OTHER', label: 'Other' }
              ].map((option) => (
                <label key={option.value} className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="radio"
                    name="traffic_source"
                    value={option.value}
                    checked={formData.traffic_source === option.value}
                    onChange={handleChange}
                    required
                    className="text-blue-600"
                  />
                  <span className="text-sm">{option.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Phone Number - Required */}
          <div>
            <Label htmlFor="phone_number">Phone Number <span className="text-red-500">*</span></Label>
            <Input
              id="phone_number"
              name="phone_number"
              type="tel"
              value={formData.phone_number}
              onChange={handleChange}
              placeholder="+1 234 567 8900"
              required
            />
          </div>

          {/* Payee Name - Required */}
          <div>
            <Label htmlFor="payee_name">Payee Name <span className="text-red-500">*</span></Label>
            <Input
              id="payee_name"
              name="payee_name"
              type="text"
              value={formData.payee_name}
              onChange={handleChange}
              placeholder="Full name for payment processing"
              required
            />
            <p className="text-sm text-gray-600 mt-1">
              This name will be used for commission payments
            </p>
          </div>

          {/* Content Type - Optional */}
          <div>
            <Label htmlFor="content_type">Content Type (Optional)</Label>
            <Textarea
              id="content_type"
              name="content_type"
              value={formData.content_type}
              onChange={handleChange}
              placeholder="Describe the type of content you create (e.g., product reviews, tutorials, lifestyle content)"
              rows={3}
            />
          </div>

          <Button 
            type="submit" 
            className="w-full" 
            disabled={loading}
          >
            {loading ? 'Submitting...' : 'Submit Application'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}