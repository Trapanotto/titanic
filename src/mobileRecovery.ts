// A killed tab cannot run an error handler. Leave a short-lived marker until
// the first walk has rendered, and never restart the walk automatically.
const key = 'titanic.1912.startingWalk'
export function interruptedWalk() {
  try {
    const age = Date.now() - Number(sessionStorage.getItem(key))
    return age >= 0 && age < 10 * 60_000
  } catch {
    return false
  }
}

export function markWalk(starting: boolean) {
  try {
    if (starting) sessionStorage.setItem(key, String(Date.now()))
    else sessionStorage.removeItem(key)
  } catch {
    // Browsing without storage still supports the explicit recovery link.
  }
}

// Remember the previous visit before the first tap marks this one.
export const recoveryOnLoad =
  typeof location !== 'undefined' &&
  (new URLSearchParams(location.search).get('sparmodus') === '1' || interruptedWalk())
