const path = require('node:path')
const Album = require('../model/album')
const readAlbumConfig = require('./album-config')

exports.createAlbums = function (collection, mapper, opts, picasaReader) {
  const root = opts.input ? readAlbumConfig(opts.input) : {}
  const home = new Album({ title: root.slug ? opts.homeAlbumName : root.name || opts.homeAlbumName })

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
    const picasa = outside ? null : picasaReader.album(dir)
    const album = addAlbum(parent, config, path.basename(folder), picasa?.name)
    folders.set(folder, album)
    return album
  }

  function addAlbum (parent, { name, slug }, folderName, picasaName) {
    if (!name && !slug && !picasaName) return childAlbum(parent, folderName)
    const segments = slug ? slug.split('/') : [folderName]
    const last = segments.pop()
    for (const segment of segments) {
      parent = childAlbum(parent, segment)
    }
    // Keep folder identity independent of Picasa and YAML display names.
    const defaultName = picasaName || folderName
    const album = childAlbum(parent, last)
    album.setTitle(name || defaultName, slug ? last : defaultName)
    return album
  }

  function childAlbum (parent, segment) {
    const key = parent.id + '/' + segment
    let child = children.get(key)
    if (!child) {
      child = new Album(segment)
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
