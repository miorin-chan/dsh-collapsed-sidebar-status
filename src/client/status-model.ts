/**
 * Pure session status summary and classification for the collapsed sidebar badge.
 *
 * Status precedence and pending-interaction mapping adapted from
 * `@deepseek-ai/dsh-client-ui-workspace` 0.2.2-rc.5 (`src/client/rows/Rows.tsx`,
 * `sessionStatuses`). Copyright (c) 2026 DeepSeek. MIT License, see
 * ../../LICENSE.deepseek-harness.
 */
import type { SessionListState, SessionSummary } from '@deepseek-ai/dsh-api-session-controller/client'
import type { WorkspaceSnapshot, WorkspaceView } from '@deepseek-ai/dsh-api-workspace-controller/client'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import { DEFAULT_DISPLAY_PREFERENCES, type StatusGroup } from './display-preferences'

/** Structural subset of the standard useSessionStatus snapshot (decoupled from owner package across DSH versions). */
export type SessionStatusSnapshot = ReadonlyMap<SessionId, {
  readonly running: boolean | undefined
  readonly pendingInteraction: { readonly kind: string } | undefined
  readonly completionUnread: boolean
}>

export type { StatusGroup } from './display-preferences'
export type WaitingKind = 'approval' | 'plan-review' | 'question'

export interface SessionRow {
  readonly id: SessionId
  readonly title: string
  readonly blank: boolean
  readonly updatedAt: number
  readonly group?: StatusGroup
  readonly waitingKind?: WaitingKind
  readonly runningSubagentCount: number
  readonly pinned: boolean
  readonly workspaceName?: string
}

export interface SalientSession extends SessionRow {
  readonly group: StatusGroup
}

export interface StatusSummary {
  readonly watched: readonly SessionRow[]
  readonly waiting: readonly SalientSession[]
  readonly running: readonly SalientSession[]
  readonly completed: readonly SalientSession[]
  readonly pinned: readonly SalientSession[]
  readonly byGroup: Readonly<Record<StatusGroup, readonly SalientSession[]>>
  readonly counts: {
    readonly waiting: number
    readonly running: number
    readonly completed: number
    readonly pinned: number
    readonly total: number
  }
}

export type SessionCatalogInput = Pick<SessionListState, 'ids' | 'byId'>
  & Partial<Pick<SessionListState, 'projectionsBySession'>>

export type WorkspaceCatalogInput = Pick<WorkspaceSnapshot, 'items' | 'archivedSessionIds'>
  & Partial<Pick<WorkspaceSnapshot, 'pinnedSessionIds'>>

const DEFAULT_WORKSPACE_TITLE = 'default-workspace'

export function toMillis(value: unknown): number {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return 0
    return value < 1e12 ? value * 1000 : value
  }
  if (typeof value === 'string') {
    const parsed = Date.parse(value)
    return Number.isFinite(parsed) ? parsed : 0
  }
  return 0
}

function pathBasename(path: unknown): string {
  if (typeof path !== 'string') return ''
  const parts = path.split(/[\\/]/).filter(Boolean)
  return parts.length === 0 ? '' : parts[parts.length - 1]
}

export function resolveWorkspaceName(
  workspace: Pick<WorkspaceView, 'title' | 'path'> | undefined,
  defaultWorkspaceName: string,
): string | undefined {
  if (workspace === undefined) return undefined
  if (typeof workspace.title === 'string' && workspace.title.trim() !== '') {
    const trimmed = workspace.title.trim()
    return trimmed === DEFAULT_WORKSPACE_TITLE && defaultWorkspaceName !== ''
      ? defaultWorkspaceName
      : trimmed
  }
  const base = pathBasename(workspace.path)
  return base !== '' ? base : undefined
}

export function findCurrentSessionId(
  byId: Readonly<Record<string, Pick<SessionSummary, 'id' | 'retainedBy'> | undefined>> | undefined,
): SessionId | undefined {
  if (byId === undefined) return undefined
  for (const session of Object.values(byId)) {
    if (session !== undefined && (session.retainedBy?.mainView ?? 0) > 0) {
      return session.id
    }
  }
  return undefined
}

function isWaitingKind(kind: unknown): kind is WaitingKind {
  return kind === 'approval' || kind === 'plan-review' || kind === 'question'
}

function compareSalient(left: SalientSession, right: SalientSession): number {
  if (left.updatedAt !== right.updatedAt) return right.updatedAt - left.updatedAt
  return left.id < right.id ? -1 : left.id > right.id ? 1 : 0
}

function countRunningSubagents(
  sessionId: SessionId,
  catalog: SessionCatalogInput,
  statuses: SessionStatusSnapshot,
): number {
  const children = catalog.projectionsBySession?.[sessionId]?.values?.subagentCatalog
  if (!Array.isArray(children)) return 0
  let count = 0
  for (const child of children) {
    const running = statuses.get(child.id)?.running ?? catalog.byId[child.id]?.running
    if (running === true) count++
  }
  return count
}

export function summarizeSessions(
  catalog: SessionCatalogInput | undefined,
  statuses: SessionStatusSnapshot | undefined,
  workspaces: WorkspaceCatalogInput | undefined,
  options: {
    readonly defaultWorkspaceName: string
    readonly watchedIds?: readonly SessionId[]
    readonly enabled?: Readonly<Record<StatusGroup, boolean>>
  },
): StatusSummary {
  const watchedIds = new Set(options.watchedIds)
  const watchedRows = new Map<SessionId, SessionRow>()
  const waiting: SalientSession[] = []
  const running: SalientSession[] = []
  const completed: SalientSession[] = []
  const pinned: SalientSession[] = []
  const enabled = options.enabled ?? DEFAULT_DISPLAY_PREFERENCES.enabled

  if (catalog === undefined || catalog.byId === undefined) {
    const byGroup: Readonly<Record<StatusGroup, readonly SalientSession[]>> = {
      waiting,
      running,
      completed,
      pinned,
    }
    return {
      watched: [],
      waiting,
      running,
      completed,
      pinned,
      byGroup,
      counts: { waiting: 0, running: 0, completed: 0, pinned: 0, total: 0 },
    }
  }

  const archived = new Set(workspaces?.archivedSessionIds ?? [])
  const pinnedOrder = new Map<string, number>()
  for (const [index, id] of (workspaces?.pinnedSessionIds ?? []).entries()) {
    if (!pinnedOrder.has(id)) pinnedOrder.set(id, index)
  }

  const workspaceBySession = new Map<string, string>()
  for (const item of workspaces?.items ?? []) {
    const name = resolveWorkspaceName(item, options.defaultWorkspaceName)
    if (name === undefined || !Array.isArray(item.sessionIds)) continue
    for (const sessionId of item.sessionIds) {
      if (!workspaceBySession.has(sessionId)) workspaceBySession.set(sessionId, name)
    }
  }

  const byId = catalog.byId as Readonly<Record<string, SessionSummary | undefined>>
  const statusMap: SessionStatusSnapshot = statuses ?? new Map()
  const seen = new Set<string>()
  const orderedIds: string[] = [...(Array.isArray(catalog.ids) ? catalog.ids : [])]
  for (const key of Object.keys(byId)) {
    if (!orderedIds.includes(key)) orderedIds.push(key)
  }

  for (const id of orderedIds) {
    if (seen.has(id)) continue
    seen.add(id)
    const session = byId[id]
    if (session === undefined || session.origin === 'subagent' || archived.has(session.id)) continue

    const live = statusMap.get(session.id)
    const pendingKind = live?.pendingInteraction?.kind
    const runningSubagentCount = countRunningSubagents(session.id, catalog, statusMap)
    const isRunning = (live?.running ?? session.running) === true || runningSubagentCount > 0
    const isDone = live?.completionUnread === true
    const isPinned = pinnedOrder.has(session.id)

    let group: StatusGroup | undefined
    let waitingKind: WaitingKind | undefined
    if (enabled.waiting && isWaitingKind(pendingKind)) {
      group = 'waiting'
      waitingKind = pendingKind
    } else if (enabled.running && isRunning) {
      group = 'running'
    } else if (enabled.completed && isDone) {
      group = 'completed'
    } else if (enabled.pinned && isPinned) {
      group = 'pinned'
    }
    const isWatched = watchedIds.has(session.id) && !session.blank
    if (group === undefined && !isWatched) continue

    const row: SessionRow = {
      id: session.id,
      title: typeof session.title === 'string' ? session.title : '',
      blank: Boolean(session.blank),
      updatedAt: toMillis(session.updatedAt),
      ...(group !== undefined ? { group } : {}),
      ...(waitingKind !== undefined ? { waitingKind } : {}),
      runningSubagentCount,
      pinned: isPinned,
      ...(workspaceBySession.has(session.id) ? { workspaceName: workspaceBySession.get(session.id) } : {}),
    }

    if (isWatched) watchedRows.set(session.id, row)
    if (group === undefined) continue
    const item = { ...row, group }
    if (group === 'waiting') waiting.push(item)
    else if (group === 'running') running.push(item)
    else if (group === 'completed') completed.push(item)
    else pinned.push(item)
  }

  waiting.sort(compareSalient)
  running.sort(compareSalient)
  completed.sort(compareSalient)
  pinned.sort((left, right) => {
    const leftPin = pinnedOrder.get(left.id) ?? Number.MAX_SAFE_INTEGER
    const rightPin = pinnedOrder.get(right.id) ?? Number.MAX_SAFE_INTEGER
    if (leftPin !== rightPin) return leftPin - rightPin
    return compareSalient(left, right)
  })

  const byGroup: Readonly<Record<StatusGroup, readonly SalientSession[]>> = {
    waiting,
    running,
    completed,
    pinned,
  }

  const watched = [...watchedIds].flatMap(id => {
    const row = watchedRows.get(id)
    return row === undefined ? [] : [row]
  })
  return {
    watched,
    waiting,
    running,
    completed,
    pinned,
    byGroup,
    counts: {
      waiting: waiting.length,
      running: running.length,
      completed: completed.length,
      pinned: pinned.length,
      total: waiting.length + running.length + completed.length + pinned.length,
    },
  }
}
