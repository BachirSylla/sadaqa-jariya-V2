import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Spinner } from './components/ui/Misc';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Members = lazy(() => import('./pages/Members'));
const Contributions = lazy(() => import('./pages/Contributions'));
const Tracking = lazy(() => import('./pages/Tracking'));
const Donations = lazy(() => import('./pages/Donations'));

export default function App() {
  return (
    <Layout>
      <Suspense fallback={<Spinner />}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/membres" element={<Members />} />
          <Route path="/cotisations" element={<Contributions />} />
          <Route path="/suivi" element={<Tracking />} />
          <Route path="/dons" element={<Donations />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}
