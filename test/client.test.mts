import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'

const require = createRequire(import.meta.url)
const react = require('react')
const jsxRuntime = require('react/jsx-runtime')
const reactDom = require('react-dom')

/** Capture the module registration the browser module loader would receive. */
let registration: {
  id: string
  factory: (req: (id: string) => unknown) => {
    name?: string
    inject: string[]
    apply: (ctx: FakeContext) => void
    __test: Record<string, unknown>
  }
}

;(globalThis as unknown as { window: unknown }).window = {
  __ModuleLoader__: {
    load(entry: typeof registration) {
      registration = entry
    },
  },
}

await import('../client.js')

assert.equal(registration!.id, '@miorin/dsh-collapsed-sidebar-status')

const fakeIcon = (props: Record<string, unknown>) => react.createElement('svg', props)
const fakePrimitives = {
  Button: (props: Record<string, unknown>) => react.createElement('button', props),
  MenuSurface: (props: Record<string, unknown>) => react.createElement('div', props),
  StateDot: (props: Record<string, unknown>) => react.createElement('span', props),
  Switch: (props: Record<string, unknown>) => react.createElement('button', props),
  Tooltip: (props: Record<string, unknown>) => react.createElement('span', { 'data-tooltip': props.label }, props.children),
  IconPinFillRegular: fakeIcon,
  IconRefreshOutlineRegular: fakeIcon,
  IconPanelLeftOutlineRegular: fakeIcon,
  IconSearchOutlineMedium: fakeIcon,
  IconTrashOutlineRegular: fakeIcon,
  relativeTime: (at: number, now: number) => {
    const diff = Math.max(0, now - at)
    if (diff < 60_000) return { unit: 'now', n: 0 }
    return { unit: 'minutes', n: Math.floor(diff / 60_000) }
  },
}

const plugin = registration!.factory((id: string) => {
  if (id === 'react') return react
  if (id === 'react/jsx-runtime') return jsxRuntime
  if (id === 'react-dom') return reactDom
  if (id === '@deepseek-ai/dsh-client-ui-primitives') return fakePrimitives
  throw new Error(`Unexpected module request: ${id}`)
})

interface StoredSlotEntry {
  options: { name: string; id?: string; key?: string }
  component: unknown
  inject?: () => Record<string, unknown>
}

interface FakeContext {
  effect: (install: () => void | (() => void), label?: string) => () => void
  locale: {
    register: (namespace: string, labels: Record<string, Record<string, string>>) => () => void
    bind: (namespace: string) => (key: string) => string
  }
  uiWorkspace: {
    openSession: (id: string) => void
    unpinSession: (id: string) => Promise<void>
  }
  get?: (name: string) => unknown
  slots: {
    inject: (name: string, mount: () => () => void) => () => void
    register: (options: StoredSlotEntry['options'] & { inject?: () => Record<string, unknown> }, component: unknown) => () => void
    entriesOfSlot: (name: string) => StoredSlotEntry[]
    subscribe: (name: string, listener: () => void) => () => void
  }
}

function createFakeContext() {
  const effects: { label?: string; dispose: () => void }[] = []
  const registeredLocales = new Map<string, Record<string, Record<string, string>>>()
  const slotEntries = new Map<string, StoredSlotEntry[]>()
  const slotListeners = new Map<string, Set<() => void>>()
  const openedSessions: string[] = []
  const unpinnedSessions: string[] = []

  const emitSlot = (name: string) => {
    for (const listener of [...(slotListeners.get(name) ?? [])]) listener()
  }

  const registerSlot = (
    options: StoredSlotEntry['options'] & { inject?: () => Record<string, unknown> },
    component: unknown,
  ) => {
    const entry: StoredSlotEntry = { options, component, inject: options.inject }
    const list = slotEntries.get(options.name) ?? []
    list.push(entry)
    slotEntries.set(options.name, list)
    emitSlot(options.name)
    return () => {
      const current = slotEntries.get(options.name) ?? []
      const idx = current.indexOf(entry)
      if (idx >= 0) current.splice(idx, 1)
      emitSlot(options.name)
    }
  }

  const ctx: FakeContext = {
    effect(install, label) {
      const cleanup = install()
      const dispose = typeof cleanup === 'function' ? cleanup : () => {}
      effects.push({ label, dispose })
      return dispose
    },
    locale: {
      register(namespace, labels) {
        registeredLocales.set(namespace, labels)
        return () => {
          registeredLocales.delete(namespace)
        }
      },
      bind(namespace) {
        return (key: string) => (namespace === 'workspace' && key === 'workspace.defaultName' ? 'Default' : key)
      },
    },
    uiWorkspace: {
      openSession(id) {
        openedSessions.push(id)
      },
      async unpinSession(id) {
        unpinnedSessions.push(id)
      },
    },
    slots: {
      inject(_name, mount) {
        return mount()
      },
      register: registerSlot,
      entriesOfSlot(name) {
        return [...(slotEntries.get(name) ?? [])]
      },
      subscribe(name, listener) {
        let listeners = slotListeners.get(name)
        if (listeners === undefined) {
          listeners = new Set()
          slotListeners.set(name, listeners)
        }
        listeners.add(listener)
        return () => {
          listeners.delete(listener)
        }
      },
    },
  }

  return { ctx, effects, registeredLocales, slotEntries, openedSessions, unpinnedSessions, registerSlot }
}

type StatusGroup = 'waiting' | 'running' | 'completed' | 'pinned'
interface DisplayPreferences {
  order: readonly StatusGroup[]
  enabled: Readonly<Record<StatusGroup, boolean>>
}

const {
  ALL_STATUS_GROUPS,
  DISPLAY_PREFS_STORAGE_KEY,
  createDisplayPreferences,
  createUseSwitcherPreference,
  isDefaultDisplayPreferences,
  mainSessionId,
  moveStatusGroup,
  normalizeDisplayPreferences,
  openSwitcherSessions,
  placeStatusGroup,
  resolveWorkspaceName,
  summarizeSessions,
} = plugin.__test as {
  ALL_STATUS_GROUPS: readonly StatusGroup[]
  DISPLAY_PREFS_STORAGE_KEY: string
  createDisplayPreferences: (storage: { getItem: (k: string) => string | null; setItem: (k: string, v: string) => void } | undefined) => {
    getSnapshot: () => DisplayPreferences
    subscribe: (listener: () => void) => () => void
    setEnabled: (group: StatusGroup, next: boolean) => boolean
    move: (from: number, to: number) => boolean
    reorder: (next: readonly StatusGroup[]) => boolean
    place: (group: StatusGroup, enabled: boolean, targetGroup?: StatusGroup, edge?: 'before' | 'after') => boolean
    reset: () => boolean
    sync: () => void
  }
  createUseSwitcherPreference: (storage: { getItem: (k: string) => string | null; setItem: (k: string, v: string) => void } | undefined) => {
    getSnapshot: () => boolean
    subscribe: (listener: () => void) => () => void
    setEnabled: (next: boolean) => boolean
    sync: () => void
  }
  isDefaultDisplayPreferences: (prefs: DisplayPreferences) => boolean
  mainSessionId: (byId: Record<string, { id: string; retainedBy?: { mainView?: number } } | undefined> | undefined) => string | undefined
  moveStatusGroup: (order: readonly StatusGroup[], from: number, to: number) => readonly StatusGroup[]
  normalizeDisplayPreferences: (raw: unknown) => DisplayPreferences
  openSwitcherSessions: (ctx: FakeContext) => boolean
  placeStatusGroup: (
    prefs: DisplayPreferences,
    group: StatusGroup,
    enabled: boolean,
    targetGroup?: StatusGroup,
    edge?: 'before' | 'after',
  ) => DisplayPreferences
  resolveWorkspaceName: (ws: { title?: string; path?: string } | undefined, defaultName: string) => string | undefined
  summarizeSessions: (
    catalog: {
      ids: string[]
      byId: Record<string, {
        id: string
        title: string
        blank?: boolean
        running: boolean
        origin?: string
        updatedAt?: unknown
      }>
      projectionsBySession?: Record<string, { values?: { subagentCatalog?: { id: string }[] } }>
    },
    statuses: Map<string, {
      running: boolean | undefined
      pendingInteraction: { kind: string } | undefined
      completionUnread: boolean
    }>,
    workspaces: {
      items: { workspaceId: string; title?: string; path?: string; sessionIds: string[] }[]
      archivedSessionIds: string[]
      pinnedSessionIds?: string[]
    },
    options: { defaultWorkspaceName: string; watchedIds?: string[]; enabled?: Readonly<Record<StatusGroup, boolean>> },
  ) => {
    watched: { id: string; group?: StatusGroup; waitingKind?: string; runningSubagentCount: number }[]
    waiting: { id: string; waitingKind?: string; pinned: boolean; workspaceName?: string }[]
    running: { id: string; runningSubagentCount: number; pinned: boolean }[]
    completed: { id: string; pinned: boolean }[]
    pinned: { id: string; pinned: boolean }[]
    counts: { waiting: number; running: number; completed: number; pinned: number; total: number }
  }
}

test('declares required services and host plugin exports clean apply', async () => {
  assert.equal(plugin.name, '@miorin/dsh-collapsed-sidebar-status')
  assert.ok(plugin.inject.includes('slots'))
  assert.ok(plugin.inject.includes('locale'))
  assert.ok(plugin.inject.includes('uiWorkspace'))

  const host = await import('../index.js')
  assert.equal(host.name, 'dsh-collapsed-sidebar-status')
  assert.equal(typeof host.apply, 'function')
  assert.equal(host.apply(), undefined)
})

test('registers locales, shell.overlay, and always exposes plugins.bundle.config cleanly', () => {
  const { ctx, effects, registeredLocales, slotEntries, registerSlot } = createFakeContext()
  plugin.apply(ctx)

  assert.ok(registeredLocales.has('dsh-collapsed-sidebar-status'))
  assert.equal(Object.keys(registeredLocales.get('dsh-collapsed-sidebar-status')!).length, 8)
  assert.equal(slotEntries.get('shell.overlay')?.length, 1)
  const overlayInject = slotEntries.get('shell.overlay')?.[0]?.inject
  assert.ok(overlayInject)
  const injected = overlayInject() as {
    openSession: (id: string) => void
    unpinSession: (id: string) => Promise<void>
  }
  assert.equal(typeof injected.unpinSession, 'function')
  assert.equal(slotEntries.get('shell.overlay')?.[0]?.options.id, 'dsh-collapsed-sidebar-status')

  const configs = slotEntries.get('plugins.bundle.config') ?? []
  assert.equal(configs.length, 1, 'config slot registers immediately for compact preview settings')
  assert.equal(configs[0]?.options.key, '@miorin/dsh-collapsed-sidebar-status')

  const removeSwitcher = registerSlot({
    name: 'shell.overlay',
    id: 'dsh-workspace-switcher',
  }, () => null)
  assert.equal(slotEntries.get('plugins.bundle.config')?.length, 1)
  removeSwitcher()

  for (const effect of effects) effect.dispose()
  assert.equal(registeredLocales.size, 0)
  assert.equal(slotEntries.get('shell.overlay')?.length ?? 0, 0)
  assert.equal(slotEntries.get('plugins.bundle.config')?.length ?? 0, 0)
})

test('summarizeSessions includes pinned sessions, respects precedence & toggles, and filters archived/subagents', () => {
  const catalog = {
    ids: ['s-wait', 's-run', 's-subparent', 's-done', 's-pin-1', 's-pin-2', 's-idle', 's-archived', 's-subagent', 's-wait-older'],
    byId: {
      's-wait': { id: 's-wait', title: 'Approve PR', running: true, updatedAt: 2000 },
      's-wait-older': { id: 's-wait-older', title: 'Review plan', running: false, updatedAt: 1000 },
      's-run': { id: 's-run', title: 'Build app', running: true, updatedAt: 3000 },
      's-subparent': { id: 's-subparent', title: 'Delegate work', running: false, updatedAt: 2500 },
      's-done': { id: 's-done', title: 'Fixed bug', running: false, updatedAt: 1500 },
      's-pin-1': { id: 's-pin-1', title: 'Pinned older', running: false, updatedAt: 400 },
      's-pin-2': { id: 's-pin-2', title: 'Pinned newer', running: false, updatedAt: 4000 },
      's-idle': { id: 's-idle', title: 'Old chat', running: false, updatedAt: 5000 },
      's-archived': { id: 's-archived', title: 'Archived run', running: true, updatedAt: 9000 },
      's-subagent': { id: 's-subagent', title: 'Child task', running: true, origin: 'subagent', updatedAt: 9500 },
    },
    projectionsBySession: {
      's-subparent': { values: { subagentCatalog: [{ id: 's-subagent' }] } },
    },
  }
  const statuses = new Map([
    ['s-wait', { running: true, pendingInteraction: { kind: 'approval' }, completionUnread: false }],
    ['s-wait-older', { running: false, pendingInteraction: { kind: 'plan-review' }, completionUnread: true }],
    ['s-run', { running: true, pendingInteraction: undefined, completionUnread: true }],
    ['s-subparent', { running: false, pendingInteraction: undefined, completionUnread: false }],
    ['s-done', { running: false, pendingInteraction: undefined, completionUnread: true }],
    ['s-archived', { running: true, pendingInteraction: undefined, completionUnread: false }],
  ])
  const workspaces = {
    items: [
      { workspaceId: 'w1', title: 'default-workspace', path: '/tmp/default-workspace', sessionIds: ['s-wait'] },
      { workspaceId: 'w2', title: '', path: '/Users/dev/my-app', sessionIds: ['s-run', 's-done'] },
    ],
    archivedSessionIds: ['s-archived'],
    pinnedSessionIds: ['s-pin-1', 's-run', 's-pin-2', 's-archived'],
  }

  const summary = summarizeSessions(catalog, statuses, workspaces, { defaultWorkspaceName: 'Default Workspace' })
  assert.deepEqual(summary.counts, { waiting: 2, running: 2, completed: 1, pinned: 2, total: 7 })
  assert.deepEqual(summary.waiting.map(s => s.id), ['s-wait', 's-wait-older'])
  assert.equal(summary.waiting[0]?.waitingKind, 'approval')
  assert.equal(summary.waiting[0]?.workspaceName, 'Default Workspace')
  assert.deepEqual(summary.running.map(s => s.id), ['s-run', 's-subparent'])
  assert.equal(summary.running[0]?.pinned, true)
  assert.equal(summary.running[1]?.runningSubagentCount, 1)
  assert.deepEqual(summary.completed.map(s => s.id), ['s-done'])
  assert.deepEqual(summary.pinned.map(s => s.id), ['s-pin-1', 's-pin-2'], 'pinned keeps pinnedSessionIds order')

  const withoutRunning = summarizeSessions(catalog, statuses, workspaces, {
    defaultWorkspaceName: 'Default Workspace',
    enabled: { waiting: true, running: false, completed: true, pinned: true },
  })
  assert.equal(withoutRunning.counts.running, 0)
  assert.deepEqual(withoutRunning.completed.map(s => s.id), ['s-run', 's-done'], 'pinned running+unread session falls back to completed when running is disabled')

  const onlyWaitingAndPinned = summarizeSessions(catalog, statuses, workspaces, {
    defaultWorkspaceName: 'Default Workspace',
    enabled: { waiting: true, running: false, completed: false, pinned: true },
  })
  assert.equal(onlyWaitingAndPinned.counts.completed, 0)
  assert.deepEqual(onlyWaitingAndPinned.pinned.map(s => s.id), ['s-pin-1', 's-run', 's-pin-2'], 'pinned session falls back to pinned when dynamic statuses are disabled')

  assert.equal(resolveWorkspaceName({ title: 'default-workspace', path: '/a/default-workspace' }, '默认工作区'), '默认工作区')
  assert.equal(resolveWorkspaceName({ title: 'custom', path: '/a/b' }, '默认工作区'), 'custom')
  assert.equal(resolveWorkspaceName({ title: '', path: '/a/repo-name' }, '默认工作区'), 'repo-name')
})

test('the rail tracks the actual main session even when a child is open', () => {
  assert.equal(mainSessionId({ a: { id: 'a', retainedBy: { mainView: 0 } }, b: { id: 'b', retainedBy: { mainView: 1 } } }), 'b')
  assert.equal(mainSessionId(undefined), undefined)
  const byId = { missing: undefined, parent: { id: 'parent' } }
  assert.equal(mainSessionId(byId), undefined)
  const child = { id: 'child', origin: 'subagent', parentId: 'parent', retainedBy: { mainView: 1 } }
  assert.equal(mainSessionId({ ...byId, child }), 'child')
})

test('the rail counts each eligible catalog row once and keeps watched order independent of status and pin order', () => {
  const catalog = {
    ids: ['missing', 'side', 'b', 'b', 'blank', 'archived'],
    byId: {
      side: { id: 'side', title: 'Side chat', origin: 'side', running: true },
      child: { id: 'child', title: 'Worker', origin: 'subagent', running: true },
      archived: { id: 'archived', title: 'Archived', running: true },
      b: { id: 'b', title: 'Second', running: true, updatedAt: 10 },
      blank: { id: 'blank', title: '', blank: true, running: true, updatedAt: 20 },
      a: { id: 'a', title: 'First', running: true, updatedAt: 10 },
      idle: { id: 'idle', title: 'Watched only', running: false },
    },
  }
  const watchedIds = ['idle', 'missing', 'side', 'b', 'blank', 'child', 'archived', 'a', 'b']
  const workspaces = { items: [], archivedSessionIds: ['archived'], pinnedSessionIds: ['missing', 'side', 'child', 'a'] }
  const summary = summarizeSessions(catalog, new Map(), workspaces, { defaultWorkspaceName: '', watchedIds })
  assert.deepEqual(summary.counts, { waiting: 0, running: 3, completed: 0, pinned: 0, total: 3 })
  assert.deepEqual(summary.running.map(row => row.id), ['blank', 'a', 'b'])
  assert.deepEqual(summary.watched.map(row => [row.id, row.group]), [['idle', undefined], ['b', 'running'], ['a', 'running']])
})

test('the rail falls back through enabled groups while watched sessions keep their child activity', () => {
  const catalog = {
    ids: ['parent', 'stale'],
    byId: {
      parent: { id: 'parent', title: 'Delegated', running: false },
      child: { id: 'child', title: 'Active', origin: 'subagent', running: false },
      stopped: { id: 'stopped', title: 'Stopped', origin: 'subagent', running: true },
      stale: { id: 'stale', title: 'Stopped parent', running: true },
    },
    projectionsBySession: { parent: { values: { subagentCatalog: [{ id: 'child' }, { id: 'stopped' }] } } },
  }
  const statuses = new Map([
    ['parent', { running: false, pendingInteraction: { kind: 'question' }, completionUnread: true }],
    ['child', { running: true, pendingInteraction: undefined, completionUnread: false }],
    ['stopped', { running: false, pendingInteraction: undefined, completionUnread: false }],
    ['stale', { running: false, pendingInteraction: { kind: 'unknown' }, completionUnread: false }],
  ])
  const workspaces = { items: [], archivedSessionIds: [], pinnedSessionIds: ['parent'] }
  const enabled = { waiting: true, running: true, completed: true, pinned: true }
  for (const group of ['waiting', 'running', 'completed', 'pinned', undefined] as const) {
    const summary = summarizeSessions(catalog, statuses, workspaces, {
      defaultWorkspaceName: '', enabled, watchedIds: ['parent'],
    })
    assert.equal(summary.counts.total, group === undefined ? 0 : 1)
    assert.deepEqual(summary.watched.map(row => row.id), ['parent'])
    assert.equal(summary.watched[0]?.runningSubagentCount, 1)
    assert.equal(summary.watched[0]?.waitingKind, group === 'waiting' ? 'question' : undefined)
    assert.equal(summary.watched[0]?.group, group)
    if (group !== undefined) {
      assert.deepEqual(summary[group].map(row => row.id), ['parent'])
      enabled[group] = false
    }
  }

  statuses.delete('child')
  const stopped = summarizeSessions(catalog, statuses, workspaces, {
    defaultWorkspaceName: '', enabled: { ...enabled, running: true }, watchedIds: ['parent'],
  })
  assert.equal(stopped.counts.total, 0)
  assert.equal(stopped.watched[0]?.runningSubagentCount, 0)
})

test('displayPreferences normalizes, places, hides/restores, resets, and handles storage failures', () => {
  assert.deepEqual(ALL_STATUS_GROUPS, ['pinned', 'running', 'waiting', 'completed'])
  assert.deepEqual(
    normalizeDisplayPreferences({ order: ['pinned', 'bogus', 'waiting', 'pinned'], enabled: { completed: false } }),
    {
      order: ['pinned', 'waiting', 'running', 'completed'],
      enabled: { waiting: true, running: true, completed: false, pinned: true },
    },
  )
  assert.deepEqual(moveStatusGroup(['pinned', 'running', 'waiting', 'completed'], 3, 1), ['pinned', 'completed', 'running', 'waiting'])

  const hiddenOne = placeStatusGroup(
    { order: ['pinned', 'running', 'waiting', 'completed'], enabled: { pinned: true, running: true, waiting: true, completed: true } },
    'completed',
    false,
  )
  assert.equal(hiddenOne.enabled.completed, false)

  const restoredBefore = placeStatusGroup(hiddenOne, 'completed', true, 'running', 'before')
  assert.deepEqual(restoredBefore.order, ['pinned', 'completed', 'running', 'waiting'])
  assert.equal(restoredBefore.enabled.completed, true)

  const restoredAtEndOfActive = placeStatusGroup(hiddenOne, 'completed', true)
  assert.deepEqual(restoredAtEndOfActive.order, ['pinned', 'running', 'waiting', 'completed'])
  assert.equal(restoredAtEndOfActive.enabled.completed, true)

  const backing = new Map<string, string>()
  const storage = {
    getItem: (key: string) => backing.get(key) ?? null,
    setItem: (key: string, value: string) => { backing.set(key, value) },
  }
  const store = createDisplayPreferences(storage)
  assert.equal(isDefaultDisplayPreferences(store.getSnapshot()), true)

  let notifications = 0
  const unsub = store.subscribe(() => { notifications++ })

  assert.equal(store.place('completed', true, 'running', 'before'), true)
  assert.deepEqual(store.getSnapshot().order, ['pinned', 'completed', 'running', 'waiting'])
  assert.equal(isDefaultDisplayPreferences(store.getSnapshot()), false)
  assert.equal(notifications, 1)

  assert.equal(store.place('completed', false), true)
  assert.equal(store.getSnapshot().enabled.completed, false)
  assert.equal(notifications, 2)

  assert.ok(backing.has(DISPLAY_PREFS_STORAGE_KEY))

  assert.equal(store.reset(), true)
  assert.equal(isDefaultDisplayPreferences(store.getSnapshot()), true)
  assert.equal(notifications, 3)

  backing.set(DISPLAY_PREFS_STORAGE_KEY, JSON.stringify({ order: ['pinned', 'waiting'], enabled: { pinned: false } }))
  store.sync()
  assert.deepEqual(store.getSnapshot().order, ['pinned', 'waiting', 'running', 'completed'])
  assert.equal(store.getSnapshot().enabled.pinned, false)
  unsub()

  const broken = createDisplayPreferences({
    getItem: () => { throw new Error('denied') },
    setItem: () => { throw new Error('denied') },
  })
  assert.equal(isDefaultDisplayPreferences(broken.getSnapshot()), true)
  assert.equal(broken.place('pinned', false), false)
  assert.equal(broken.getSnapshot().enabled.pinned, false)
})

test('useSwitcher preference persists safely and switcher bridge opens Mod+K dialog when present', () => {
  const backing = new Map<string, string>()
  const storage = {
    getItem: (key: string) => backing.get(key) ?? null,
    setItem: (key: string, value: string) => { backing.set(key, value) },
  }
  const pref = createUseSwitcherPreference(storage)
  assert.equal(pref.getSnapshot(), false)

  let changes = 0
  const unsub = pref.subscribe(() => { changes++ })
  assert.equal(pref.setEnabled(true), true)
  assert.equal(pref.getSnapshot(), true)
  assert.equal(changes, 1)

  backing.set('dsh.collapsed-sidebar-status.use-switcher.v1', 'false')
  pref.sync()
  assert.equal(pref.getSnapshot(), false)
  assert.equal(changes, 2)
  unsub()

  const brokenPref = createUseSwitcherPreference({
    getItem: () => { throw new Error('blocked') },
    setItem: () => { throw new Error('blocked') },
  })
  assert.equal(brokenPref.getSnapshot(), false)
  assert.equal(brokenPref.setEnabled(true), false)
  assert.equal(brokenPref.getSnapshot(), true)

  const memoryOnly = createUseSwitcherPreference(undefined)
  assert.equal(memoryOnly.setEnabled(true), false)
  assert.equal(memoryOnly.getSnapshot(), true)

  const { ctx, registerSlot } = createFakeContext()
  assert.equal(openSwitcherSessions(ctx), false)

  const toggled: string[] = []
  const remove = registerSlot({
    name: 'shell.overlay',
    id: 'dsh-workspace-switcher',
    inject: () => ({
      controls: {
        toggle: (mode: string) => { toggled.push(mode) },
      },
    }),
  }, () => null)

  assert.equal(openSwitcherSessions(ctx), true)
  assert.deepEqual(toggled, ['sessions'])

  remove()
  assert.equal(openSwitcherSessions(ctx), false)

  // Regression: when controls.toggle is absent, fall back via ctx.get('shortcuts')
  // without reading ctx.shortcuts directly (which throws in Cordis without `inject`).
  const removeFallbackEntry = registerSlot({
    name: 'shell.overlay',
    id: 'dsh-workspace-switcher',
    inject: () => ({}),
  }, () => null)

  let directShortcutsRead = false
  Object.defineProperty(ctx, 'shortcuts', {
    configurable: true,
    get() {
      directShortcutsRead = true
      throw new Error('cannot get property "shortcuts" without inject')
    },
  })

  try {
    // Missing ctx.get returns false without touching ctx.shortcuts.
    assert.equal(openSwitcherSessions(ctx), false)
    assert.equal(directShortcutsRead, false)

    // Unhandled command result returns false.
    ctx.get = name => (name === 'shortcuts'
      ? {
          registry: {
            commands: new Map([['session.search', { resolve: () => ({ status: 'ignored' }) }]]),
          },
        }
      : undefined)
    assert.equal(openSwitcherSessions(ctx), false)
    assert.equal(directShortcutsRead, false)

    // Handled command resolves and runs via ctx.get('shortcuts').
    let fallbackRuns = 0
    ctx.get = name => (name === 'shortcuts'
      ? {
          registry: {
            commands: new Map([['session.search', {
              resolve: () => ({ status: 'handled', run: () => { fallbackRuns++ } }),
            }]]),
          },
        }
      : undefined)
    assert.equal(openSwitcherSessions(ctx), true)
    assert.equal(fallbackRuns, 1)
    assert.equal(directShortcutsRead, false)
  } finally {
    delete (ctx as unknown as Record<string, unknown>).shortcuts
    delete ctx.get
    removeFallbackEntry()
  }
})

test('settings panel uses compact preview bar with trash tray, tooltips, unified card layout, and responsive styles', () => {
  const { ctx, slotEntries, effects, registerSlot } = createFakeContext()
  const stubReact = {
    ...react,
    useRef: (initial: unknown) => ({ current: initial }),
    useState: (initial: unknown) => [initial, () => {}],
    useSyncExternalStore: (_sub: unknown, getSnapshot: () => unknown) => getSnapshot(),
  }
  const stubPlugin = registration!.factory((id: string) => {
    if (id === 'react') return stubReact
    if (id === 'react/jsx-runtime') return jsxRuntime
    if (id === 'react-dom') return reactDom
    if (id === '@deepseek-ai/dsh-client-ui-primitives') return fakePrimitives
    throw new Error(`Unexpected module request: ${id}`)
  })
  stubPlugin.apply(ctx)
  const removeSwitcher = registerSlot({ name: 'shell.overlay', id: 'dsh-workspace-switcher' }, () => null)
  const configComponent = slotEntries.get('plugins.bundle.config')?.[0]?.component as ((props: Record<string, unknown>) => react.ReactElement)
  assert.ok(configComponent)
  const summaryEl = configComponent({ view: 'summary', t: String })
  assert.equal((summaryEl.type as (p: unknown) => unknown)(summaryEl.props), null)
  const wrapper = configComponent({ view: 'page', t: String })
  const rendered = (wrapper.type as (p: unknown) => react.ReactElement)(wrapper.props)
  const panel = (rendered.type as (p: unknown) => react.ReactElement)(rendered.props)
  const serialized = JSON.stringify(panel, (_k, value) => typeof value === 'function' ? value.name : value)
  assert.match(serialized, /Button/)
  assert.match(serialized, /Switch/)
  assert.match(serialized, /Tooltip/)
  assert.match(serialized, /knobs-list/)
  assert.match(serialized, /knobs-head/)
  assert.match(serialized, /data-dsh-css-preview-pill/)
  assert.match(serialized, /data-dsh-css-trash/)
  assert.doesNotMatch(serialized, /dsh-css-item-list/)
  const children = react.Children.toArray((panel.props as { children?: react.ReactNode }).children) as react.ReactElement[]
  const styleEl = children.find(child => child.type === 'style')
  const cssText = String((styleEl?.props as { children?: unknown } | undefined)?.children ?? '')
  assert.doesNotMatch(cssText, /--dsw-alias-card-fill/)
  assert.match(cssText, /\.dsh-css-pill\s*\{[^}]*border:\s*0\.5px solid transparent;[^}]*background:\s*transparent;/s)
  assert.doesNotMatch(cssText, /--dsw-alias-bg-layer-1/)
  assert.match(cssText, /\[data-dsh-aggregate-member\]/)
  assert.match(cssText, /@container \(max-width: 440px\)/)
  assert.doesNotMatch(cssText, /max-width:\s*560px/)
  removeSwitcher()
  for (const effect of effects) effect.dispose()
})

function findElements(
  node: unknown,
  predicate: (el: react.ReactElement<Record<string, unknown>>) => boolean,
): react.ReactElement<Record<string, unknown>>[] {
  const results: react.ReactElement<Record<string, unknown>>[] = []
  const visit = (item: unknown) => {
    if (item === null || item === undefined || typeof item === 'boolean' || typeof item === 'string' || typeof item === 'number') {
      return
    }
    if (Array.isArray(item)) {
      for (const child of item) visit(child)
      return
    }
    if (react.isValidElement(item)) {
      const el = item as react.ReactElement<Record<string, unknown>>
      if (predicate(el)) results.push(el)
      if (typeof el.type === 'function') {
        try {
          visit((el.type as (props: Record<string, unknown>) => unknown)(el.props))
          return
        } catch {
          // Primitive/component with missing browser hooks: inspect direct children instead.
        }
      }
      if (el.props?.children !== undefined) visit(el.props.children)
    }
  }
  visit(node)
  return results
}

test('status pill shows the real watched count first and switches glyphs without losing the pin', () => {
  const { ctx, slotEntries, effects } = createFakeContext()
  const stubReact = {
    ...react,
    useMemo: (get: () => unknown) => get(), useRef: () => ({ current: null }),
    useEffect: () => {}, useLayoutEffect: () => {},
    useState: (initial: unknown) => [initial === null ? { mode: 'rail', target: {} } : initial, () => {}],
  }
  const stubPlugin = registration!.factory(id => {
    if (id === 'react') return stubReact
    if (id === 'react/jsx-runtime') return jsxRuntime
    if (id === 'react-dom') return { createPortal: (node: unknown) => node }
    if (id === '@deepseek-ai/dsh-client-ui-primitives') return fakePrimitives
    throw new Error(`Unexpected module request: ${id}`)
  })
  stubPlugin.apply(ctx)
  const overlay = slotEntries.get('shell.overlay')![0]!.component as (props: object) => unknown
  const selector = (value: unknown) => (select: (x: unknown) => unknown) => select(value)
  const render = (ids: string[] | undefined, watchMode = false, pinnedSessionIds = ['a']) => overlay({
    useSessions: selector({ ids: ['a', 'b'], byId: { a: { id: 'a' }, b: { id: 'b' } } }),
    useWorkspaces: selector({ items: [], pinnedSessionIds, archivedSessionIds: [] }),
    useSessionStatus: selector(new Map()),
    useDisplayPreferences: selector({ order: ['pinned'], enabled: { pinned: true } }),
    useSwitcherAvailable: selector(false), useUseSwitcher: selector(false),
    useWatchedSummary: selector(ids === undefined ? undefined : { ids, watchMode }),
    workspaceT: (key: string) => key, t: (key: string, arg: unknown) => `${key}:${JSON.stringify(arg)}`,
  })
  const chips = (tree: unknown) => findElements(tree, el => el.props['data-status-group'] !== undefined)
    .map(el => el.props['data-status-group'])
  const glyph = (tree: unknown) => findElements(tree, el => el.props['data-dsh-watch-icon'] !== undefined)
    .map(el => el.props['data-dsh-watch-icon'])
  const counts = (tree: unknown) => findElements(tree, el => el.props.className === 'dsh-css-count')
    .map(el => el.props.children)
  try {
    assert.deepEqual(chips(render(undefined)), ['pinned'])
    const empty = render([], true)
    assert.deepEqual(chips(empty), ['pinned'])
    assert.deepEqual(counts(empty), [1])
    assert.deepEqual(glyph(empty), [])
    const pill = (tree: unknown) => findElements(tree, el => el.props['data-dsh-collapsed-sidebar-status-pill'] !== undefined)
    assert.doesNotMatch(String(pill(empty)[0]?.props['aria-label']), /count\.watch/)
    assert.equal(pill(render([], false, [])).length, 0)
    assert.deepEqual(chips(render(['b'], false, [])), ['watched'])
    const eye = render(['b', 'a'])
    assert.deepEqual(chips(eye), ['watched', 'pinned'])
    assert.deepEqual(counts(eye), [2, 1])
    assert.deepEqual(glyph(eye), ['eye'])
    assert.deepEqual(glyph(render(['b', 'a'], true)), ['watch'])
  } finally {
    for (const effect of effects.toReversed()) effect.dispose()
  }
})

test('watched source follows provider activation, replacement, and live mode', () => {
  const { ctx, effects, slotEntries, registerSlot } = createFakeContext()
  plugin.apply(ctx)
  const { hooks: { watchedSummary: source } } = slotEntries.get('shell.overlay')![0]!.inject!() as {
    hooks: { watchedSummary: { getSnapshot(): unknown; subscribe(fn: () => void): () => void } }
  }
  const seen: unknown[] = []
  const stop = source.subscribe(() => seen.push(source.getSnapshot()))
  try {
    assert.equal(source.getSnapshot(), undefined)
    const entry = { name: 'shell.overlay', id: 'dsh-watched-sessions.watch-mode' }
    const removeOld = registerSlot({ ...entry, inject: () => ({ hooks: { watchMode: true } }) }, null)
    assert.equal(source.getSnapshot(), undefined)
    removeOld()
    let value = { ids: ['watch-a'], watchMode: false }
    let publish: (() => void) | undefined
    const remove = registerSlot({ ...entry, inject: () => ({ hooks: { watchedSummary: {
      getSnapshot: () => value,
      subscribe(listener: () => void) { publish = listener; return () => { publish = undefined } },
    } } }) }, null)
    assert.equal(seen.at(-1), value)
    value = { ids: ['watch-a'], watchMode: true }
    publish!()
    assert.equal(seen.at(-1), value)
    remove()
    assert.equal(seen.at(-1), undefined)
    assert.equal(publish, undefined)
    registerSlot({ ...entry, inject: () => ({ hooks: { watchedSummary: {
      getSnapshot: () => ({ ids: [42], watchMode: true }), subscribe: () => () => {},
    } } }) }, null)
    assert.equal(source.getSnapshot(), undefined)
  } finally {
    stop()
    for (const effect of effects.toReversed()) effect.dispose()
  }
})

test('status popover keeps watched sessions first and native unpin actions unchanged', async () => {
  const { ctx, unpinnedSessions, slotEntries, effects } = createFakeContext()
  const stubReact = {
    ...react,
    useRef: (initial: unknown) => ({ current: initial }),
    useState: (initial: unknown) => [typeof initial === 'function' ? (initial as () => unknown)() : initial, () => {}],
    useEffect: () => {},
    useLayoutEffect: () => {},
    useSyncExternalStore: (_sub: unknown, getSnapshot: () => unknown) => getSnapshot(),
  }
  const stubPlugin = registration!.factory((id: string) => {
    if (id === 'react') return stubReact
    if (id === 'react/jsx-runtime') return jsxRuntime
    if (id === 'react-dom') return { ...reactDom, createPortal: (node: unknown) => node }
    if (id === '@deepseek-ai/dsh-client-ui-primitives') return fakePrimitives
    throw new Error(`Unexpected module request: ${id}`)
  })
  stubPlugin.apply(ctx)

  const overlayEntry = slotEntries.get('shell.overlay')?.[0]
  const injected = overlayEntry?.inject?.() as { unpinSession: (id: string) => Promise<void> }
  await injected.unpinSession('s-via-overlay')
  assert.deepEqual(unpinnedSessions, ['s-via-overlay'])

  const { StatusPopover } = stubPlugin.__test as {
    StatusPopover: (props: Record<string, unknown>) => react.ReactElement
  }

  const g = globalThis as unknown as {
    window: Record<string, unknown>
  }
  const prevWindow = g.window
  g.window = { ...prevWindow, innerWidth: 1200, innerHeight: 800 }

  try {
    const opened: string[] = []
    const unpinned: string[] = []
    let closed = 0
    const summary = {
      watched: [
        { id: 's-watch', title: 'Watched Session', pinned: false, updatedAt: 500, runningSubagentCount: 0 },
        { id: 's-pin', title: 'Pinned Session', pinned: true, group: 'pinned', updatedAt: 500, runningSubagentCount: 0 },
      ],
      waiting: [],
      running: [
        { id: 's-run-pin', title: 'Running Pinned', pinned: true, group: 'running', updatedAt: 2000, runningSubagentCount: 0 },
        { id: 's-run-plain', title: 'Running Plain', pinned: false, group: 'running', updatedAt: 1000, runningSubagentCount: 0 },
      ],
      completed: [],
      pinned: [
        { id: 's-pin', title: 'Pinned Session', pinned: true, group: 'pinned', updatedAt: 500, runningSubagentCount: 0 },
      ],
      byGroup: {
        waiting: [],
        running: [
          { id: 's-run-pin', title: 'Running Pinned', pinned: true, group: 'running', updatedAt: 2000, runningSubagentCount: 0 },
          { id: 's-run-plain', title: 'Running Plain', pinned: false, group: 'running', updatedAt: 1000, runningSubagentCount: 0 },
        ],
        completed: [],
        pinned: [
          { id: 's-pin', title: 'Pinned Session', pinned: true, group: 'pinned', updatedAt: 500, runningSubagentCount: 0 },
        ],
      },
      counts: { waiting: 0, running: 2, completed: 0, pinned: 1, total: 3 },
    }

    const anchorEl = {
      getBoundingClientRect: () => ({ top: 8, left: 40, bottom: 36, right: 120, width: 80, height: 28 }),
      ownerDocument: { body: {} },
    }

    const popoverEl = StatusPopover({
      anchorEl,
      mode: 'header-seat',
      summary,
      watchedLabel: 'Watched sessions',
      order: ['pinned', 'running', 'waiting', 'completed'],
      enabled: { pinned: true, running: true, waiting: true, completed: true },
      currentSessionId: undefined,
      t: (key: string) => key,
      workspaceT: (key: string) => (key === 'actions.unpin' ? 'Unpin' : key),
      onOpenSession: (id: string) => { opened.push(id) },
      onUnpinSession: async (id: string) => { unpinned.push(id) },
      onClose: () => { closed++ },
    })

    const unpinBtns = findElements(popoverEl, el => el.props['data-dsh-css-unpin'] !== undefined)
    assert.deepEqual(unpinBtns.map(btn => btn.props['data-dsh-css-unpin']), ['s-pin', 's-run-pin'])

    for (const btn of unpinBtns) {
      assert.equal(btn.props['aria-label'], 'Unpin')
      ;(btn.props.onClick as () => void)()
    }
    await Promise.resolve()
    assert.deepEqual(unpinned, ['s-pin', 's-run-pin'])
    assert.deepEqual(opened, [])
    assert.equal(closed, 0)

    const rowBtns = findElements(popoverEl, el => el.props['data-dsh-css-row'] !== undefined)
    assert.equal(rowBtns.length, 5)
    assert.equal(rowBtns[0]!.props.title, 'Watched Session')
    assert.equal(findElements(popoverEl, el => el.props.className === 'dsh-css-popover-total')[0]?.props.children, 4)
    ;(rowBtns[0]!.props.onClick as () => void)()
    assert.deepEqual(opened, ['s-watch'])
    assert.equal(closed, 1)

    // Verify rejected unpinSession promise is handled without throwing an unhandled rejection.
    const rejectingEl = StatusPopover({
      anchorEl,
      mode: 'header-seat',
      summary,
      order: ['pinned', 'running', 'waiting', 'completed'],
      enabled: { pinned: true, running: true, waiting: true, completed: true },
      currentSessionId: undefined,
      t: (key: string) => key,
      workspaceT: (key: string) => key,
      onOpenSession: () => {},
      onUnpinSession: async () => { throw new Error('rpc failed') },
      onClose: () => {},
    })
    const rejectingBtn = findElements(rejectingEl, el => el.props['data-dsh-css-unpin'] === 's-pin')[0]!
    assert.equal(rejectingBtn.props['aria-label'], 'popover.unpin', 'falls back to plugin locale when workspaceT returns key')
    ;(rejectingBtn.props.onClick as () => void)()
    await new Promise(resolve => setTimeout(resolve, 10))
  } finally {
    g.window = prevWindow
    for (const effect of effects) effect.dispose()
  }
})

test('anchor mutation filter ignores streaming chat updates and restores host css vars on cleanup', () => {
  const { isRelevantFrameMutation, useCollapsedAnchor } = plugin.__test as {
    isRelevantFrameMutation: (
      record: { type: 'attributes' | 'childList' | 'characterData'; target: unknown; addedNodes?: unknown[]; removedNodes?: unknown[] },
      frame: unknown,
      currentSeat: unknown,
      currentMount: unknown,
    ) => boolean
    useCollapsedAnchor: (overlayRef: { current: unknown }, active: boolean) => unknown
  }

  const fakeEl = (attrs: Record<string, string> = {}, opts: { inConversation?: boolean; hasChromeDescendant?: boolean } = {}) => ({
    hasAttribute: (name: string) => name in attrs,
    closest: (selector: string) => (opts.inConversation && selector.includes('conversation') ? {} : null),
    querySelector: () => (opts.hasChromeDescendant ? {} : null),
  })
  const frameObj = fakeEl({ 'data-sidebar-collapsed': 'true' })
  const seatObj = fakeEl({ 'data-shell-leading': '' })
  const mountObj = fakeEl()
  const chatBubble = fakeEl({}, { inConversation: true })

  assert.equal(isRelevantFrameMutation({ type: 'childList', target: chatBubble, addedNodes: [fakeEl({}, { inConversation: true })] }, frameObj, seatObj, mountObj), false)
  assert.equal(isRelevantFrameMutation({ type: 'attributes', target: chatBubble }, frameObj, seatObj, mountObj), false)
  assert.equal(isRelevantFrameMutation({ type: 'attributes', target: frameObj }, frameObj, seatObj, mountObj), true)
  assert.equal(isRelevantFrameMutation({ type: 'attributes', target: seatObj }, frameObj, seatObj, mountObj), true)
  assert.equal(isRelevantFrameMutation({ type: 'childList', target: fakeEl(), addedNodes: [fakeEl({ 'data-sidebar-scrollport': '' })] }, frameObj, seatObj, mountObj), true)

  const g = globalThis as unknown as { MutationObserver?: unknown; ResizeObserver?: unknown }
  const prevMut = g.MutationObserver
  const prevResize = g.ResizeObserver
  const observers: Array<{ cb: (records: unknown[]) => void; disconnected: boolean }> = []
  g.MutationObserver = class {
    cb: (records: unknown[]) => void
    disconnected = false
    constructor(cb: (records: unknown[]) => void) {
      this.cb = cb
      observers.push(this)
    }
    observe() {}
    disconnect() { this.disconnected = true }
  }
  g.ResizeObserver = undefined

  const frameProps = new Map<string, string>([['--dsh-frame-leading-clearance', '48px']])
  const frameEl = {
    ownerDocument: null as unknown,
    style: {
      getPropertyValue: (k: string) => frameProps.get(k) ?? '',
      setProperty: (k: string, v: string) => { frameProps.set(k, v) },
      removeProperty: (k: string) => { frameProps.delete(k) },
    },
    hasAttribute: (k: string) => k === 'data-sidebar-collapsed',
    getBoundingClientRect: () => ({ left: 0, right: 800, top: 0, bottom: 600, width: 800, height: 600 }),
    querySelector: (sel: string) => (sel === ':scope > [data-shell-leading]' ? leadingSeatEl : null),
  }
  const leadingSeatEl = {
    isConnected: true,
    hasAttribute: (k: string) => k === 'data-shell-leading',
    getBoundingClientRect: () => ({ left: 10, right: 120, top: 0, bottom: 32, width: 110, height: 32 }),
    appendChild: () => {},
  }
  const docObj = {
    documentElement: {
      style: { getPropertyValue: () => '', setProperty: () => {}, removeProperty: () => {} },
      hasAttribute: () => false,
    },
    defaultView: {
      addEventListener: () => {},
      removeEventListener: () => {},
      requestAnimationFrame: (fn: () => void) => { fn(); return 1 },
      cancelAnimationFrame: () => {},
    },
    createElement: () => ({ setAttribute: () => {}, remove: () => {} }),
  }
  frameEl.ownerDocument = docObj

  let layoutCleanup: (() => void) | undefined
  const hookReact = {
    ...react,
    useState: (initial: unknown) => [initial, () => {}],
    useLayoutEffect: (effect: () => (() => void) | undefined) => { layoutCleanup = effect() },
  }
  const hookPlugin = registration!.factory((id: string) => {
    if (id === 'react') return hookReact
    if (id === 'react/jsx-runtime') return jsxRuntime
    if (id === 'react-dom') return reactDom
    if (id === '@deepseek-ai/dsh-client-ui-primitives') return fakePrimitives
    throw new Error(`Unexpected module request: ${id}`)
  })
  const { useCollapsedAnchor: runAnchor } = hookPlugin.__test as { useCollapsedAnchor: typeof useCollapsedAnchor }
  try {
    runAnchor({ current: { closest: () => ({ parentElement: frameEl }) } }, true)
    assert.equal(frameProps.get('--dsh-frame-leading-clearance'), '128px')
    layoutCleanup?.()
    assert.equal(frameProps.get('--dsh-frame-leading-clearance'), '48px')
    assert.ok(observers.every(o => o.disconnected))
  } finally {
    g.MutationObserver = prevMut
    g.ResizeObserver = prevResize
  }
})

test('CollapsedStatusOverlay degrades cleanly when useSessionStatus is omitted', () => {
  const { ctx, effects, slotEntries } = createFakeContext()
  const hookCalls: string[] = []
  const stubReact = {
    ...react,
    useRef: (initial: unknown) => { hookCalls.push('useRef'); return { current: initial } },
    useState: (initial: unknown) => { hookCalls.push('useState'); return [initial, () => {}] },
    useMemo: (factory: () => unknown) => { hookCalls.push('useMemo'); return factory() },
    useEffect: () => { hookCalls.push('useEffect') },
    useLayoutEffect: () => { hookCalls.push('useLayoutEffect') },
    useSyncExternalStore: (_sub: () => () => void, snap: () => unknown) => { hookCalls.push('useSyncExternalStore'); return snap() },
  }
  const isolatedPlugin = registration!.factory((id: string) => {
    if (id === 'react') return stubReact
    if (id === 'react/jsx-runtime') return jsxRuntime
    if (id === 'react-dom') return reactDom
    if (id === '@deepseek-ai/dsh-client-ui-primitives') return fakePrimitives
    throw new Error(`Unexpected module request: ${id}`)
  })
  isolatedPlugin.apply(ctx)
  const overlay = slotEntries.get('shell.overlay')?.[0]
  assert.ok(overlay)
  const Component = overlay.component as (props: Record<string, unknown>) => unknown
  const baseProps = {
    useSessions: (sel: (s: unknown) => unknown) => sel({ ids: [], byId: {}, projectionsBySession: {} }),
    useWorkspaces: (sel: (s: unknown) => unknown) => sel({ items: [], archivedSessionIds: [], pinnedSessionIds: [] }),
    useDisplayPreferences: (sel: (s: unknown) => unknown) => sel({
      order: ['waiting', 'running', 'completed', 'pinned'],
      enabled: { waiting: true, running: true, completed: true, pinned: true },
    }),
    useSwitcherAvailable: (sel: (s: unknown) => unknown) => sel(false),
    useUseSwitcher: (sel: (s: unknown) => unknown) => sel(false),
    useWatchedSummary: (sel: (s: unknown) => unknown) => sel(undefined),
    openSession: () => {},
    unpinSession: async () => {},
    openSwitcher: () => false,
    workspaceT: (key: string) => key,
    t: (key: string) => key,
  }

  // Missing useSessionStatus falls back to an empty snapshot without throwing.
  hookCalls.length = 0
  assert.doesNotThrow(() => Component(baseProps))
  assert.ok(hookCalls.includes('useSyncExternalStore'))

  // Provided useSessionStatus is invoked directly.
  let invoked = false
  assert.doesNotThrow(() => Component({
    ...baseProps,
    useSessionStatus: (sel: (s: unknown) => unknown) => {
      invoked = true
      return sel(new Map([['s-1', { running: true, pendingInteraction: undefined, completionUnread: false }]]))
    },
  }))
  assert.equal(invoked, true)

  for (const effect of effects) effect.dispose()
})
