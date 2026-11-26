export interface NFTUpdatedEvent {
  id: string
  version: number
  price?: string
  available?: number
}

export interface OrderUpdatedEvent {
  id: string
  userId: string
  version: number
  status: 'pending' | 'confirmed' | 'rejected'
  transactionId?: string
}
