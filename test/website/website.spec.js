const fs = require('node:fs')
const path = require('node:path')
const { promisify } = require('node:util')
const vm = require('node:vm')
const should = require('should/as-function')
const Album = require('../../src/model/album')
const build = promisify(require('../../src/website/website').build)
const fixtures = require('../fixtures')

describe('Built-in themes', function () {
  const selectors = {
    classic: '#galleries',
    cards: '#albums .info',
    mosaic: 'nav.breadcrumbs .mask',
    flow: '#lightSlider'
  }

  for (const [theme, selector] of Object.entries(selectors)) {
    it(`renders ${theme} with its styles and public assets`, async function () {
      const output = fixtures.createTempStructure({})
      const album = new Album({ files: [fixtures.photo('photo.jpg'), fixtures.video()] })
      album.finalize()
      await build(album, { theme, output })

      const html = fs.readFileSync(path.join(output, 'index.html'), 'utf8')
      should(html).containEql('photo.jpg')
      should(html).containEql('public/play.png')
      should(fs.readFileSync(path.join(output, 'public/theme.css'), 'utf8')).containEql(selector)
      for (const [, asset] of html.matchAll(/(?:src|href)="(public\/[^"]+)"/g)) {
        should(fs.existsSync(path.join(output, asset))).be.true(asset)
      }
      if (theme === 'mosaic') {
        should(fs.existsSync(path.join(output, 'public/hero.jpg'))).be.true()
      }
    })
  }

  it('ships a standalone Justified Gallery script for nested Flow pages', async function () {
    const output = fixtures.createTempStructure({})
    const child = new Album({ title: 'Trip', files: [fixtures.photo('sky_m.jpg')] })
    const album = new Album({ albums: [child] })
    album.finalize({ albumsOutputFolder: 'albums' })
    await build(album, { theme: 'flow', output })

    const home = fs.readFileSync(path.join(output, 'index.html'), 'utf8')
    should(home).containEql('class="caption jg-caption"')
    const html = fs.readFileSync(path.join(output, child.path), 'utf8')
    const script = 'public/justifiedgallery/justified-gallery.min.js'
    should(html).containEql(`<script src="../${script}"></script>`)
    should(html).containEql('href="../public/justifiedgallery/justified-gallery.min.css"')

    // A file:// gallery must be able to load the bundle without module imports or jQuery.
    const window = {}
    vm.runInNewContext(fs.readFileSync(path.join(output, script), 'utf8'), { window })
    should(window.JustifiedGallery.prototype.init).be.a.Function()
  })

  it('uses a custom theme path without copying built-in assets', async function () {
    const output = fixtures.createTempStructure({})
    const album = new Album('Custom')
    album.finalize()
    await build(album, { theme: 'classic', themePath: 'test-fixtures/theme', output })

    should(fs.readFileSync(path.join(output, 'index.html'), 'utf8')).containEql('title: Custom')
    should(fs.existsSync(path.join(output, 'public/jquery.min.js'))).be.false()
  })
})
