import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Error no controlado en Epikas:", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-marfil-50 px-6 text-center">
          <span className="font-display text-5xl text-oro-500">✝</span>
          <h1 className="font-display text-2xl text-vino-900">Algo salió mal</h1>
          <p className="max-w-md text-sm text-tinta/70">
            No pudimos mostrar el catálogo. Intenta recargar la página; si el problema continúa,
            escríbenos por WhatsApp.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="rounded-full bg-vino-900 px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-oro-200"
          >
            Recargar
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
