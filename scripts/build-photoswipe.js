const fs = require('node:fs')
const path = require('node:path')
const esbuild = require('esbuild')

const theme = path.resolve(__dirname, '../src/website/themes/photoswipe')
const outdir = path.join(theme, 'public/photoswipe')
const packageDir = path.resolve(path.dirname(require.resolve('photoswipe')), '..')
const { version } = require(path.join(packageDir, 'package.json'))
const banner = `/*! PhotoSwipe v${version} | MIT | Rebuild with npm run build:photoswipe */`

// Bundle the lightbox and core together for galleries opened via file://.
esbuild.buildSync({
  entryPoints: [path.join(theme, 'gallery.js')],
  bundle: true,
  format: 'iife',
  minify: true,
  banner: { js: banner, css: banner },
  outfile: path.join(outdir, 'photoswipe.min.js')
})
fs.copyFileSync(path.join(packageDir, 'LICENSE'), path.join(outdir, 'LICENSE'))
