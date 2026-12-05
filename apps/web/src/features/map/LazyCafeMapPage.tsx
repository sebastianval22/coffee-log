import { lazy, Suspense } from 'react'

// The map pulls in the map library (~1 MB); load it only when the map is opened.
const CafeMapPage = lazy(() => import('./CafeMapPage'))

export function LazyCafeMapPage() {
  return (
    <Suspense fallback={<div className="fixed inset-0 bg-[#06070b]" />}>
      <CafeMapPage />
    </Suspense>
  )
}
