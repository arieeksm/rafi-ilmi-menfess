import { lazy, Suspense } from 'react'
import Home from './pages/Home.jsx'
import Reader from './pages/Reader.jsx'
import { usePathname } from './lib/router.jsx'

const Admin = lazy(() => import('./pages/Admin.jsx'))

export default function App() {
  const pathname = usePathname().replace(/\/$/, '') || '/'
  const partMatch = pathname.match(/^\/part\/(\d+)$/)

  if (pathname === '/admin') {
    return (
      <Suspense fallback={null}>
        <Admin />
      </Suspense>
    )
  }
  if (partMatch) return <Reader partNumber={Number(partMatch[1])} />
  return <Home />
}
