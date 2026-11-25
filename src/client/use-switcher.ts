/** Client-local preference for opening the Mod+K switcher instead of the built-in popover. */
export const USE_SWITCHER_STORAGE_KEY = 'dsh.collapsed-sidebar-status.use-switcher.v1'

export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

export function createUseSwitcherPreference(storage: StorageLike | undefined) {
  function read(): boolean {
    try {
      return storage?.getItem(USE_SWITCHER_STORAGE_KEY) === 'true'
    } catch {
      return false
    }
  }

  let enabled = read()
  const listeners = new Set<() => void>()

  function publish(next: boolean): void {
    if (next === enabled) return
    enabled = next
    for (const listener of [...listeners]) listener()
  }

  return {
    getSnapshot: () => enabled,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    setEnabled(next: boolean): boolean {
      let persisted = true
      try {
        storage?.setItem(USE_SWITCHER_STORAGE_KEY, String(next))
      } catch {
        persisted = false
      }
      publish(next)
      return persisted
    },
    sync(): void {
      publish(read())
    },
  }
}

export type UseSwitcherPreference = ReturnType<typeof createUseSwitcherPreference>
