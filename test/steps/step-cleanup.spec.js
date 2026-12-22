const fs = require('node:fs')
const sinon = require('sinon')
const debug = require('debug')
const should = require('should/as-function')
const cleanup = require('../../src/steps/step-cleanup')
const fixtures = require('../fixtures')

const ospath = fixtures.ospath

describe('Steps: cleanup', () => {
  beforeEach(() => {
    sinon.stub(fs, 'unlinkSync')
  })

  afterEach(() => {
    fs.unlinkSync.restore()
  })

  it('does nothing if there are no extra files', testEnd => {
    const input = [
      fixtures.file({ path: 'paris/IMG_0001.jpg' }),
      fixtures.file({ path: 'london/IMG_0002.jpg' })
    ]
    const output = fixtures.createTempStructure({
      'media/thumbs/paris/IMG_0001.jpg': '',
      'media/thumbs/london/IMG_0002.jpg': '',
      'media/small/paris/IMG_0001.jpg': '',
      'media/small/london/IMG_0002.jpg': '',
      'media/large/paris/IMG_0001.jpg': '',
      'media/large/london/IMG_0002.jpg': ''
    })
    const obs = cleanup.run(input, output, false)
    obs.reduce(toArray, []).subscribe(deletedFiles => {
      should(deletedFiles).deepEqual([])
      should(fs.unlinkSync.called).equal(false)
      testEnd()
    })
  })

  it('deletes output files that are not linked to the input', testEnd => {
    const input = [
      fixtures.file({ path: 'paris/IMG_0001.jpg' }),
      fixtures.file({ path: 'london/IMG_0002.jpg' })
    ]
    const output = fixtures.createTempStructure({
      'media/large/paris/IMG_0001.jpg': '',
      'media/large/london/IMG_0002.jpg': '',
      'media/large/newyork/IMG_0003.jpg': ''
    })
    const obs = cleanup.run(input, output, false)
    const extraFile = 'media/large/newyork/IMG_0003.jpg'
    obs.reduce(toArray, []).subscribe(deletedFiles => {
      should(deletedFiles).deepEqual([ospath(extraFile)])
      should(fs.unlinkSync.called).equal(true)
      should(fs.unlinkSync.args).deepEqual([[ospath(`${output}/${extraFile}`)]])
      testEnd()
    })
  })

  it('prints the name but does not delete in dry-run mode', testEnd => {
    const input = [
      fixtures.file({ path: 'paris/IMG_0001.jpg' }),
      fixtures.file({ path: 'london/IMG_0002.jpg' })
    ]
    const output = fixtures.createTempStructure({
      'media/large/paris/IMG_0001.jpg': '',
      'media/large/london/IMG_0002.jpg': '',
      'media/large/newyork/IMG_0003.jpg': ''
    })
    const obs = cleanup.run(input, output, true)
    obs.reduce(toArray, []).subscribe(deletedFiles => {
      should(deletedFiles).deepEqual([])
      should(fs.unlinkSync.called).equal(false)
      debug.assertContains(ospath('would delete: media/large/newyork/IMG_0003.jpg'))
      testEnd()
    })
  })
})

function toArray (list, item) {
  return list.concat([item])
}
