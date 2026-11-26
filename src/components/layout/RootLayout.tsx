import { Outlet, useLocation } from '@tanstack/react-router'
import { Footer } from './Footer'
import { TopBar } from './TopBar'

export function RootLayout() {
  const location = useLocation()
  if (location.pathname === '/order-confirmation') return <Outlet />

  return (
    <>
      <TopBar />
      <Outlet />
      <Footer />
    </>
  )
}
