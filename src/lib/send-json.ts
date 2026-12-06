/** fetch() with a JSON body. */
export const sendJson = (url: string, data: unknown, method = 'POST') =>
  fetch(url, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
