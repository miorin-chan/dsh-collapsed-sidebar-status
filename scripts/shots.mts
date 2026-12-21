import { animationsSettled, byLabel, click, completeSession, menuItem, moveAway, openSessionMenu, q as query, sessionRow, type Page, type Pilot } from '@miorin/dsh-plugin-shots'

const pill = query('[data-dsh-collapsed-sidebar-status-pill]')
const dialog = query('[data-dsh-collapsed-sidebar-status-dialog]')

async function prepareCollapsed(page: Page) {
  if (!await page.eval(`Boolean(${pill})`)) {
    await completeSession(page)
    await openSessionMenu(page)
    await click(page, menuItem('置顶会话'))
    await page.waitFor(`(${sessionRow()})?.querySelector('[aria-label="已置顶"]')?.getClientRects().length`)
    await click(page, byLabel('收起侧边栏'))
    await page.waitFor(`(${pill})?.getClientRects().length`)
  }
}

export default {
  scenes: [
    {
      id: 'entry',
      async capture(page) {
        await prepareCollapsed(page)
        await moveAway(page)
        const witness = await page.waitFor(`(() => {
          const el = ${pill}
          const chip = el?.querySelector('[data-status-group="pinned"]')
          const shell = document.querySelector('[data-sidebar-collapsed]')
          if (!el || el.getAttribute('aria-expanded') !== 'false'
            || !shell || chip?.innerText !== '1' || (${dialog})
            || !(${animationsSettled('shell')})) return false
          return { label: el.getAttribute('aria-label'), count: chip.innerText }
        })()`)
        return { finder: pill, padding: 9, witness }
      },
    },
    {
      id: 'main',
      async capture(page) {
        await prepareCollapsed(page)
        await click(page, pill)
        await moveAway(page)
        const witness = await page.waitFor(`(() => {
          const el = ${dialog}
          const btn = ${pill}
          const modal = el?.closest('[role="dialog"]')
          const group = el?.querySelector('section[aria-label="置顶对话"]')
          const row = group?.querySelector('[data-dsh-css-row][data-current]')
          const title = row?.querySelector('.dsh-css-row-title')?.innerText
          const workspace = row?.querySelector('.dsh-css-row-workspace')?.innerText
          if (!modal?.getClientRects().length || btn?.getAttribute('aria-expanded') !== 'true'
            || title !== '发布前检查' || !group.querySelector('[data-dsh-css-unpin]')) return false
          return { title: el.getAttribute('aria-label'), total: modal.querySelector('.dsh-css-dialog-count')?.innerText,
            chip: btn.getAttribute('aria-label'), group: group.getAttribute('aria-label'),
            count: group.querySelector('.dsh-css-group-count')?.innerText, session: { title, workspace } }
        })()`)
        return { finder: `${dialog}?.closest('[role="dialog"]')`, padding: 12, isolate: true, witness }
      },
    },
  ],
} satisfies Pilot
