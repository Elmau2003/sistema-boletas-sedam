// frontend/src/api/grupos.api.js
import { apiRequest } from './client';

export function listarGrupos() {
  return apiRequest('/grupos');
}