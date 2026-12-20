import { LIST_PREFERENCE_KEYS, readListFlag, writeListFlag } from '@miorin/dsh-session-list/preferences'

/** Client-local preference for opening the Mod+K switcher instead of the built-in popover. */
export const USE_SWITCHER_STORAGE_KEY = LIST_PREFERENCE_KEYS.countSearch

export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

export function createUseSwitcherPreference(storage: StorageLike | undefined) {
  let enabled = readListFlag(storage, USE_SWITCHER_STORAGE_KEY)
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
      const persisted = writeListFlag(storage, USE_SWITCHER_STORAGE_KEY, next)
      publish(next)
      return persisted
    },
    sync(): void {
      publish(readListFlag(storage, USE_SWITCHER_STORAGE_KEY))
    },
  }
}

export type UseSwitcherPreference = ReturnType<typeof createUseSwitcherPreference>
