import { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { AppRouter } from '@/routes/AppRouter';
import { useAuthStore } from '@/store/authStore';

export function App() {
  const initializeSession = useAuthStore((s) => s.initializeSession);

  useEffect(() => {
    void initializeSession();
  }, [initializeSession]);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppRouter />
        <Toaster
          theme="dark"
          position="top-right"
          richColors
          toastOptions={{
            style: {
              background: '#111C30',
              border: '1px solid rgba(148,163,184,0.2)',
              color: '#F8FAFC',
            },
          }}
        />
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
