const fs = require('node:fs')
const path = require('node:path')
const async = require('async')
const themes = require('./themes')
const Theme = require('./theme')
const SEO = require('./seo')
const pages = require('./pages')

exports.build = function (rootAlbum, opts, callback) {
  // Common helpers, partials, preview images and CSS reset.
  const baseDir = path.join(__dirname, 'theme-base')
  const base = new Theme(baseDir, opts.output, {
    copyPublic: !opts.themePath,
    stylesheetName: 'core.css'
  })

  const themeDir = opts.themePath || localThemePath(opts.theme)
  // Custom themes can still use the original thumbnail and video partials,
  // but supply their own public files.
  const shared = opts.themePath ? ['lightgallery'] : themes[opts.theme]
  const layers = shared.map(name => new Theme(path.join(__dirname, 'themes', 'shared', name), opts.output, {
    copyPublic: !opts.themePath
  }))
  const theme = new Theme(themeDir, opts.output, {
    stylesheetName: 'theme.css',
    customStylesPath: opts.themeStyle
  })

  // data passed to the template
  const themeSettings = readThemeSettings(opts.themeSettings)

  // create the rendering tasks
  const viewModels = pages.create(rootAlbum, opts, themeSettings)
  const tasks = viewModels.map(model => {
    return next => theme.render(model.path, model, next)
  })

  // now build everything
  async.series([
    next => base.prepareAssets(next),
    next => base.renderStyles(next),
    next => async.eachSeries(layers, (layer, done) => layer.prepareAssets(done), next),
    next => theme.prepare(next),
    next => async.series(tasks, next)
  ], callback)

  // add robots & sitemap if needed
  if (opts.seoLocation) {
    const seo = new SEO(opts.output, opts.seoLocation, rootAlbum)
    seo.writeFiles()
  }
}

function localThemePath (themeName) {
  if (!Object.hasOwn(themes, themeName)) {
    throw new Error(`Could not find a built-in theme called ${themeName}`)
  }
  return path.join(__dirname, 'themes', themeName)
}

function readThemeSettings (filepath) {
  if (!filepath) {
    return {}
  }
  const content = fs.readFileSync(filepath).toString()
  try {
    return JSON.parse(content)
  } catch (ex) {
    throw new Error('Failed to parse JSON theme settings file: ' + filepath)
  }
}
