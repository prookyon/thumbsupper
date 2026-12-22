const fs = require('node:fs')
const sinon = require('sinon')
const should = require('should/as-function')
const fixtures = require('../fixtures')
const Picasa = require('../../src/input/picasa.js')

const PICASA_INI = `
[Picasa]
name=My holidays

[IMG_0001.jpg]
star=yes
caption=Nice sunset
keywords=beach,sunset
`

describe('Picasa', function () {
  afterEach(() => {
    sinon.restore()
  })

  it('reads album metadata', function () {
    const dir = fixtures.createTempStructure({
      'picasa.ini': PICASA_INI
    })
    const picasa = new Picasa()
    const meta = picasa.album(dir)
    should(meta).have.properties({
      name: 'My holidays'
    })
  })
  it('returns <null> if there is no album metadata', function () {
    const dir = fixtures.createTempStructure({})
    const picasa = new Picasa()
    const meta = picasa.album(dir)
    should(meta).eql(null)
  })
  it('returns <null> if the Picasa file is invalid', function () {
    const dir = fixtures.createTempStructure({
      'picasa.ini': '[[invalid'
    })
    const picasa = new Picasa()
    const meta = picasa.album(dir)
    should(meta).eql(null)
  })
  it('returns raw file metadata as read from the INI file', function () {
    const dir = fixtures.createTempStructure({
      'picasa.ini': PICASA_INI
    })
    const picasa = new Picasa()
    const meta = picasa.file(`${dir}/IMG_0001.jpg`)
    should(meta).have.properties({
      star: 'yes',
      caption: 'Nice sunset',
      keywords: 'beach,sunset'
    })
  })
  it('can read metadata of a file with several dots in the name', function () {
    const dir = fixtures.createTempStructure({
      'picasa.ini': '[IMG.0001.small.jpg]\ncaption=dots'
    })
    const picasa = new Picasa()
    const meta = picasa.file(`${dir}/IMG.0001.small.jpg`)
    should(meta).have.properties({
      caption: 'dots'
    })
  })
  it('returns <null> if a file has no metadata', function () {
    const dir = fixtures.createTempStructure({
      'picasa.ini': PICASA_INI
    })
    const picasa = new Picasa()
    const meta = picasa.file(`${dir}/IMG_0002.jpg`)
    should(meta).eql(null)
  })
  it('only reads the file from disk once', function () {
    const dir = fixtures.createTempStructure({
      'picasa.ini': PICASA_INI
    })
    sinon.spy(fs, 'readFileSync')
    const picasa = new Picasa()
    picasa.album(dir)
    picasa.album(dir)
    picasa.file(`${dir}/IMG_0001.jpg`)
    picasa.file(`${dir}/IMG_0002.jpg`)
    should(fs.readFileSync.callCount).eql(1)
  })
})
