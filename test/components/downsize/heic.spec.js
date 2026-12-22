const assert = require('node:assert/strict')
const childProcess = require('node:child_process')
const fs = require('node:fs')
const { promisify } = require('node:util')
const sinon = require('sinon')
const tmp = require('tmp')
const heic = require('../../../src/components/downsize/image/heic')

describe('heic', () => {
  const convert = promisify(heic.convert)

  afterEach(() => sinon.restore())

  it('converts the first frame and applies the bundled sRGB profile', async () => {
    const file = sinon.spy(tmp, 'fileSync')
    const exec = sinon.stub(childProcess, 'execFile').yields(null)
    const jpg = await convert('burst.heic')
    sinon.assert.calledWithMatch(file, { discardDescriptor: true })
    const profile = exec.args[2][1][2]
    assert.ok(fs.existsSync(profile))
    assert.deepEqual(exec.args.map(([cmd, args]) => [cmd, ...args]), [
      ['magick', 'convert', 'burst.heic[0]', jpg],
      ['exiftool', '-overwrite_original', '-TagsFromFile', 'burst.heic', '-icc_profile', jpg],
      ['magick', 'mogrify', '-profile', profile, jpg]
    ])
  })

  it('stops at the first failing call', async () => {
    const exec = sinon.stub(childProcess, 'execFile').yields(new Error('FAIL'))
    await assert.rejects(convert('broken.heic'), /FAIL/)
    sinon.assert.calledOnce(exec)
  })

  it('shares conversions for concurrent and subsequent requests for the same file', async () => {
    const exec = sinon.stub(childProcess, 'execFile').yieldsAsync(null)
    const [first, second] = await Promise.all([convert('a.heic'), convert('a.heic')])
    assert.equal(first, second)
    assert.notEqual(await convert('b.heic'), first)
    assert.equal(await convert('a.heic'), first)
    assert.equal(exec.callCount, 6)
  })
})
