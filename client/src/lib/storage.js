const KEY = 'inventory:v1'

// Everything the app needs to work offline lives under one key:
// { cache, queue, conflicts, idMap, lastSynced }
export function loadState() {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // Storage full or blocked (private mode). The app keeps working in memory.
  }
}
