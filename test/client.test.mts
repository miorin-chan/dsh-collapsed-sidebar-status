import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  assertEightLocaleParity,
  createMemoryStorage,
  createTestContext,
  installDomEnvironment,
  loadClientBundle,
} from '@miorin/dsh-plugin-test-kit'
import type { ReactElement, ReactNode } from 'react'

type StatusGroup = 'waiting' | 'running' | 'completed' | 'pinned'
interface DisplayPreferences {
  order: readonly StatusGroup[]
  enabled: Readonly<Record<StatusGroup, boolean>>
}

interface PluginTestHelpers {
  ALL_STATUS_GROUPS: readonly StatusGroup[]
  DISPLAY_PREFS_STORAGE_KEY: string
  HEADER_ORDER: number
  StatusDialog: (props: Record<string, unknown>) => ReactElement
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

interface PluginExport {
  name?: string
  inject: readonly string[]
  apply: (ctx: unknown) => void
  __test: PluginTestHelpers
}

const loaded = loadClientBundle<PluginExport>(new URL('../client.js', import.meta.url), {
  expectedId: '@miorin/dsh-collapsed-sidebar-status',
  primitiveOverrides: {
    Tooltip: (props: { label?: string; children?: ReactNode }) =>
      react.createElement('span', { 'data-tooltip': props.label }, props.children),
    relativeTime: (at: number, now: number) => {
      const diff = Math.max(0, now - at)
      if (diff < 60_000) return { unit: 'now', n: 0 }
      return { unit: 'minutes', n: Math.floor(diff / 60_000) }
    },
  },
})

const react = loaded.react as typeof import('react')
const plugin = loaded.plugin

function createPluginContext() {
  const openedSessions: string[] = []
  const unpinnedSessions: string[] = []
  const ctx = createTestContext({
    services: {
      uiWorkspace: {
        openSession(id: string) { openedSessions.push(id) },
        async unpinSession(id: string) { unpinnedSessions.push(id) },
      },
    },
  })
  return { ctx, openedSessions, unpinnedSessions }
}

const {
  ALL_STATUS_GROUPS,
  DISPLAY_PREFS_STORAGE_KEY,
  HEADER_ORDER,
  StatusDialog,
  createDisplayPreferences,
  isDefaultDisplayPreferences,
  mainSessionId,
  moveStatusGroup,
  normalizeDisplayPreferences,
  placeStatusGroup,
  resolveWorkspaceName,
  summarizeSessions,
} = plugin.__test

test('declares required services and host plugin exports clean apply', async () => {
  assert.equal(plugin.name, '@miorin/dsh-collapsed-sidebar-status')
  assert.deepEqual(plugin.inject, ['slots', 'locale', 'uiWorkspace'])

  const host = await import('../index.js')
  assert.equal(host.name, 'dsh-collapsed-sidebar-status')
  assert.equal(typeof host.apply, 'function')
  assert.equal(host.apply(), undefined)
})

test('registers locales, right-header utilities (-70), shell.overlay, and config cleanly without cross-plugin bridges', () => {
  const { ctx } = createPluginContext()
  plugin.apply(ctx)

  const locales = ctx.locale.getNamespace('dsh-collapsed-sidebar-status')
  assert.ok(locales)
  assertEightLocaleParity(locales)

  assert.equal(HEADER_ORDER, -70)
  const headerEntry = ctx.slots.entriesOfSlot('conversation.session.header.utilities')[0]
  assert.ok(headerEntry)
  assert.equal(headerEntry.options.id, 'dsh-collapsed-sidebar-status')
  assert.equal(headerEntry.options.order, -70)

  const overlayEntry = ctx.slots.entriesOfSlot('shell.overlay')[0]
  assert.ok(overlayEntry)
  assert.equal(overlayEntry.options.id, 'dsh-collapsed-sidebar-status')
  const injected = overlayEntry.options.inject?.() as {
    openSession: (id: string) => void
    unpinSession: (id: string) => Promise<void>
    dialog: { open: () => void; close: () => void; toggle: () => void }
    hooks: Record<string, unknown>
  }
  assert.equal(typeof injected.unpinSession, 'function')
  assert.equal(typeof injected.dialog.toggle, 'function')
  assert.deepEqual(Object.keys(injected.hooks), ['displayPreferences'])

  const configs = ctx.slots.entriesOfSlot('plugins.bundle.config')
  assert.equal(configs.length, 1)
  assert.equal(configs[0]?.options.key, '@miorin/dsh-collapsed-sidebar-status')

  ctx.disposeSync()
  ctx.assertClean()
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

  const storage = createMemoryStorage()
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
  assert.ok(Object.hasOwn(storage.snapshot(), DISPLAY_PREFS_STORAGE_KEY))

  assert.equal(store.reset(), true)
  assert.equal(isDefaultDisplayPreferences(store.getSnapshot()), true)
  assert.equal(notifications, 3)

  storage.setItem(DISPLAY_PREFS_STORAGE_KEY, JSON.stringify({ order: ['pinned', 'waiting'], enabled: { pinned: false } }))
  store.sync()
  assert.deepEqual(store.getSnapshot().order, ['pinned', 'waiting', 'running', 'completed'])
  assert.equal(store.getSnapshot().enabled.pinned, false)
  unsub()

  const broken = createMemoryStorage()
  broken.setBlocked(true)
  const brokenStore = createDisplayPreferences(broken)
  assert.equal(isDefaultDisplayPreferences(brokenStore.getSnapshot()), true)
  assert.equal(brokenStore.place('pinned', false), false)
  assert.equal(brokenStore.getSnapshot().enabled.pinned, false)
})

test('settings panel uses compact preview bar with trash tray and no switcher toggle', () => {
  const dom = installDomEnvironment({ fromUrl: import.meta.url })
  const { ctx } = createPluginContext()
  const roots = loaded.createRootManager()
  try {
    plugin.apply(ctx)
    const configEntry = ctx.slots.require('plugins.bundle.config')

    const summary = roots.mountSlot(configEntry, { ownerProps: { view: 'summary', t: String } })
    assert.ok(!summary.container.querySelector('[data-dsh-css-preview-pill]'))
    assert.equal(summary.container.innerHTML, '')

    const page = roots.mountSlot(configEntry, { ownerProps: { view: 'page', t: String } })
    assert.ok(page.container.querySelector('button[data-dsh-css-reset]'))
    assert.ok(!page.container.querySelector('[role="switch"]'))
    assert.ok(page.container.querySelector('[data-tooltip]'))
    assert.ok(page.container.querySelector('[data-dsh-css-preview-pill]'))
    assert.ok(page.container.querySelector('[data-dsh-css-trash]'))
  } finally {
    roots.unmountAll()
    ctx.disposeSync()
    ctx.assertClean()
    dom.restore()
  }
})

test('StatusDialog opens native modal, unpins sessions without closing, and closes on navigation', async () => {
  const dom = installDomEnvironment({ fromUrl: import.meta.url })
  const { ctx, unpinnedSessions } = createPluginContext()
  const roots = loaded.createRootManager()
  try {
    plugin.apply(ctx)

    const overlayEntry = ctx.slots.require('shell.overlay')
    const injected = overlayEntry.options.inject?.() as { unpinSession: (id: string) => Promise<void> }
    await injected.unpinSession('s-via-overlay')
    assert.deepEqual(unpinnedSessions, ['s-via-overlay'])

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

    const mounted = roots.mount(react.createElement(StatusDialog, {
      dialog,
      summary,
      order: ['pinned', 'running', 'waiting', 'completed'],
      enabled: { pinned: true, running: true, waiting: true, completed: true },
      currentSessionId: undefined,
      t: (key: string, params?: Record<string, unknown>) => (params ? `${key}:${String(params.n ?? '')}` : key),
      workspaceT: (key: string) => (key === 'actions.unpin' ? 'Unpin' : key),
      onOpenSession: (id: string) => { opened.push(id) },
      onUnpinSession: async (id: string) => { unpinned.push(id) },
    }))

    const unpinBtns = [...mounted.container.querySelectorAll<HTMLButtonElement>('[data-dsh-css-unpin]')]
    assert.deepEqual(unpinBtns.map(btn => btn.getAttribute('data-dsh-css-unpin')), ['s-pin', 's-run-pin'])
    for (const btn of unpinBtns) {
      assert.equal(btn.getAttribute('aria-label'), 'Unpin')
      await roots.act(async () => { btn.click() })
    }
    assert.deepEqual(unpinned, ['s-pin', 's-run-pin'])
    assert.deepEqual(opened, [])
    assert.equal(closed, 0)

    const rowBtns = [...mounted.container.querySelectorAll<HTMLButtonElement>('[data-dsh-css-row]')]
    assert.equal(rowBtns.length, 3)
    assert.equal(mounted.container.querySelector('.dsh-css-dialog-count')?.textContent, 'dialog.countOther:3')
    await roots.act(async () => { rowBtns[0]!.click() })
    assert.deepEqual(opened, ['s-pin'])
    assert.equal(closed, 1)

    // Rejected unpinSession promise degrades silently without unhandled rejection.
    const rejecting = roots.mount(react.createElement(StatusDialog, {
      dialog,
      summary,
      order: ['pinned', 'running', 'waiting', 'completed'],
      enabled: { pinned: true, running: true, waiting: true, completed: true },
      currentSessionId: undefined,
      t: (key: string) => key,
      workspaceT: (key: string) => key,
      onOpenSession: () => {},
      onUnpinSession: async () => { throw new Error('rpc failed') },
    }))
    const rejectingBtn = rejecting.container.querySelector<HTMLButtonElement>('[data-dsh-css-unpin="s-pin"]')
    assert.ok(rejectingBtn)
    assert.equal(rejectingBtn.getAttribute('aria-label'), 'dialog.unpin')
    await roots.act(async () => {
      rejectingBtn.click()
      await new Promise(resolve => setTimeout(resolve, 10))
    })
  } finally {
    roots.unmountAll()
    ctx.disposeSync()
    ctx.assertClean()
    dom.restore()
  }
})

test('StatusDialog scrolls only enough to reveal keyboard focus across groups', (t) => {
  const dom = installDomEnvironment({ fromUrl: import.meta.url })
  const roots = loaded.createRootManager()
  try {
    const ids = Array.from({ length: 30 }, (_, i) => `session-${i}`)
    const byId = Object.fromEntries(ids.map((id, i) => [id, { id, title: id, running: i >= 2 }]))
    const summary = summarizeSessions({ ids, byId }, new Map(), {
      items: [], archivedSessionIds: [], pinnedSessionIds: ids.slice(0, 2),
    }, { defaultWorkspaceName: '' })
    const { container } = roots.mount(react.createElement(StatusDialog, {
      ...normalizeDisplayPreferences({}), summary, t: String, workspaceT: String,
    }))
    const list = container.querySelector<HTMLElement>('[data-dsh-collapsed-sidebar-status-dialog]')
    assert.ok(list)
    const rows = [...list.querySelectorAll<HTMLButtonElement>('[data-dsh-css-row]')]
    assert.equal(rows.length, 30)

    // jsdom has no layout. Model a bordered viewport and a 20px heading before each group.
    Object.defineProperties(list, { clientTop: { value: 1 }, clientHeight: { value: 110 } })
    list.getBoundingClientRect = () => new dom.window.DOMRect(0, 80, 300, 111)
    rows.forEach((row, i) => {
      const offset = i * 40 + (i < 2 ? 20 : 40)
      row.getBoundingClientRect = () => new dom.window.DOMRect(0, 81 + offset - list.scrollTop, 300, 40)
    })
    list.focus()
    const focus = t.mock.method(dom.window.HTMLElement.prototype, 'focus')
    function press(key: string, init: KeyboardEventInit = {}) {
      const event = new dom.window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
      dom.document.activeElement!.dispatchEvent(event)
      return event.defaultPrevented
    }
    for (const init of [{ isComposing: true }, { keyCode: 229 }, { metaKey: true }, { ctrlKey: true }, { altKey: true }]) {
      assert.equal(press('End', init), false)
    }
    assert.equal(focus.mock.callCount(), 0)
    assert.equal(list.scrollTop, 0)

    function move(key: string, index: number, scrollTop: number) {
      assert.equal(press(key), true)
      assert.ok(dom.document.activeElement === rows[index])
      assert.deepEqual(focus.mock.calls.at(-1)?.arguments, [{ preventScroll: true }])
      assert.equal(list!.scrollTop, scrollTop, `${key} to row ${index}`)
    }
    move('End', 29, 1130)
    move('Home', 0, 20)
    move('ArrowDown', 1, 20)
    move('ArrowDown', 2, 50)
    move('ArrowDown', 3, 90)
    move('ArrowUp', 2, 90)
    move('ArrowUp', 1, 60)
  } finally {
    roots.unmountAll()
    dom.restore()
  }
})

test('HeaderStatusPill and CollapsedStatusOverlay degrade cleanly when useSessionStatus is omitted', () => {
  const dom = installDomEnvironment({ fromUrl: import.meta.url })
  const { ctx } = createPluginContext()
  const roots = loaded.createRootManager()
  try {
    plugin.apply(ctx)

    const headerEntry = ctx.slots.require('conversation.session.header.utilities')
    const overlayEntry = ctx.slots.require('shell.overlay')

    let sessionsQueried = false
    const baseProps = {
      useSessions: (sel: (s: unknown) => unknown) => {
        sessionsQueried = true
        return sel({
          ids: ['s-1'],
          byId: { 's-1': { id: 's-1', title: 'Run', running: true, updatedAt: 1000 } },
          projectionsBySession: {},
        })
      },
      useWorkspaces: (sel: (s: unknown) => unknown) => sel({ items: [], archivedSessionIds: [], pinnedSessionIds: [] }),
      t: (key: string) => key,
    }

    // Expanded sidebar: neither header pill nor blank overlay subscribes to session stores.
    sessionsQueried = false
    const expandedHeader = roots.mountSlot(headerEntry, { ownerProps: baseProps })
    const expandedOverlay = roots.mountSlot(overlayEntry, { ownerProps: baseProps })
    assert.ok(!expandedHeader.container.querySelector('[data-dsh-collapsed-sidebar-status-pill]'))
    assert.ok(!expandedOverlay.container.querySelector('[data-dsh-collapsed-sidebar-status-pill]'))
    assert.equal(sessionsQueried, false)

    // Collapsed sidebar: header pill subscribes and degrades cleanly when useSessionStatus is omitted.
    const marker = dom.document.createElement('div')
    marker.setAttribute('data-sidebar-collapsed', '')
    dom.document.body.append(marker)

    sessionsQueried = false
    const collapsedHeader = roots.mountSlot(headerEntry, { ownerProps: baseProps })
    assert.equal(collapsedHeader.container.querySelectorAll('[data-dsh-collapsed-sidebar-status-pill]').length, 1)
    assert.equal(sessionsQueried, true)

    let invoked = false
    const withStatus = roots.mountSlot(headerEntry, {
      ownerProps: {
        ...baseProps,
        useSessionStatus: (sel: (s: unknown) => unknown) => {
          invoked = true
          return sel(new Map([['s-1', { running: true, pendingInteraction: undefined, completionUnread: false }]]))
        },
      },
    })
    assert.equal(withStatus.container.querySelectorAll('[data-dsh-collapsed-sidebar-status-pill]').length, 1)
    assert.equal(invoked, true)
  } finally {
    roots.unmountAll()
    ctx.disposeSync()
    ctx.assertClean()
    dom.restore()
  }
})
