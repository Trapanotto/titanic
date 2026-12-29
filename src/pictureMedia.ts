// Only the standalone HTML has this data block.
const data = document.getElementById('localMedia')
export const pictureMedia: Record<string, string> = data ? JSON.parse(data.textContent!) : {}
data?.remove()
if (!data && import.meta.env.PROD) document.getElementById('offlineWalk')!.hidden = false
