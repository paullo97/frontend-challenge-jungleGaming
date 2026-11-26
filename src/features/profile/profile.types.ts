export interface CollectorProfile {
  userId: string
  displayName: string
  username: string
  email: string
  ensName: string
  walletAlias: string
  avatarUrl: string | null
}

export type UpdateProfilePayload = Omit<CollectorProfile, 'userId'>

export interface ChangePasswordPayload {
  currentPassword: string
  newPassword: string
}

export type WalletNetwork = 'Ethereum' | 'Polygon' | 'Arbitrum' | 'Base'
export type WalletKind = 'principal' | 'secundaria'

export interface CollectorWallet {
  id: string
  name: string
  walletAlias: string
  address: string
  network: WalletNetwork
  ensName: string
  referralCode: string
  email: string
  kind: WalletKind
  isPrimary: boolean
}

export interface WalletPayload extends Omit<CollectorWallet, 'id' | 'isPrimary'> {
  isPrimary: boolean
}
