// frontend/src/App.jsx
import React, { useState } from 'react';
import { AuthProvider } from './auth/AuthContext';
import { AppLayout } from './components/layout/AppLayout';
import { PlanillasPage } from './pages/PlanillasPage';
import { FirmasPage } from './pages/FirmasPage';
import { DistribucionPage } from './pages/DistribucionPage';
import { TrabajadoresPage } from './pages/TrabajadoresPage';
import { AuditoriaPage } from './pages/AuditoriaPage';

export default function App() {
  const [activeTab, setActiveTab] = useState('planillas');

  return (
    <AuthProvider>
      <AppLayout activeTab={activeTab} onSelectTab={setActiveTab}>
        {activeTab === 'planillas' && (
          <PlanillasPage onIrAFirmas={() => setActiveTab('firmas')} />
        )}
        {activeTab === 'firmas' && (
          <FirmasPage onIrADistribucion={() => setActiveTab('distribucion')} />
        )}
        {activeTab === 'distribucion' && <DistribucionPage />}
        {activeTab === 'trabajadores' && <TrabajadoresPage />}
        {activeTab === 'auditoria' && <AuditoriaPage />}
      </AppLayout>
    </AuthProvider>
  );
}