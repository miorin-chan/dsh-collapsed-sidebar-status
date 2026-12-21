/** Client-local display order and visibility preferences for collapsed-sidebar status items. */
export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

export const DISPLAY_PREFS_STORAGE_KEY = 'dsh.collapsed-sidebar-status.display.v1'

export const ALL_STATUS_GROUPS = ['pinned', 'running', 'waiting', 'completed'] as const
export type StatusGroup = (typeof ALL_STATUS_GROUPS)[number]

export interface DisplayPreferences {
  readonly order: readonly StatusGroup[]
  readonly enabled: Readonly<Record<StatusGroup, boolean>>
}

export const DEFAULT_DISPLAY_PREFERENCES: DisplayPreferences = {
  order: [...ALL_STATUS_GROUPS],
  enabled: {
    waiting: true,
    running: true,
    completed: true,
    pinned: true,
  },
}

function isStatusGroup(value: unknown): value is StatusGroup {
  return typeof value === 'string' && (ALL_STATUS_GROUPS as readonly string[]).includes(value)
}

export function normalizeDisplayPreferences(raw: unknown): DisplayPreferences {
  if (raw === null || typeof raw !== 'object') {
    return DEFAULT_DISPLAY_PREFERENCES
  }

  const record = raw as { readonly order?: unknown; readonly enabled?: unknown }
  const order: StatusGroup[] = []
  const seen = new Set<StatusGroup>()

  if (Array.isArray(record.order)) {
    for (const candidate of record.order) {
      if (isStatusGroup(candidate) && !seen.has(candidate)) {
        seen.add(candidate)
        order.push(candidate)
      }
    }
  }
  for (const fallback of ALL_STATUS_GROUPS) {
    if (!seen.has(fallback)) {
      seen.add(fallback)
      order.push(fallback)
    }
  }

  const rawEnabled = record.enabled !== null && typeof record.enabled === 'object'
    ? record.enabled as Record<string, unknown>
    : {}
  const enabled: Record<StatusGroup, boolean> = {
    waiting: typeof rawEnabled.waiting === 'boolean' ? rawEnabled.waiting : true,
    running: typeof rawEnabled.running === 'boolean' ? rawEnabled.running : true,
    completed: typeof rawEnabled.completed === 'boolean' ? rawEnabled.completed : true,
    pinned: typeof rawEnabled.pinned === 'boolean' ? rawEnabled.pinned : true,
  }

  return { order, enabled }
}

export function isDefaultDisplayPreferences(prefs: DisplayPreferences): boolean {
  return ALL_STATUS_GROUPS.every((group, index) =>
    prefs.order[index] === group && prefs.enabled[group] === true)
}

export function moveStatusGroup(
  order: readonly StatusGroup[],
  fromIndex: number,
  toIndex: number,
): readonly StatusGroup[] {
  if (
    fromIndex < 0
    || fromIndex >= order.length
    || toIndex < 0
    || toIndex >= order.length
    || fromIndex === toIndex
  ) {
    return order
  }
  const next = [...order]
  const [moved] = next.splice(fromIndex, 1)
  if (moved === undefined) return order
  next.splice(toIndex, 0, moved)
  return next
}

export function placeStatusGroup(
  prefs: DisplayPreferences,
  group: StatusGroup,
  enabled: boolean,
  targetGroup?: StatusGroup,
  edge: 'before' | 'after' = 'after',
): DisplayPreferences {
  if (!enabled) {
    if (!prefs.enabled[group]) return prefs
    return {
      order: prefs.order,
      enabled: { ...prefs.enabled, [group]: false },
    }
  }

  const remaining = prefs.order.filter(item => item !== group)
  let insertIndex = -1
  if (targetGroup !== undefined && targetGroup !== group) {
    const targetIdx = remaining.indexOf(targetGroup)
    if (targetIdx >= 0) {
      insertIndex = edge === 'before' ? targetIdx : targetIdx + 1
    }
  }

  if (insertIndex < 0) {
    let lastEnabledIdx = -1
    for (let i = 0; i < remaining.length; i++) {
      const candidate = remaining[i]
      if (candidate !== undefined && prefs.enabled[candidate]) {
        lastEnabledIdx = i
      }
    }
    insertIndex = lastEnabledIdx + 1
  }

  const nextOrder = [...remaining]
  nextOrder.splice(insertIndex, 0, group)
  return {
    order: nextOrder,
    enabled: { ...prefs.enabled, [group]: true },
  }
}

function samePreferences(left: DisplayPreferences, right: DisplayPreferences): boolean {
  return left.order.length === right.order.length
    && left.order.every((group, index) => group === right.order[index])
    && ALL_STATUS_GROUPS.every(group => left.enabled[group] === right.enabled[group])
}

export function createDisplayPreferences(storage: StorageLike | undefined) {
  function read(): DisplayPreferences {
    try {
      const raw = storage?.getItem(DISPLAY_PREFS_STORAGE_KEY)
      if (!raw) return DEFAULT_DISPLAY_PREFERENCES
      return normalizeDisplayPreferences(JSON.parse(raw))
    } catch {
      return DEFAULT_DISPLAY_PREFERENCES
    }
  }

  let current = read()
  const listeners = new Set<() => void>()

  function commit(next: DisplayPreferences, persist: boolean): boolean {
    const normalized = normalizeDisplayPreferences(next)
    let persisted = true
    if (persist) {
      try {
        storage?.setItem(DISPLAY_PREFS_STORAGE_KEY, JSON.stringify(normalized))
      } catch {
        persisted = false
      }
    }
    if (!samePreferences(current, normalized)) {
      current = normalized
      for (const listener of [...listeners]) listener()
    }
    return persisted
  }

  return {
    getSnapshot: () => current,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    setEnabled(group: StatusGroup, next: boolean): boolean {
      return commit({
        order: current.order,
        enabled: { ...current.enabled, [group]: next },
      }, true)
    },
    move(fromIndex: number, toIndex: number): boolean {
      const nextOrder = moveStatusGroup(current.order, fromIndex, toIndex)
      if (nextOrder === current.order) return true
      return commit({ order: nextOrder, enabled: current.enabled }, true)
    },
    reorder(nextOrder: readonly StatusGroup[]): boolean {
      return commit({ order: nextOrder, enabled: current.enabled }, true)
    },
    place(
      group: StatusGroup,
      enabled: boolean,
      targetGroup?: StatusGroup,
      edge: 'before' | 'after' = 'after',
    ): boolean {
      return commit(placeStatusGroup(current, group, enabled, targetGroup, edge), true)
    },
    reset(): boolean {
      return commit(DEFAULT_DISPLAY_PREFERENCES, true)
    },
    sync(): void {
      commit(read(), false)
    },
  }
}

export type DisplayPreferencesStore = ReturnType<typeof createDisplayPreferences>
