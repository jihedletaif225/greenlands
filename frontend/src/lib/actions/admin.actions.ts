'use server'

import axios from 'axios'
import { serverApi as api } from '@/lib/api/server'
import { AdminDashboardStats } from '@/types'
import { AdminDashboardStatsDTO } from '@/types/api'
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import { mapAdminDashboardStatsDTOToStats } from '@/lib/api/mapping'

export async function getAdminDashboardStats(): Promise<{
  stats: AdminDashboardStats | null
  error: string | null
}> {
  try {
    const response = await api.get<AdminDashboardStatsDTO>(API_ENDPOINTS.AUTH.DASHBOARD_ADMIN)
    return { stats: mapAdminDashboardStatsDTOToStats(response.data), error: null }
  } catch (error: unknown) {
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 403) {
        return {
          stats: null,
          error: 'Access Denied: You do not have permission to view admin data.',
        }
      }
      if (!error.response) {
        return {
          stats: null,
          error: 'Network Error: Backend unreachable via proxy.',
        }
      }
      return {
        stats: null,
        error: error.message || 'Could not load admin dashboard data.',
      }
    }
    return {
      stats: null,
      error: 'Could not load admin dashboard data.',
    }
  }
}
