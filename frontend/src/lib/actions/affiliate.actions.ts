'use server'

import { getSession } from '@/lib/actions/auth.actions'
import { getAccessToken } from '@/lib/utils/cookie-handler'
import { AffiliateApplication, AffiliateStatus } from '@/types'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1'

export interface AffiliateApplicationForm {
  website_urls: string[]
  traffic_source: string
  content_type?: string
  phone_number: string
  payee_name: string
}

// Get current user's affiliate application status
export async function getAffiliateStatus(): Promise<AffiliateStatus> {
  try {
    const user = await getSession()
    
    if (!user) {
      return 'NONE'
    }

    // If user role is AFFILIATE, they are approved
    if (user.role === 'AFFILIATE') {
      return 'APPROVED'
    }

    // Get access token from cookies for API call
    const accessToken = await getAccessToken()
    
    if (!accessToken) {
      return 'NONE'
    }

    // Make API call to get affiliate status
    const response = await fetch(`${API_URL}/affiliates/status/`, {
      headers: {
        'Cookie': `access_token=${accessToken}`,
      },
      cache: 'no-store',
    })

    if (!response.ok) {
      // If API call fails, fall back to user session data
      return user.affiliate_status || 'NONE'
    }

    const data = await response.json()
    return data.status || 'NONE'
  } catch (error) {
    console.error('Error fetching affiliate status:', error)
    // Fall back to user session data
    const currentUser = await getSession()
    return currentUser?.affiliate_status || 'NONE'
  }
}

// Submit affiliate application
export async function submitAffiliateApplication(formData: AffiliateApplicationForm) {
  try {
    const user = await getSession()
    if (!user) {
      return { error: 'You must be logged in to submit an application.' }
    }

    // Validate required fields
    if (!formData.website_urls || formData.website_urls.length === 0 || !formData.website_urls[0]) {
      return { error: 'At least one website URL is required.' }
    }

    if (!formData.traffic_source) {
      return { error: 'Please select a traffic source.' }
    }

    if (!formData.phone_number) {
      return { error: 'Phone number is required.' }
    }

    if (!formData.payee_name) {
      return { error: 'Payee name is required.' }
    }

    // Get access token from cookies
    const accessToken = await getAccessToken()
    
    if (!accessToken) {
      return { error: 'Authentication required. Please log in again.' }
    }

    // Test backend connectivity first
    try {
      const testResponse = await fetch(`${API_URL}/affiliates/status/`, {
        method: 'GET',
        headers: {
          'Cookie': `access_token=${accessToken}`,
        },
      })
      console.log('Backend connectivity test:', testResponse.status)
    } catch (connectError) {
      console.log('Backend connectivity failed:', connectError)
      return { error: 'Cannot connect to backend server. Please ensure the Django server is running on http://localhost:8000' }
    }

    // Make API call to backend
    console.log('Submitting to:', `${API_URL}/affiliates/application/`)
    console.log('Form data:', formData)
    
    const response = await fetch(`${API_URL}/affiliates/application/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': `access_token=${accessToken}`,
      },
      body: JSON.stringify(formData),
    })

    console.log('Response status:', response.status)
    console.log('Response headers:', Object.fromEntries(response.headers.entries()))

    if (!response.ok) {
      const responseText = await response.text()
      console.log('Error response text:', responseText)
      
      let errorData: Record<string, unknown> = {}
      try {
        errorData = JSON.parse(responseText) as Record<string, unknown>
      } catch {
        console.log('Could not parse error response as JSON')
      }
      
      // Provide more specific error messages based on status code
      let errorMessage = 'Failed to submit application.'
      
      if (response.status === 404) {
        errorMessage = 'Backend service not found. Please ensure the Django server is running.'
      } else if (response.status === 401) {
        errorMessage = 'Authentication failed. Please log in again.'
      } else if (response.status === 403) {
        errorMessage = 'Permission denied. Please check your account status.'
      } else if (response.status === 400) {
        // Handle validation errors
        if (Array.isArray(errorData.website_urls)) {
          errorMessage = `Website URLs: ${errorData.website_urls.join(', ')}`
        } else if (Array.isArray(errorData.traffic_source)) {
          errorMessage = `Traffic Source: ${errorData.traffic_source.join(', ')}`
        } else if (Array.isArray(errorData.phone_number)) {
          errorMessage = `Phone Number: ${errorData.phone_number.join(', ')}`
        } else if (Array.isArray(errorData.payee_name)) {
          errorMessage = `Payee Name: ${errorData.payee_name.join(', ')}`
        } else {
          errorMessage = (errorData.error as string) || (errorData.detail as string) || (errorData.message as string) || 'Invalid form data.'
        }
      } else if (response.status >= 500) {
        errorMessage = 'Server error. Please try again later or contact support.'
      } else {
        errorMessage = (errorData.error as string) || (errorData.detail as string) || (errorData.message as string) || 
                      `Server error: ${response.status} ${response.statusText}`
      }
      
      return { error: errorMessage }
    }

    return { 
      success: true, 
      message: 'Application submitted successfully. You will receive an email notification once reviewed.' 
    }
  } catch (error) {
    console.error('Error submitting affiliate application:', error)
    return { error: 'Network error. Please try again.' }
  }
}

// Get affiliate application details
export async function getAffiliateApplication(): Promise<AffiliateApplication | null> {
  try {
    const user = await getSession()
    
    if (!user) {
      return null
    }

    // Get access token from cookies
    const accessToken = await getAccessToken()
    
    if (!accessToken) {
      return null
    }

    // Make API call to get application details
    const response = await fetch(`${API_URL}/affiliates/application/`, {
      headers: {
        'Cookie': `access_token=${accessToken}`,
      },
      cache: 'no-store',
    })

    if (!response.ok) {
      if (response.status === 404) {
        // No application found
        return null
      }
      throw new Error('Failed to fetch application')
    }

    return await response.json()
  } catch (error) {
    console.error('Error fetching affiliate application:', error)
    return null
  }
}

// Check if user can access affiliate features (approved affiliates only)
export async function canAccessAffiliateFeatures(): Promise<boolean> {
  const status = await getAffiliateStatus()
  return status === 'APPROVED'
}