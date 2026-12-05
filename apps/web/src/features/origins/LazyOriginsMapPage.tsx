import { lazy, Suspense } from 'react'

// The map pulls in the map library and the world shapes; load them only when the map is opened.
const OriginsMapPage = lazy(() => import('./OriginsMapPage'))

export function LazyOriginsMapPage() {
  return (
    <Suspense fallback={<div className="fixed inset-0 bg-[#06070b]" />}>
      <OriginsMapPage />
    </Suspense>
  )
}
