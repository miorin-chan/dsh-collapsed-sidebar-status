import { IconPinFillRegular, MenuSurface, StateDot, Tooltip, relativeTime } from '@deepseek-ai/dsh-client-ui-primitives'
import type { StateDotState } from '@deepseek-ai/dsh-client-ui-primitives'
import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { AnchorLayoutMode } from '@miorin/dsh-sidebar-anchors'
import type { NS } from './labels'
import type { SessionRow, StatusGroup, StatusSummary, WaitingKind } from './status-model'

type TranslateFn = PropsLocale<typeof NS>['t']
type WorkspaceTranslateFn = PropsLocale<'workspace'>['t']

interface StatusPopoverProps {
  readonly anchorEl: HTMLElement
  readonly mode: AnchorLayoutMode
  readonly summary: StatusSummary
  readonly order: readonly StatusGroup[]
  readonly watchedLabel?: string
  readonly enabled: Readonly<Record<StatusGroup, boolean>>
  readonly currentSessionId: SessionId | undefined
  readonly t: TranslateFn
  readonly workspaceT: WorkspaceTranslateFn
  readonly onOpenSession: (id: SessionId) => void
  readonly onUnpinSession: (id: SessionId) => Promise<void>
  readonly onClose: () => void
}

const DOT_STATE_BY_GROUP: Readonly<Partial<Record<StatusGroup, StateDotState>>> = {
  waiting: 'warning',
  running: 'ongoing',
  completed: 'done',
}

const COMPACT_WAITING_KEY: Readonly<Record<WaitingKind, 'status.compact.approval' | 'status.compact.planReview' | 'status.compact.answer'>> = {
  approval: 'status.compact.approval',
  'plan-review': 'status.compact.planReview',
  question: 'status.compact.answer',
}

const RELATIVE_TIME_KEY = {
  now: 'time.now',
  minutes: 'time.minutes',
  hours: 'time.hours',
  days: 'time.days',
  months: 'time.months',
  years: 'time.years',
} as const

function formatRelativeStamp(updatedAt: number, now: number, t: TranslateFn): string {
  if (updatedAt <= 0) return ''
  const bucket = typeof relativeTime === 'function'
    ? relativeTime(updatedAt, now)
    : { unit: 'now' as const, n: 0 }
  return t(RELATIVE_TIME_KEY[bucket.unit], bucket.unit === 'now' ? undefined : { n: bucket.n })
}

function sessionDisplayTitle(session: SessionRow, workspaceT: WorkspaceTranslateFn): string {
  if (session.blank) return workspaceT('session.new')
  return session.title !== '' ? session.title : workspaceT('session.untitled')
}

function rowMetaLabel(session: SessionRow, now: number, t: TranslateFn, workspaceT: WorkspaceTranslateFn): string {
  if (session.group === 'waiting' && session.waitingKind !== undefined) {
    return workspaceT(COMPACT_WAITING_KEY[session.waitingKind])
  }
  return formatRelativeStamp(session.updatedAt, now, t)
}

function resolveUnpinLabel(workspaceT: WorkspaceTranslateFn, t: TranslateFn): string {
  const hostLabel = workspaceT('actions.unpin')
  return hostLabel !== 'actions.unpin' ? hostLabel : t('popover.unpin')
}

function UnpinButton({
  sessionId,
  label,
  size,
  trailing,
  disabled,
  onUnpin,
}: {
  readonly sessionId: SessionId
  readonly label: string
  readonly size: number
  readonly trailing?: boolean
  readonly disabled: boolean
  readonly onUnpin: (id: SessionId) => void
}): ReactNode {
  return (
    <Tooltip label={label} side="top" delayMs={300} portal>
      <button
        type="button"
        className={trailing ? 'dsh-css-unpin-btn dsh-css-unpin-btn-trailing' : 'dsh-css-unpin-btn'}
        data-dsh-css-unpin={sessionId}
        aria-label={label}
        disabled={disabled}
        onClick={() => { onUnpin(sessionId) }}
      >
        <IconPinFillRegular size={size} />
      </button>
    </Tooltip>
  )
}

function computePopoverPosition(
  anchorRect: DOMRect,
  popoverWidth: number,
  popoverHeight: number,
  mode: AnchorLayoutMode,
  viewportWidth: number,
  viewportHeight: number,
): { readonly top: number; readonly left: number } {
  const margin = 12
  const gap = 6
  if (mode === 'rail') {
    const rightSpace = viewportWidth - anchorRect.right - margin - gap
    const left = rightSpace >= popoverWidth
      ? anchorRect.right + gap
      : Math.max(margin, Math.min(anchorRect.right + gap, viewportWidth - popoverWidth - margin))
    const top = Math.max(margin, Math.min(anchorRect.top, viewportHeight - popoverHeight - margin))
    return { top, left }
  }
  const left = Math.max(margin, Math.min(anchorRect.left, viewportWidth - popoverWidth - margin))
  const belowTop = anchorRect.bottom + gap
  const fitsBelow = belowTop + popoverHeight + margin <= viewportHeight
  const top = fitsBelow
    ? belowTop
    : Math.max(margin, Math.min(anchorRect.top - popoverHeight - gap, viewportHeight - popoverHeight - margin))
  return { top, left }
}

export function StatusPopover({
  anchorEl,
  mode,
  summary,
  order,
  watchedLabel,
  enabled,
  currentSessionId,
  t,
  workspaceT,
  onOpenSession,
  onUnpinSession,
  onClose,
}: StatusPopoverProps): ReactNode {
  const watchedOnlyCount = watchedLabel === undefined ? 0 : summary.watched.filter(row => row.group === undefined).length
  const total = summary.counts.total + watchedOnlyCount
  const surfaceRef = useRef<HTMLDivElement>(null)
  const mountedRef = useRef(true)
  const [now, setNow] = useState(Date.now)
  const [unpinningIds, setUnpinningIds] = useState<ReadonlySet<SessionId>>(() => new Set())
  const [position, setPosition] = useState<{ readonly top: number; readonly left: number }>(() => {
    const rect = anchorEl.getBoundingClientRect()
    return computePopoverPosition(rect, 300, 260, mode, window.innerWidth, window.innerHeight)
  })

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000)
    return () => window.clearInterval(timer)
  }, [])

  useLayoutEffect(() => {
    const updatePosition = () => {
      const rect = anchorEl.getBoundingClientRect()
      const surface = surfaceRef.current
      const width = surface?.offsetWidth || 300
      const height = surface?.offsetHeight || 260
      setPosition(computePopoverPosition(rect, width, height, mode, window.innerWidth, window.innerHeight))
    }
    updatePosition()
    const observer = typeof ResizeObserver === 'function' && surfaceRef.current !== null
      ? new ResizeObserver(updatePosition)
      : undefined
    if (surfaceRef.current !== null) observer?.observe(surfaceRef.current)
    window.addEventListener('resize', updatePosition)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', updatePosition)
    }
  }, [anchorEl, mode, total])

  useEffect(() => {
    const surface = surfaceRef.current
    const firstRow = surface?.querySelector<HTMLButtonElement>('[data-dsh-css-row]')
    const focusTarget = firstRow ?? surface
    focusTarget?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    const doc = anchorEl.ownerDocument
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (target === null) return
      if (anchorEl.contains(target) || surfaceRef.current?.contains(target)) return
      onClose()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        onClose()
        anchorEl.focus({ preventScroll: true })
      }
    }
    const onBlur = () => { onClose() }
    doc.addEventListener('pointerdown', onPointerDown, true)
    doc.addEventListener('keydown', onKeyDown, true)
    doc.defaultView?.addEventListener('blur', onBlur)
    return () => {
      doc.removeEventListener('pointerdown', onPointerDown, true)
      doc.removeEventListener('keydown', onKeyDown, true)
      doc.defaultView?.removeEventListener('blur', onBlur)
    }
  }, [anchorEl, onClose])

  const handleUnpin = async (sessionId: SessionId): Promise<void> => {
    if (unpinningIds.has(sessionId)) return
    setUnpinningIds(prev => {
      const next = new Set(prev)
      next.add(sessionId)
      return next
    })
    try {
      await onUnpinSession(sessionId)
    } catch {
      // Host uiWorkspace.unpinSession surfaces failures via Workspace notice.
    } finally {
      if (mountedRef.current) {
        setUnpinningIds(prev => {
          if (!prev.has(sessionId)) return prev
          const next = new Set(prev)
          next.delete(sessionId)
          return next
        })
      }
    }
  }

  const handleListKeyDown: React.KeyboardEventHandler<HTMLDivElement> = (event) => {
    const rows = [...(surfaceRef.current?.querySelectorAll<HTMLButtonElement>('[data-dsh-css-row]') ?? [])]
    if (rows.length === 0) return
    const activeEl = event.currentTarget.ownerDocument.activeElement as HTMLElement | null
    const activeRow = (activeEl?.closest('.dsh-css-row-item')?.querySelector('[data-dsh-css-row]') ?? activeEl) as HTMLButtonElement | null
    const currentIndex = activeRow !== null ? rows.indexOf(activeRow) : -1
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      const next = currentIndex < 0 ? 0 : (currentIndex + 1) % rows.length
      rows[next]?.focus({ preventScroll: true })
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      const prev = currentIndex <= 0 ? rows.length - 1 : currentIndex - 1
      rows[prev]?.focus({ preventScroll: true })
    } else if (event.key === 'Home') {
      event.preventDefault()
      rows[0]?.focus({ preventScroll: true })
    } else if (event.key === 'End') {
      event.preventDefault()
      rows[rows.length - 1]?.focus({ preventScroll: true })
    }
  }

  const groups: { id: StatusGroup | 'watched'; label: string; items: readonly SessionRow[] }[] = order
    .filter(id => enabled[id] && summary.byGroup[id].length > 0)
    .map(id => ({ id, label: t(`group.${id}`), items: summary.byGroup[id] }))
  if (watchedLabel !== undefined && summary.watched.length > 0) {
    groups.unshift({ id: 'watched', label: watchedLabel, items: summary.watched })
  }

  const unpinLabel = resolveUnpinLabel(workspaceT, t)
  const Surface = MenuSurface ?? 'div'

  const content = (
    <Surface
      ref={surfaceRef}
      compact
      phase="enter"
      role="dialog"
      tabIndex={-1}
      aria-label={t('popover.title')}
      data-dsh-collapsed-sidebar-status-popover=""
      className="dsh-css-popover"
      style={{ top: `${position.top}px`, left: `${position.left}px` }}
      onKeyDown={handleListKeyDown}
    >
      <div className="dsh-css-popover-header">
        <span className="dsh-css-popover-title">{t('popover.title')}</span>
        <span className="dsh-css-popover-total">{total}</span>
      </div>
      {groups.length === 0 ? (
        <div className="dsh-css-popover-empty" role="status">{t('popover.empty')}</div>
      ) : (
        <div className="dsh-css-popover-scroll">
          {groups.map(group => {
            return (
              <section key={group.id} className="dsh-css-group" aria-label={group.label}>
                <div className="dsh-css-group-heading">
                  <span>{group.label}</span>
                  <span className="dsh-css-group-count">{group.items.length}</span>
                </div>
                {group.items.map(session => {
                  const dotState = session.group === undefined ? undefined : DOT_STATE_BY_GROUP[session.group]
                  const title = sessionDisplayTitle(session, workspaceT)
                  const meta = rowMetaLabel(session, now, t, workspaceT)
                  const current = session.id === currentSessionId
                  const unpinning = unpinningIds.has(session.id)
                  return (
                    <div
                      key={session.id}
                      className="dsh-css-row-item"
                      data-dsh-css-row-item=""
                      data-current={current || undefined}
                    >
                      {group.id === 'pinned' && (
                        <UnpinButton
                          sessionId={session.id}
                          label={unpinLabel}
                          size={12}
                          disabled={unpinning}
                          onUnpin={id => { void handleUnpin(id) }}
                        />
                      )}
                      <button
                        type="button"
                        data-dsh-css-row=""
                        data-current={current || undefined}
                        className="dsh-css-row"
                        title={session.workspaceName ? `${title} · ${session.workspaceName}` : title}
                        onClick={() => {
                          onOpenSession(session.id)
                          onClose()
                        }}
                      >
                        {dotState !== undefined && (
                          <span className="dsh-css-row-dot" aria-hidden="true">
                            <StateDot state={dotState} size={12} />
                          </span>
                        )}
                        <span className="dsh-css-row-body">
                          <span className="dsh-css-row-title">{title}</span>
                          {session.workspaceName !== undefined && (
                            <span className="dsh-css-row-workspace">{session.workspaceName}</span>
                          )}
                        </span>
                        {meta !== '' && (
                          <span className="dsh-css-row-meta" data-state={session.group === 'waiting' ? 'warning' : undefined}>
                            {meta}
                          </span>
                        )}
                      </button>
                      {group.id !== 'watched' && group.id !== 'pinned' && session.pinned && (
                        <UnpinButton
                          sessionId={session.id}
                          label={unpinLabel}
                          size={11}
                          trailing
                          disabled={unpinning}
                          onUnpin={id => { void handleUnpin(id) }}
                        />
                      )}
                    </div>
                  )
                })}
              </section>
            )
          })}
        </div>
      )}
    </Surface>
  )

  return createPortal(content, anchorEl.ownerDocument.body)
}
