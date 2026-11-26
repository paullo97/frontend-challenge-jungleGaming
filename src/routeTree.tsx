import { createRootRouteWithContext, createRoute, Outlet } from '@tanstack/react-router'
import type { QueryClient } from '@tanstack/react-query'
import { HomePage } from './views/HomePage'
import type { AuthMode } from './components/auth/auth.types'

const rootRoute = createRootRouteWithContext<{ queryClient: QueryClient }>()({ component: () => <Outlet /> })
export const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  validateSearch: (search: Record<string, unknown>): { auth?: AuthMode } => ({
    auth: search.auth === 'login' || search.auth === 'register' ? search.auth : undefined,
  }),
  component: HomePage,
})
export const routeTree = rootRoute.addChildren([homeRoute])
