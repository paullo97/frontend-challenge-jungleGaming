import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getSession, registerAccount } from './auth.api'
import type { RegisterPayload } from './auth.types'

export const sessionQueryKey = ['auth', 'session'] as const

export function useAuthSession() {
  return useQuery({
    queryKey: sessionQueryKey,
    queryFn: getSession,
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
