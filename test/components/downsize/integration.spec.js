const assert = require('node:assert/strict')
const path = require('node:path')
const { promisify } = require('node:util')
const gm = require('gm')
const fixtures = require('../../fixtures')
const actions = require('../../../src/steps/actions')

describe('photo resizing', function () {
  this.timeout(10000)

  const map = actions.createMap({ thumbSize: 64, smallSize: 50, largeSize: 200 })

  async function resize (action) {
    const dir = fixtures.createTempStructure({ 'photo.jpg': fixtures.fromDisk('photo.jpg') })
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
})
