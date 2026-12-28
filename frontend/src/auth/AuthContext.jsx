
// frontend/src/auth/AuthContext.jsx

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState
} from 'react';

import {
  getToken,
  setToken as guardarToken,
  apiRequest
} from '../api/client';

const AuthContext = createContext(null);

const PERMISOS_MODULOS = {
  ADMIN: [
    'planillas',
    'firmas',
    'distribucion',
    'trabajadores',
    'auditoria',
    'usuarios'
  ],
  SUPERVISOR: [
    'planillas',
    'firmas',
    'distribucion',
    'trabajadores',
    'auditoria'
  ],
  OPERADOR: [
    'planillas',
    'firmas',
    'distribucion',
    'trabajadores'
  ],
  VENTANILLA: ['distribucion'],
  AUDITOR: ['auditoria']
};

export function AuthProvider({ children }) {
  const [token, setTokenState] = useState(() => getToken());
  const [user, setUser] = useState(null);
  const [tokenExpired, setTokenExpired] = useState(false);
  const [authLoading, setAuthLoading] = useState(Boolean(getToken()));

  useEffect(() => {
    let activo = true;

    async function validarSesion() {
      if (!token) {
        setUser(null);
        setAuthLoading(false);
        return;
      }

      setAuthLoading(true);

      try {
        const respuesta = await apiRequest('/auth/me');

        if (!activo) return;

        if (!respuesta?.ok || !respuesta?.usuario) {
          setUser(null);
          return;
        }

        setUser(respuesta.usuario);
        setTokenExpired(false);

      } catch (error) {
        if (!activo) return;

        console.error('No fue posible validar la sesión:', error);
        setUser(null);

      } finally {
        if (activo) {
          setAuthLoading(false);
        }
      }
    }

    validarSesion();

    return () => {
      activo = false;
    };
  }, [token]);

  useEffect(() => {
    function handleExpired() {
      guardarToken('');
      setTokenState('');
      setUser(null);
      setTokenExpired(true);
      setAuthLoading(false);
    }

    window.addEventListener('sedam:token-expired', handleExpired);

    return () => {
      window.removeEventListener(
        'sedam:token-expired',
        handleExpired
      );
    };
  }, []);

  function updateToken(newToken) {
    const nuevo = newToken || '';

    guardarToken(nuevo);
    setTokenState(nuevo);
    setUser(null);
    setTokenExpired(false);
    setAuthLoading(Boolean(nuevo));
  }

  function logout() {
    guardarToken('');
    setTokenState('');
    setUser(null);
    setTokenExpired(false);
    setAuthLoading(false);
  }

  async function refreshUser() {
    const respuesta = await apiRequest('/auth/me');

    if (!respuesta?.ok || !respuesta?.usuario) {
      throw new Error('No se pudo actualizar la información de la sesión.');
    }

    setUser(respuesta.usuario);
    return respuesta.usuario;
  }

  const value = useMemo(() => {
    const rol = String(user?.rol || '').trim().toUpperCase();

    const tieneRol = (...roles) => {
      if (!user || !rol) return false;

      const permitidos = roles
        .flat()
        .map(r => String(r).trim().toUpperCase());

      return rol === 'ADMIN' || permitidos.includes(rol);
    };

    const puedeAccederModulo = (modulo) => {
      if (!user || !rol || !modulo) return false;

      const modulosPermitidos = PERMISOS_MODULOS[rol] || [];

      return modulosPermitidos.includes(
        String(modulo).trim().toLowerCase()
      );
    };

    const puedeAdministrarUsuarios = rol === 'ADMIN';

    return {
      token,
      user,
      rol,
      isAuthenticated: Boolean(token && user),
      authLoading,
      tokenExpired,
      setToken: updateToken,
      logout,
      refreshUser,
      tieneRol,
      puedeAccederModulo,
      puedeAdministrarUsuarios
    };
  }, [token, user, authLoading, tokenExpired]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error(
      'useAuth debe usarse dentro de un AuthProvider'
    );
  }

  return ctx;
}
