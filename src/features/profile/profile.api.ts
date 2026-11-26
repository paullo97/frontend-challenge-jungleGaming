import { api } from '../../lib/api'
import type { ChangePasswordPayload, CollectorProfile, CollectorWallet, UpdateProfilePayload, WalletPayload } from './profile.types'

export async function getProfile() {
  const { data } = await api.get<CollectorProfile>('/profile')
  return data
}

export async function updateProfile(payload: UpdateProfilePayload) {
  const { data } = await api.put<CollectorProfile>('/profile', payload)
  return data
}

export async function changePassword(payload: ChangePasswordPayload) {
  const { data } = await api.put<{ changed: true }>('/profile/password', payload)
  return data
}

export async function getWallets() {
  const { data } = await api.get<CollectorWallet[]>('/wallets')
  return data
}

export async function createWallet(payload: WalletPayload) {
  const { data } = await api.post<CollectorWallet>('/wallets', payload)
  return data
}

export async function updateWallet(walletId: string, payload: Partial<WalletPayload>) {
  const { data } = await api.patch<CollectorWallet>(`/wallets/${walletId}`, payload)
  return data
}

export async function deleteWallet(walletId: string) {
  await api.delete(`/wallets/${walletId}`)
}
