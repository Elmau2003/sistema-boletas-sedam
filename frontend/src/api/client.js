
// frontend/src/api/client.js

const BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:3005/api'
).replace(/\/+$/, '');

const TOKEN_KEY = 'sedam_boletas_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export async function apiRequest(
  endpoint,
  {
    method = 'GET',
    body,
    headers = {},
    auth = true,
    responseType = 'json'
  } = {}
) {
  const path = endpoint.startsWith('/')
    ? endpoint
    : `/${endpoint}`;

  const url = `${BASE_URL}${path}`;

  const isFormData =
    typeof FormData !== 'undefined' &&
    body instanceof FormData;

  const finalHeaders = { ...headers };

  if (
    !isFormData &&
    body !== undefined &&
    !finalHeaders['Content-Type']
  ) {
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
      body:
        body === undefined
          ? undefined
          : isFormData
            ? body
            : JSON.stringify(body)
    });
  } catch {
    throw new Error(
      `No se pudo conectar con el backend. Verifica que esté funcionando en ${BASE_URL}.`
    );
  }

  if (response.status === 401 && auth) {
    window.dispatchEvent(
      new CustomEvent('sedam:token-expired')
    );
  }

  // Respuesta binaria, por ejemplo archivos Excel o PDF.
  if (responseType === 'blob') {
    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      let errorData = null;

      try {
        errorData = errorText ? JSON.parse(errorText) : null;
      } catch {
        errorData = null;
      }

      const message =
        errorData?.error ||
        errorData?.message ||
        errorText ||
        `Error HTTP ${response.status} al consultar ${path}`;

      const error = new Error(message);
      error.status = response.status;
      error.data = errorData;

      throw error;
    }

    return response.blob();
  }

  const contentType =
    response.headers.get('content-type') || '';

  let data = null;

  if (contentType.includes('application/json')) {
    data = await response.json().catch(() => null);
  } else {
    const responseText = await response.text().catch(() => '');

    data = responseText
      ? { message: responseText }
      : null;
  }

  if (!response.ok || data?.ok === false) {
    const message =
      data?.error ||
      data?.message ||
      `Error HTTP ${response.status} al consultar ${path}`;

    const error = new Error(message);

    error.status = response.status;
    error.data = data;

    throw error;
  }

  return data;
}
