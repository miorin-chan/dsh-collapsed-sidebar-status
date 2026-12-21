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
  Modal: ({ open, onClose, title, closeLabel, className, contentClassName, children, footer }: Record<string, unknown>) =>
    open
      ? react.createElement(
          'div',
          { className, role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
          react.createElement('button', { type: 'button', 'aria-label': closeLabel, onClick: onClose }),
          react.createElement('div', { className: contentClassName }, children),
          footer,
        )
      : null,
  StateDot: (props: Record<string, unknown>) => react.createElement('span', props),
  Tooltip: (props: Record<string, unknown>) => react.createElement('span', { 'data-tooltip': props.label }, props.children),
  IconPinFillRegular: fakeIcon,
  IconRefreshOutlineRegular: fakeIcon,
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
  options: { name: string; id?: string; key?: string; order?: number }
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
  const openedSessions: string[] = []
  const unpinnedSessions: string[] = []

  const registerSlot = (
    options: StoredSlotEntry['options'] & { inject?: () => Record<string, unknown> },
    component: unknown,
  ) => {
    const entry: StoredSlotEntry = { options, component, inject: options.inject }
    const list = slotEntries.get(options.name) ?? []
    list.push(entry)
    slotEntries.set(options.name, list)
    return () => {
      const current = slotEntries.get(options.name) ?? []
      const idx = current.indexOf(entry)
      if (idx >= 0) current.splice(idx, 1)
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
        return () => { registeredLocales.delete(namespace) }
      },
      bind(namespace) {
        return (key: string) => (namespace === 'workspace' && key === 'workspace.defaultName' ? 'Default' : key)
      },
    },
    uiWorkspace: {
      openSession(id) { openedSessions.push(id) },
      async unpinSession(id) { unpinnedSessions.push(id) },
    },
    slots: {
      inject(_name, mount) { return mount() },
      register: registerSlot,
      entriesOfSlot(name) { return [...(slotEntries.get(name) ?? [])] },
      subscribe() { return () => {} },
    },
  }

  return { ctx, effects, registeredLocales, slotEntries, openedSessions, unpinnedSessions }
}

type StatusGroup = 'waiting' | 'running' | 'completed' | 'pinned'
interface DisplayPreferences {
  order: readonly StatusGroup[]
  enabled: Readonly<Record<StatusGroup, boolean>>
}

const {
  ALL_STATUS_GROUPS,
  DISPLAY_PREFS_STORAGE_KEY,
  HEADER_ORDER,
  createDisplayPreferences,
  isDefaultDisplayPreferences,
  mainSessionId,
  moveStatusGroup,
  normalizeDisplayPreferences,
  placeStatusGroup,
  resolveWorkspaceName,
  summarizeSessions,
} = plugin.__test as {
  ALL_STATUS_GROUPS: readonly StatusGroup[]
  DISPLAY_PREFS_STORAGE_KEY: string
  HEADER_ORDER: number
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
  isDefaultDisplayPreferences: (prefs: DisplayPreferences) => boolean
  mainSessionId: (byId: Record<string, { id: string; retainedBy?: { mainView?: number } } | undefined> | undefined) => string | undefined
  moveStatusGroup: (order: readonly StatusGroup[], from: number, to: number) => readonly StatusGroup[]
  normalizeDisplayPreferences: (raw: unknown) => DisplayPreferences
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
    options: { defaultWorkspaceName: string; enabled?: Readonly<Record<StatusGroup, boolean>> },
  ) => {
    waiting: { id: string; waitingKind?: string; pinned: boolean; workspaceName?: string }[]
    running: { id: string; runningSubagentCount: number; pinned: boolean }[]
    completed: { id: string; pinned: boolean }[]
    pinned: { id: string; pinned: boolean }[]
    counts: { waiting: number; running: number; completed: number; pinned: number; total: number }
  }
}

test('declares required services and host plugin exports clean apply', async () => {
  assert.equal(plugin.name, '@miorin/dsh-collapsed-sidebar-status')
  assert.deepEqual(plugin.inject, ['slots', 'locale', 'uiWorkspace'])

  const host = await import('../index.js')
  assert.equal(host.name, 'dsh-collapsed-sidebar-status')
  assert.equal(typeof host.apply, 'function')
  assert.equal(host.apply(), undefined)
})

test('registers locales, right-header utilities (-70), shell.overlay, and config cleanly without cross-plugin bridges', () => {
  const { ctx, effects, registeredLocales, slotEntries } = createFakeContext()
  plugin.apply(ctx)

  const locales = registeredLocales.get('dsh-collapsed-sidebar-status')
  assert.ok(locales)
  assert.equal(Object.keys(locales).length, 8)
  for (const dict of Object.values(locales)) {
    assert.deepEqual(Object.keys(dict).sort(), Object.keys(locales.en).sort())
  }

  assert.equal(HEADER_ORDER, -70)
  const headerEntry = slotEntries.get('conversation.session.header.utilities')?.[0]
  assert.ok(headerEntry)
  assert.equal(headerEntry.options.id, 'dsh-collapsed-sidebar-status')
  assert.equal(headerEntry.options.order, -70)

  const overlayEntry = slotEntries.get('shell.overlay')?.[0]
  assert.ok(overlayEntry)
  assert.equal(overlayEntry.options.id, 'dsh-collapsed-sidebar-status')
  const injected = overlayEntry.inject?.() as {
    openSession: (id: string) => void
    unpinSession: (id: string) => Promise<void>
    dialog: { open: () => void; close: () => void; toggle: () => void }
    hooks: Record<string, unknown>
  }
  assert.equal(typeof injected.unpinSession, 'function')
  assert.equal(typeof injected.dialog.toggle, 'function')
  assert.deepEqual(Object.keys(injected.hooks), ['displayPreferences'])

  const configs = slotEntries.get('plugins.bundle.config') ?? []
  assert.equal(configs.length, 1)
  assert.equal(configs[0]?.options.key, '@miorin/dsh-collapsed-sidebar-status')

  for (const effect of effects.toReversed()) effect.dispose()
  assert.equal(registeredLocales.size, 0)
  assert.equal(slotEntries.get('conversation.session.header.utilities')?.length ?? 0, 0)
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
  assert.deepEqual(summary.pinned.map(s => s.id), ['s-pin-1', 's-pin-2'])

  const withoutRunning = summarizeSessions(catalog, statuses, workspaces, {
    defaultWorkspaceName: 'Default Workspace',
    enabled: { waiting: true, running: false, completed: true, pinned: true },
  })
  assert.equal(withoutRunning.counts.running, 0)
  assert.deepEqual(withoutRunning.completed.map(s => s.id), ['s-run', 's-done'])

  const onlyWaitingAndPinned = summarizeSessions(catalog, statuses, workspaces, {
    defaultWorkspaceName: 'Default Workspace',
    enabled: { waiting: true, running: false, completed: false, pinned: true },
  })
  assert.equal(onlyWaitingAndPinned.counts.completed, 0)
  assert.deepEqual(onlyWaitingAndPinned.pinned.map(s => s.id), ['s-pin-1', 's-run', 's-pin-2'])

  assert.equal(resolveWorkspaceName({ title: 'default-workspace', path: '/a/default-workspace' }, '默认工作区'), '默认工作区')
  assert.equal(resolveWorkspaceName({ title: 'custom', path: '/a/b' }, '默认工作区'), 'custom')
  assert.equal(resolveWorkspaceName({ title: '', path: '/a/repo-name' }, '默认工作区'), 'repo-name')
})

test('tracks the actual main session even when a child is open', () => {
  assert.equal(mainSessionId({ a: { id: 'a', retainedBy: { mainView: 0 } }, b: { id: 'b', retainedBy: { mainView: 1 } } }), 'b')
  assert.equal(mainSessionId(undefined), undefined)
  const byId = { missing: undefined, parent: { id: 'parent' } }
  assert.equal(mainSessionId(byId), undefined)
  const child = { id: 'child', origin: 'subagent', parentId: 'parent', retainedBy: { mainView: 1 } }
  assert.equal(mainSessionId({ ...byId, child }), 'child')
})

test('counts each eligible catalog row once and falls back through enabled groups', () => {
  const catalog = {
    ids: ['missing', 'side', 'b', 'b', 'blank', 'archived'],
    byId: {
      side: { id: 'side', title: 'Side chat', origin: 'side', running: true },
      child: { id: 'child', title: 'Worker', origin: 'subagent', running: true },
      archived: { id: 'archived', title: 'Archived', running: true },
      b: { id: 'b', title: 'Second', running: true, updatedAt: 10 },
      blank: { id: 'blank', title: '', blank: true, running: true, updatedAt: 20 },
      a: { id: 'a', title: 'First', running: true, updatedAt: 10 },
    },
  }
  const workspaces = { items: [], archivedSessionIds: ['archived'], pinnedSessionIds: ['missing', 'side', 'child', 'a'] }
  const summary = summarizeSessions(catalog, new Map(), workspaces, { defaultWorkspaceName: '' })
  assert.deepEqual(summary.counts, { waiting: 0, running: 3, completed: 0, pinned: 0, total: 3 })
  assert.deepEqual(summary.running.map(row => row.id), ['blank', 'a', 'b'])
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

test('settings panel uses compact preview bar with trash tray and no switcher toggle', () => {
  const { ctx, slotEntries, effects } = createFakeContext()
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
  const configComponent = slotEntries.get('plugins.bundle.config')?.[0]?.component as ((props: Record<string, unknown>) => react.ReactElement)
  assert.ok(configComponent)
  const summaryEl = configComponent({ view: 'summary', t: String })
  assert.equal((summaryEl.type as (p: unknown) => unknown)(summaryEl.props), null)
  const wrapper = configComponent({ view: 'page', t: String })
  const rendered = (wrapper.type as (p: unknown) => react.ReactElement)(wrapper.props)
  const panel = (rendered.type as (p: unknown) => react.ReactElement)(rendered.props)
  const serialized = JSON.stringify(panel, (_k, value) => typeof value === 'function' ? value.name : value)
  assert.match(serialized, /Button/)
  assert.doesNotMatch(serialized, /Switch/)
  assert.match(serialized, /Tooltip/)
  assert.match(serialized, /data-dsh-css-preview-pill/)
  assert.match(serialized, /data-dsh-css-trash/)
  for (const effect of effects.toReversed()) effect.dispose()
})

test('StatusDialog opens native modal, unpins sessions without closing, and closes on navigation', async () => {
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

  const { StatusDialog } = stubPlugin.__test as {
    StatusDialog: (props: Record<string, unknown>) => react.ReactElement
  }

  try {
    const opened: string[] = []
    const unpinned: string[] = []
    let closed = 0
    const summary = {
      waiting: [],
      running: [
        { id: 's-run-pin', title: 'Running Pinned', blank: false, pinned: true, group: 'running', updatedAt: 2000, runningSubagentCount: 0 },
        { id: 's-run-plain', title: 'Running Plain', blank: false, pinned: false, group: 'running', updatedAt: 1000, runningSubagentCount: 0 },
      ],
      completed: [],
      pinned: [
        { id: 's-pin', title: 'Pinned Session', blank: false, pinned: true, group: 'pinned', updatedAt: 500, runningSubagentCount: 0 },
      ],
      byGroup: {
        waiting: [],
        running: [
          { id: 's-run-pin', title: 'Running Pinned', blank: false, pinned: true, group: 'running', updatedAt: 2000, runningSubagentCount: 0 },
          { id: 's-run-plain', title: 'Running Plain', blank: false, pinned: false, group: 'running', updatedAt: 1000, runningSubagentCount: 0 },
        ],
        completed: [],
        pinned: [
          { id: 's-pin', title: 'Pinned Session', blank: false, pinned: true, group: 'pinned', updatedAt: 500, runningSubagentCount: 0 },
        ],
      },
      counts: { waiting: 0, running: 2, completed: 0, pinned: 1, total: 3 },
    }
    const dialog = {
      id: 'dsh-collapsed-sidebar-status',
      open() {},
      close() { closed++ },
      toggle() {},
      isOpen: () => true,
      dispose() {},
    }

    const dialogEl = StatusDialog({
      dialog,
      summary,
      order: ['pinned', 'running', 'waiting', 'completed'],
      enabled: { pinned: true, running: true, waiting: true, completed: true },
      currentSessionId: undefined,
      t: (key: string, params?: Record<string, unknown>) => (params ? `${key}:${String(params.n ?? '')}` : key),
      workspaceT: (key: string) => (key === 'actions.unpin' ? 'Unpin' : key),
      onOpenSession: (id: string) => { opened.push(id) },
      onUnpinSession: async (id: string) => { unpinned.push(id) },
    })

    const unpinBtns = findElements(dialogEl, el => el.props['data-dsh-css-unpin'] !== undefined)
    assert.deepEqual(unpinBtns.map(btn => btn.props['data-dsh-css-unpin']), ['s-pin', 's-run-pin'])
    for (const btn of unpinBtns) {
      assert.equal(btn.props['aria-label'], 'Unpin')
      ;(btn.props.onClick as () => void)()
    }
    await Promise.resolve()
    assert.deepEqual(unpinned, ['s-pin', 's-run-pin'])
    assert.deepEqual(opened, [])
    assert.equal(closed, 0)

    const rowBtns = findElements(dialogEl, el => el.props['data-dsh-css-row'] !== undefined)
    assert.equal(rowBtns.length, 3)
    assert.equal(findElements(dialogEl, el => el.props.className === 'dsh-css-dialog-count')[0]?.props.children, 'dialog.countOther:3')
    ;(rowBtns[0]!.props.onClick as () => void)()
    assert.deepEqual(opened, ['s-pin'])
    assert.equal(closed, 1)

    // Rejected unpinSession promise degrades silently without unhandled rejection.
    const rejectingEl = StatusDialog({
      dialog,
      summary,
      order: ['pinned', 'running', 'waiting', 'completed'],
      enabled: { pinned: true, running: true, waiting: true, completed: true },
      currentSessionId: undefined,
      t: (key: string) => key,
      workspaceT: (key: string) => key,
      onOpenSession: () => {},
      onUnpinSession: async () => { throw new Error('rpc failed') },
    })
    const rejectingBtn = findElements(rejectingEl, el => el.props['data-dsh-css-unpin'] === 's-pin')[0]!
    assert.equal(rejectingBtn.props['aria-label'], 'dialog.unpin')
    ;(rejectingBtn.props.onClick as () => void)()
    await new Promise(resolve => setTimeout(resolve, 10))
  } finally {
    for (const effect of effects.toReversed()) effect.dispose()
  }
})

test('HeaderStatusPill and CollapsedStatusOverlay degrade cleanly when useSessionStatus is omitted', () => {
  const { ctx, effects, slotEntries } = createFakeContext()
  const hookCalls: string[] = []
  const stubReact = {
    ...react,
    useRef: (initial: unknown) => { hookCalls.push('useRef'); return { current: initial } },
    useState: (initial: unknown) => {
      hookCalls.push('useState')
      return [typeof initial === 'function' ? (initial as () => unknown)() : initial, () => {}]
    },
    useMemo: (factory: () => unknown) => { hookCalls.push('useMemo'); return factory() },
    useEffect: () => { hookCalls.push('useEffect') },
    useLayoutEffect: () => { hookCalls.push('useLayoutEffect') },
    useSyncExternalStore: (_sub: () => () => void, snap: () => unknown) => { hookCalls.push('useSyncExternalStore'); return snap() },
  }
  const isolatedPlugin = registration!.factory((id: string) => {
    if (id === 'react') return stubReact
    if (id === 'react/jsx-runtime') return jsxRuntime
    if (id === 'react-dom') return { ...reactDom, createPortal: (node: unknown) => node }
    if (id === '@deepseek-ai/dsh-client-ui-primitives') return fakePrimitives
    throw new Error(`Unexpected module request: ${id}`)
  })
  isolatedPlugin.apply(ctx)

  const headerEntry = slotEntries.get('conversation.session.header.utilities')?.[0]
  const overlayEntry = slotEntries.get('shell.overlay')?.[0]
  assert.ok(headerEntry && overlayEntry)
  const HeaderComponent = headerEntry.component as (props: Record<string, unknown>) => unknown
  const OverlayComponent = overlayEntry.component as (props: Record<string, unknown>) => unknown
  const injected = overlayEntry.inject!() as Record<string, unknown>

  let sessionsQueried = false
  const baseProps = {
    ...injected,
    useSessions: (sel: (s: unknown) => unknown) => {
      sessionsQueried = true
      return sel({
        ids: ['s-1'],
        byId: { 's-1': { id: 's-1', title: 'Run', running: true, updatedAt: 1000 } },
        projectionsBySession: {},
      })
    },
    useWorkspaces: (sel: (s: unknown) => unknown) => sel({ items: [], archivedSessionIds: [], pinnedSessionIds: [] }),
    useDisplayPreferences: (sel: (s: unknown) => unknown) => sel({
      order: ['waiting', 'running', 'completed', 'pinned'],
      enabled: { waiting: true, running: true, completed: true, pinned: true },
    }),
    t: (key: string) => key,
  }

  // Expanded sidebar: neither header pill nor blank overlay subscribes to session stores.
  hookCalls.length = 0
  sessionsQueried = false
  const expandedHeader = HeaderComponent(baseProps)
  const expandedOverlay = OverlayComponent(baseProps)
  assert.equal(findElements(expandedHeader, el => el.props['data-dsh-collapsed-sidebar-status-pill'] !== undefined).length, 0)
  assert.equal(findElements(expandedOverlay, el => el.props['data-dsh-collapsed-sidebar-status-pill'] !== undefined).length, 0)
  assert.equal(sessionsQueried, false)

  // Collapsed sidebar: header pill subscribes and degrades cleanly when useSessionStatus is omitted.
  const prevDocument = (globalThis as unknown as { document?: unknown }).document
  ;(globalThis as unknown as { document: unknown }).document = {
    querySelector: (selector: string) => (selector === '[data-sidebar-collapsed]' ? {} : null),
  }
  try {
    hookCalls.length = 0
    sessionsQueried = false
    const collapsedHeader = HeaderComponent(baseProps)
    const pills = findElements(collapsedHeader, el => el.props['data-dsh-collapsed-sidebar-status-pill'] !== undefined)
    assert.equal(pills.length, 1)
    assert.equal(sessionsQueried, true)
    assert.ok(hookCalls.includes('useSyncExternalStore'))

    let invoked = false
    const withStatus = HeaderComponent({
      ...baseProps,
      useSessionStatus: (sel: (s: unknown) => unknown) => {
        invoked = true
        return sel(new Map([['s-1', { running: true, pendingInteraction: undefined, completionUnread: false }]]))
      },
    })
    assert.equal(findElements(withStatus, el => el.props['data-dsh-collapsed-sidebar-status-pill'] !== undefined).length, 1)
    assert.equal(invoked, true)
  } finally {
    if (prevDocument === undefined) {
      delete (globalThis as unknown as { document?: unknown }).document
    } else {
      ;(globalThis as unknown as { document?: unknown }).document = prevDocument
    }
  }

  for (const effect of effects.toReversed()) effect.dispose()
})
