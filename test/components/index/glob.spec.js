const fs = require('node:fs')
const { join, sep } = require('node:path')
const os = require('node:os')
const should = require('should/as-function')
const tmp = require('tmp')
const sinon = require('sinon')
const fixtures = require('../../fixtures')
const glob = require('../../../src/components/index/glob')

describe('Index: glob', function () {
  this.slow(500)
  this.timeout(500)

  afterEach(() => {
    sinon.restore()
  })

  it('can include photo extensions', () => {
    const ext = glob.supportedExtensions({ includePhotos: true, includeVideos: false, includeRawPhotos: false })
    should(ext.indexOf('jpg')).above(-1)
    should(ext.indexOf('mp4')).eql(-1)
    should(ext.indexOf('cr2')).eql(-1)
  })

  it('can include video extensions', () => {
    const ext = glob.supportedExtensions({ includePhotos: false, includeVideos: true, includeRawPhotos: false })
    should(ext.indexOf('jpg')).eql(-1)
    should(ext.indexOf('mp4')).above(-1)
    should(ext.indexOf('cr2')).eql(-1)
  })

  it('can include raw photo extensions', () => {
    const ext = glob.supportedExtensions({ includePhotos: false, includeVideos: false, includeRawPhotos: true })
    should(ext.indexOf('jpg')).eql(-1)
    should(ext.indexOf('mp4')).eql(-1)
    should(ext.indexOf('cr2')).above(-1)
  })

  it('lists all images by default', (done) => {
    const media = fixtures.createTempStructure({
      'IMG_0001.jpg': '...',
      'IMG_0002.jpg': '...'
    })
    const options = {}
    assertGlobReturns(media, options, [
      'IMG_0001.jpg',
      'IMG_0002.jpg'
    ], done)
  })

  it('can list nested images', (done) => {
    const media = fixtures.createTempStructure({
      '2016/June/IMG_0001.jpg': '...',
      '2017/IMG_0002.jpg': '...'
    })
    const options = {}
    assertGlobReturns(media, options, [
      '2016/June/IMG_0001.jpg',
      '2017/IMG_0002.jpg'
    ], done)
  })

  it('includes photos and videos by default', (done) => {
    const media = fixtures.createTempStructure({
      'IMG_0001.jpg': '...',
      'IMG_0002.mp4': '...'
    })
    const options = {}
    assertGlobReturns(media, options, [
      'IMG_0001.jpg',
      'IMG_0002.mp4'
    ], done)
  })

  it('can exclude photos', (done) => {
    const media = fixtures.createTempStructure({
      'IMG_0001.jpg': '...',
      'IMG_0002.mp4': '...'
    })
    const options = { includePhotos: false }
    assertGlobReturns(media, options, [
      'IMG_0002.mp4'
    ], done)
  })

  it('can excludes videos', (done) => {
    const media = fixtures.createTempStructure({
      'IMG_0001.jpg': '...',
      'IMG_0002.mp4': '...'
    })
    const options = { includeVideos: false }
    assertGlobReturns(media, options, [
      'IMG_0001.jpg'
    ], done)
  })

  it('can include raw photos', (done) => {
    const media = fixtures.createTempStructure({
      'IMG_0001.jpg': '...',
      'IMG_0002.cr2': '...'
    })
    const options = { includeRawPhotos: true }
    assertGlobReturns(media, options, [
      'IMG_0001.jpg',
      'IMG_0002.cr2'
    ], done)
  })

  it('is case insensitive for the extension', (done) => {
    const media = fixtures.createTempStructure({
      'IMG_0001.JPG': '...'
    })
    const options = {}
    assertGlobReturns(media, options, [
      'IMG_0001.JPG'
    ], done)
  })

  it('ignores any folder starting with a dot', (done) => {
    const media = fixtures.createTempStructure({
      'IMG_0001.jpg': '...',
      '.git/IMG_0002.jpg': '...',
      'nested/.private/IMG_0003.jpg': '...',
      'just/a.dot/IMG_0004.jpg': '...'
    })
    const options = {}
    assertGlobReturns(media, options, [
      'IMG_0001.jpg',
      'just/a.dot/IMG_0004.jpg'
    ], done)
  })

  it('ignores folders called @eaDir (Synology thumbnail folders)', (done) => {
    const media = fixtures.createTempStructure({
      'holidays/IMG_0001.jpg': '...',
      'holidays/@eaDir/IMG_0001.jpg': '...'
    })
    const options = {}
    assertGlobReturns(media, options, [
      'holidays/IMG_0001.jpg'
    ], done)
  })

  it('ignores root folders called #recycle (Synology recycle bin)', (done) => {
    const media = fixtures.createTempStructure({
      'holidays/IMG_0001.jpg': '...',
      '#recycle/IMG_0002.jpg': '...'
    })
    const options = {}
    assertGlobReturns(media, options, [
      'holidays/IMG_0001.jpg'
    ], done)
  })

  it('can specify an include pattern', (done) => {
    const media = fixtures.createTempStructure({
      'work/IMG_0001.jpg': '...',
      'holidays/IMG_0002.jpg': '...'
    })
    const options = {
      include: ['holidays/**']
    }
    assertGlobReturns(media, options, [
      'holidays/IMG_0002.jpg'
    ], done)
  })

  it('can include deep subfolders', (done) => {
    const media = fixtures.createTempStructure({
      'work/IMG_0001.jpg': '...',
      'holidays/venice/IMG_0002.jpg': '...'
    })
    const options = {
      include: [
        'holidays/**'
      ]
    }
    assertGlobReturns(media, options, [
      'holidays/venice/IMG_0002.jpg'
    ], done)
  })

  it('can include nested subfolders', (done) => {
    const media = fixtures.createTempStructure({
      'work/IMG_0001.jpg': '...',
      'holidays/venice/IMG_0002.jpg': '...'
    })
    const options = {
      include: [
        'holidays/venice/**'
      ]
    }
    assertGlobReturns(media, options, [
      'holidays/venice/IMG_0002.jpg'
    ], done)
  })

  it('can include a specific file by path', (done) => {
    const media = fixtures.createTempStructure({
      'work/IMG_0001.jpg': '...',
      'holidays/venice/IMG_0002.jpg': '...'
    })
    const options = {
      include: [
        'holidays/venice/IMG_0002.jpg'
      ]
    }
    assertGlobReturns(media, options, [
      'holidays/venice/IMG_0002.jpg'
    ], done)
  })

  it('can specify an exclude pattern', (done) => {
    const media = fixtures.createTempStructure({
      'work/IMG_0001.jpg': '...',
      'holidays/IMG_0002.jpg': '...'
    })
    const options = {
      exclude: ['work/**']
    }
    assertGlobReturns(media, options, [
      'holidays/IMG_0002.jpg'
    ], done)
  })

  it('ignores invalid file names on Linux', function (done) {
    if (os.platform() !== 'linux') {
      // the invalid filename generates a system error on macOS
      // and is actually valid on Windows
      return this.skip()
    }
    const tmpdir = tmp.dirSync({ unsafeCleanup: true })
    const filenames = [
      Buffer.from('file1a.jpg'),
      Buffer.concat([
        Buffer.from('file2'),
        Buffer.from([0xfc]),
        Buffer.from('.jpg')
      ]),
      Buffer.from('file3c.jpg')
    ]
    for (const filename of filenames) {
      // we can't use path.join because it will check whether the components
      // are valid, which they are not
      fs.writeFileSync(Buffer.concat([
        Buffer.from(tmpdir.name),
        Buffer.from(sep),
        filename
      ]), '...')
    }
    glob.find(tmpdir.name, {}, (err, map) => {
      if (err) return done(err)
      const keys = Object.keys(map).sort()
      should(keys).eql([
        'file1a.jpg',
        'file3c.jpg'
      ])
      done()
    })
  })

  it('ignores non-traversable directories', (done) => {
    const media = fixtures.createTempStructure({
      'secret/IMG_0001.jpg': '...',
      'IMG_0002.jpg': '...'
    })
    // Simulate denied access consistently on Windows and when running as root.
    const readdir = sinon.stub(fs, 'readdir').callThrough()
    readdir.withArgs(join(media, 'secret')).yieldsAsync(new Error('EACCES'))
    assertGlobReturns(media, {}, ['IMG_0002.jpg'], done)
  })
})

function assertGlobReturns (root, options, expected, done) {
  glob.find(root, options, (err, map) => {
    if (err) return done(err)
    const keys = Object.keys(map).sort()
    should(keys).eql(expected)
    done()
  })
}
