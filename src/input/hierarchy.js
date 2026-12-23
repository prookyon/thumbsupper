const path = require('node:path')
const Album = require('../model/album')
const readAlbumConfig = require('./album-config')

exports.createAlbums = function (collection, mapper, opts) {
  const root = opts.input ? readAlbumConfig(opts.input) : {}
  const home = new Album({
    title: root.slug ? opts.homeAlbumName : root.name || opts.homeAlbumName,
    listed: root.slug ? true : root.listed
  })

  // Cache source folders separately from the album tree. Several folders can
  // share a virtual parent, but their metadata always lives at the source.
  const children = new Map()
  const top = root.slug ? addAlbum(home, root, path.basename(path.resolve(opts.input))) : home
  const folders = new Map([['.', top]])

  function albumFor (folder) {
    if (!folder) return top
    if (folders.has(folder)) return folders.get(folder)

    const parentPath = path.dirname(folder)
    if (folder === parentPath) return top
    const parent = albumFor(parentPath)
    const dir = path.join(opts.input, folder)
    // Custom mappers can return paths outside the input tree.
    const relative = path.relative(opts.input, dir)
    const outside = relative === '..' || relative.startsWith('..' + path.sep)
    const config = outside ? {} : readAlbumConfig(dir)
    const album = addAlbum(parent, config, path.basename(folder))
    folders.set(folder, album)
    return album
  }

  function addAlbum (parent, { name, slug, listed }, folderName) {
    const segments = slug ? slug.split('/') : [folderName]
    const last = segments.pop()
    for (const segment of segments) {
      parent = childAlbum(parent, segment)
    }
    const album = childAlbum(parent, last)
    album.virtual = false
    if (name || slug) album.setTitle(name || folderName, last)
    if (listed !== undefined) {
      if (album.listed !== undefined && album.listed !== listed) {
        throw new Error(`Conflicting listed values in album.yaml for album "${album.title}"`)
      }
      album.listed = listed
    }
    return album
  }

  function childAlbum (parent, segment) {
    const key = parent.id + '/' + segment
    let child = children.get(key)
    if (!child) {
      child = new Album(segment)
      // Only intermediate slug segments can remain virtual.
      child.virtual = true
      parent.albums.push(child)
      children.set(key, child)
    }
    return child
  }

  for (const file of collection) {
    const albums = new Set(mapper.getAlbums(file).map(albumFor))
    for (const album of albums) album.files.push(file)
  }
  home.finalize(opts)
  return home
}
