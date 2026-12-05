import { createBrowserRouter } from 'react-router'
import { LoginPage } from '@/features/auth/LoginPage'
import { RequireAuth } from '@/features/auth/RequireAuth'
import { BagDetailPage } from '@/features/bags/BagDetailPage'
import { BagsPage } from '@/features/bags/BagsPage'
import { EditBagPage } from '@/features/bags/EditBagPage'
import { NewBagPage } from '@/features/bags/NewBagPage'
import { PickCoffeeAgainPage } from '@/features/bags/PickCoffeeAgainPage'
import { HomePage } from '@/features/home/HomePage'
import { LazyCafeMapPage } from '@/features/map/LazyCafeMapPage'
import { BrandDetailPage } from '@/features/roasters/BrandDetailPage'
import { BrandsPage } from '@/features/roasters/BrandsPage'
import { EditBrandPage } from '@/features/roasters/EditBrandPage'
import { SettingsPage } from '@/features/settings/SettingsPage'
import { EditVisitPage } from '@/features/visits/EditVisitPage'
import { NewVisitPage } from '@/features/visits/NewVisitPage'
import { VisitDetailPage } from '@/features/visits/VisitDetailPage'
import { VisitsPage } from '@/features/visits/VisitsPage'
import { AppLayout } from './AppLayout'
import { NewEntryPage } from './NewEntryPage'
import { NotFoundPage } from './NotFoundPage'
import { LazyOriginsMapPage } from '@/features/origins/LazyOriginsMapPage'

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        path: 'bags/origins',
        element: <LazyOriginsMapPage />,
      },
      {
        path: 'visits/map',
        element: <LazyCafeMapPage />,
      },
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'bags', element: <BagsPage /> },
          { path: 'bags/brands', element: <BrandsPage /> },
          { path: 'bags/brands/:id', element: <BrandDetailPage /> },
          { path: 'bags/brands/:id/edit', element: <EditBrandPage /> },
          { path: 'bags/:id', element: <BagDetailPage /> },
          { path: 'bags/:id/edit', element: <EditBagPage /> },
          { path: 'visits', element: <VisitsPage /> },
          { path: 'visits/:id', element: <VisitDetailPage /> },
          { path: 'visits/:id/edit', element: <EditVisitPage /> },
          { path: 'settings', element: <SettingsPage /> },
          { path: 'new', element: <NewEntryPage /> },
          { path: 'new/bag', element: <NewBagPage /> },
          { path: 'new/again', element: <PickCoffeeAgainPage /> },
          { path: 'new/visit', element: <NewVisitPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
])
