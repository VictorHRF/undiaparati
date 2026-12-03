import { Component, type ReactNode } from 'react'
import { ErrorState } from '../components/common/States'

/** Evita pantallas en blanco ante errores inesperados de renderizado. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  componentDidCatch(error: Error) {
    console.error('[un-dia-para-ti]', error)
  }
  render() {
    if (this.state.error) {
      return (
        <div className="paper-bg min-h-dvh">
          <ErrorState
            message="Algo se desacomodó en la pantalla. Tu progreso está a salvo en el servidor."
            detail={this.state.error.message}
            onRetry={() => window.location.reload()}
          />
        </div>
      )
    }
    return this.props.children
  }
}
