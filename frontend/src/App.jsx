
// frontend/src/App.jsx

import React, { useState } from 'react';

import {
  AuthProvider,
  useAuth
} from './auth/AuthContext';

import { AppLayout } from './components/layout/AppLayout';

import { PlanillasPage } from './pages/PlanillasPage';
import { FirmasPage } from './pages/FirmasPage';
import { DistribucionPage } from './pages/DistribucionPage';
import { TrabajadoresPage } from './pages/TrabajadoresPage';
import { AuditoriaPage } from './pages/AuditoriaPage';
import { UsuariosPage } from './pages/UsuariosPage';

const ORDEN_MODULOS = [
  'planillas',
  'firmas',
  'distribucion',
  'trabajadores',
  'auditoria',
  'usuarios'
];

function AppContent() {
  const [activeTab, setActiveTab] = useState('planillas');

  const {
    puedeAccederModulo,
    isAuthenticated,
    authLoading
  } = useAuth();

  const moduloPermitido = puedeAccederModulo(activeTab)
    ? activeTab
    : ORDEN_MODULOS.find((modulo) =>
        puedeAccederModulo(modulo)
      );

  const seleccionarTab = (modulo) => {
    if (puedeAccederModulo(modulo)) {
      setActiveTab(modulo);
    }
  };

  let contenido = null;

  if (isAuthenticated && !authLoading) {
    switch (moduloPermitido) {
      case 'planillas':
        contenido = (
          <PlanillasPage
            onIrAFirmas={() => seleccionarTab('firmas')}
          />
        );
        break;

      case 'firmas':
        contenido = (
          <FirmasPage
            onIrADistribucion={() => seleccionarTab('distribucion')}
          />
        );
        break;

      case 'distribucion':
        contenido = <DistribucionPage />;
        break;

      case 'trabajadores':
        contenido = <TrabajadoresPage />;
        break;

      case 'auditoria':
        contenido = <AuditoriaPage />;
        break;

      case 'usuarios':
        contenido = <UsuariosPage />;
        break;

      default:
        contenido = (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
            Tu usuario no tiene permisos para acceder a los módulos del sistema.
          </div>
        );
        break;
    }
  }

  return (
    <AppLayout
      activeTab={moduloPermitido}
      onSelectTab={seleccionarTab}
    >
      {contenido}
    </AppLayout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
