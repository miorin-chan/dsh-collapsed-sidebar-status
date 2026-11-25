import { Switch } from '@deepseek-ai/dsh-client-ui-primitives'
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import { useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import type { NS } from './labels'
import { SETTINGS_CSS } from './styles'
import type { UseSwitcherPreference } from './use-switcher'

type ConfigProps = PropsRuntime<'plugins.bundle.config'> & PropsLocale<typeof NS> & {
  readonly preference: UseSwitcherPreference
}

export function SwitcherSetting({ view, t, preference }: ConfigProps): ReactNode {
  const enabled = useSyncExternalStore(preference.subscribe, preference.getSnapshot)
  if (view !== 'page') return null

  const label = t('setting.useSwitcher.label')
  const description = t('setting.useSwitcher.description')

  return (
    <div className="dsh-css-setting" data-dsh-collapsed-sidebar-status-settings="">
      <style>{SETTINGS_CSS}</style>
      <div className="dsh-css-setting-row">
        <span
          className="dsh-css-setting-label"
          onClick={() => { preference.setEnabled(!enabled) }}
        >
          {label}
        </span>
        <Switch
          checked={enabled}
          onChange={next => { preference.setEnabled(next) }}
          label={label}
        />
      </div>
      <p className="dsh-css-setting-description">{description}</p>
    </div>
  )
}
