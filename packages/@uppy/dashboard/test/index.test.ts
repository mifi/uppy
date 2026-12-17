import type { UIPlugin } from '@uppy/core'

import Core from '@uppy/core'
import GoogleDrivePlugin from '@uppy/google-drive'
import ThumbnailGenerator from '@uppy/thumbnail-generator'
import Url from '@uppy/url'
import WebcamPlugin from '@uppy/webcam'
import { describe, expect, it, vi } from 'vitest'

import DashboardPlugin from '../lib/index.js'

describe('Dashboard', () => {
  it('works without any remote provider plugins', () => {
    using core = new Core()

    expect(() => {
      core.use(DashboardPlugin, {
        inline: true,
        target: 'body',
      })
    }).not.toThrow()
  })

  it('undoes a failed install, leaving a plugin it did not add', () => {
    using core = new Core()
    const target = document.createElement('div')
    document.body.appendChild(target)
    // Someone else's plugin with the id the Dashboard gives its own.
    core.use(ThumbnailGenerator, { id: 'Dashboard:ThumbnailGenerator' })
    const existing = core.getPlugin('Dashboard:ThumbnailGenerator')

    expect(() => core.use(DashboardPlugin, { inline: true, target })).toThrow(
      'Already found a plugin',
    )
    expect(core.getPlugin('Dashboard')).toBeUndefined()
    expect(target.querySelector('.uppy-Dashboard')).toBeNull()
    expect(core.getPlugin('Dashboard:ThumbnailGenerator')).toBe(existing)

    // Once the id is free, the Dashboard installs and owns its own one.
    core.removePlugin(existing!)
    core.use(DashboardPlugin, { inline: true, target })
    const own = core.getPlugin('Dashboard:ThumbnailGenerator')
    expect(own).toBeDefined()
    core.removePlugin(core.getPlugin('Dashboard')!)
    expect(core.getPlugin('Dashboard:ThumbnailGenerator')).toBeUndefined()
    target.remove()
  })

  it('undoes an install that fails before mounting, without errors', () => {
    const logger = { debug: () => {}, warn: vi.fn(), error: vi.fn() }
    using core = new Core({ logger })

    expect(() =>
      core.use(DashboardPlugin, {
        inline: true,
        target: 'body',
        // @ts-expect-error what the types forbid, but JavaScript can pass
        closeAfterFinish: true,
      }),
    ).toThrow()
    expect(core.getPlugin('Dashboard')).toBeUndefined()
    expect(logger.warn).not.toHaveBeenCalled()
  })

  it('works when targeting remote provider plugins using `target`', () => {
    using core = new Core()
    expect(() => {
      core.use(DashboardPlugin, {
        inline: true,
        target: 'body',
      })
      core.use(GoogleDrivePlugin, {
        target: DashboardPlugin,
        companionUrl: 'https://fake.uppy.io/',
      })
    }).not.toThrow()
  })

  it('works when passing plugins in `plugins` array', () => {
    using core = new Core()
    core.use(GoogleDrivePlugin, { companionUrl: 'https://fake.uppy.io/' })

    expect(() => {
      core.use(DashboardPlugin, {
        inline: true,
        target: 'body',
        plugins: ['GoogleDrive'],
      })
    }).not.toThrow()
  })

  it('should automatically add plugins which have no target', () => {
    using core = new Core()
    core.use(Url, { companionUrl: 'https://companion.uppy.io' })
    core.use(DashboardPlugin, { inline: false })
    core.use(WebcamPlugin)

    const dashboardPlugins = core.getState().plugins.Dashboard!
      .targets as UIPlugin<any, any, any>[]

    // two built-in plugins + these ones below
    expect(dashboardPlugins.length).toEqual(2)
    expect(dashboardPlugins.some((plugin) => plugin.id === 'Url')).toEqual(true)
    expect(dashboardPlugins.some((plugin) => plugin.id === 'Webcam')).toEqual(
      true,
    )
  })

  it('should not automatically add plugins which have a non-Dashboard target', () => {
    using core = new Core()
    WebcamPlugin.prototype.start = () => Promise.resolve()
    core.use(Url, { companionUrl: 'https://companion.uppy.io' })
    core.use(DashboardPlugin, { inline: false })
    core.use(WebcamPlugin, { target: 'body' })

    const dashboardPlugins = core.getState().plugins.Dashboard!
      .targets as UIPlugin<any, any, any>[]

    // two built-in plugins + these ones below
    expect(dashboardPlugins.length).toEqual(1)
    expect(dashboardPlugins.some((plugin) => plugin.id === 'Url')).toEqual(true)
    expect(dashboardPlugins.some((plugin) => plugin.id === 'Webcam')).toEqual(
      false,
    )
  })

  it('should change options on the fly', () => {
    using core = new Core()
    core.use(DashboardPlugin, {
      inline: true,
      target: 'body',
    })

    core.getPlugin('Dashboard')!.setOptions({
      width: 300,
    })

    expect(core.getPlugin('Dashboard')!.opts.width).toEqual(300)
  })

  it('should use updated locale from Core, when it’s set via Core’s setOptions()', () => {
    using core = new Core()
    core.use(DashboardPlugin, {
      inline: true,
      target: 'body',
    })

    core.setOptions({
      locale: {
        strings: {
          myDevice: 'Май дивайс',
        },
      },
    })

    expect(core.getPlugin('Dashboard')!.i18n('myDevice')).toEqual('Май дивайс')
  })

  it('should accept a callback as `metaFields` option', () => {
    using core = new Core()
    expect(() => {
      core.use(DashboardPlugin, {
        metaFields: (file: any) => {
          const fields = [{ id: 'name', name: 'File name' }]
          if (file.type.startsWith('image/')) {
            fields.push({ id: 'location', name: 'Photo Location' })
            fields.push({ id: 'alt', name: 'Alt text' })
          }
          return fields
        },
      })
    }).not.toThrow()
  })

  describe('My Device acquirer respects fileManagerSelectionType', () => {
    // `showNativePhotoCameraButton: true` is used to force the My Device tab
    // to render — Dashboard hides it when it would be the only entry in the list
    // (see `hasOnlyMyDevice` in AddFiles.tsx).
    const mountDashboard = (
      fileManagerSelectionType: 'files' | 'folders' | 'both',
    ) => {
      document.body.innerHTML = ''
      const core = new Core()
      core.use(DashboardPlugin, {
        inline: true,
        target: 'body',
        fileManagerSelectionType,
        showNativePhotoCameraButton: true,
      })
      return core
    }

    const getInputs = () => {
      const fileInput = document.querySelector<HTMLInputElement>(
        '.uppy-Dashboard-input:not([webkitdirectory])',
      )!
      const folderInput = document.querySelector<HTMLInputElement>(
        '.uppy-Dashboard-input[webkitdirectory]',
      )!
      return { fileInput, folderInput }
    }

    const clickMyDeviceTab = () => {
      const tab = document.querySelector<HTMLButtonElement>(
        '[data-uppy-acquirer-id="MyDevice"] button[role="tab"]',
      )!
      tab.click()
    }

    it('triggers the folder input when set to "folders"', () => {
      using _core = mountDashboard('folders')
      const { fileInput, folderInput } = getInputs()

      let fileClicked = false
      let folderClicked = false
      fileInput.addEventListener('click', () => {
        fileClicked = true
      })
      folderInput.addEventListener('click', () => {
        folderClicked = true
      })

      clickMyDeviceTab()

      expect(folderClicked).toBe(true)
      expect(fileClicked).toBe(false)
    })

    it('triggers the file input when set to "files"', () => {
      using _core = mountDashboard('files')
      const { fileInput, folderInput } = getInputs()

      let fileClicked = false
      let folderClicked = false
      fileInput.addEventListener('click', () => {
        fileClicked = true
      })
      folderInput.addEventListener('click', () => {
        folderClicked = true
      })

      clickMyDeviceTab()

      expect(fileClicked).toBe(true)
      expect(folderClicked).toBe(false)
    })

    // `both` mode intentionally falls back to the file picker because a single
    // HTML <input> cannot be webkitdirectory and not at the same time. The
    // folder picker remains reachable via the tagline "browse folders" link.
    it('falls back to the file input when set to "both"', () => {
      using _core = mountDashboard('both')
      const { fileInput, folderInput } = getInputs()

      let fileClicked = false
      let folderClicked = false
      fileInput.addEventListener('click', () => {
        fileClicked = true
      })
      folderInput.addEventListener('click', () => {
        folderClicked = true
      })

      clickMyDeviceTab()

      expect(fileClicked).toBe(true)
      expect(folderClicked).toBe(false)
    })
  })
})
