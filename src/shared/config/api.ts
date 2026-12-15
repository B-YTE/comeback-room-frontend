// Axios, SSE, OAuth와 WebSocket이 동일한 검증 결과를 사용한다.
function parseApiBaseUrl(value: string | undefined) {
  const raw = value?.trim();
  if (!raw || !/^https?:\/\/[^/\s]/i.test(raw) || /[\s?#\\]/.test(raw)) return null;
  try {
    const url = new URL(raw);
    if (url.username || url.password) return null;
    return url.href.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

export const apiBaseUrl = parseApiBaseUrl(import.meta.env.VITE_API_BASE_URL);
