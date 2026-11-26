import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthSession } from '../auth/auth.queries'
import { nftQueryKey } from '../catalog/catalog.queries'
import type { CatalogResult } from '../catalog/catalog.types'
import type { NFTUpdatedEvent, OrderUpdatedEvent } from './realtime.types'
import { ordersStorageKey, readOrders } from '../cart/cart.storage'

const overrideKey = 'kurio.nft-overrides.v1'

export function RealtimeBridge() {
  const { data: session } = useAuthSession()
  const queryClient = useQueryClient()
  const versions = useRef(new Map<string, number>())

  useEffect(() => {
    const userId = session?.user.id
    if (!userId) return
    let active = true
    let connectedSocket: typeof import('../../lib/socket').socket | undefined
    let onOrderCreated: ((event: Event) => void) | undefined
    let onConnect: (() => void) | undefined

    const onNFTUpdated = (event: NFTUpdatedEvent) => {
      const currentVersion = versions.current.get(event.id) ?? 0
      if (!Number.isInteger(event.version) || event.version <= currentVersion) return
      versions.current.set(event.id, event.version)
      queryClient.setQueriesData<CatalogResult>({ queryKey: ['nfts'] }, (catalog) => catalog ? ({
        ...catalog,
        items: catalog.items.map((item) => item.id === event.id ? { ...item, ...(event.price ? { price: event.price } : {}), ...(event.available !== undefined ? { available: event.available } : {}) } : item),
      }) : catalog)
      queryClient.setQueryData(nftQueryKey(event.id), (item: Record<string, unknown> | undefined) => item ? {
        ...item,
        ...(event.price ? { price: event.price } : {}),
        ...(event.available !== undefined ? { available: event.available } : {}),
      } : item)
      try {
        const overrides = JSON.parse(localStorage.getItem(overrideKey) ?? '{}') as Record<string, unknown>
        overrides[event.id] = { version: event.version, price: event.price, available: event.available }
        localStorage.setItem(overrideKey, JSON.stringify(overrides))
      } catch {
        localStorage.setItem(overrideKey, JSON.stringify({ [event.id]: event }))
      }
      window.dispatchEvent(new CustomEvent('kurio:nft-updated', { detail: event }))
    }

    const onOrderUpdated = (event: OrderUpdatedEvent) => {
      if (event.userId !== userId || !Number.isInteger(event.version)) return
      const current = readOrders(userId)
      const previous = current.find((order) => order.id === event.id)
      if (!previous || event.version <= (previous.version ?? 0)) return
      const next = current.map((order) => order.id === event.id ? { ...order, status: event.status, version: event.version, transactionId: event.transactionId ?? order.transactionId } : order)
      localStorage.setItem(ordersStorageKey(userId), JSON.stringify(next))
      queryClient.setQueryData(['order', event.id], next.find((order) => order.id === event.id))
      window.dispatchEvent(new CustomEvent('kurio:order-updated', { detail: event }))
    }

    // Load Socket.IO after the MSW worker has started so its WebSocket
    // interceptor can patch the constructor before socket.io-client captures it.
    void import('../../lib/socket').then(({ socket }) => {
      if (!active) return
      connectedSocket = socket
      const scenario = import.meta.env.DEV ? sessionStorage.getItem('kurio.test-scenario') : null
      onConnect = () => {
        socket.emit('client:subscribe', { userId, scenario })
        readOrders(userId).filter((order) => order.status === 'pending').forEach((order) => {
          socket.emit('client:subscribe', { userId, scenario, orderId: order.id })
        })
      }
      onOrderCreated = (event: Event) => {
        const order = (event as CustomEvent<{ id: string }>).detail
        if (order?.id) socket.emit('client:subscribe', { userId, scenario, orderId: order.id })
      }
      socket.auth = { userId }
      socket.on('nft.updated', onNFTUpdated)
      socket.on('order.updated', onOrderUpdated)
      socket.on('connect', onConnect)
      window.addEventListener('kurio:order-created', onOrderCreated)
      socket.connect()
      connectedSocket = socket
      if (!active) window.removeEventListener('kurio:order-created', onOrderCreated)
    })

    return () => {
      active = false
      if (onOrderCreated) window.removeEventListener('kurio:order-created', onOrderCreated)
      connectedSocket?.off('nft.updated', onNFTUpdated)
      connectedSocket?.off('order.updated', onOrderUpdated)
      if (onConnect) connectedSocket?.off('connect', onConnect)
      connectedSocket?.disconnect()
    }
  }, [queryClient, session?.user.id])

  return null
}
