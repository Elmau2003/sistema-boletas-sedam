// frontend/src/components/layout/AppLayout.jsx
import React, { useState } from 'react';
import {
  FileSpreadsheet,
  FileCheck2,
  Send,
  Users,
  ClipboardCheck,
  KeyRound,
  AlertTriangle,
  Menu,
  X,
  Building2,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { Modal } from '../ui/Modal';

const NAV_ITEMS = [
  {
    id: 'planillas',
    label: 'Planillas y ZIP',
    sublabel: 'Subir Excel y descargar ZIP',
    step: 'Pasos 1–2',
    icon: FileSpreadsheet,
  },
  {
    id: 'firmas',
    label: 'Subir ZIP Firmado',
    sublabel: 'Validar firmas digitales',
    step: 'Paso 3',
    icon: FileCheck2,
  },
  {
    id: 'distribucion',
    label: 'Correo y Ventanilla',
    sublabel: 'Envío masivo y entregas',
    step: 'Paso 4',
    icon: Send,
  },
  {
    id: 'trabajadores',
    label: 'Trabajadores',
    sublabel: 'Correos y envío digital',
    step: 'Padrón',
    icon: Users,
  },
  {
    id: 'auditoria',
    label: 'Auditoría mensual',
    sublabel: 'Control de boletas por régimen',
    step: 'Control',
    icon: ClipboardCheck,
  },
];

export function AppLayout({ activeTab, onSelectTab, children }) {
  const { token, user, tokenExpired, setToken } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [tokenModalOpen, setTokenModalOpen] = useState(false);
  const [draftToken, setDraftToken] = useState(token || '');

  const openTokenModal = () => {
    setDraftToken(token || '');
    setTokenModalOpen(true);
  };

  const handleSaveToken = (e) => {
    e.preventDefault();
    setToken(draftToken.trim());
    setTokenModalOpen(false);
  };

  const handleSelectNav = (id) => {
    onSelectTab(id);
    setMobileMenuOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-slate-950 px-4 py-6 text-slate-100">
      <div className="space-y-6">
        {/* Marca institucional */}
        <div className="flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white shadow-md shadow-sky-900/40">
            <Building2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
              SEDAM Huancayo
            </div>
            <div className="truncate text-base font-bold text-white">
              Boletas Digitales
            </div>
          </div>
        </div>

        {/* Navegación principal */}
        <nav className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`group flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left transition ${
                  active
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                }`}
              >
                <Icon
                  className={`h-5 w-5 shrink-0 ${
                    active ? 'text-white' : 'text-slate-400 group-hover:text-sky-400'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold">{item.label}</span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        active
                          ? 'bg-sky-500/40 text-white'
                          : 'bg-slate-900 text-slate-400'
                      }`}
                    >
                      {item.step}
                    </span>
                  </div>
                  <div
                    className={`truncate text-xs ${
                      active ? 'text-sky-100' : 'text-slate-500'
                    }`}
                  >
                    {item.sublabel}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Pie lateral: estado de sesión/token */}
      <div className="space-y-3 border-t border-slate-800/80 pt-4">
        <div className="flex items-center gap-2.5 px-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-slate-200">
              {user?.nombre || 'Operador'}
            </div>
            <div className="truncate text-[11px] text-slate-400">
              Rol: {user?.rol || 'ADMIN'} · {token ? 'Token activo' : 'Sin token'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={openTokenModal}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs font-medium text-slate-300 hover:border-slate-700 hover:bg-slate-800 hover:text-white transition"
        >
          <KeyRound className="h-3.5 w-3.5 text-sky-400" />
          Configurar token JWT
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Barra superior móvil */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-slate-950 px-4 py-3 text-white lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-600">
            <Building2 className="h-4 w-4" />
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
              SEDAM Huancayo
            </div>
            <div className="text-sm font-bold leading-tight">Boletas Digitales</div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-label="Abrir menú"
          className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Drawer móvil */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="h-full w-72 max-w-[85vw]"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Sidebar fijo en escritorio */}
      <aside className="hidden lg:block lg:w-72 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Contenido principal */}
      <div className="flex-1 min-w-0">
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {(!token || tokenExpired) && (
            <div className="mb-6 flex flex-col justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <div className="font-semibold">
                    {!token
                      ? 'Token de acceso no configurado'
                      : 'Tu token JWT expiró o fue rechazado (401)'}
                  </div>
                  <p className="mt-0.5 text-xs text-amber-800">
                    {!token
                      ? 'Pega tu JWT en frontend/.env (VITE_API_TOKEN) o configúralo aquí para conectar con el backend.'
                      : 'Genera un nuevo token desde tu endpoint de login y actualízalo aquí.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={openTokenModal}
                className="shrink-0 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700 transition"
              >
                Actualizar token
              </button>
            </div>
          )}

          {children}
        </main>
      </div>

      {/* Modal para editar token JWT */}
      <Modal
        open={tokenModalOpen}
        onClose={() => setTokenModalOpen(false)}
        title="Token JWT de conexión"
        subtitle="Pega el token obtenido al iniciar sesión en el backend."
      >
        <form onSubmit={handleSaveToken} className="space-y-4">
          <textarea
            rows={4}
            value={draftToken}
            onChange={(e) => setDraftToken(e.target.value)}
            placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
            className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-800 focus:border-sky-500 focus:bg-white focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setTokenModalOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
            >
              Guardar token
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}