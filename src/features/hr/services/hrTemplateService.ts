import axios from 'axios'
import apiClient from '../../../services/apiClient'

export type HrTemplateType = 'offer' | 'joining'

export type HrTemplateRecord = {
  type: HrTemplateType
  file_name: string | null
  updated_at: string | null
  configured: boolean
}

export type HrTemplatePlacement = {
  id: string
  kind: 'employee_field' | 'static_text' | 'blank'
  field?: string
  text?: string
  page: number
  x: number
  y: number
  width: number
  height: number
  font_size: number
  color: string
  bold: boolean
}

type UploadResponse = {
  method: 'POST'
  file_field: 'file'
  key: string
  url: string
  fields: Record<string, string>
  expires_in: number
}

function apiError(error: unknown): Error {
  if (axios.isAxiosError<{ error?: unknown; message?: unknown }>(error)) {
    const message = error.response?.data?.error ?? error.response?.data?.message
    if (typeof message === 'string') return new Error(message)
  }
  if (error instanceof Error) return error
  return new Error('The HR template request failed. Please try again.')
}

const hrTemplateService = {
  async listTemplates(signal?: AbortSignal): Promise<HrTemplateRecord[]> {
    try {
      const { data } = await apiClient.get<{ data: HrTemplateRecord[] }>('/hr/templates', { signal })
      return data.data
    } catch (error) {
      throw apiError(error)
    }
  },

  async uploadTemplate(type: HrTemplateType, file: File): Promise<string> {
    try {
      const { data: upload } = await apiClient.post<UploadResponse>('/hr/templates/upload', {
        type,
        file_name: file.name,
        content_type: 'application/pdf',
        content_length: file.size,
      })

      const body = new FormData()
      for (const [name, value] of Object.entries(upload.fields)) {
        body.append(name, value)
      }
      body.append(upload.file_field, file)
      const response = await fetch(upload.url, { method: upload.method, body })
      if (!response.ok) {
        throw new Error(`The PDF upload failed (HTTP ${response.status}). Check the S3 bucket CORS settings and try again.`)
      }

      return upload.key
    } catch (error) {
      throw apiError(error)
    }
  },

  async configureTemplate(
    type: HrTemplateType,
    key: string,
    fileName: string,
    fieldLayout: HrTemplatePlacement[],
  ): Promise<void> {
    try {
      await apiClient.post('/hr/templates', {
        type,
        key,
        file_name: fileName,
        field_layout: fieldLayout,
      })
    } catch (error) {
      throw apiError(error)
    }
  },
}

export default hrTemplateService
