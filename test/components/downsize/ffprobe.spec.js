const assert = require('node:assert/strict')
const childProcess = require('node:child_process')
const { promisify } = require('node:util')
const sinon = require('sinon')
const ffprobe = require('../../../src/components/downsize/video/ffprobe')

describe('ffprobe', () => {
  const getDuration = promisify(ffprobe.getDuration)

  afterEach(() => sinon.restore())

  it('truncates the duration to tenths of a second', async () => {
    sinon.stub(childProcess, 'execFile').yields(null, '12.3999')
    assert.equal(await getDuration('video.mp4'), 12.3)
  })

  it('propagates execution errors', async () => {
    sinon.stub(childProcess, 'execFile').yields(new Error('Not found'))
    await assert.rejects(getDuration('video.mp4'), /Not found/)
  })

  it('rejects unexpected output', async () => {
    sinon.stub(childProcess, 'execFile').yields(null, 'unexpected')
    await assert.rejects(getDuration('video.mp4'), /Invalid output/)
  })
})
