import { Route, Routes } from 'react-router'
import type { AppConfig } from '../lib/env'
import { AdventureProvider } from '../context/AdventureContext'
import { ParticipantLayout } from '../components/layout/ParticipantLayout'
import { AdventurePage } from '../pages/participant/AdventurePage'
import { ChapterPage } from '../pages/participant/ChapterPage'
import { GiftsPage } from '../pages/participant/GiftsPage'
import { MemoriesPage } from '../pages/participant/MemoriesPage'
import { FinalPage } from '../pages/participant/FinalPage'
import { NotFound } from './NotFound'

/** Experiencia de la cumpleañera. No contiene enlaces al panel administrativo. */
export default function ParticipantApp({ config }: { config: AppConfig }) {
  return (
    <AdventureProvider config={config} source="participant">
      <Routes>
        <Route element={<ParticipantLayout />}>
          <Route index element={<AdventurePage />} />
          <Route path="aventura" element={<AdventurePage />} />
          <Route path="capitulo/:chapterId" element={<ChapterPage />} />
          <Route path="regalos" element={<GiftsPage />} />
          <Route path="recuerdos" element={<MemoriesPage />} />
          <Route path="final" element={<FinalPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </AdventureProvider>
  )
}
