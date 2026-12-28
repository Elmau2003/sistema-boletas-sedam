
// frontend/src/components/layout/AppLayout.jsx

import React, { useState } from 'react';

import {
  FileSpreadsheet,
  FileCheck2,
  Send,
  Users,
  ClipboardCheck,
  UserCog,
  Menu,
  X,
  Building2,
  ShieldCheck,
  LogOut,
  LockKeyhole,
  User,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff
} from 'lucide-react';

import { useAuth } from '../../auth/AuthContext';
import { apiRequest } from '../../api/client';

const NAV_ITEMS = [
  {
    id: 'planillas',
    label: 'Planillas y ZIP',
    sublabel: 'Subir Excel y descargar ZIP',
    step: 'Pasos 1–2',
    icon: FileSpreadsheet
  },
  {
    id: 'firmas',
    label: 'Subir ZIP Firmado',
    sublabel: 'Validar firmas digitales',
    step: 'Paso 3',
    icon: FileCheck2
  },
  {
    id: 'distribucion',
    label: 'Correo y Ventanilla',
    sublabel: 'Envío masivo y entregas',
    step: 'Paso 4',
    icon: Send
  },
  {
    id: 'trabajadores',
    label: 'Trabajadores',
    sublabel: 'Correos y envío digital',
    step: 'Padrón',
    icon: Users
  },
  {
    id: 'auditoria',
    label: 'Auditoría mensual',
    sublabel: 'Control de boletas por régimen',
    step: 'Control',
    icon: ClipboardCheck
  },
  {
    id: 'usuarios',
    label: 'Administración de usuarios',
    sublabel: 'Cuentas, roles y accesos',
    step: 'Admin',
    icon: UserCog
  }
];

function LoginPage({ onLogin }) {
  const [identificador, setIdentificador] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const valor = identificador.trim();

    if (!valor || !password) {
      setError('Ingrese su DNI o correo y contraseña.');
      return;
    }

    setLoading(true);

    try {
      const esCorreo = valor.includes('@');

      const body = {
        [esCorreo ? 'correo' : 'dni']: esCorreo
          ? valor.toLowerCase()
          : valor,
        password
      };

      const respuesta = await apiRequest('/auth/login', {
        method: 'POST',
        body,
        auth: false
      });

      if (!respuesta?.ok || !respuesta?.token) {
        throw new Error('El servidor no devolvió un token válido.');
      }

      onLogin(respuesta.token);

    } catch (err) {
      setError(
        err.status === 401
          ? 'Credenciales incorrectas o usuario inactivo.'
          : err.message || 'No fue posible iniciar sesión.'
      );

    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">

        <div className="bg-slate-950 px-8 py-9 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-600 text-white shadow-lg">
            <Building2 className="h-8 w-8" />
          </div>

          <h1 className="mt-5 text-xl font-bold text-white">
            SEDAM Huancayo
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Sistema de Boletas Digitales
          </p>
        </div>

        <div className="p-8">
          <div className="mb-7">
            <h2 className="text-xl font-bold text-slate-900">
              Iniciar sesión
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Ingrese sus credenciales para acceder al sistema.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                DNI o correo electrónico
              </label>

              <div className="relative">
                <User className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />

                <input
                  type="text"
                  value={identificador}
                  onChange={(e) => setIdentificador(e.target.value)}
                  placeholder="Ingrese su DNI o correo"
                  autoComplete="username"
                  disabled={loading}
                  className="w-full rounded-xl border border-slate-300 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100 disabled:bg-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Contraseña
              </label>

              <div className="relative">
                <LockKeyhole className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />

                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ingrese su contraseña"
                  autoComplete="current-password"
                  disabled={loading}
                  className="w-full rounded-xl border border-slate-300 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100 disabled:bg-slate-100"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <LoaderCircle className="h-5 w-5 animate-spin" />
                  Verificando...
                </>
              ) : (
                'Ingresar al sistema'
              )}
            </button>

          </form>

          <div className="mt-7 border-t border-slate-100 pt-5 text-center">
            <p className="text-xs text-slate-400">
              E.P.S. SEDAM Huancayo S.A.
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Acceso exclusivo para usuarios autorizados.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function CambioPasswordObligatorio({ onCerrarSesion, onPasswordActualizada }) {
  const [password, setPassword] = useState('');
  const [confirmarPassword, setConfirmarPassword] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  const cumpleLongitud = password.length >= 8 && password.length <= 128;
  const cumpleMayuscula = /[A-Z]/.test(password);
  const cumpleMinuscula = /[a-z]/.test(password);
  const cumpleNumero = /[0-9]/.test(password);
  const coincide = password.length > 0 && password === confirmarPassword;

  const passwordValida =
    cumpleLongitud &&
    cumpleMayuscula &&
    cumpleMinuscula &&
    cumpleNumero;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!passwordValida) {
      setError('La contraseña no cumple todos los requisitos.');
      return;
    }

    if (!coincide) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setGuardando(true);

    try {
      await apiRequest('/auth/cambiar-password', {
        method: 'POST',
        body: {
          password,
          confirmarPassword
        }
      });

      // Actualizar el usuario en el contexto de autenticación.
      await onPasswordActualizada();

      // Recargar la aplicación para limpiar cualquier estado
      // anterior relacionado con el cambio obligatorio.
      window.location.reload();

    } catch (err) {
      setError(
        err.message || 'No se pudo actualizar la contraseña.'
      );

    } finally {
      setGuardando(false);
    }
  }

  const requisito = (cumple, texto) => (
    <div className={`flex items-center gap-2 text-xs ${
      cumple ? 'text-emerald-700' : 'text-slate-500'
    }`}>
      <CheckCircle2 className={`h-4 w-4 ${
        cumple ? 'text-emerald-600' : 'text-slate-300'
      }`} />
      {texto}
    </div>
  );

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="my-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8">

        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
          <LockKeyhole className="h-7 w-7" />
        </div>

        <div className="mt-5 text-center">
          <h2 className="text-xl font-bold text-slate-900">
            Actualiza tu contraseña
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Por seguridad, debes reemplazar tu contraseña temporal antes de utilizar el sistema.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Nueva contraseña
            </label>

            <div className="relative">
              <input
                type={mostrarPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                disabled={guardando}
                placeholder="Escribe tu nueva contraseña"
                className="h-11 w-full rounded-xl border border-slate-300 px-3 pr-11 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 disabled:bg-slate-100"
                maxLength={128}
                required
              />

              <button
                type="button"
                onClick={() => setMostrarPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {mostrarPassword
                  ? <EyeOff className="h-4 w-4" />
                  : <Eye className="h-4 w-4" />
                }
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="mb-2 text-xs font-semibold text-slate-700">
              La contraseña debe cumplir:
            </p>

            <div className="space-y-1.5">
              {requisito(cumpleLongitud, 'Entre 8 y 128 caracteres')}
              {requisito(cumpleMayuscula, 'Al menos una letra mayúscula')}
              {requisito(cumpleMinuscula, 'Al menos una letra minúscula')}
              {requisito(cumpleNumero, 'Al menos un número')}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Confirmar contraseña
            </label>

            <div className="relative">
              <input
                type={mostrarConfirmacion ? 'text' : 'password'}
                value={confirmarPassword}
                onChange={(e) => setConfirmarPassword(e.target.value)}
                autoComplete="new-password"
                disabled={guardando}
                placeholder="Repite la nueva contraseña"
                className="h-11 w-full rounded-xl border border-slate-300 px-3 pr-11 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 disabled:bg-slate-100"
                maxLength={128}
                required
              />

              <button
                type="button"
                onClick={() => setMostrarConfirmacion((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label={mostrarConfirmacion ? 'Ocultar confirmación' : 'Mostrar confirmación'}
              >
                {mostrarConfirmacion
                  ? <EyeOff className="h-4 w-4" />
                  : <Eye className="h-4 w-4" />
                }
              </button>
            </div>

            {confirmarPassword && (
              <p className={`mt-1.5 text-xs ${
                coincide ? 'text-emerald-700' : 'text-rose-600'
              }`}>
                {coincide
                  ? 'Las contraseñas coinciden.'
                  : 'Las contraseñas no coinciden.'
                }
              </p>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={guardando || !passwordValida || !coincide}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {guardando ? (
              <>
                <LoaderCircle className="h-4 w-4 animate-spin" />
                Actualizando contraseña...
              </>
            ) : (
              'Guardar nueva contraseña'
            )}
          </button>

          <button
            type="button"
            onClick={onCerrarSesion}
            disabled={guardando}
            className="w-full py-2 text-xs font-semibold text-slate-500 transition hover:text-rose-700 disabled:opacity-50"
          >
            Cerrar sesión
          </button>
        </form>
      </div>
    </div>
  );
}

export function AppLayout({ activeTab, onSelectTab, children }) {
  const {
    user,
    tokenExpired,
    setToken,
    logout,
    isAuthenticated,
    authLoading,
    puedeAccederModulo,
    refreshUser
  } = useAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItemsPermitidos = NAV_ITEMS.filter((item) =>
    puedeAccederModulo(item.id)
  );

  const handleSelectNav = (id) => {
    onSelectTab(id);
    setMobileMenuOpen(false);
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100">
        <div className="text-center">
          <LoaderCircle className="mx-auto h-9 w-9 animate-spin text-sky-600" />
          <p className="mt-4 text-sm font-medium text-slate-600">
            Verificando sesión...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage onLogin={setToken} />;
  }

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-slate-950 px-4 py-6 text-slate-100">

      <div className="space-y-6">

        <div className="flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white">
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

        <nav className="space-y-1.5">
          {navItemsPermitidos.map((item) => {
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
                    active
                      ? 'text-white'
                      : 'text-slate-400 group-hover:text-sky-400'
                  }`}
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold">
                      {item.label}
                    </span>

                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      active
                        ? 'bg-sky-500/40 text-white'
                        : 'bg-slate-900 text-slate-400'
                    }`}>
                      {item.step}
                    </span>
                  </div>

                  <div className={`truncate text-xs ${
                    active ? 'text-sky-100' : 'text-slate-500'
                  }`}>
                    {item.sublabel}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-slate-800/80 pt-4">

        <div className="flex items-center gap-2.5 px-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
          </div>

          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-slate-200">
              {user?.nombres || 'Usuario'}
            </div>

            <div className="truncate text-[11px] text-slate-400">
              Rol: {user?.rol || 'Sin rol'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2.5 text-xs font-medium text-slate-300 transition hover:border-red-900 hover:bg-red-950 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Cerrar sesión
        </button>

      </div>
    </div>
  );

  return (
    <>
      <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 lg:flex-row">

        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-slate-950 px-4 py-3 text-white lg:hidden">

          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-600">
              <Building2 className="h-4 w-4" />
            </div>

            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                SEDAM Huancayo
              </div>
              <div className="text-sm font-bold leading-tight">
                Boletas Digitales
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Abrir menú"
            className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            {mobileMenuOpen
              ? <X className="h-5 w-5" />
              : <Menu className="h-5 w-5" />
            }
          </button>
        </header>

        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden"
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

        <aside className="sticky top-0 hidden h-screen w-72 shrink-0 lg:block">
          {renderSidebarContent()}
        </aside>

        <div className="min-w-0 flex-1">
          <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">

            {tokenExpired && (
              <div className="mb-6 flex items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
                <AlertCircle className="h-5 w-5 shrink-0 text-amber-600" />
                Tu sesión ha expirado. Inicia sesión nuevamente.
              </div>
            )}

            {children}

          </main>
        </div>
      </div>

      {user?.cambioPasswordPendiente && (
        <CambioPasswordObligatorio
          onCerrarSesion={logout}
          onPasswordActualizada={refreshUser}
        />
      )}
    </>
  );
}
