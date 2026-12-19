import { Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AppShell } from '@/components/AppShell';
import { RouteError } from '@/components/RouteError';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { FateProvider } from '@/fate';
import HomePage from '@/pages/HomePage';
import NotePage from '@/pages/NotePage';

export default function App() {
  return (
    <FateProvider>
      <TooltipProvider>
        <BrowserRouter>
          <ErrorBoundary FallbackComponent={RouteError}>
            <Suspense fallback={null}>
              <Routes>
                <Route element={<AppShell />}>
                  <Route element={<NotePage />} path="/new" />
                  <Route element={<NotePage />} path="/n/:id" />
                  <Route element={<HomePage />} path="/home" />
                  <Route element={<Navigate replace to="/new" />} path="*" />
                </Route>
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </BrowserRouter>
        <Toaster position="bottom-center" />
      </TooltipProvider>
    </FateProvider>
  );
}
