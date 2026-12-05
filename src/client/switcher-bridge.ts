/**
 * Fail-safe detection and invocation bridge for `@miorin/dsh-workspace-switcher` (Mod+K).
 *
 * Internal shapes verified against `@miorin/dsh-workspace-switcher` 0.1.0 and DSH 0.2.2-rc.5:
 * - `shell.overlay` entry with `options.id === 'dsh-workspace-switcher'`
 * - `entry.inject?.().controls.toggle('sessions')`
 * - Fallback to `ctx.get('shortcuts')?.registry.commands.get('session.search')?.resolve(...)`
 *   only while the switcher entry is present.
 */
import type { Context } from '@deepseek-ai/cordis'
import type { Shortcuts } from '@deepseek-ai/dsh-client-shortcuts/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type { HostObservable, StoredEntry } from '@deepseek-ai/dsh-client-ui-slots'

export const SWITCHER_OVERLAY_ID = 'dsh-workspace-switcher'
const OVERLAY_SLOT = 'shell.overlay'

interface SwitcherInjectedControls {
  readonly controls?: {
    readonly toggle?: (mode: 'sessions' | 'workspaces') => void
  }
}

interface ShortcutRegistryLike {
  readonly commands?: ReadonlyMap<string, {
    readonly resolve?: (context: { readonly modal: null; readonly region: 'page' }) => {
      readonly status?: string
      readonly run?: () => void
    }
  }>
}

type ShortcutsWithRegistry = Shortcuts & { readonly registry?: ShortcutRegistryLike }

export function findSwitcherEntry(ctx: Pick<Context, 'slots'>): StoredEntry | undefined {
  try {
    return ctx.slots.entriesOfSlot(OVERLAY_SLOT).find(entry => entry.options.id === SWITCHER_OVERLAY_ID)
  } catch {
    return undefined
  }
}

export function createSwitcherAvailability(ctx: Pick<Context, 'slots'>): HostObservable<boolean> {
  return {
    getSnapshot: () => findSwitcherEntry(ctx) !== undefined,
    subscribe: (listener: () => void) => ctx.slots.subscribe(OVERLAY_SLOT, listener),
  }
}

export function openSwitcherSessions(
  ctx: Pick<Context, 'slots'> & { readonly get?: (name: 'shortcuts') => unknown },
): boolean {
  const entry = findSwitcherEntry(ctx)
  if (entry === undefined) return false

  try {
    const injected = typeof entry.inject === 'function'
      ? entry.inject() as SwitcherInjectedControls | undefined
      : undefined
    const toggle = injected?.controls?.toggle
    if (typeof toggle === 'function') {
      toggle('sessions')
      return true
    }
  } catch {
    // Fall through to the wrapped session.search command while the switcher is still mounted.
  }

  try {
    const shortcuts = typeof ctx.get === 'function'
      ? ctx.get('shortcuts') as ShortcutsWithRegistry | undefined
      : undefined
    const commands = shortcuts?.registry?.commands
    const command = commands instanceof Map ? commands.get('session.search') : undefined
    const result = command?.resolve?.({ modal: null, region: 'page' })
    if (result?.status === 'handled' && typeof result.run === 'function') {
      result.run()
      return true
    }
  } catch {
    return false
  }

  return false
}
