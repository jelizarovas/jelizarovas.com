// Firebase callable HTTP protocol, shared by the build and form submissions.
export async function callCareer(base, name, data, { fetchImpl = fetch, timeout = 20000 } = {}) {
  const url = new URL(base);
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && url.hostname === '127.0.0.1')) {
    throw new Error('Career requires HTTPS, or a local emulator at 127.0.0.1.');
  }
  if (url.username || url.password || url.search || url.hash) throw new Error('Invalid Career endpoint.');
  const response = await fetchImpl(`${url.href.replace(/\/$/, '')}/${name}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data }), signal: AbortSignal.timeout(timeout),
    credentials: 'omit', redirect: 'error',
  });
  const payload = await response.json();
  if (!response.ok || payload.error) {
    const messages = {
      'RESOURCE_EXHAUSTED': 'Too many attempts. Please try again later.',
      'INVALID_ARGUMENT': 'Check the form fields and try again.',
      'NOT_FOUND': 'This request address is unavailable.',
    };
    throw new Error(messages[payload.error?.status] || 'Career could not complete the request. Please try again later.');
  }
  const result = payload.result ?? payload.data;
  if (!result || typeof result !== 'object') throw new Error('Career returned an invalid response.');
  return result;
}
