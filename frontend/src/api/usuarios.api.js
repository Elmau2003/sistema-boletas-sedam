// frontend/src/api/usuarios.api.js

import { apiRequest } from './client';

export function listarUsuarios(filtros = {}) {
  const params = new URLSearchParams();

  if (filtros.buscar) params.set('buscar', filtros.buscar);
  if (filtros.rol) params.set('rol', filtros.rol);

  if (filtros.activo !== undefined && filtros.activo !== '') {
    params.set('activo', String(filtros.activo));
  }

  const query = params.toString();

  return apiRequest(
    `/auth/usuarios${query ? `?${query}` : ''}`
  );
}

export function crearUsuario(datos) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: datos
  });
}

export function actualizarUsuario(id, datos) {
  return apiRequest(`/auth/usuarios/${id}`, {
    method: 'PATCH',
    body: datos
  });
}

export function cambiarEstadoUsuario(id, activo) {
  return apiRequest(`/auth/usuarios/${id}/estado`, {
    method: 'PATCH',
    body: { activo }
  });
}

export function restablecerPasswordUsuario(id) {
  return apiRequest(`/auth/usuarios/${id}/restablecer-password`, {
    method: 'POST'
  });
}