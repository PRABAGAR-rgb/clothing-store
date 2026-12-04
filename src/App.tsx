import { Component, type ErrorInfo, type ReactNode } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { CartProvider } from '@/context/CartContext';
import { AppRouter } from '@/routes/AppRouter';

interface ErrorBoundaryState {
  error: Error | null;
}

class RootErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('SWAG FASHION render error:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            minHeight: '100vh',
            padding: '2rem',
            backgroundColor: '#FAF8F5',
            color: '#141413',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          <h1 style={{ fontSize: '1.5rem', marginBottom: '0.75rem' }}>
            Application Render Error
          </h1>
          <pre
            style={{
              padding: '1rem',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E4DFD6',
              overflowX: 'auto',
              fontSize: '0.875rem',
            }}
          >
            {this.state.error.message}
            {'\n\n'}
            {this.state.error.stack}
          </pre>
        </div>
      );
    }

    return this.props.children;
  }
}

export function App() {
  return (
    <RootErrorBoundary>
      <CartProvider>
        <BrowserRouter>
          <AppRouter />
        </BrowserRouter>
      </CartProvider>
    </RootErrorBoundary>
  );
}

export default App;
