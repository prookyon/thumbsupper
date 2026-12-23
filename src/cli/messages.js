const chalk = require('chalk')
const boxen = require('boxen')

const ISSUES_URL = chalk.green('https://github.com/prookyon/thumbsupper/issues')

function box (str) {
  const lines = str.split('\n').map(s => `  ${s}  `).join('\n')
  return boxen(lines)
}

exports.USAGE = () => `
Usages:
  thumbsupper [required] [options]
  thumbsupper --config config.json
`

exports.CONFIG_USAGE = () => `
The optional JSON config should contain a single object with one key
per argument, not including the leading "--". For example:
{ "sort-albums-by": "start-date" }
`

exports.BINARIES_REQUIRED = (list) => `
Error: the following programs are required to run thumbsupper.
Please make sure they are installed and available in the system path.\n
${list.join('\n')}
`

exports.SUCCESS = (stats) => box(`
Gallery generated successfully!
${stats.albums} albums, ${stats.photos} photos, ${stats.videos} videos
`)

exports.PROBLEMS = (count) => chalk.yellow(`
 Warning: there was an issue with ${count} file${count > 1 ? 's' : ''}.
 Please check the full log for more detail.
`)

exports.GREETING = () => box(`
Thanks for using thumbsupper!
Enjoy!
`)

exports.SORRY = (logFile) => box(`
Something went wrong!

An unexpected error occurred and the gallery didn't build successfully.
This is most likely an edge-case that hasn't been tested before.

Please check the logs at ${chalk.green(logFile)}.
To help improve thumbsupper and hopefully resolve your problem,
you can raise an issue at ${ISSUES_URL}.
`)
