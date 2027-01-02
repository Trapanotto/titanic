/** The single-file edition carries the pictures as data (see tools/offline.mjs). */
const data = document.getElementById('localMedia')
export const offline = !!data
export const media: Record<string, string> = data ? JSON.parse(data.textContent!) : {}
data?.remove()
