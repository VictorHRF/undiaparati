import { defineConfig, devices } from '@playwright/test'

/**
 * E2E en MODO DEMO (sin Supabase): build de producción servido con `vite preview`.
 * Valida flujos de UI, recarga de rutas y sincronización entre pestañas
 * (BroadcastChannel). No sustituye la validación contra Supabase real.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 120_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4173',
    ...devices['Pixel 7'],
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'mobile-chromium', use: { ...devices['Pixel 7'] } }],
  webServer: {
    command: 'npx vite build --mode demo --outDir dist-e2e && npx vite preview --outDir dist-e2e --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: false,
    timeout: 120_000,
    env: { VITE_DEMO_MODE: 'true' },
  },
})
