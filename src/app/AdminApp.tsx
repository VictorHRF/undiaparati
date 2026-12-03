import { Route, Routes } from 'react-router'
import type { AppConfig } from '../lib/env'
import { AdventureProvider } from '../context/AdventureContext'
import { AdminLayout } from '../components/layout/AdminLayout'
import { DashboardPage } from '../pages/admin/DashboardPage'
import { ActivitiesPage } from '../pages/admin/ActivitiesPage'
import { AdminGiftsPage } from '../pages/admin/GiftsPage'
import { AdminMemoriesPage } from '../pages/admin/MemoriesPage'
import { SettingsPage } from '../pages/admin/SettingsPage'
import { HistoryPage } from '../pages/admin/HistoryPage'
import { NotFound } from './NotFound'

/** Panel del organizador. Sin autenticación: la separación es solo funcional y visual. */
export default function AdminApp({ config }: { config: AppConfig }) {
  return (
    <AdventureProvider config={config} source="admin">
      <Routes>
        <Route element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="actividades" element={<ActivitiesPage />} />
          <Route path="regalos" element={<AdminGiftsPage />} />
          <Route path="recuerdos" element={<AdminMemoriesPage />} />
          <Route path="configuracion" element={<SettingsPage />} />
          <Route path="historial" element={<HistoryPage />} />
          <Route path="*" element={<NotFound admin />} />
        </Route>
      </Routes>
    </AdventureProvider>
  )
}
