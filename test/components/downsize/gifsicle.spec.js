const assert = require('node:assert/strict')
const childProcess = require('node:child_process')
const sinon = require('sinon')
const gifsicle = require('../../../src/components/downsize/image/gifsicle')

describe('gifsicle', () => {
  beforeEach(() => {
    sinon.stub(childProcess, 'execFile').yields(null)
  })

  afterEach(() => sinon.restore())

  it('requires a GIF target', () => {
    assert.throws(() => gifsicle.createAnimatedGif('source.gif', 'target.jpg', {}), /extension/)
  })

  it('rejects cropping an animated GIF', () => {
    const opts = { height: 100, width: 100 }
    assert.throws(() => gifsicle.createAnimatedGif('source.gif', 'target.gif', opts), /crop/)
  })

  for (const [dimension, size] of [['width', '100x_'], ['height', '_x100'], ['longest', '100x100']]) {
    it(`resizes an animated GIF to a given ${dimension}`, () => {
      const callback = sinon.spy()
      gifsicle.createAnimatedGif('source.gif', 'target.gif', { [dimension]: 100 }, callback)
      sinon.assert.calledOnceWithExactly(childProcess.execFile, 'gifsicle',
        ['-O2', '--resize-fit', size, '-o', 'target.gif', 'source.gif'], callback)
      sinon.assert.calledOnceWithExactly(callback, null)
    })
  }
})
