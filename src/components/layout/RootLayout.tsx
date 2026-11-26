import { Outlet, useLocation } from '@tanstack/react-router'
import { Footer } from './Footer'
import { TopBar } from './TopBar'
import { RealtimeBridge } from '../../features/realtime/RealtimeBridge'

export function RootLayout() {
  const location = useLocation()
  return (
    <>
      <RealtimeBridge />
      {location.pathname === '/order-confirmation' ? <Outlet /> : <>
        <TopBar />
        <Outlet />
        <Footer />
      </>}
    </>
  )
}
