const assert = require('node:assert/strict')
const path = require('node:path')
const { promisify } = require('node:util')
const gm = require('gm')
const fixtures = require('../../fixtures')
const actions = require('../../../src/steps/actions')

describe('photo resizing', function () {
  this.timeout(10000)

  const defaults = { thumbSize: 64, smallSize: 50, largeSize: 200 }

  async function resize (action, options, photo = fixtures.fromDisk('photo.jpg')) {
    const map = actions.createMap({ ...defaults, ...options })
    const dir = fixtures.createTempStructure({ 'photo.jpg': photo })
    const src = path.join(dir, 'photo.jpg')
    const dest = path.join(dir, 'output', 'photo.jpg')
    await promisify(map[action])({ src, dest })
    const image = gm(dest)
    return promisify(image.size).call(image)
  }

  it('crops a square thumbnail', async () => {
    assert.deepEqual(await resize('photo:thumbnail'), { width: 64, height: 64 })
  })

  it('preserves the aspect ratio when scaling down', async () => {
    assert.deepEqual(await resize('photo:small'), { width: 75, height: 50 })
  })

  it('keeps the original dimensions when the photo is already small enough', async () => {
    assert.deepEqual(await resize('photo:large'), { width: 150, height: 100 })
  })

  it('uses the longest edge instead of the small photo height for landscapes', async () => {
    const size = await resize('photo:small', { smallLongest: 90 })
    assert.deepEqual(size, { width: 90, height: 60 })
  })

  it('uses the longest edge instead of the large photo height for portraits', async () => {
    const portrait = gm(100, 150, 'white')
    const photo = await promisify(portrait.toBuffer).call(portrait, 'JPEG')
    const size = await resize('photo:large', { largeLongest: 120 }, photo)
    assert.deepEqual(size, { width: 80, height: 120 })
  })

  it('does not enlarge photos to reach the longest edge limit', async () => {
    const size = await resize('photo:small', { smallLongest: 200 })
    assert.deepEqual(size, { width: 150, height: 100 })
  })
})
