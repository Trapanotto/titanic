// A killed tab cannot run an error handler. Leave a short-lived marker until
// the first walk has rendered, and never restart the walk automatically.
const key = 'titanic.1912.startingWalk'
// Only these menu choices enter the walk or film directly. Settings and
// help must neither start texture transfers nor mark the visit as interrupted.
export function entersScene(action?: string) {
  return action === 'tour' || action === 'continue' || action === 'movie'
}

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
