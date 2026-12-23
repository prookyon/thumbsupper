const childProcess = require('node:child_process')
const path = require('node:path')
const async = require('async')
const tmp = require('tmp')
const trace = require('debug')('thumbsupper:trace')

// Convert HEIC to an sRGB JPEG before resizing with GraphicsMagick.
const SRGB_ICM_PATH = path.join(__dirname, 'sRGB.icm')
const processed = new Map()
tmp.setGracefulCleanup()

// Share the conversion across thumbnail, small and large versions.
exports.convert = function (source, callback) {
  if (!processed.has(source)) {
    // ExifTool needs to replace the JPEG, which requires a closed handle on Windows.
    const tmpfile = tmp.fileSync({ postfix: '.jpg', discardDescriptor: true })
    processed.set(source, processFile(source, tmpfile.name))
  }
  processed.get(source).then(target => callback(null, target), callback)
}

// Return a promise so multiple callers can subscribe to when it's finished
function processFile (source, target) {
  return async.series([
    done => convertToJpeg(source, target, done),
    done => copyColorProfile(source, target, done),
    done => convertToSRGB(target, done)
  ]).then(() => target)
}

function convertToJpeg (source, target, done) {
  // only process the first image, in case of burst shots
  const args = ['convert', `${source}[0]`, target]
  exec('magick', args, done)
}

function copyColorProfile (source, target, done) {
  const args = ['-overwrite_original', '-TagsFromFile', source, '-icc_profile', target]
  exec('exiftool', args, done)
}

function convertToSRGB (target, done) {
  const args = ['mogrify', '-profile', SRGB_ICM_PATH, target]
  exec('magick', args, done)
}

function exec (command, args, done) {
  trace(command + ' ' + args.map(a => `"${a}"`).join(' '))
  childProcess.execFile(command, args, done)
}
