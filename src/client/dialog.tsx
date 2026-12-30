import { IconPinFillRegular, Modal, StateDot, Tooltip, relativeTime } from '@deepseek-ai/dsh-client-ui-primitives'
import type { StateDotState } from '@deepseek-ai/dsh-client-ui-primitives'
import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import { OVERLAY_MODAL, type OverlayHandle } from '@miorin/dsh-global-overlay'
import { useEffect, useRef, useState, type KeyboardEventHandler, type ReactNode } from 'react'
import type { NS } from './labels'
import type { SalientSession, StatusGroup, StatusSummary, WaitingKind } from './status-model'
import { DIALOG_CSS } from './styles'

type TranslateFn = PropsLocale<typeof NS>['t']
type WorkspaceTranslateFn = PropsLocale<'workspace'>['t']

export interface StatusDialogProps {
  readonly dialog: OverlayHandle
  readonly summary: StatusSummary
  readonly order: readonly StatusGroup[]
  readonly enabled: Readonly<Record<StatusGroup, boolean>>
  readonly currentSessionId: SessionId | undefined
  readonly t: TranslateFn
  readonly workspaceT: WorkspaceTranslateFn
  readonly onOpenSession: (id: SessionId) => void
  readonly onUnpinSession: (id: SessionId) => Promise<void>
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

function sessionDisplayTitle(session: SalientSession, workspaceT: WorkspaceTranslateFn): string {
  if (session.blank) return workspaceT('session.new')
  return session.title !== '' ? session.title : workspaceT('session.untitled')
}

function rowMetaLabel(session: SalientSession, now: number, t: TranslateFn, workspaceT: WorkspaceTranslateFn): string {
  if (session.group === 'waiting' && session.waitingKind !== undefined) {
    return workspaceT(COMPACT_WAITING_KEY[session.waitingKind])
  }
  return formatRelativeStamp(session.updatedAt, now, t)
}

function resolveUnpinLabel(workspaceT: WorkspaceTranslateFn, t: TranslateFn): string {
  const hostLabel = workspaceT('actions.unpin')
  return hostLabel !== 'actions.unpin' ? hostLabel : t('dialog.unpin')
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

export function StatusDialog({
  dialog,
  summary,
  order,
  enabled,
  currentSessionId,
  t,
  workspaceT,
  onOpenSession,
  onUnpinSession,
}: StatusDialogProps): ReactNode {
  const mountedRef = useRef(true)
  const [now, setNow] = useState(Date.now)
  const [unpinningIds, setUnpinningIds] = useState<ReadonlySet<SessionId>>(() => new Set())

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000)
    return () => window.clearInterval(timer)
  }, [])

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

  const handleListKeyDown: KeyboardEventHandler<HTMLDivElement> = (event) => {
    if (event.defaultPrevented || event.nativeEvent?.isComposing || event.keyCode === 229
      || event.ctrlKey || event.altKey || event.metaKey) return
    const list = event.currentTarget
    const rows = [...list.querySelectorAll<HTMLButtonElement>('[data-dsh-css-row]')]
    if (rows.length === 0) return
    const activeEl = list.ownerDocument.activeElement
    const activeRow = (activeEl?.closest('.dsh-css-row-item')?.querySelector('[data-dsh-css-row]') ?? activeEl) as HTMLButtonElement | null
    const index = activeRow !== null ? rows.indexOf(activeRow) : -1
    const last = rows.length - 1
    const next = event.key === 'Home' ? 0
      : event.key === 'End' ? last
      : event.key === 'ArrowDown' ? (index < 0 ? 0 : Math.min(last, index + 1))
      : event.key === 'ArrowUp' ? (index < 0 ? last : Math.max(0, index - 1))
      : -1
    const row = rows[next]
    if (!row) return
    event.preventDefault()
    row.focus({ preventScroll: true })

    // Keep scrolling local to the list, including when the dialog sits inside another scroll container.
    const top = list.getBoundingClientRect().top + list.clientTop
    const bottom = top + list.clientHeight
    const rect = row.getBoundingClientRect()
    if (rect.top < top) list.scrollTop += rect.top - top
    else if (rect.bottom > bottom) list.scrollTop += rect.bottom - bottom
  }

  const groups = order
    .filter(id => enabled[id] && summary.byGroup[id].length > 0)
    .map(id => ({ id, label: t(`group.${id}`), items: summary.byGroup[id] }))
  const unpinLabel = resolveUnpinLabel(workspaceT, t)
  const title = t('dialog.title')
  const total = summary.counts.total

  return (
    <Modal
      open
      onClose={() => { dialog.close() }}
      title={title}
      closeLabel={t('dialog.close')}
      shortcutModal={OVERLAY_MODAL}
      className="dsh-css-dialog"
      contentClassName="dsh-css-dialog-content"
      footer={(
        <span className="dsh-css-dialog-count" role="status">
          {t(total === 1 ? 'dialog.countOne' : 'dialog.countOther', { n: total })}
        </span>
      )}
    >
      <style>{DIALOG_CSS}</style>
      <div
        className="dsh-css-dialog-body"
        data-dsh-collapsed-sidebar-status-dialog=""
        role="group"
        aria-label={title}
        tabIndex={0}
        data-modal-autofocus
        onKeyDown={handleListKeyDown}
      >
        {groups.length === 0 ? (
          <p className="dsh-css-dialog-empty" role="status">{t('dialog.empty')}</p>
        ) : (
          groups.map(group => (
            <section key={group.id} className="dsh-css-group" aria-label={group.label}>
              <div className="dsh-css-group-heading">
                <span>{group.label}</span>
                <span className="dsh-css-group-count">{group.items.length}</span>
              </div>
              {group.items.map(session => {
                const dotState = DOT_STATE_BY_GROUP[session.group]
                const sessionTitle = sessionDisplayTitle(session, workspaceT)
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
                      title={session.workspaceName ? `${sessionTitle} · ${session.workspaceName}` : sessionTitle}
                      onClick={() => {
                        onOpenSession(session.id)
                        dialog.close()
                      }}
                    >
                      {dotState !== undefined && (
                        <span className="dsh-css-row-dot" aria-hidden="true">
                          <StateDot state={dotState} size={12} />
                        </span>
                      )}
                      <span className="dsh-css-row-body">
                        <span className="dsh-css-row-title">{sessionTitle}</span>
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
                    {group.id !== 'pinned' && session.pinned && (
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
          ))
        )}
      </div>
    </Modal>
  )
}
