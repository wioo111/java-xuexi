export async function api<T = void>(path: string, body?: object): Promise<T> {
  const res = await fetch('/api/v1' + path, {
    cache: 'no-store',
    ...(body && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  });
  const data = await res.text();
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth')) window.dispatchEvent(new Event('expired'));
    let reason = '';
    try {
      reason = JSON.parse(data).message;
    } catch {
      /* A proxy may return plain text. */
    }
    throw new Error(reason || '请求失败，请稍后重试');
  }
  return (data ? JSON.parse(data) : undefined) as T;
}
