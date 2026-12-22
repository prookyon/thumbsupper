const fs = require('node:fs')
const path = require('node:path')
const { promisify } = require('node:util')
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

  it('uses a custom theme path without copying built-in assets', async function () {
    const output = fixtures.createTempStructure({})
    const album = new Album('Custom')
    album.finalize()
    await build(album, { theme: 'classic', themePath: 'test-fixtures/theme', output })

    should(fs.readFileSync(path.join(output, 'index.html'), 'utf8')).containEql('title: Custom')
    should(fs.existsSync(path.join(output, 'public/jquery.min.js'))).be.false()
  })
})
