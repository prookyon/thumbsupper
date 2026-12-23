const fs = require('node:fs')
const path = require('node:path')
const YAML = require('yaml')

module.exports = function readAlbumConfig (dir) {
  const filename = path.join(dir, 'album.yaml')
  let contents
  try {
    contents = fs.readFileSync(filename, 'utf8')
  } catch (err) {
    if (err.code === 'ENOENT' || err.code === 'ENOTDIR') return {}
    throw err
  }

  try {
    // Keep names and slugs as text, including unquoted years and leading zeroes.
    const config = YAML.parse(contents, { schema: 'failsafe' }) ?? {}
    if (typeof config !== 'object' || Array.isArray(config)) {
      throw new Error('Expected a YAML mapping')
    }
    const { name, slug, listed } = config
    if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
      throw new Error('Expected a non-empty name')
    }
    if (slug !== undefined && (typeof slug !== 'string' || !slug.split('/').every(validSegment))) {
      throw new Error('Expected a relative slug with non-empty segments separated by /')
    }
    if (listed !== undefined && listed !== 'true' && listed !== 'false') {
      throw new Error('Expected listed to be true or false')
    }
    return { name, slug, listed: listed === undefined ? undefined : listed === 'true' }
  } catch (err) {
    throw new Error(filename + ': ' + err.message, { cause: err })
  }
}

function validSegment (segment) {
  return !['', '.', '..'].includes(segment.trim()) && !segment.includes('\\')
}
