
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

// Orden de prioridad para seleccionar el primer módulo permitido.
const ORDEN_MODULOS = [
  'planillas',
  'firmas',
  'distribucion',
  'trabajadores',
  'auditoria'
];

function AppContent() {
  const [activeTab, setActiveTab] = useState('planillas');

  const {
    puedeAccederModulo,
    isAuthenticated,
    authLoading
  } = useAuth();

  // Verificar si el módulo seleccionado está autorizado.
  // Si no lo está, buscar el primer módulo permitido.
  const moduloPermitido = puedeAccederModulo(activeTab)
    ? activeTab
    : ORDEN_MODULOS.find((modulo) =>
        puedeAccederModulo(modulo)
      );

  // Cambiar de módulo únicamente si el usuario tiene permiso.
  const seleccionarTab = (modulo) => {
    if (puedeAccederModulo(modulo)) {
      setActiveTab(modulo);
    }
  };

  // Renderizar el contenido del módulo autorizado.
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
            onIrADistribucion={() =>
              seleccionarTab('distribucion')
            }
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
