const fs = require('node:fs')
const path = require('node:path')
const { promisify } = require('node:util')
const vm = require('node:vm')
const should = require('should/as-function')
const AlbumMapper = require('../../src/input/album-mapper')
const hierarchy = require('../../src/input/hierarchy')
const Album = require('../../src/model/album')
const build = promisify(require('../../src/website/website').build)
const fixtures = require('../fixtures')

describe('Built-in themes', function () {
  const selectors = {
    classic: '#galleries',
    cards: '#albums .info',
    mosaic: 'nav.breadcrumbs .mask',
    flow: '#lightSlider',
    photoswipe: '.pswp__caption'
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
      should(html).not.containEql('cloudflareinsights.com')
      const publicDir = path.join(output, 'public')
      const styles = fs.readFileSync(path.join(publicDir, 'theme.css'), 'utf8')
      should(styles).containEql(selector)
      should(fs.existsSync(path.join(publicDir, 'missing.png'))).be.true()
      should(fs.readFileSync(path.join(publicDir, 'core.css'), 'utf8')).not.containEql('.lg-sub-html')
      for (const [, asset] of html.matchAll(/(?:src|href)="(public\/[^"]+)"/g)) {
        should(fs.existsSync(path.join(output, asset))).be.true(asset)
      }
      if (theme === 'photoswipe') {
        should(fs.readdirSync(publicDir).sort()).eql(['core.css', 'missing.png', 'photoswipe', 'play.png', 'theme.css'])
        should(styles).not.containEql('.lg-sub-html')
      } else {
        should(styles).containEql('.lg-sub-html')
        should(fs.readdirSync(path.join(publicDir, 'videojs/font'))).eql(['VideoJS.eot'])
        const bundle = path.join(publicDir, 'lightgallery/js/lightgallery-all.min.js')
        should(fs.existsSync(bundle)).eql(theme !== 'cards')
      }
      if (theme === 'mosaic') {
        should(fs.existsSync(path.join(output, 'public/hero.jpg'))).be.true()
      }
    })
  }

  it('renders Cloudflare Web Analytics independently of Google Analytics', async function () {
    const album = new Album('Home')
    album.finalize()
    for (const googleAnalytics of [undefined, 'G-TEST']) {
      const output = fixtures.createTempStructure({})
      await build(album, { theme: 'classic', output, cloudflareAnalytics: 'abc123', googleAnalytics })

      const html = fs.readFileSync(path.join(output, 'index.html'), 'utf8')
      should(html).containEql('defer src="https://static.cloudflareinsights.com/beacon.min.js"')
      const beacon = html.match(/data-cf-beacon='([^']+)'/)
      should(JSON.parse(beacon[1])).eql({ token: 'abc123' })
      should(html.includes('googletagmanager.com/gtag/js?id=G-TEST')).eql(!!googleAnalytics)
    }
  })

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

  it('keeps unlisted pages and breadcrumbs without exposing them in listings or the sitemap', async function () {
    const output = fixtures.createTempStructure({})
    const input = fixtures.createTempStructure({
      'Family/album.yaml': 'slug: trips/2026/london\nlisted: false',
      'Public/album.yaml': 'slug: trips/paris\nlisted: true'
    })
    const files = [fixtures.photo('Family/Day/hidden.jpg'), fixtures.photo('Public/sky.jpg')]
    const opts = { input, output, theme: 'photoswipe', seoLocation: 'https://example.com' }
    const home = hierarchy.createAlbums(files, new AlbumMapper(), opts)
    await build(home, opts)

    const read = name => fs.readFileSync(path.join(output, name), 'utf8')
    should(read('index.html')).containEql('href="trips.html"')
    should(read('index.html')).containEql('media/small/Public/sky.jpg')
    should(read('trips.html')).containEql('href="trips-paris.html"')
    should(read('sitemap.xml')).containEql('trips-paris.html')
    for (const page of ['index.html', 'trips.html', 'trips-paris.html', 'sitemap.xml']) {
      should(read(page)).not.containEql('trips-2026')
      should(read(page)).not.containEql('hidden.jpg')
    }
    should(read('trips-2026.html')).containEql('href="trips-2026-london.html"')
    should(read('trips-2026-london.html')).containEql('href="trips-2026-london-Day.html"')
    const day = read('trips-2026-london-Day.html')
    should(day).containEql('href="trips-2026.html"')
    should(day).containEql('href="trips-2026-london.html"')
    should(day).containEql('hidden.jpg')
  })

  it('renders PhotoSwipe links and controls for mixed, paginated albums', async function () {
    const output = fixtures.createTempStructure({})
    const photo = fixtures.photo('blue sky.jpg')
    Object.assign(photo.meta, { width: 2400, height: 1600, caption: 'Sky & "sea" <3' })
    photo.urls.download = 'https://example.org/original.jpg'
    const video = fixtures.video({ path: 'waves.mp4' })
    const child = new Album({ title: 'Coast', files: [photo, video, fixtures.photo('dunes.jpg')] })
    const album = new Album({ title: 'Home', albums: [child] })
    album.finalize({ albumsOutputFolder: 'albums', albumZipFiles: true })
    await build(album, { theme: 'photoswipe', title: 'Travel', albumPageSize: 2, output })

    const home = fs.readFileSync(path.join(output, 'index.html'), 'utf8')
    should(home).containEql('href="albums/Coast.html"')
    should(home).not.containEql('photoswipe.min.js')
    const html = fs.readFileSync(path.join(output, child.path), 'utf8')
    should(html).containEql('href="../index.html"')
    should(html).containEql('href="../albums/Coast2.html"')
    should(html).containEql('href="../albums/Coast.zip"')
    should(html).containEql('href="../media/large/blue%20sky.jpg"')
    should(html).containEql('data-pswp-width="2400" data-pswp-height="1600"')
    should(html).containEql('data-caption="Sky &amp; &quot;sea&quot; &lt;3"')
    should(html).containEql('data-download-url="https://example.org/original.jpg"')
    should(html).containEql('href="../media/large/waves.mp4"')
    should(html).containEql('data-pswp-type="video" data-poster="../media/large/waves.jpg"')
    should(html).not.containEql('dunes.jpg')
    should(html).not.containEql('lightgallery')
    should(html).not.containEql('jquery')
    should(html).containEql('href="../public/photoswipe/photoswipe.min.css"')
    const script = 'public/photoswipe/photoswipe.min.js'
    should(html).containEql(`<script defer src="../${script}"></script>`)

    // The local bundle should bind directly to the media grid without imports.
    const listeners = {}
    const grid = { addEventListener: (event, handler) => { listeners[event] = handler } }
    vm.runInNewContext(fs.readFileSync(path.join(output, script), 'utf8'), {
      document: { querySelectorAll: selector => selector === '#media' ? [grid] : [] },
      window: {},
      Element: class {},
      NodeList: class {}
    })
    should(listeners.click).be.a.Function()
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
