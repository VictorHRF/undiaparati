import { readConfig } from './lib/env'
import { AppRouter } from './app/router'
import { ConfigErrorScreen } from './app/ConfigErrorScreen'
import { ErrorBoundary } from './app/ErrorBoundary'

const { config, problems } = readConfig()

export default function App() {
  return <ErrorBoundary>{config ? <AppRouter config={config} /> : <ConfigErrorScreen problems={problems} />}</ErrorBoundary>
}
