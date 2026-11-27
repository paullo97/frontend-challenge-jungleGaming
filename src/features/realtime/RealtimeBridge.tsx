import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthSession } from '../auth/auth.queries'
import { nftQueryKey } from '../catalog/catalog.queries'
import type { CatalogResult } from '../catalog/catalog.types'
import type { NFTUpdatedEvent, OrderUpdatedEvent } from './realtime.types'
import { ordersStorageKey, pendingOrderStorageKey, readOrders } from '../cart/cart.storage'
import { getOrder } from '../cart/cart.api'
import { getNFT } from '../catalog/catalog.api'

const overrideKey = 'kurio.nft-overrides.v1'

export function RealtimeBridge() {
  const { data: session } = useAuthSession()
  const queryClient = useQueryClient()
  const versions = useRef(new Map<string, number>())
  const orderVersions = useRef(new Map<string, number>())

  useEffect(() => {
    const userId = session?.user.id
    if (!userId) return
    orderVersions.current.clear()
    let active = true
    let connectedSocket: typeof import('../../lib/socket').socket | undefined
    let onOrderCreated: ((event: Event) => void) | undefined
    let onConnect: (() => void) | undefined

    const onNFTUpdated = (event: NFTUpdatedEvent) => {
      if (!Number.isInteger(event.version) || event.version <= (versions.current.get(event.id) ?? 0)) return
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
      if (event.userId !== userId || !Number.isInteger(event.version) || event.version <= (orderVersions.current.get(event.id) ?? 0)) return
      const current = readOrders(userId)
      const previous = current.find((order) => order.id === event.id)
      if (!previous) return
      if (previous.status !== 'pending' && previous.status !== event.status) {
        orderVersions.current.set(event.id, event.version)
        return
      }
      orderVersions.current.set(event.id, event.version)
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
      const scenario = import.meta.env.DEV || import.meta.env.VITE_ENABLE_MOCKS === 'true'
        ? sessionStorage.getItem('kurio.test-scenario')
        : null
      onConnect = () => {
        socket.emit('client:subscribe', { userId, scenario })
        void queryClient.invalidateQueries({ queryKey: ['nfts'] })
        void queryClient.refetchQueries({ queryKey: ['nfts'] })
        queryClient.getQueriesData({ queryKey: ['nft'] }).forEach(([key]) => {
          const nftId = typeof key[1] === 'string' ? key[1] : undefined
          if (nftId) void queryClient.fetchQuery({ queryKey: key, queryFn: () => getNFT(nftId), staleTime: 0 }).catch(() => undefined)
        })
        const pendingOrders = readOrders(userId).filter((order) => order.status === 'pending')
        pendingOrders.forEach((order) => orderVersions.current.set(order.id, order.version ?? 0))
        try {
          const pendingAttempt = JSON.parse(localStorage.getItem(pendingOrderStorageKey(userId)) ?? 'null') as { order?: { id?: string; status?: string; version?: number } } | null
          if (pendingAttempt?.order?.id && pendingAttempt.order.status === 'pending' && !pendingOrders.some((item) => item.id === pendingAttempt.order!.id)) {
            pendingOrders.push(pendingAttempt.order as ReturnType<typeof readOrders>[number])
            orderVersions.current.set(pendingAttempt.order.id, pendingAttempt.order.version ?? 0)
            localStorage.setItem(ordersStorageKey(userId), JSON.stringify([pendingAttempt.order, ...readOrders(userId)]))
          }
        } catch { /* no locally pending attempt */ }
        pendingOrders.forEach((order) => {
          socket.emit('client:subscribe', { userId, scenario, orderId: order.id })
          void getOrder(order.id).then((current) => {
            if (!active || current.userId && current.userId !== userId) return
            const saved = readOrders(userId)
            const old = saved.find((candidate) => candidate.id === current.id)
            if (old && current.version >= old.version) {
              localStorage.setItem(ordersStorageKey(userId), JSON.stringify([current, ...saved.filter((candidate) => candidate.id !== current.id)]))
              queryClient.setQueryData(['order', current.id], current)
              window.dispatchEvent(new CustomEvent('kurio:order-updated', { detail: current }))
            }
          }).catch(() => undefined)
        })
      }
      onOrderCreated = (event: Event) => {
        const order = (event as CustomEvent<{ id: string; version?: number }>).detail
        if (!order?.id) return
        orderVersions.current.set(order.id, order.version ?? 1)
        socket.emit('client:subscribe', { userId, scenario, orderId: order.id })
      }
      socket.auth = { userId }
      try {
        const overrides = JSON.parse(localStorage.getItem(overrideKey) ?? '{}') as Record<string, { version?: number }>
        Object.entries(overrides).forEach(([id, value]) => versions.current.set(id, value.version ?? 0))
      } catch { /* no persisted versions */ }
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
