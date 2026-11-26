import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { sessionQueryKey } from '../auth/auth.queries'
import type { AuthSession } from '../auth/auth.types'
import { changePassword, createWallet, deleteWallet, getProfile, getWallets, updateProfile, updateWallet } from './profile.api'
import type { ChangePasswordPayload, CollectorProfile, CollectorWallet, UpdateProfilePayload, WalletPayload } from './profile.types'

export const profileQueryKey = (userId: string) => ['profile', userId] as const
export const walletsQueryKey = (userId: string) => ['wallets', userId] as const

export function useProfile(userId?: string) {
  return useQuery({
    queryKey: profileQueryKey(userId ?? 'signed-out'),
    queryFn: getProfile,
    enabled: Boolean(userId),
    meta: { requiresAuth: true },
  })
}

export function useUpdateProfile(userId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: UpdateProfilePayload) => updateProfile(payload),
    onSuccess: (profile: CollectorProfile) => {
      queryClient.setQueryData(profileQueryKey(userId), profile)
      queryClient.setQueryData<AuthSession | null>(sessionQueryKey, (session) => session ? {
        ...session,
        user: { ...session.user, name: profile.displayName, email: profile.email },
      } : session)
    },
  })
}

export function useChangePassword() {
  return useMutation({ mutationFn: (payload: ChangePasswordPayload) => changePassword(payload) })
}

export function useWallets(userId?: string) {
  return useQuery({
    queryKey: walletsQueryKey(userId ?? 'signed-out'),
    queryFn: getWallets,
    enabled: Boolean(userId),
    meta: { requiresAuth: true },
  })
}

export function useCreateWallet(userId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: WalletPayload) => createWallet(payload),
    onSuccess: (wallet: CollectorWallet) => {
      queryClient.setQueryData<CollectorWallet[]>(walletsQueryKey(userId), (wallets = []) => [
        ...(wallet.isPrimary ? wallets.map((item) => ({ ...item, isPrimary: false, kind: 'secundaria' as const })) : wallets),
        wallet,
      ])
    },
  })
}

export function useUpdateWallet(userId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ walletId, payload }: { walletId: string; payload: Partial<WalletPayload> }) => updateWallet(walletId, payload),
    onSuccess: (updatedWallet: CollectorWallet) => {
      queryClient.setQueryData<CollectorWallet[]>(walletsQueryKey(userId), (wallets = []) => wallets.map((wallet) => ({
        ...wallet,
        ...(updatedWallet.isPrimary ? { isPrimary: false, kind: 'secundaria' as const } : {}),
        ...(wallet.id === updatedWallet.id ? updatedWallet : {}),
      })))
    },
  })
}

export function useDeleteWallet(userId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (walletId: string) => deleteWallet(walletId),
    onSuccess: (_, walletId) => {
      queryClient.setQueryData<CollectorWallet[]>(walletsQueryKey(userId), (wallets = []) => wallets.filter((wallet) => wallet.id !== walletId))
    },
  })
}
