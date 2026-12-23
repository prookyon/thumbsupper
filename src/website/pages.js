const path = require('node:path')
const _ = require('lodash')

exports.create = function (album, opts, themeSettings) {
  // Traverse the full tree to generate every page. Give themes a filtered
  // tree everywhere they can follow links, including home and breadcrumbs.
  const views = new Map()
  const home = albumView(album, opts, views)
  const baseModel = {
    gallery: Object.assign({}, opts, { home }),
    settings: themeSettings,
    home
  }
  const pages = createPages(baseModel, album, opts.albumPageSize, [], views)
  if (views.size) checkPagePaths(pages)
  return pages
}

// A slug can also collide with the index or a numbered page after pagination.
function checkPagePaths (pages) {
  const paths = new Map()
  for (const page of pages) {
    if (!page.path) continue
    const key = path.normalize(page.path).toLowerCase()
    const previous = paths.get(key)
    if (previous && previous.listed !== page.album.listed) {
      throw new Error(`Listed and unlisted albums share "${page.path}". Change a slug in album.yaml.`)
    }
    paths.set(key, page.album)
  }
}

function albumView (album, opts, views) {
  // Unlisted branches retain their internal navigation.
  if (album.listed === false || !album.albums.length) return album
  const albums = album.albums
    .filter(child => child.listed !== false)
    .map(child => albumView(child, opts, views))
  if (albums.length === album.albums.length && albums.every((child, i) => child === album.albums[i])) {
    return album
  }

  // Recompute previews and counts without changing the full gallery's totals.
  const view = _.clone(album)
  view.albums = albums
  view.updatePresentation(opts)
  views.set(album, view)
  return view
}

function createPages (baseModel, album, pageSize, breadcrumbs, views) {
  // HTML pages for the current album
  const view = views.get(album) || album
  const slicedAlbums = createSlicedAlbums(view, pageSize)
  const pages = slicedAlbums.map((album, index) => {
    const pagination = createPagination(slicedAlbums, index)
    const model = Object.assign({}, baseModel, {
      path: pagination[index].path,
      breadcrumbs,
      album,
      pagination: (pageSize ? pagination : [])
    })
    return model
  })
  // and all nested albums
  album.albums.forEach(function (nested) {
    const crumbs = breadcrumbs.concat([view])
    const nestedPages = createPages(baseModel, nested, pageSize, crumbs, views)
    Array.prototype.push.apply(pages, nestedPages)
  })
  return pages
}

function createSlicedAlbums (album, pageSize) {
  if (!pageSize) return [album]
  if (album.files.length < pageSize) return [album]
  const pagedFiles = _.chunk(album.files, pageSize)
  return pagedFiles.map(page => {
    return Object.assign({}, album, { files: page })
  })
}

function createPagination (albums, currentIndex) {
  return albums.map((album, index) => {
    return {
      index: index + 1,
      current: (index === currentIndex),
      path: injectPageNumber(album.path, index),
      url: injectPageNumber(album.url, index)
    }
  })
}

function injectPageNumber (filepath, index) {
  if (index === 0) return filepath
  const base = filepath.slice(0, -5)
  return `${base}${index + 1}.html`
}
