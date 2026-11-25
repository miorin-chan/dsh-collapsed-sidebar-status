/**
 * Adaptive anchor resolution for all collapsed-sidebar layouts in DSH 0.2.2-rc.5:
 * - `header-seat`: appended inside `[data-shell-leading]` (macOS Desktop collapsed & narrow drawer)
 * - `windows-caption`: fixed in the Windows custom caption row (`html[data-windows-titlebar]`)
 * - `rail`: inserted below the top toggle / New Session group in the 56 px Web rail
 *
 * Internal DOM markers verified against `@deepseek-ai/dsh-client-ui-layout` and
 * `@deepseek-ai/dsh-client-ui-sidebar` 0.2.2-rc.5: `[data-shell-overlay]`,
 * `[data-sidebar-collapsed]`, `[data-shell-leading]`, `[data-sidebar-toggle]`,
 * `[data-sidebar-scrollport]`, `[data-sidebar-list-area]`, `--dsh-frame-leading-clearance`,
 * and `--dsh-windows-menu-start`.
 */
import { useLayoutEffect, useState } from 'react'
import type { RefObject } from 'react'

export type AnchorLayoutMode = 'header-seat' | 'windows-caption' | 'rail'

export interface CollapsedAnchor {
  readonly mode: AnchorLayoutMode
  readonly target: HTMLElement
}

const MOUNT_ATTR = 'data-dsh-collapsed-sidebar-status-mount'
const WINDOWS_ATTR = 'data-dsh-collapsed-sidebar-status-windows'
const RAIL_ATTR = 'data-dsh-collapsed-sidebar-status-rail'

function findRailInsertionAnchor(sidebarRoot: HTMLElement, logoRow: HTMLElement): Element | null {
  const children = [...sidebarRoot.children]
  const scrollRegion = children.find(child => child.querySelector('[data-sidebar-list-area], [data-sidebar-workspace-header], nav') !== null)
  if (scrollRegion !== undefined) return scrollRegion
  const afterLogo = logoRow.nextElementSibling
  if (afterLogo !== null && afterLogo.querySelector('button') !== null && afterLogo.querySelector('[data-sidebar-settings]') === null) {
    return afterLogo.nextElementSibling
  }
  return logoRow.nextElementSibling
}

function measureWindowsLeft(frame: HTMLElement): number {
  const frameRect = frame.getBoundingClientRect()
  const controls = [...frame.querySelectorAll<HTMLElement>('[data-sidebar-toggle], button[aria-keyshortcuts]')]
    .filter(el => {
      const rect = el.getBoundingClientRect()
      return rect.width > 0 && rect.height > 0 && rect.top - frameRect.top < 56
    })
  if (controls.length === 0) return 84
  const rightmost = Math.max(...controls.map(el => el.getBoundingClientRect().right))
  return Math.max(84, Math.ceil(rightmost - frameRect.left + 8))
}

export function useCollapsedAnchor(
  overlayRef: RefObject<HTMLElement | null>,
  active: boolean,
): CollapsedAnchor | null {
  const [anchor, setAnchor] = useState<CollapsedAnchor | null>(null)

  useLayoutEffect(() => {
    const marker = overlayRef.current
    const frame = marker?.closest('[data-shell-overlay]')?.parentElement ?? null
    if (frame === null || !active) {
      setAnchor(null)
      return
    }

    const doc = frame.ownerDocument
    const rootEl = doc.documentElement
    let currentMount: HTMLElement | null = null
    let currentMode: AnchorLayoutMode | null = null
    let currentSeat: HTMLElement | null = null
    let seatObserver: ResizeObserver | undefined
    let windowsObserver: ResizeObserver | undefined
    let clearedLeadingInline = false
    let clearedWindowsInline = false

    const clearClearance = () => {
      if (clearedLeadingInline) {
        frame.style.removeProperty('--dsh-frame-leading-clearance')
        clearedLeadingInline = false
      }
      if (clearedWindowsInline) {
        rootEl.style.removeProperty('--dsh-windows-menu-start')
        clearedWindowsInline = false
      }
    }

    const cleanupMount = () => {
      seatObserver?.disconnect()
      seatObserver = undefined
      windowsObserver?.disconnect()
      windowsObserver = undefined
      currentSeat = null
      currentMount?.remove()
      currentMount = null
      currentMode = null
      clearClearance()
    }

    const syncLeadingClearance = () => {
      if (currentMode !== 'header-seat' || currentSeat === null || !currentSeat.isConnected) return
      const frameRect = frame.getBoundingClientRect()
      const seatRect = currentSeat.getBoundingClientRect()
      if (seatRect.width <= 0) return
      const clearance = Math.ceil(seatRect.right - frameRect.left + 8)
      if (clearance > 0) {
        frame.style.setProperty('--dsh-frame-leading-clearance', `${clearance}px`)
        clearedLeadingInline = true
      }
    }

    const syncWindowsMenuStart = () => {
      if (currentMode !== 'windows-caption' || currentMount === null || !currentMount.isConnected) return
      const left = measureWindowsLeft(frame)
      currentMount.style.left = `${left}px`
      const rect = currentMount.getBoundingClientRect()
      if (rect.width > 0) {
        rootEl.style.setProperty('--dsh-windows-menu-start', `${Math.ceil(rect.right + 8)}px`)
        clearedWindowsInline = true
      }
    }

    const resolve = () => {
      const collapsed = frame.hasAttribute('data-sidebar-collapsed')
      if (!collapsed) {
        cleanupMount()
        setAnchor(prev => (prev === null ? prev : null))
        return
      }

      const leadingSeat = frame.querySelector<HTMLElement>(':scope > [data-shell-leading]')
      if (leadingSeat !== null && !leadingSeat.hasAttribute('inert')) {
        if (currentMode === 'header-seat' && currentMount !== null && currentMount.parentElement === leadingSeat) {
          syncLeadingClearance()
          return
        }
        cleanupMount()
        const mount = doc.createElement('span')
        mount.setAttribute(MOUNT_ATTR, '')
        leadingSeat.appendChild(mount)
        currentMount = mount
        currentMode = 'header-seat'
        currentSeat = leadingSeat
        if (typeof ResizeObserver === 'function') {
          seatObserver = new ResizeObserver(syncLeadingClearance)
          seatObserver.observe(leadingSeat)
          seatObserver.observe(mount)
        }
        syncLeadingClearance()
        setAnchor({ mode: 'header-seat', target: mount })
        return
      }

      if (rootEl.hasAttribute('data-windows-titlebar')) {
        if (currentMode === 'windows-caption' && currentMount !== null && currentMount.parentElement === frame) {
          syncWindowsMenuStart()
          return
        }
        cleanupMount()
        const mount = doc.createElement('span')
        mount.setAttribute(WINDOWS_ATTR, '')
        frame.appendChild(mount)
        currentMount = mount
        currentMode = 'windows-caption'
        if (typeof ResizeObserver === 'function') {
          windowsObserver = new ResizeObserver(syncWindowsMenuStart)
          windowsObserver.observe(mount)
        }
        syncWindowsMenuStart()
        setAnchor({ mode: 'windows-caption', target: mount })
        return
      }

      // Wait until wide sidebar content unmounts so the rail pill does not flash during the 150ms fade.
      if (frame.querySelector('[data-sidebar-scrollport]') !== null) {
        cleanupMount()
        setAnchor(prev => (prev === null ? prev : null))
        return
      }

      const toggleButton = frame.querySelector<HTMLElement>('[data-sidebar-toggle]')
      const logoRow = toggleButton?.parentElement ?? null
      const sidebarRoot = logoRow?.parentElement ?? null
      if (logoRow === null || sidebarRoot === null) {
        cleanupMount()
        setAnchor(prev => (prev === null ? prev : null))
        return
      }

      const insertBeforeEl = findRailInsertionAnchor(sidebarRoot, logoRow)
      if (currentMode === 'rail' && currentMount !== null && currentMount.parentElement === sidebarRoot) {
        if (insertBeforeEl !== null && currentMount.nextElementSibling !== insertBeforeEl) {
          sidebarRoot.insertBefore(currentMount, insertBeforeEl)
        }
        return
      }

      cleanupMount()
      const mount = doc.createElement('div')
      mount.setAttribute(RAIL_ATTR, '')
      sidebarRoot.insertBefore(mount, insertBeforeEl)
      currentMount = mount
      currentMode = 'rail'
      setAnchor({ mode: 'rail', target: mount })
    }

    resolve()

    const frameObserver = typeof MutationObserver === 'function'
      ? new MutationObserver(resolve)
      : undefined
    frameObserver?.observe(frame, {
      attributes: true,
      attributeFilter: ['data-sidebar-collapsed', 'data-sidebar-drawer', 'inert'],
      childList: true,
      subtree: true,
    })

    const rootObserver = typeof MutationObserver === 'function'
      ? new MutationObserver(resolve)
      : undefined
    rootObserver?.observe(rootEl, {
      attributes: true,
      attributeFilter: ['data-fullscreen', 'data-platform', 'data-windows-titlebar'],
    })

    const onResize = () => {
      syncLeadingClearance()
      syncWindowsMenuStart()
    }
    doc.defaultView?.addEventListener('resize', onResize)

    return () => {
      doc.defaultView?.removeEventListener('resize', onResize)
      frameObserver?.disconnect()
      rootObserver?.disconnect()
      cleanupMount()
      setAnchor(null)
    }
  }, [overlayRef, active])

  return anchor
}
