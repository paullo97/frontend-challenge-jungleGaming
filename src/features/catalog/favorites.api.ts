import { api } from '../../lib/api'

export async function getFavorites() {
  const { data } = await api.get<string[]>('/favorites')
  return data
}

export async function addFavorite(nftId: string) {
  const { data } = await api.post<string[]>('/favorites', { nftId })
  return data
}

export async function removeFavorite(nftId: string) {
  const { data } = await api.delete<string[]>(`/favorites/${encodeURIComponent(nftId)}`)
  return data
}
