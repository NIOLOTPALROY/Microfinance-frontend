import axios from 'axios'
import apiClient from '../../../services/apiClient'

export type DashboardActivity = {
  date: string
  title: string
  detail: string
  tag: string
  tone: 'green' | 'blue' | 'purple'
}

export type DashboardSummary = {
  totalMembers: number
  totalDisbursed: number
  pendingApplications: number
  monthlyCollection: number
  membersChange: number
  disbursedChange: number
  pendingChange: number
  collectionChange: number
  financialSeries: Array<{
    month: string
    disbursement: number
    collection: number
    pending: number
  }>
  loanDistribution: { personal: number; group: number; business: number }
  branchPerformance: Array<{ name: string; amount: number }>
  recentActivities: DashboardActivity[]
}

export default async function getDashboardSummary(signal?: AbortSignal): Promise<DashboardSummary> {
  try {
    const response = await apiClient.get<DashboardSummary>('/dashboard-summary', { signal })
    const data = response.data
    if (!data || typeof data !== 'object') throw new Error('Dashboard summary was not returned.')
    return {
      ...data,
      totalMembers: Number(data.totalMembers ?? 0),
      totalDisbursed: Number(data.totalDisbursed ?? 0),
      pendingApplications: Number(data.pendingApplications ?? 0),
      monthlyCollection: Number(data.monthlyCollection ?? 0),
      membersChange: Number(data.membersChange ?? 0),
      disbursedChange: Number(data.disbursedChange ?? 0),
      pendingChange: Number(data.pendingChange ?? 0),
      collectionChange: Number(data.collectionChange ?? 0),
      financialSeries: Array.isArray(data.financialSeries) ? data.financialSeries : [],
      loanDistribution: data.loanDistribution ?? { personal: 0, group: 0, business: 0 },
      branchPerformance: Array.isArray(data.branchPerformance) ? data.branchPerformance : [],
      recentActivities: Array.isArray(data.recentActivities) ? data.recentActivities : [],
    }
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const data = error.response?.data as { error?: string; message?: string } | undefined
      throw new Error(data?.error || data?.message || error.message || 'Could not load dashboard summary.', { cause: error })
    }
    throw error
  }
}
