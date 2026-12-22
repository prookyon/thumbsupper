const fs = require('node:fs')
const path = require('node:path')
const esbuild = require('esbuild')

const outdir = path.resolve(__dirname, '../src/website/themes/flow/public/justifiedgallery')
const css = require.resolve('justified-gallery/style.css')
const packageDir = path.resolve(path.dirname(css), '../..')
const { version } = require(path.join(packageDir, 'package.json'))
const banner = `/*! justified-gallery v${version} | MIT | Rebuild with npm run build:flow */`

// Use a classic script so generated galleries also work when opened via file://.
esbuild.buildSync({
  stdin: {
    contents: `
      import { JustifiedGallery } from 'justified-gallery'
      import 'justified-gallery/style.css'
      window.JustifiedGallery = JustifiedGallery
    `,
    resolveDir: __dirname
  },
  bundle: true,
  format: 'iife',
  minify: true,
  banner: { js: banner, css: banner },
  outfile: path.join(outdir, 'justified-gallery.min.js')
})
fs.copyFileSync(path.join(packageDir, 'LICENSE'), path.join(outdir, 'LICENSE'))
