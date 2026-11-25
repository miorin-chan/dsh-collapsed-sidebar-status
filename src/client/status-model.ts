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
import type { SessionStatusSnapshot } from '@deepseek-ai/dsh-client-ui-session/client'
import type { SessionId } from '@deepseek-ai/dsh-session/types'

export type WaitingKind = 'approval' | 'plan-review' | 'question'
export type StatusGroup = 'waiting' | 'running' | 'completed'

export interface SalientSession {
  readonly id: SessionId
  readonly title: string
  readonly blank: boolean
  readonly updatedAt: number
  readonly group: StatusGroup
  readonly waitingKind?: WaitingKind
  readonly runningSubagentCount: number
  readonly workspaceName?: string
}

export interface StatusSummary {
  readonly waiting: readonly SalientSession[]
  readonly running: readonly SalientSession[]
  readonly completed: readonly SalientSession[]
  readonly counts: {
    readonly waiting: number
    readonly running: number
    readonly completed: number
    readonly total: number
  }
}

export type SessionCatalogInput = Pick<SessionListState, 'ids' | 'byId'>
  & Partial<Pick<SessionListState, 'projectionsBySession'>>

export type WorkspaceCatalogInput = Pick<WorkspaceSnapshot, 'items' | 'archivedSessionIds'>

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
  options: { readonly defaultWorkspaceName: string },
): StatusSummary {
  const waiting: SalientSession[] = []
  const running: SalientSession[] = []
  const completed: SalientSession[] = []

  if (catalog === undefined || catalog.byId === undefined) {
    return {
      waiting,
      running,
      completed,
      counts: { waiting: 0, running: 0, completed: 0, total: 0 },
    }
  }

  const archived = new Set(workspaces?.archivedSessionIds ?? [])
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

    let group: StatusGroup | undefined
    let waitingKind: WaitingKind | undefined
    if (isWaitingKind(pendingKind)) {
      group = 'waiting'
      waitingKind = pendingKind
    } else if (isRunning) {
      group = 'running'
    } else if (isDone) {
      group = 'completed'
    }
    if (group === undefined) continue

    const item: SalientSession = {
      id: session.id,
      title: typeof session.title === 'string' ? session.title : '',
      blank: Boolean(session.blank),
      updatedAt: toMillis(session.updatedAt),
      group,
      ...(waitingKind !== undefined ? { waitingKind } : {}),
      runningSubagentCount,
      ...(workspaceBySession.has(session.id) ? { workspaceName: workspaceBySession.get(session.id) } : {}),
    }

    if (group === 'waiting') waiting.push(item)
    else if (group === 'running') running.push(item)
    else completed.push(item)
  }

  waiting.sort(compareSalient)
  running.sort(compareSalient)
  completed.sort(compareSalient)

  return {
    waiting,
    running,
    completed,
    counts: {
      waiting: waiting.length,
      running: running.length,
      completed: completed.length,
      total: waiting.length + running.length + completed.length,
    },
  }
}
