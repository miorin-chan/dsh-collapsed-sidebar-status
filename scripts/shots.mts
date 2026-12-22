import { animationsSettled, byLabel, click, completeSession, fixtureText, menuItem, moveAway, openSessionMenu, q as query, sessionRow, type Page, type Pilot, type SceneContext } from '@miorin/dsh-plugin-shots'

const pill = query('[data-dsh-collapsed-sidebar-status-pill]')
const dialog = query('[data-dsh-collapsed-sidebar-status-dialog]')

async function prepareCollapsed(page: Page, { locale, pick }: SceneContext) {
  if (!await page.eval(`Boolean(${pill})`)) {
    const row = sessionRow(fixtureText(locale).title)
    await completeSession(page, undefined, locale)
    await openSessionMenu(page, row)
    await click(page, menuItem(pick('置顶会话', 'Pin session')))
    await page.waitFor(`(${row})?.querySelector('[aria-label="${pick('已置顶', 'Pinned')}"]')?.getClientRects().length`)
    await click(page, byLabel(pick('收起侧边栏', 'Collapse sidebar')))
    await page.waitFor(`(${pill})?.getClientRects().length`)
  }
}

export default {
  locales: ['zh', 'en'],
  scenes: [
    {
      id: 'entry',
      async capture(page, context) {
        await prepareCollapsed(page, context)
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
      async capture(page, context) {
        await prepareCollapsed(page, context)
        await click(page, pill)
        await moveAway(page)
        const witness = await page.waitFor(`(() => {
          const el = ${dialog}
          const btn = ${pill}
          const modal = el?.closest('[role="dialog"]')
          const group = el?.querySelector('section[aria-label="${context.pick('置顶对话', 'Pinned')}"]')
          const row = group?.querySelector('[data-dsh-css-row][data-current]')
          const title = row?.querySelector('.dsh-css-row-title')?.innerText
          const workspace = row?.querySelector('.dsh-css-row-workspace')?.innerText
          if (!modal?.getClientRects().length || btn?.getAttribute('aria-expanded') !== 'true'
            || title !== ${JSON.stringify(fixtureText(context.locale).title)} || !group.querySelector('[data-dsh-css-unpin]')) return false
          return { title: el.getAttribute('aria-label'), total: modal.querySelector('.dsh-css-dialog-count')?.innerText,
            chip: btn.getAttribute('aria-label'), group: group.getAttribute('aria-label'),
            count: group.querySelector('.dsh-css-group-count')?.innerText, session: { title, workspace } }
        })()`)
        return { finder: `${dialog}?.closest('[role="dialog"]')`, padding: 12, isolate: true, witness }
      },
    },
  ],
} satisfies Pilot
