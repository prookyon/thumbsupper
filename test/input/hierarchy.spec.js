const path = require('node:path')
const should = require('should/as-function')
const hierarchy = require('../../src/input/hierarchy.js')
const AlbumMapper = require('../../src/input/album-mapper')
const Album = require('../../src/model/album.js')
const fixtures = require('../fixtures')

const DEFAULT_OPTS = { homeAlbumName: 'Home', input: '' }

describe('hierarchy', function () {
  beforeEach(function () {
    Album.resetIds()
  })

  describe('root album', function () {
    it('creates a root album (homepage) to put all sub-albums', function () {
      const mapper = mockMapper(file => ['all'])
      const home = hierarchy.createAlbums([], mapper, DEFAULT_OPTS)
      should(home.title).eql('Home')
    })

    it('can configure the top-level album name', function () {
      const mapper = mockMapper(file => ['all'])
      const home = hierarchy.createAlbums([], mapper, { homeAlbumName: 'Holidays' })
      should(home.title).eql('Holidays')
    })

    it('defaults the homepage to index.html', function () {
      const mapper = mockMapper(file => ['all'])
      const home = hierarchy.createAlbums([], mapper, DEFAULT_OPTS)
      should(home.path).eql('index.html')
      should(home.url).eql('index.html')
    })

    it('can configure the homepage path', function () {
      const mapper = mockMapper(file => ['all'])
      const home = hierarchy.createAlbums([], mapper, { homeAlbumName: 'Home', index: 'default.html' })
      should(home.path).eql('default.html')
      should(home.url).eql('default.html')
    })
  })

  describe('album.yaml', function () {
    function build (configs, paths) {
      const input = fixtures.createTempStructure(configs)
      const files = paths.map(file => fixtures.photo(file))
      return hierarchy.createAlbums(files, new AlbumMapper(), { ...DEFAULT_OPTS, input })
    }

    it('changes the title without changing the album URL', function () {
      const home = build({
        'Summer Trip/album.yaml': 'name: "Pärnu: Sun & Sea / 2026"'
      }, ['Summer Trip/beach.jpg'])
      should(home.albums[0].title).eql('Pärnu: Sun & Sea / 2026')
      should(home.albums[0].url).eql('Summer-Trip.html')
    })

    it('changes the URL without changing the folder title', function () {
      const home = build({
        'Summer Trip/album.yaml': 'slug: holiday'
      }, ['Summer Trip/beach.jpg'])
      should(home.albums[0].title).eql('Summer Trip')
      should(home.albums[0].url).eql('holiday.html')
    })

    it('rejects a slug and a folder that differ only by capitalization in either scan order', function () {
      const files = ['subalbum/one.jpg', 'Trip/two.jpg']
      for (const order of [files, files.slice().reverse()]) {
        should(() => build({ 'Trip/album.yaml': 'slug: Subalbum' }, order))
          .throw(/(?=.*Subalbum\.html)(?=.*subalbum\.html).*differ only by capitalization/)
      }
    })

    it('rejects conflicting intermediate albums within a nested folder', function () {
      const configs = {
        'Trips/A/album.yaml': 'slug: North/coast',
        'Trips/B/album.yaml': 'slug: north/forest'
      }
      should(() => build(configs, ['Trips/A/one.jpg', 'Trips/B/two.jpg']))
        .throw(/Trips-North\.html.*Trips-north\.html.*differ only by capitalization/)
    })

    it('allows different paths with similar titles or matching leaf slugs', function () {
      const home = build({
        'A/album.yaml': 'slug: east/Day\nname: Beach',
        'B/album.yaml': 'slug: west/day\nname: beach'
      }, ['A/one.jpg', 'B/two.jpg'])
      should(home.albums.map(a => a.albums[0].url)).eql(['east-Day.html', 'west-day.html'])
    })

    it('shares intermediate albums and resolves descendants from the original folders', function () {
      const home = build({
        'A/album.yaml': 'slug: trips/2026/north\nname: Northern coast',
        'A/Day One/album.yaml': 'slug: 01',
        'B/album.yaml': 'slug: trips/2026/south',
        'trips/album.yaml': 'name: All trips'
      }, ['A/Day One/sea.jpg', 'B/beach.jpg', 'trips/map.jpg'])
      should(home.albums).have.length(1)
      const trips = home.albums[0]
      should(trips.title).eql('All trips')
      should(trips.stats.photos).eql(3)
      should(trips.albums).have.length(1)
      const year = trips.albums[0]
      should(year.title).eql('2026')
      should(year.url).eql('trips-2026.html')
      should(year.albums.map(a => a.title)).eql(['Northern coast', 'B'])
      const day = year.albums[0].albums[0]
      should(day.title).eql('Day One')
      should(day.url).eql('trips-2026-north-01.html')
      should(day.files[0].path).eql('A/Day One/sea.jpg')
    })

    it('keeps distinct folders with the same title separate', function () {
      const home = build({
        'A/album.yaml': 'name: Summer',
        'B/album.yaml': 'name: Summer'
      }, ['A/first.jpg', 'B/second.jpg'])
      should(home.albums.map(a => a.title)).eql(['Summer', 'Summer'])
      should(home.albums.map(a => a.url)).eql(['A.html', 'B.html'])
      should(home.albums.map(a => a.files.length)).eql([1, 1])
    })

    it('can rename the home album while keeping the index page', function () {
      const home = build({ 'album.yaml': 'name: My gallery' }, ['photo.jpg'])
      should(home.title).eql('My gallery')
      should(home.url).eql('index.html')
      should(home.files).have.length(1)
    })

    it('places the input folder under the home page when it has a slug', function () {
      const home = build({ 'album.yaml': 'slug: top\nname: Archive' }, ['photo.jpg', 'A/view.jpg'])
      should(home.title).eql('Home')
      should(home.albums[0].title).eql('Archive')
      should(home.albums[0].files).have.length(1)
      should(home.albums[0].albums[0].url).eql('top-A.html')
    })

    it('inherits listed through folders with and without album.yaml', function () {
      const home = build({
        'Public/album.yaml': 'listed: true',
        'Public/Family/album.yaml': 'listed: false',
        'Public/Family/Day/Beach/album.yaml': 'name: Coast'
      }, ['Public/Family/Day/Beach/photo.jpg'])
      const parent = home.albums[0]
      const family = parent.albums[0]
      const day = family.albums[0]
      should([home.listed, parent.listed, family.listed, day.listed, day.albums[0].listed])
        .eql([true, true, false, false, false])
    })

    it('rejects listed children and deeper descendants of unlisted albums', function () {
      for (const folder of ['Family/Day', 'Family/Day/Beach']) {
        should(() => build({
          'Family/album.yaml': 'listed: false',
          [folder + '/album.yaml']: 'listed: true'
        }, [folder + '/photo.jpg'])).throw(/Family-Day.*listed: true.*unlisted/)
      }
    })

    it('applies root visibility to the input album, including when it has a slug', function () {
      const home = build({ 'album.yaml': 'listed: false' }, ['A/photo.jpg'])
      should(home.listed).be.false()
      should(home.albums[0].listed).be.false()
      const gallery = build({ 'album.yaml': 'slug: top\nlisted: false' }, ['A/photo.jpg'])
      should(gallery.listed).be.true()
      should(gallery.albums[0].listed).be.false()
      should(gallery.albums[0].albums[0].listed).be.false()
    })

    it('resolves shared slug parents before checking listed descendants in either scan order', function () {
      const files = ['A/one.jpg', 'trips/two.jpg']
      for (const order of [files, files.slice().reverse()]) {
        should(() => build({
          'A/album.yaml': 'slug: trips/2026/north\nlisted: true',
          'trips/album.yaml': 'listed: false'
        }, order)).throw(/trips-2026-north.*listed: true.*unlisted/)
      }
    })

    it('rejects contradictory settings for the same album', function () {
      should(() => build({
        'A/album.yaml': 'slug: trips\nlisted: true',
        'B/album.yaml': 'slug: trips\nlisted: false'
      }, ['A/one.jpg', 'B/two.jpg'])).throw(/Conflicting listed/)
    })

    it('rejects invalid listed values with the config path', function () {
      for (const value of ['yes', '0', '', '[false]']) {
        should(() => build({ 'A/album.yaml': 'listed: ' + value }, ['A/photo.jpg']))
          .throw(/A[/\\]album\.yaml.*listed.*true or false/)
      }
    })

    it('identifies the offending file for malformed YAML or invalid slugs', function () {
      for (const contents of ['name: [', 'slug: ../outside', 'slug: a//b', 'slug: [one, two]']) {
        should(() => build({ 'A/album.yaml': contents }, ['A/photo.jpg'])).throw(/A[/\\]album\.yaml/)
      }
    })
  })

  describe('empty mappers', function () {
    const emptyMappers = ['', '.', '/', null]
    emptyMappers.forEach(value => {
      it(`adds any photos mapped to <${value}> to the root gallery`, function () {
        const files = [
          fixtures.photo({ path: 'IMG_000001.jpg' }),
          fixtures.photo({ path: 'IMG_000002.jpg' })
        ]
        const mapper = mockMapper(file => [value])
        const home = hierarchy.createAlbums(files, mapper, DEFAULT_OPTS)
        should(home.albums.length).eql(0)
        should(home.files.length).eql(2)
        should(home.files[0].filename).eql('IMG_000001.jpg')
        should(home.files[1].filename).eql('IMG_000002.jpg')
      })
    })
  })

  describe('nested albums', function () {
    it('can group media into a single folder', function () {
      const files = [
        fixtures.photo({ path: 'IMG_000001.jpg' }),
        fixtures.photo({ path: 'IMG_000002.jpg' })
      ]
      const mapper = mockMapper(file => ['all'])
      const home = hierarchy.createAlbums(files, mapper, DEFAULT_OPTS)
      should(home.albums.length).eql(1)
      should(home.albums[0].title).eql('all')
      should(home.albums[0].files).eql([files[0], files[1]])
    })

    it('can group media into several folders', function () {
      const files = [
        fixtures.photo({ path: 'one/IMG_000001.jpg' }),
        fixtures.photo({ path: 'two/IMG_000002.jpg' })
      ]
      const mapper = mockMapper(file => [path.dirname(file.path)])
      const home = hierarchy.createAlbums(files, mapper, DEFAULT_OPTS)
      should(home.albums.length).eql(2)
      should(home.albums[0].title).eql('one')
      should(home.albums[0].files).eql([files[0]])
      should(home.albums[1].title).eql('two')
      should(home.albums[1].files).eql([files[1]])
    })

    it('can group media into one nested folder', function () {
      const files = [
        fixtures.photo({ path: 'IMG_000001.jpg' }),
        fixtures.photo({ path: 'IMG_000002.jpg' })
      ]
      const mapper = mockMapper(file => ['one/two'])
      const home = hierarchy.createAlbums(files, mapper, DEFAULT_OPTS)
      should(home.albums.length).eql(1)
      should(home.albums[0].title).eql('one')
      should(home.albums[0].albums.length).eql(1)
      should(home.albums[0].albums[0].title).eql('two')
      should(home.albums[0].albums[0].files).eql([files[0], files[1]])
    })

    it('can group media at different levels', function () {
      const files = [
        fixtures.photo({ path: 'one/IMG_000001.jpg' }),
        fixtures.photo({ path: 'one/two/IMG_000002.jpg' })
      ]
      const mapper = mockMapper(file => [path.dirname(file.path)])
      const home = hierarchy.createAlbums(files, mapper, DEFAULT_OPTS)
      should(home.albums.length).eql(1)
      should(home.albums[0].title).eql('one')
      should(home.albums[0].files).eql([files[0]])
      should(home.albums[0].albums.length).eql(1)
      should(home.albums[0].albums[0].title).eql('two')
      should(home.albums[0].albums[0].files).eql([files[1]])
    })

    it('does not duplicate home album', function () {
      const files = [
        fixtures.photo({ path: 'one/IMG_000001.jpg' })
      ]
      const mapper = mockMapper(file => ['.', '/', path.dirname(file.path)])
      const home = hierarchy.createAlbums(files, mapper, DEFAULT_OPTS)
      should(home.files.length).eql(1)
      should(home.files[0].filename).eql(files[0].filename)
      should(home.albums.length).eql(1)
      should(home.albums[0].title).eql('one')
      should(home.albums[0].files).eql(files)
      should(home.albums[0].albums.length).eql(0)
    })

    it('does not duplicate sub albums', function () {
      const files = [
        fixtures.photo({ path: 'one/IMG_000001.jpg' })
      ]
      const mapper = mockMapper(file => ['one', path.dirname(file.path)])
      const home = hierarchy.createAlbums(files, mapper, DEFAULT_OPTS)
      should(home.albums.length).eql(1)
      should(home.albums[0].title).eql('one')
      should(home.albums[0].files).eql(files)
      should(home.albums[0].albums.length).eql(0)
    })
  })
})

function mockMapper (fn) {
  return {
    getAlbums: fn
  }
}
