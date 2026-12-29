export const storagePrefix = 'titanic.1912.'
export function readLocal(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(storagePrefix + key) ?? 'null')
  } catch {
    return null
  }
}
export function saveLocal(key: string, value: unknown) {
  try {
    localStorage.setItem(storagePrefix + key, JSON.stringify(value))
  } catch {
    // Private browsing and blocked storage must not interrupt a walk.
  }
}
