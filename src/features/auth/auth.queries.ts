import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getSession, loginAccount, logout, registerAccount } from './auth.api'
import type { LoginPayload, RegisterPayload } from './auth.types'

export const sessionQueryKey = ['auth', 'session'] as const

export function useAuthSession() {
  return useQuery({
    queryKey: sessionQueryKey,
    queryFn: getSession,
    meta: { requiresAuth: true },
    staleTime: 60_000,
    retry: false,
  })
}

export function useRegisterAccount() {
  const queryClient = useQueryClient()

  return useMutation({
    gcTime: 0,
    mutationFn: (payload: RegisterPayload) => registerAccount(payload),
    onSuccess: (session) => {
      queryClient.setQueryData(sessionQueryKey, session)
    },
  })
}

export function useLoginAccount() { 
  const queryClient = useQueryClient()

  return useMutation({
    gcTime: 0,
    mutationFn: (payload: LoginPayload) => loginAccount(payload),
    onSuccess: (session) => {
      queryClient.setQueryData(sessionQueryKey, session)
    }
  })
}

export function useLogoutAccount() {
  const queryClient = useQueryClient()

  return useMutation({
    gcTime: 0,
    mutationFn: logout,
    onSuccess: async () => {
      const isPrivateQuery = (query: { meta: Record<string, unknown> | undefined }) => query.meta?.requiresAuth === true
      const isSessionQuery = (query: { queryKey: readonly unknown[] }) =>
        query.queryKey.length === 2 && query.queryKey[0] === 'auth' && query.queryKey[1] === 'session'

      await queryClient.cancelQueries({ predicate: isPrivateQuery })
      queryClient.removeQueries({ predicate: (query) => isPrivateQuery(query) && !isSessionQuery(query) })
      queryClient.setQueryData(sessionQueryKey, null)
    },
  })
}
