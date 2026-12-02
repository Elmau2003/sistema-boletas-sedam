// frontend/src/api/client.js
const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3005/api').replace(/\/+$/, '');
const ENV_TOKEN = (import.meta.env.VITE_API_TOKEN || '').trim();
const TOKEN_KEY = 'sedam_boletas_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || ENV_TOKEN || '';
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export async function apiRequest(endpoint, { method = 'GET', body, headers = {}, auth = true } = {}) {
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${BASE_URL}${path}`;

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  const finalHeaders = { ...headers };

  if (!isFormData && body !== undefined && !finalHeaders['Content-Type']) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  const token = getToken();
  if (auth && token && !finalHeaders.Authorization) {
    finalHeaders.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: finalHeaders,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor del backend. Verifica que esté encendido en http://localhost:3005.');
  }

  const contentType = response.headers.get('content-type') || '';
  let data = null;

  if (contentType.includes('application/json')) {
    data = await response.json().catch(() => null);
  } else {
    const text = await response.text().catch(() => '');
    data = text ? { message: text } : null;
  }

  if (response.status === 401 && auth) {
    window.dispatchEvent(new CustomEvent('sedam:token-expired'));
  }

  if (!response.ok || data?.ok === false) {
    const message =
      data?.error ||
      data?.message ||
      `Error HTTP ${response.status} al consultar ${path}`;
    const err = new Error(message);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}