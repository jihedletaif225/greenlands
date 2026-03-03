'use server'

import { getAccessToken, getSession } from '@/lib/actions/auth.actions'
import { AffiliateApplication, AffiliateStatus } from '@/types'
import { serverApi as api } from '@/lib/api/server'
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import { mapAffiliateStatsDTOToStats, mapAffiliateBalanceDTOToBalance, mapProductDTOToProduct } from '@/lib/api/mapping'
import * as Domain from '@/types'
import * as DTO from '@/types/api'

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

    const response = await api.get<{ status: AffiliateStatus }>(API_ENDPOINTS.AFFILIATE.STATUS)
    return response.data.status || 'NONE'
  } catch (error) {
    console.error('Error fetching affiliate status:', error)
    return 'NONE'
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

    // Make API call to backend
    await api.post(API_ENDPOINTS.AFFILIATE.APPLICATION, formData)

    return {
      success: true,
      message: 'Application submitted successfully. You will receive an email notification once reviewed.'
    }
  } catch (error: any) {
    console.error('Error submitting affiliate application:', error)
    const errorData = error.response?.data
    let errorMessage = 'Failed to submit application.'

    if (error.response?.status === 404) {
      errorMessage = 'Backend service not found. Please ensure the Django server is running.'
    } else if (error.response?.status === 401) {
      errorMessage = 'Authentication failed. Please log in again.'
    } else if (error.response?.status === 403) {
      errorMessage = 'Permission denied. Please check your account status.'
    } else if (error.response?.status === 400) {
      if (errorData) {
        const details = Object.entries(errorData)
          .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
          .join('; ')
        errorMessage = details || 'Invalid form data.'
      }
    } else if (error.response?.status && error.response.status >= 500) {
      errorMessage = 'Server error. Please try again later or contact support.'
    }
    return { error: errorMessage }
  }
}

// Get affiliate application details
export async function getAffiliateApplication(): Promise<AffiliateApplication | null> {
  try {
    const user = await getSession()
    if (!user) return null

    const response = await api.get<DTO.AffiliateApplicationRequest>(API_ENDPOINTS.AFFILIATE.APPLICATION)
    return response.data as unknown as AffiliateApplication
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

export async function getAffiliateDashboardData(
  range: string = '30d'
): Promise<{
  stats: Domain.AffiliateStats | null
  balance: Domain.AffiliateBalance | null
  reports: {
    summary: {
      orderedItems: number
      confirmedItems: number
      clicks: number | null
      conversionRate: number | null
    }
    rows: Array<{
      reference: string
      orderTotal: number
      commissionRate: number
      commissionAmount: number
      status: string
      productTitle: string
      createdAt: string
    }>
  } | null
  error: string | null
}> {
  try {
    const [statsResponse, balanceResponse, reportsResponse] = await Promise.all([
      api.get<DTO.AffiliateStatsDTO>(API_ENDPOINTS.AFFILIATE.DASHBOARD),
      api.get<DTO.AffiliateBalanceDTO>(API_ENDPOINTS.AFFILIATE.BALANCE),
      api.get<{
        summary: {
          ordered_items: number
          confirmed_items: number
          clicks: number | null
          conversion_rate: number | null
        }
        rows: Array<{
          reference: string
          order_total: string | number
          commission_rate: string | number
          commission_amount: string | number
          status: string
          product_title: string
          created_at: string
        }>
      }>(API_ENDPOINTS.AFFILIATE.REPORTS, { params: { range } }),
    ])

    return {
      stats: mapAffiliateStatsDTOToStats(statsResponse.data),
      balance: mapAffiliateBalanceDTOToBalance(balanceResponse.data),
      reports: {
        summary: {
          orderedItems: reportsResponse.data.summary.ordered_items,
          confirmedItems: reportsResponse.data.summary.confirmed_items,
          clicks: reportsResponse.data.summary.clicks,
          conversionRate: reportsResponse.data.summary.conversion_rate,
        },
        rows: reportsResponse.data.rows.map((row) => ({
          reference: row.reference,
          orderTotal: Number(row.order_total),
          commissionRate: Number(row.commission_rate),
          commissionAmount: Number(row.commission_amount),
          status: row.status,
          productTitle: row.product_title,
          createdAt: row.created_at,
        })),
      },
      error: null,
    }
  } catch (error: any) {
    const errorMessage = error?.response?.data?.detail || 'Failed to load affiliate data'
    return {
      stats: null,
      balance: null,
      reports: null,
      error: errorMessage,
    }
  }
}

export async function getAffiliateProducts(params: {
  page?: number
  pageSize?: number
}): Promise<{
  results: Domain.Product[]
  hasMore: boolean
  count: number
  error: string | null
}> {
  const page = params.page ?? 1
  const pageSize = params.pageSize ?? 20

  try {
    const response = await api.get<DTO.PaginatedResponse<DTO.ProductDTO>>(API_ENDPOINTS.PRODUCTS.BASE, {
      params: {
        affiliate_enabled: true,
        page,
        page_size: pageSize,
      },
    })

    const results = response.data.results.map(mapProductDTOToProduct)
    return {
      results,
      hasMore: !!response.data.next,
      count: response.data.count,
      error: null,
    }
  } catch (error: any) {
    const errorMessage = error?.response?.data?.detail || 'Failed to load products.'
    return {
      results: [],
      hasMore: false,
      count: 0,
      error: errorMessage,
    }
  }
}
