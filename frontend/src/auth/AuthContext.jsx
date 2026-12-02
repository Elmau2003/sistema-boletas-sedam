// frontend/src/auth/AuthContext.jsx
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getToken, setToken } from '../api/client';

const AuthContext = createContext(null);

function decodeJwtPayload(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join('')
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function buildDevSession(token) {
  const payload = token ? decodeJwtPayload(token) : null;
  const rol = String(payload?.rol || payload?.role || 'ADMIN').toUpperCase();

  return {
    id: payload?.id ?? payload?.userId ?? payload?.sub ?? null,
    usuario: payload?.usuario || payload?.username || payload?.correo || 'operador_dev',
    nombre: payload?.nombre || payload?.name || 'Modo Desarrollo (Sin Login)',
    rol,
  };
}

export function AuthProvider({ children }) {
  const [token, setTokenState] = useState(() => getToken());
  const [user, setUser] = useState(() => buildDevSession(getToken()));
  const [tokenExpired, setTokenExpired] = useState(false);

  useEffect(() => {
    const handleExpired = () => {
      setTokenExpired(true);
    };
    window.addEventListener('sedam:token-expired', handleExpired);
    return () => window.removeEventListener('sedam:token-expired', handleExpired);
  }, []);

  function updateToken(newToken) {
    setToken(newToken);
    setTokenState(newToken || '');
    setUser(buildDevSession(newToken || ''));
    setTokenExpired(false);
  }

  const value = useMemo(() => {
    const tieneRol = (...roles) => {
      if (!user?.rol) return true;
      const permitidos = roles.flat().map((r) => String(r).toUpperCase());
      return permitidos.includes(user.rol) || user.rol === 'ADMIN';
    };

    return {
      token,
      user,
      rol: user?.rol || 'ADMIN',
      isAuthenticated: true,
      tokenExpired,
      setToken: updateToken,
      tieneRol,
    };
  }, [token, user, tokenExpired]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider');
  }
  return ctx;
}