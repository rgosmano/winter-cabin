import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { buildScene } from './scene.js'

const { theme } = makeColors({
  label: 'Winter cabin',
  roles: { accent: '#e8a85c', danger: '#e0675a', success: '#6fbf8a', warning: '#e8b45c', pro: '#a98ad8' },
  only: 'dark',
  dark: {
    gray: {
      anchors: {
        'surface-0': '#14112c',
        'surface-1': '#1a1640',
        'surface-2': '#1e1a45',
        'surface-3': '#211d49',
        'text-primary': '#f4eee0',
        'text-secondary': '#d6cde0',
        'text-muted': '#b2a8c8',
      },
    },
  },
})

const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: 'winter-cabin', glass: { blur: 5, tint: '#120f2a', opacity: 0.38 } },
}

// How full the context is, in steps of 2 so the scene redraws rarely.
let percent = 0

const step = (p: number | undefined) => Math.round(Math.max(0, Math.min(100, p ?? 0)) / 2) * 2

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    try {
      const u = await $.session.usage()
      percent = step(u.context.percent)
    } catch {
      percent = 0
    }
    await $.theme.set(LOOK)

    return next(e)
  })

  on('session.measure', ($, e, next) => {
    const p = step(e.context.percent)

    if (p !== percent) {
      percent = p
      $.ui.invalidate('ui.render')
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)

    return <Svg source={buildScene(percent)} alt="A snowy mountain cabin at dusk, smoke rising, Christmas lights glowing" isInteractive />
  })
}
