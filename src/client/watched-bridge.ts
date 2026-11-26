import type { Context } from '@deepseek-ai/cordis'
import type { HostObservable, StoredEntry } from '@deepseek-ai/dsh-client-ui-slots'
import type { SessionId } from '@deepseek-ai/dsh-session/types'

export interface WatchedSummary {
  readonly ids: readonly SessionId[]
  readonly watchMode: boolean
}

const SLOT = 'shell.overlay'
const ID = 'dsh-watched-sessions.watch-mode'

/** Optional read-only integration with Watched sessions; neither plugin requires the other. */
export function createWatchedSource(ctx: Pick<Context, 'slots'>): HostObservable<WatchedSummary | undefined> {
  let entry: StoredEntry | undefined
  let source: HostObservable<unknown> | undefined
  let checked: unknown
  let snapshot: WatchedSummary | undefined
  const resolve = () => {
    const next = ctx.slots.entriesOfSlot(SLOT).find(item => item.options.id === ID)
    if (entry !== next) {
      entry = next
      source = undefined
      checked = undefined
      snapshot = undefined
      try {
        const injected = next?.inject?.() as { hooks?: { watchedSummary?: HostObservable<unknown> } } | undefined
        const candidate = injected?.hooks?.watchedSummary
        if (typeof candidate?.getSnapshot === 'function' && typeof candidate.subscribe === 'function') source = candidate
      } catch {
        // An older or incompatible provider must not disable the status pill.
      }
    }
    return source
  }
  return {
    getSnapshot() {
      try {
        const value = resolve()?.getSnapshot()
        if (value !== checked) {
          checked = value
          const fields = value as Partial<WatchedSummary> | null | undefined
          snapshot = typeof fields?.watchMode === 'boolean' && Array.isArray(fields.ids)
            && fields.ids.every((id: unknown) => typeof id === 'string') ? fields as WatchedSummary : undefined
        }
        return snapshot
      } catch {
        return undefined
      }
    },
    subscribe(listener: () => void) {
      let current: typeof source
      let stopSource: (() => void) | undefined
      const connect = () => {
        const next = resolve()
        if (next === current) return
        stopSource?.()
        current = next
        try { stopSource = next?.subscribe(listener) } catch { stopSource = undefined }
        listener()
      }
      const stopSlots = ctx.slots.subscribe(SLOT, connect)
      connect()
      return () => { stopSlots(); stopSource?.() }
    },
  }
}
