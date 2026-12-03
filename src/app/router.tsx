import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import type { AppConfig } from '../lib/env'
import { LoadingScreen } from '../components/common/States'
import { NotFound } from './NotFound'

const ParticipantApp = lazy(() => import('./ParticipantApp'))
const AdminApp = lazy(() => import('./AdminApp'))

export function AppRouter({ config }: { config: AppConfig }) {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route path="/" element={<Navigate to="/cumpleanera" replace />} />
          <Route path="/cumpleanera/*" element={<ParticipantApp config={config} />} />
          <Route path="/admin/*" element={<AdminApp config={config} />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
