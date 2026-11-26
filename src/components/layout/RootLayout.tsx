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
        <div className={location.pathname.startsWith('/profile') ? 'block sm:block' : 'hidden sm:block'}><TopBar /></div>
        <Outlet />
        <Footer />
      </>}
    </>
  )
}
