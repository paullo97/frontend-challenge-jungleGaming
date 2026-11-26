import { Outlet } from '@tanstack/react-router'
import { Footer } from './Footer'
import { TopBar } from './TopBar'

export function RootLayout() {
  return (
    <>
      <TopBar />
      <Outlet />
      <Footer />
    </>
  )
}
