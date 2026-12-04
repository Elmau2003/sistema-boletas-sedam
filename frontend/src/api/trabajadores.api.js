// frontend/src/api/trabajadores.api.js
import { apiRequest } from './client';

export function listarTrabajadores(params = {}) {
  const query = new URLSearchParams(
    Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    )
  ).toString();
  return apiRequest(`/trabajadores${query ? `?${query}` : ''}`);
}

export function obtenerTrabajador(codigo) {
  return apiRequest(`/trabajadores/${encodeURIComponent(codigo)}`);
}

export function crearTrabajador(payload) {
  return apiRequest('/trabajadores', {
    method: 'POST',
    body: payload,
  });
}

export function actualizarTrabajador(codigo, payload) {
  return apiRequest(`/trabajadores/${encodeURIComponent(codigo)}`, {
    method: 'PATCH',
    body: payload,
  });
}