import { animationsSettled, byLabel, click, completeSession, menuItem, moveAway, openSessionMenu, q as query, sessionRow, type Page, type Pilot } from '@miorin/dsh-plugin-shots'

const pill = query('[data-dsh-collapsed-sidebar-status-pill]')
const popover = query('[data-dsh-collapsed-sidebar-status-popover]')

async function prepareRail(page: Page) {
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
        await prepareRail(page)
        await moveAway(page)
        const witness = await page.waitFor(`(() => {
          const el = ${pill}
          const chip = el?.querySelector('[data-status-group="pinned"]')
          const shell = document.querySelector('[data-sidebar-collapsed]')
          if (el?.dataset.layout !== 'rail' || el.getAttribute('aria-expanded') !== 'false'
            || !shell || chip?.innerText !== '1' || (${popover})
            || !(${animationsSettled('shell')})) return false
          return { layout: el.dataset.layout, label: el.getAttribute('aria-label'), count: chip.innerText }
        })()`)
        return { finder: pill, padding: 9, witness }
      },
    },
    {
      id: 'main',
      async capture(page) {
        await prepareRail(page)
        await click(page, pill)
        await moveAway(page)
        const witness = await page.waitFor(`(() => {
          const el = ${popover}
          const rail = ${pill}
          const group = el?.querySelector('section[aria-label="置顶对话"]')
          const row = group?.querySelector('[data-dsh-css-row][data-current]')
          const title = row?.querySelector('.dsh-css-row-title')?.innerText
          const workspace = row?.querySelector('.dsh-css-row-workspace')?.innerText
          if (!el?.getClientRects().length || rail?.getAttribute('aria-expanded') !== 'true'
            || title !== '发布前检查' || !group.querySelector('[data-dsh-css-unpin]')) return false
          return { title: el.getAttribute('aria-label'), total: el.querySelector('.dsh-css-popover-total').innerText,
            chip: rail.getAttribute('aria-label'), group: group.getAttribute('aria-label'),
            count: group.querySelector('.dsh-css-group-count').innerText, session: { title, workspace } }
        })()`)
        return { finder: popover, padding: 12, isolate: true, witness }
      },
    },
  ],
} satisfies Pilot
