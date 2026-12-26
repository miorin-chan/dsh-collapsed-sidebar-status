/** Client-local display order and visibility preferences for collapsed-sidebar status items. */
import { createJsonPreferencesStore, type PreferenceStorageLike } from '@miorin/dsh-client-preferences/storage'

export type StorageLike = PreferenceStorageLike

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
  const store = createJsonPreferencesStore<DisplayPreferences>({
    key: DISPLAY_PREFS_STORAGE_KEY,
    normalize: normalizeDisplayPreferences,
    equals: samePreferences,
    storage: storage ?? null,
    onWriteFailure: 'temporary',
    listenStorage: false,
  })

  return {
    getSnapshot: store.getSnapshot,
    subscribe: store.subscribe,
    setEnabled(group: StatusGroup, next: boolean): boolean {
      const current = store.getSnapshot()
      return store.update({
        order: current.order,
        enabled: { ...current.enabled, [group]: next },
      })
    },
    move(fromIndex: number, toIndex: number): boolean {
      const currentOrder = store.getSnapshot().order
      const nextOrder = moveStatusGroup(currentOrder, fromIndex, toIndex)
      if (nextOrder === currentOrder) return true
      return store.update({ order: nextOrder })
    },
    reorder(nextOrder: readonly StatusGroup[]): boolean {
      return store.update({ order: nextOrder })
    },
    place(
      group: StatusGroup,
      enabled: boolean,
      targetGroup?: StatusGroup,
      edge: 'before' | 'after' = 'after',
    ): boolean {
      return store.set(placeStatusGroup(store.getSnapshot(), group, enabled, targetGroup, edge))
    },
    reset(): boolean {
      return store.set(DEFAULT_DISPLAY_PREFERENCES)
    },
    sync: store.sync,
  }
}

export type DisplayPreferencesStore = ReturnType<typeof createDisplayPreferences>
