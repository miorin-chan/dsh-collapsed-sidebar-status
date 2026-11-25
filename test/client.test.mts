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

const fakePrimitives = {
  MenuSurface: (props: Record<string, unknown>) => react.createElement('div', props),
  StateDot: (props: Record<string, unknown>) => react.createElement('span', props),
  Switch: (props: Record<string, unknown>) => react.createElement('button', props),
  Tooltip: (props: Record<string, unknown>) => props.children,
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
  }
  shortcuts?: {
    registry?: {
      commands?: Map<string, { resolve: (context: { modal: null; region: 'page' }) => { status: string; run?: () => void } }>
    }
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
  const slotListeners = new Map<string, Set<() => void>>()
  const openedSessions: string[] = []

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

  return { ctx, effects, registeredLocales, slotEntries, openedSessions, registerSlot }
}

const {
  createUseSwitcherPreference,
  findCurrentSessionId,
  openSwitcherSessions,
  resolveWorkspaceName,
  summarizeSessions,
} = plugin.__test as {
  createUseSwitcherPreference: (storage: { getItem: (k: string) => string | null; setItem: (k: string, v: string) => void } | undefined) => {
    getSnapshot: () => boolean
    subscribe: (listener: () => void) => () => void
    setEnabled: (next: boolean) => boolean
    sync: () => void
  }
  findCurrentSessionId: (byId: Record<string, { id: string; retainedBy?: { mainView?: number } }> | undefined) => string | undefined
  openSwitcherSessions: (ctx: FakeContext) => boolean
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
    },
    options: { defaultWorkspaceName: string },
  ) => {
    waiting: { id: string; waitingKind?: string; workspaceName?: string }[]
    running: { id: string; runningSubagentCount: number }[]
    completed: { id: string }[]
    counts: { waiting: number; running: number; completed: number; total: number }
  }
}

test('declares required services and host plugin exports clean apply', async () => {
  assert.ok(plugin.inject.includes('slots'))
  assert.ok(plugin.inject.includes('locale'))
  assert.ok(plugin.inject.includes('uiWorkspace'))

  const host = await import('../index.js')
  assert.equal(host.name, 'dsh-collapsed-sidebar-status')
  assert.equal(typeof host.apply, 'function')
  assert.equal(host.apply(), undefined)
})

test('registers locales, shell.overlay, and dynamically exposes Mod+K setting only when switcher is active', () => {
  const { ctx, effects, registeredLocales, slotEntries, registerSlot } = createFakeContext()
  plugin.apply(ctx)

  assert.ok(registeredLocales.has('dsh-collapsed-sidebar-status'))
  assert.equal(Object.keys(registeredLocales.get('dsh-collapsed-sidebar-status')!).length, 8)
  assert.equal(slotEntries.get('shell.overlay')?.length, 1)
  assert.equal(slotEntries.get('shell.overlay')?.[0]?.options.id, 'dsh-collapsed-sidebar-status')
  assert.equal(slotEntries.get('plugins.bundle.config')?.length ?? 0, 0, 'config slot stays absent without Mod+K switcher')

  const removeSwitcher = registerSlot({
    name: 'shell.overlay',
    id: 'dsh-workspace-switcher',
  }, () => null)

  const configs = slotEntries.get('plugins.bundle.config') ?? []
  assert.equal(configs.length, 1, 'config slot registers dynamically when switcher activates')
  assert.equal(configs[0]?.options.key, '@miorin/dsh-collapsed-sidebar-status')

  removeSwitcher()
  assert.equal(slotEntries.get('plugins.bundle.config')?.length ?? 0, 0, 'config slot unregisters when switcher unloads')

  for (const effect of effects) effect.dispose()
  assert.equal(registeredLocales.size, 0)
  assert.equal(slotEntries.get('shell.overlay')?.length ?? 0, 0)
})

test('summarizeSessions mirrors native precedence, filters subagents/archived, and sorts by recency', () => {
  const catalog = {
    ids: ['s-wait', 's-run', 's-subparent', 's-done', 's-idle', 's-archived', 's-subagent', 's-wait-older'],
    byId: {
      's-wait': { id: 's-wait', title: 'Approve PR', running: true, updatedAt: 2000 },
      's-wait-older': { id: 's-wait-older', title: 'Review plan', running: false, updatedAt: 1000 },
      's-run': { id: 's-run', title: 'Build app', running: true, updatedAt: 3000 },
      's-subparent': { id: 's-subparent', title: 'Delegate work', running: false, updatedAt: 2500 },
      's-done': { id: 's-done', title: 'Fixed bug', running: false, updatedAt: 1500 },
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
  }

  const summary = summarizeSessions(catalog, statuses, workspaces, { defaultWorkspaceName: 'Default Workspace' })
  assert.deepEqual(summary.counts, { waiting: 2, running: 2, completed: 1, total: 5 })
  assert.deepEqual(summary.waiting.map(s => s.id), ['s-wait', 's-wait-older'])
  assert.equal(summary.waiting[0]?.waitingKind, 'approval')
  assert.equal(summary.waiting[0]?.workspaceName, 'Default Workspace')
  assert.deepEqual(summary.running.map(s => s.id), ['s-run', 's-subparent'])
  assert.equal(summary.running[1]?.runningSubagentCount, 1)
  assert.deepEqual(summary.completed.map(s => s.id), ['s-done'])

  assert.equal(resolveWorkspaceName({ title: 'default-workspace', path: '/a/default-workspace' }, '默认工作区'), '默认工作区')
  assert.equal(resolveWorkspaceName({ title: 'custom', path: '/a/b' }, '默认工作区'), 'custom')
  assert.equal(resolveWorkspaceName({ title: '', path: '/a/repo-name' }, '默认工作区'), 'repo-name')
  assert.equal(findCurrentSessionId({ a: { id: 'a', retainedBy: { mainView: 0 } }, b: { id: 'b', retainedBy: { mainView: 1 } } }), 'b')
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
})
