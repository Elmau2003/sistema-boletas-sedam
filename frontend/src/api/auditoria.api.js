
// frontend/src/api/auditoria.api.js

import { apiRequest } from './client';

export function consultarAuditoria({ anio, mes }) {
  const params = new URLSearchParams({
    anio: String(anio),
    mes: String(mes),
  });

  return apiRequest(`/auditoria?${params.toString()}`);
}

export function exportarAuditoriaExcel({ anio, mes }) {
  const params = new URLSearchParams({
    anio: String(anio),
    mes: String(mes),
  });

  return apiRequest(
    `/auditoria/exportar?${params.toString()}`,
    {
      method: 'GET',
      responseType: 'blob',
    }
  );
}
