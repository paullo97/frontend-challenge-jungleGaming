export interface AuthUser {
  id: string
  name: string
  email: string
  createdAt: string
}

export interface AuthSession {
  user: AuthUser
  expiresAt: string
}

export interface RegisterPayload {
  name: string
  email: string
  password: string
  guestCart?: { nftId: string; quantity: number }[]
}

export function isAuthSession(value: unknown): value is AuthSession {
  if (!value || typeof value !== 'object') return false
  const session = value as Partial<AuthSession>
  const user = session.user
  return Boolean(
    user &&
    typeof user.id === 'string' &&
    typeof user.name === 'string' &&
    typeof user.email === 'string' &&
    typeof user.createdAt === 'string' &&
    typeof session.expiresAt === 'string',
  )
}

export interface ApiErrorBody {
  error?: {
    code?: string
    message?: string
    field?: string
  }
}

export interface LoginPayload { 
  email: string
  password: string
  guestCart?: { nftId: string; quantity: number }[]
}
