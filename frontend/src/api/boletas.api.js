// frontend/src/api/boletas.api.js
import { apiRequest } from './client';

export function importarFirmasZip({ archivo, planillaId, exigirMarcaFirmado }) {
  const formData = new FormData();
  formData.append('archivo', archivo);
  if (planillaId) formData.append('planillaId', String(planillaId));
  if (exigirMarcaFirmado !== undefined && exigirMarcaFirmado !== '') {
    formData.append('exigirMarcaFirmado', String(exigirMarcaFirmado));
  }

  return apiRequest('/boletas/importar-firmas', {
    method: 'POST',
    body: formData,
  });
}

export function enviarCorreoLote({ planillaId, limite = 50 }) {
  return apiRequest('/boletas/enviar-correo-lote', {
    method: 'POST',
    body: { planillaId: Number(planillaId), limite: Number(limite) },
  });
}

export function listarBoletasVentanilla(params = {}) {
  const query = new URLSearchParams(
    Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null))
  ).toString();
  return apiRequest(`/boletas/ventanilla${query ? `?${query}` : ''}`);
}

export function entregarBoletaVentanilla(boletaId, payload = {}) {
  return apiRequest(`/boletas/${boletaId}/entregar-ventanilla`, {
    method: 'POST',
    body: payload,
  });
}

export function listarBoletasEnviadas(params = {}) {
  const query = new URLSearchParams(
    Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null))
  ).toString();
  return apiRequest(`/boletas/enviadas${query ? `?${query}` : ''}`);
}