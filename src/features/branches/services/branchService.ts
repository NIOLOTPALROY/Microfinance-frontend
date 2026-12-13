import axios from 'axios'
import apiClient from '../../../services/apiClient'

export type BranchRecord = {
  id: string
  code: string
  name: string
  is_default: boolean
  is_active: boolean
  created_at: string
  updated_at: string
}

type BranchListResponse = { data: BranchRecord[] }
type BranchItemResponse = { branch: BranchRecord }

function apiError(error: unknown): Error {
  if (axios.isAxiosError<{ error?: unknown; message?: unknown }>(error)) {
    const message = error.response?.data?.error ?? error.response?.data?.message
    if (typeof message === 'string') return new Error(message)
  }
  if (error instanceof Error) return error
  return new Error('The branch request failed. Please try again.')
}

async function request<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation()
  } catch (error) {
    throw apiError(error)
  }
}

const branchService = {
  async list(signal?: AbortSignal) {
    return request(async () => (await apiClient.get<BranchListResponse>('/branches', { signal })).data.data)
  },

  async create(input: { code: string; name: string }) {
    return request(async () => (await apiClient.post<BranchItemResponse>('/branches', input)).data.branch)
  },

  async update(id: string, input: { code?: string; name?: string; is_active?: boolean }) {
    return request(async () => (await apiClient.patch<BranchItemResponse>(`/branches/${encodeURIComponent(id)}`, input)).data.branch)
  },

  async delete(id: string) {
    return request(async () => {
      await apiClient.delete(`/branches/${encodeURIComponent(id)}`)
    })
  },
}

export default branchService
