/**
 * Browser half of `dsh-collapsed-sidebar-status`.
 *
 * Mounts in `shell.overlay` (`id: 'dsh-collapsed-sidebar-status'`) and portals a
 * compact native-count badge beside the collapsed sidebar's expand controls across
 * macOS Desktop, narrow drawers, Windows Desktop captions, and the 56 px Web rail.
 * When `@miorin/dsh-workspace-switcher` (Mod+K) is also active, registers a
 * `plugins.bundle.config` toggle so clicking the badge can open that switcher dialog.
 */
import type { Context } from '@deepseek-ai/cordis'
import type { SessionListState } from '@deepseek-ai/dsh-api-session-controller/client'
import type { WorkspaceSnapshot } from '@deepseek-ai/dsh-api-workspace-controller/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import { StateDot, Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import type { StateDotState } from '@deepseek-ai/dsh-client-ui-primitives'
import type {} from '@deepseek-ai/dsh-client-ui-plugin-manager/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type { SessionStatusSnapshot } from '@deepseek-ai/dsh-client-ui-session/client'
import type { HostObservable, InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type {} from '@deepseek-ai/dsh-client-ui-workspace/client'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import { createElement, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useCollapsedAnchor } from './anchor'
import { LABELS, NS } from './labels'
import { StatusPopover } from './popover'
import { SwitcherSetting } from './settings'
import { findCurrentSessionId, resolveWorkspaceName, summarizeSessions, toMillis } from './status-model'
import type { StatusGroup } from './status-model'
import { PLUGIN_CSS } from './styles'
import { createSwitcherAvailability, findSwitcherEntry, openSwitcherSessions, SWITCHER_OVERLAY_ID } from './switcher-bridge'
import { createUseSwitcherPreference, USE_SWITCHER_STORAGE_KEY } from './use-switcher'

const PACKAGE_NAME = '@miorin/dsh-collapsed-sidebar-status'
const OVERLAY_SLOT = 'shell.overlay'
const CONFIG_SLOT = 'plugins.bundle.config'

interface OverlayInjected {
  readonly openSession: (id: SessionId) => void
  readonly openSwitcher: () => boolean
  readonly workspaceT: PropsLocale<'workspace'>['t']
  readonly hooks: {
    readonly switcherAvailable: HostObservable<boolean>
    readonly useSwitcher: HostObservable<boolean>
  }
}

type OverlayProps = PropsRuntime<'shell.overlay'> & PropsLocale<typeof NS> & InjectFace<OverlayInjected>

const PILL_GROUP_ORDER: readonly { readonly group: StatusGroup; readonly dot: StateDotState; readonly dotSize: number }[] = [
  { group: 'waiting', dot: 'warning', dotSize: 10 },
  { group: 'running', dot: 'ongoing', dotSize: 11 },
  { group: 'completed', dot: 'done', dotSize: 10 },
]

function readableStorage(): Storage | undefined {
  try {
    return window.localStorage
  } catch {
    return undefined
  }
}

function CollapsedStatusOverlay({
  useSessions,
  useSessionStatus,
  useWorkspaces,
  useSwitcherAvailable,
  useUseSwitcher,
  openSession,
  openSwitcher,
  workspaceT,
  t,
}: OverlayProps): ReactNode {
  const overlayRef = useRef<HTMLSpanElement>(null)
  const pillRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)

  const sessions = useSessions((state: SessionListState) => state)
  const statuses = useSessionStatus((state: SessionStatusSnapshot) => state)
  const workspaces = useWorkspaces((state: WorkspaceSnapshot) => state)
  const switcherAvailable = useSwitcherAvailable((value: boolean) => value)
  const useSwitcherPref = useUseSwitcher((value: boolean) => value)

  const defaultWorkspaceName = useMemo(() => {
    const translated = workspaceT('workspace.defaultName')
    return translated !== 'workspace.defaultName' ? translated : ''
  }, [workspaceT])

  const summary = useMemo(
    () => summarizeSessions(sessions, statuses, workspaces, { defaultWorkspaceName }),
    [sessions, statuses, workspaces, defaultWorkspaceName],
  )

  const currentSessionId = useMemo(() => findCurrentSessionId(sessions?.byId), [sessions])
  const active = summary.counts.total > 0
  const anchor = useCollapsedAnchor(overlayRef, active)
  const usingSwitcher = switcherAvailable && useSwitcherPref

  useEffect(() => {
    if (!active || anchor === null || usingSwitcher) {
      setOpen(false)
    }
  }, [active, anchor, usingSwitcher])

  const chips = PILL_GROUP_ORDER.filter(({ group }) => summary.counts[group] > 0)
  const partsText = chips
    .map(({ group }) => t(`count.${group}`, { n: summary.counts[group] }))
    .join(' · ')
  const ariaLabel = partsText !== '' ? t('pill.label', { parts: partsText }) : ''
  const tooltipLabel = partsText !== ''
    ? t(usingSwitcher ? 'pill.tooltipSwitcher' : 'pill.tooltip', { parts: partsText })
    : ''

  const handlePillClick = () => {
    if (usingSwitcher && openSwitcher()) {
      setOpen(false)
      return
    }
    setOpen(prev => !prev)
  }

  return (
    <>
      <span ref={overlayRef} hidden data-dsh-collapsed-sidebar-status-host="" />
      {anchor !== null && active && createPortal(
        <>
          <style>{PLUGIN_CSS}</style>
          <Tooltip
            label={tooltipLabel}
            side={anchor.mode === 'rail' ? 'right' : 'bottom'}
            delayMs={500}
            disabled={open}
            portal
          >
            <button
              ref={pillRef}
              type="button"
              className="dsh-css-pill"
              data-dsh-collapsed-sidebar-status-pill=""
              data-layout={anchor.mode}
              data-open={open || undefined}
              aria-label={ariaLabel}
              aria-expanded={usingSwitcher ? undefined : open}
              aria-haspopup="dialog"
              onClick={handlePillClick}
            >
              {chips.map(({ group, dot, dotSize }) => (
                <span key={group} className="dsh-css-chip" data-status-group={group}>
                  <StateDot state={dot} size={dotSize} />
                  <span className="dsh-css-count">{summary.counts[group]}</span>
                </span>
              ))}
            </button>
          </Tooltip>
          {open && pillRef.current !== null && (
            <StatusPopover
              anchorEl={pillRef.current}
              mode={anchor.mode}
              summary={summary}
              currentSessionId={currentSessionId}
              t={t}
              workspaceT={workspaceT}
              onOpenSession={openSession}
              onClose={() => { setOpen(false) }}
            />
          )}
        </>,
        anchor.target,
      )}
    </>
  )
}

export const inject = ['slots', 'locale', 'uiWorkspace']

export function apply(ctx: Context): void {
  const storage = readableStorage()
  const preference = createUseSwitcherPreference(storage)
  const switcherAvailable = createSwitcherAvailability(ctx)
  const workspaceT = ctx.locale.bind('workspace')

  ctx.effect(() => ctx.locale.register(NS, LABELS), `${NS}: locale`)

  ctx.effect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === USE_SWITCHER_STORAGE_KEY || event.key === null) preference.sync()
    }
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('storage', onStorage)
      return () => { window.removeEventListener('storage', onStorage) }
    }
    return () => {}
  }, `${NS}: storage sync`)

  // Dynamically expose the Mod+K setting only while `dsh-workspace-switcher` is enabled.
  ctx.effect(() => ctx.slots.inject(CONFIG_SLOT, () => {
    let disposeConfig: (() => void) | undefined

    const reconcileConfig = () => {
      const available = switcherAvailable.getSnapshot()
      if (available && disposeConfig === undefined) {
        disposeConfig = ctx.slots.register({
          name: CONFIG_SLOT,
          key: PACKAGE_NAME,
          locale: NS,
        }, (props: PropsRuntime<typeof CONFIG_SLOT> & PropsLocale<typeof NS>) =>
          createElement(SwitcherSetting, { ...props, preference }))
      } else if (!available && disposeConfig !== undefined) {
        const teardown = disposeConfig
        disposeConfig = undefined
        teardown()
      }
    }

    const unsubscribe = switcherAvailable.subscribe(reconcileConfig)
    reconcileConfig()

    return () => {
      unsubscribe()
      disposeConfig?.()
      disposeConfig = undefined
    }
  }), `${NS}: switcher setting`)

  ctx.effect(() => ctx.slots.inject(OVERLAY_SLOT, () => ctx.slots.register({
    name: OVERLAY_SLOT,
    id: NS,
    locale: NS,
    inject: (): OverlayInjected => ({
      openSession: id => ctx.uiWorkspace.openSession(id),
      openSwitcher: () => openSwitcherSessions(ctx as Parameters<typeof openSwitcherSessions>[0]),
      workspaceT,
      hooks: {
        switcherAvailable,
        useSwitcher: preference,
      },
    }),
  }, CollapsedStatusOverlay)), `${NS}: overlay`)
}

export const __test = {
  NS,
  PACKAGE_NAME,
  SWITCHER_OVERLAY_ID,
  USE_SWITCHER_STORAGE_KEY,
  createSwitcherAvailability,
  createUseSwitcherPreference,
  findCurrentSessionId,
  findSwitcherEntry,
  openSwitcherSessions,
  resolveWorkspaceName,
  summarizeSessions,
  toMillis,
}
