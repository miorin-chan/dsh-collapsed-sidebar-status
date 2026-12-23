/**
 * Browser half of `dsh-collapsed-sidebar-status`.
 *
 * Mounts a compact native-session status pill at the leading edge of the
 * conversation header's right utilities (`conversation.session.header.utilities`,
 * `order: -70`) and falls back on blank Hero headers via `@miorin/dsh-sidebar-anchors`.
 * Clicking opens a centered Modal managed by `@miorin/dsh-global-overlay`.
 */
import type { Context } from '@deepseek-ai/cordis'
import type { SessionListState } from '@deepseek-ai/dsh-api-session-controller/client'
import type { WorkspaceSnapshot } from '@deepseek-ai/dsh-api-workspace-controller/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import { IconPinFillRegular, StateDot, Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import type { StateDotState } from '@deepseek-ai/dsh-client-ui-primitives'
import type {} from '@deepseek-ai/dsh-client-ui-plugin-manager/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-session/client'
import type { HostObservable, InjectFace, PropsLocale, PropsRuntime, SnapshotSelectorHook } from '@deepseek-ai/dsh-client-ui-slots'
import type {} from '@deepseek-ai/dsh-client-ui-workspace/client'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import { OverlayOutlet, getOverlayManager, useOverlayOpen, type OverlayHandle } from '@miorin/dsh-global-overlay'
import { mainSessionId } from '@miorin/dsh-session-list/catalog'
import { useBlankHeaderAnchor, useSidebarCollapsed } from '@miorin/dsh-sidebar-anchors'
import { createElement, useMemo, useRef, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { StatusDialog } from './dialog'
import {
  ALL_STATUS_GROUPS,
  createDisplayPreferences,
  DISPLAY_PREFS_STORAGE_KEY,
  isDefaultDisplayPreferences,
  moveStatusGroup,
  normalizeDisplayPreferences,
  placeStatusGroup,
  type DisplayPreferences,
  type StatusGroup,
} from './display-preferences'
import { LABELS, NS } from './labels'
import { StatusSettings } from './settings'
import { resolveWorkspaceName, summarizeSessions, toMillis, type SessionStatusSnapshot, type StatusSummary } from './status-model'
import { PILL_CSS } from './styles'

const PACKAGE_NAME = '@miorin/dsh-collapsed-sidebar-status'
const OVERLAY_SLOT = 'shell.overlay'
const HEADER_UTILITIES_SLOT = 'conversation.session.header.utilities'
const CONFIG_SLOT = 'plugins.bundle.config'
const HEADER_ORDER = -70

interface SharedInjected {
  readonly dialog: OverlayHandle
  readonly openSession: (id: SessionId) => void
  readonly unpinSession: (id: SessionId) => Promise<void>
  readonly workspaceT: PropsLocale<'workspace'>['t']
  readonly hooks: {
    readonly displayPreferences: HostObservable<DisplayPreferences>
  }
}

const EMPTY_STATUSES: SessionStatusSnapshot = new Map()
const NOOP_SUBSCRIBE = (): (() => void) => () => {}

/** Stand-in selector hook when `useSessionStatus` is absent from runtime props. */
function useEmptyStatuses<Selected>(selector: (value: SessionStatusSnapshot) => Selected): Selected {
  useSyncExternalStore(NOOP_SUBSCRIBE, () => EMPTY_STATUSES, () => EMPTY_STATUSES)
  return selector(EMPTY_STATUSES)
}

type StatusSlotProps = {
  readonly useSessions: PropsRuntime<'shell.overlay'>['useSessions']
  readonly useWorkspaces: PropsRuntime<'shell.overlay'>['useWorkspaces']
  readonly useSessionStatus?: SnapshotSelectorHook<SessionStatusSnapshot> | undefined
} & PropsLocale<typeof NS> & InjectFace<SharedInjected>

const DOT_STATE_BY_GROUP: Readonly<Partial<Record<StatusGroup, { readonly dot: StateDotState; readonly dotSize: number }>>> = {
  waiting: { dot: 'warning', dotSize: 10 },
  running: { dot: 'ongoing', dotSize: 11 },
  completed: { dot: 'done', dotSize: 10 },
}

function readableStorage(): Storage | undefined {
  try {
    return window.localStorage
  } catch {
    return undefined
  }
}

function useLiveSummary(props: Pick<StatusSlotProps, 'useSessions' | 'useSessionStatus' | 'useWorkspaces' | 'useDisplayPreferences' | 'workspaceT'>) {
  const sessions = props.useSessions((state: SessionListState) => state)
  const selectStatuses: SnapshotSelectorHook<SessionStatusSnapshot> = typeof props.useSessionStatus === 'function'
    ? props.useSessionStatus
    : useEmptyStatuses
  const statuses = selectStatuses((state: SessionStatusSnapshot) => state)
  const workspaces = props.useWorkspaces((state: WorkspaceSnapshot) => state)
  const display: DisplayPreferences = props.useDisplayPreferences((value: DisplayPreferences) => value)

  const defaultWorkspaceName = useMemo(() => {
    const translated = props.workspaceT('workspace.defaultName')
    return translated !== 'workspace.defaultName' ? translated : ''
  }, [props.workspaceT])

  const summary = useMemo(
    () => summarizeSessions(sessions, statuses, workspaces, {
      defaultWorkspaceName,
      enabled: display.enabled,
    }),
    [sessions, statuses, workspaces, defaultWorkspaceName, display.enabled],
  )
  const currentSessionId = useMemo(() => mainSessionId(sessions?.byId), [sessions])
  const chips = display.order.filter(group => display.enabled[group] && summary.counts[group] > 0)
  return { summary, display, currentSessionId, chips }
}

function StatusPill({
  summary,
  chips,
  dialog,
  t,
}: {
  readonly summary: StatusSummary
  readonly chips: readonly StatusGroup[]
  readonly dialog: OverlayHandle
  readonly t: PropsLocale<typeof NS>['t']
}): ReactNode {
  const open = useOverlayOpen(dialog)
  if (chips.length === 0) return null
  const partsText = chips.map(group => t(`count.${group}`, { n: summary.counts[group] })).join(' · ')
  const ariaLabel = t('pill.label', { parts: partsText })
  const tooltipLabel = t('pill.tooltip', { parts: partsText })

  return (
    <>
      <style>{PILL_CSS}</style>
      <Tooltip label={tooltipLabel} side="bottom" delayMs={500} disabled={open} portal>
        <button
          type="button"
          className="dsh-css-pill"
          data-dsh-collapsed-sidebar-status-pill=""
          data-atlas-landmark="collapsed-sidebar-status"
          data-open={open || undefined}
          aria-label={ariaLabel}
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={() => { dialog.toggle() }}
        >
          {chips.map(group => {
            const dotSpec = DOT_STATE_BY_GROUP[group]
            return (
              <span key={group} className="dsh-css-chip" data-status-group={group}>
                {dotSpec !== undefined ? (
                  <StateDot state={dotSpec.dot} size={dotSpec.dotSize} />
                ) : (
                  <span className="dsh-css-pin-glyph">
                    <IconPinFillRegular size={11} />
                  </span>
                )}
                <span className="dsh-css-count">{summary.counts[group]}</span>
              </span>
            )
          })}
        </button>
      </Tooltip>
    </>
  )
}

function LiveHeaderStatusPill(props: StatusSlotProps): ReactNode {
  const { summary, chips } = useLiveSummary(props)
  return <StatusPill summary={summary} chips={chips} dialog={props.dialog} t={props.t} />
}

function HeaderStatusPill(props: StatusSlotProps): ReactNode {
  const probeRef = useRef<HTMLSpanElement>(null)
  const collapsed = useSidebarCollapsed(probeRef)
  return (
    <>
      <span ref={probeRef} hidden />
      {collapsed && <LiveHeaderStatusPill {...props} />}
    </>
  )
}

function BlankHeaderStatusPill(props: StatusSlotProps): ReactNode {
  const { summary, chips } = useLiveSummary(props)
  const blankAnchor = useBlankHeaderAnchor(chips.length > 0, {
    order: HEADER_ORDER,
    attr: 'data-dsh-collapsed-sidebar-status-blank',
  })
  if (blankAnchor === null) return null
  return createPortal(
    <StatusPill summary={summary} chips={chips} dialog={props.dialog} t={props.t} />,
    blankAnchor,
  )
}

function LiveStatusDialog(props: StatusSlotProps): ReactNode {
  const { summary, display, currentSessionId } = useLiveSummary(props)
  return (
    <StatusDialog
      dialog={props.dialog}
      summary={summary}
      order={display.order}
      enabled={display.enabled}
      currentSessionId={currentSessionId}
      t={props.t}
      workspaceT={props.workspaceT}
      onOpenSession={props.openSession}
      onUnpinSession={props.unpinSession}
    />
  )
}

function CollapsedStatusOverlay(props: StatusSlotProps): ReactNode {
  const collapsed = useSidebarCollapsed()
  return (
    <>
      {collapsed && <BlankHeaderStatusPill {...props} />}
      <OverlayOutlet overlay={props.dialog}>
        <LiveStatusDialog {...props} />
      </OverlayOutlet>
    </>
  )
}

export const name = PACKAGE_NAME
export const inject = ['slots', 'locale', 'uiWorkspace']

export function apply(ctx: Context): void {
  const storage = readableStorage()
  const displayPreferences = createDisplayPreferences(storage)
  const workspaceT = ctx.locale.bind('workspace')
  const dialog = getOverlayManager().register(NS)

  ctx.effect(() => () => { dialog.dispose() }, `${NS}: dialog`)
  ctx.effect(() => ctx.locale.register(NS, LABELS), `${NS}: locale`)

  ctx.effect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === DISPLAY_PREFS_STORAGE_KEY || event.key === null) displayPreferences.sync()
    }
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('storage', onStorage)
      return () => { window.removeEventListener('storage', onStorage) }
    }
    return () => {}
  }, `${NS}: storage sync`)

  const sharedInject = (): SharedInjected => ({
    dialog,
    openSession: id => ctx.uiWorkspace.openSession(id),
    unpinSession: id => Promise.resolve(ctx.uiWorkspace.unpinSession(id)),
    workspaceT,
    hooks: { displayPreferences },
  })

  ctx.effect(() => ctx.slots.inject(CONFIG_SLOT, () => ctx.slots.register({
    name: CONFIG_SLOT,
    key: PACKAGE_NAME,
    locale: NS,
  }, (props: PropsRuntime<typeof CONFIG_SLOT> & PropsLocale<typeof NS>) =>
    createElement(StatusSettings, {
      ...props,
      displayPreferences,
    }))), `${NS}: settings`)

  ctx.effect(() => ctx.slots.inject(HEADER_UTILITIES_SLOT, () => ctx.slots.register({
    name: HEADER_UTILITIES_SLOT,
    id: NS,
    order: HEADER_ORDER,
    locale: NS,
    inject: sharedInject,
  }, HeaderStatusPill)), `${NS}: header`)

  ctx.effect(() => ctx.slots.inject(OVERLAY_SLOT, () => ctx.slots.register({
    name: OVERLAY_SLOT,
    id: NS,
    locale: NS,
    inject: sharedInject,
  }, CollapsedStatusOverlay)), `${NS}: overlay`)
}

export const __test = {
  ALL_STATUS_GROUPS,
  DISPLAY_PREFS_STORAGE_KEY,
  HEADER_ORDER,
  NS,
  PACKAGE_NAME,
  StatusDialog,
  createDisplayPreferences,
  isDefaultDisplayPreferences,
  mainSessionId,
  moveStatusGroup,
  normalizeDisplayPreferences,
  placeStatusGroup,
  resolveWorkspaceName,
  summarizeSessions,
  toMillis,
}
