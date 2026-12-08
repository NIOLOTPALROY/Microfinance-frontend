import type { CollectionPayment, CollectionRecord } from '../types'

export interface EmiCollectionApi {
  listCollections(): Promise<CollectionRecord[]>
  submitPayment(payload: Omit<CollectionPayment, 'transactionId' | 'receiptNumber' | 'submittedAt'>): Promise<CollectionPayment>
  verifyPayment(transactionId: string): Promise<void>
  rejectPayment(transactionId: string, reason: string): Promise<void>
}

export const emiCollectionApi: EmiCollectionApi = {
  async listCollections() {
    throw new Error('EMI collection API is not configured')
  },
  async submitPayment() {
    throw new Error('EMI collection API is not configured')
  },
  async verifyPayment() {
    throw new Error('EMI verification API is not configured')
  },
  async rejectPayment() {
    throw new Error('EMI verification API is not configured')
  },
}
