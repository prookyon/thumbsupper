const should = require('should/as-function')
const IntegrationTest = require('./integration-test')
const fixtures = require('../fixtures')

describe('Integration: urls', function () {
  this.slow(5000)
  this.timeout(5000)

  beforeEach(IntegrationTest.before)
  afterEach(IntegrationTest.after)

  const integration = new IntegrationTest({
    'input/IMG_0001.jpg': fixtures.fromDisk('photo.jpg')
  })

  it('links virtual albums and keeps media at its source path', function (done) {
    const gallery = new IntegrationTest({
      'input/Original/album.yaml': 'slug: trips/london\nname: London in Spring',
      'input/Original/photo.jpg': fixtures.fromDisk('photo.jpg')
    })
    gallery.run([], () => {
      should(gallery.parseYaml('index.html').albums).eql([{ title: 'trips', url: 'trips.html' }])
      should(gallery.parseYaml('trips.html').albums).eql([{ title: 'London in Spring', url: 'trips-london.html' }])
      const london = gallery.parseYaml('trips-london.html')
      should(london.title).eql('London in Spring')
      should(london.files[0].thumbnail).eql('media/thumbs/Original/photo.jpg')
      gallery.assertNotExist(['Original.html'])
      done()
    })
  })

  it('uses relative URLs by default', function (done) {
    const customOpts = []
    integration.run(customOpts, () => {
      integration.assertExist(['index.html'])
      const res = integration.parseYaml('index.html')
      should(res.files[0].thumbnail).eql('media/thumbs/IMG_0001.jpg')
      done()
    })
  })

  it('can use an external link prefix', function (done) {
    const customOpts = [
      '--photo-preview', 'link',
      '--link-prefix', 'http://example.com'
    ]
    integration.run(customOpts, () => {
      integration.assertExist(['index.html'])
      const res = integration.parseYaml('index.html')
      should(res.files[0].preview).eql('http://example.com/IMG_0001.jpg')
      done()
    })
  })
})
