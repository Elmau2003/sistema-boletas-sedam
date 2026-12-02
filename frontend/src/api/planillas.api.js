// frontend/src/api/planillas.api.js
import { apiRequest, getToken } from './client';

const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3005/api').replace(/\/+$/, '');

export function listarPlanillas(params = {}) {
  const query = new URLSearchParams(
    Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null))
  ).toString();
  return apiRequest(`/planillas${query ? `?${query}` : ''}`);
}

export function importarPlanillaExcel({ archivo, grupoId, grupoCodigo, anio, mes }) {
  const formData = new FormData();
  formData.append('archivo', archivo);
  if (grupoId !== undefined && grupoId !== '') formData.append('grupo_id', grupoId);
  if (grupoCodigo) formData.append('grupo_codigo', grupoCodigo);
  if (anio) formData.append('anio', anio);
  if (mes) formData.append('mes', mes);

  return apiRequest('/planillas/importar-xls', {
    method: 'POST',
    body: formData,
  });
}

export function exportarZipSinFirma(planillaId, payload = {}) {
  return apiRequest(`/planillas/${planillaId}/exportar-zip`, {
    method: 'POST',
    body: payload,
  });
}

export async function descargarZipSinFirma(planillaId, nombreSugerido = '') {
  const token = getToken();
  const res = await fetch(`${BASE_URL}/planillas/${planillaId}/descargar-zip`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!res.ok) {
    let msg = `Error HTTP ${res.status} al descargar el ZIP`;
    try {
      const errJson = await res.json();
      msg = errJson?.error || errJson?.message || msg;
    } catch {}
    throw new Error(msg);
  }

  const disposition = res.headers.get('content-disposition') || '';
  const match = disposition.match(/filename="?([^";]+)"?/i);
  const nombreFinal = match?.[1] || nombreSugerido || `planilla_${planillaId}_sin_firma.zip`;

  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombreFinal;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}