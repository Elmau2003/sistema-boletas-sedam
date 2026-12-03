// frontend/src/api/boletas.api.js
import { apiRequest, getToken } from './client';

const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3005/api').replace(/\/+$/, '');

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

export function reenviarBoleta(boletaId, payload = {}) {
  return apiRequest(`/boletas/${boletaId}/reenviar`, {
    method: 'POST',
    body: payload,
  });
}

export async function obtenerPdfBoletaBlob(boleta) {
  const boletaId = boleta?._id ?? boleta?.id;
  const directUrl = boleta?.url_pdf || boleta?.pdf_url || boleta?.archivo_url || null;

  if (directUrl && /^https?:\/\//i.test(directUrl)) {
    const token = getToken();
    const res = await fetch(directUrl, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (res.ok && res.headers.get('content-type')?.includes('pdf')) {
      return res.blob();
    }
  }

  if (!boletaId) {
    throw new Error('No se encontró el ID de la boleta para abrir el PDF.');
  }

  const token = getToken();
  const res = await fetch(`${BASE_URL}/boletas/${boletaId}/pdf`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (res.ok && res.headers.get('content-type')?.includes('pdf')) {
    return res.blob();
  }

  // Respaldo si el endpoint de detalle devuelve base64 o ruta
  const detalle = await apiRequest(`/boletas/${boletaId}`);
  const b = detalle?.boleta || detalle?.data || detalle || {};
  const base64 = b.pdf_base64 || b.base64_pdf || null;
  if (base64) {
    const clean = base64.includes(',') ? base64.split(',')[1] : base64;
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: 'application/pdf' });
  }

  throw new Error(
    'El backend aún no expone el binario del PDF en GET /api/boletas/:id/pdf. Si me pasas boletas.controller.js te agrego esa ruta en 1 minuto.'
  );
}