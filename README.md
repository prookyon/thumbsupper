# Here be dragons

This is a custom heavily modified version of thumbsup that mainly just exists to produce my own website.

It is tested only on Windows.

I mainly only use the new PhotoSwipe theme that I added.

I have ripped out some functionality that I did not want to test/maintain (Docker support) and have no plans to publish this on NPM.

# thumbsupper

Turn any folder with photos &amp; videos into a web gallery.

- thumbnails & multiple resolutions for fast previews
- mobile friendly website with customisable themes
- only rebuilds changed files: it's fast!
- uses relative paths so you can deploy the pages anywhere
- works great with Amazon S3 for static hosting

## Quick start

Simply point `thumbsupper` to a folder with photos &amp; videos. All nested folders become separate albums.

```bash
npm install -g
thumbsupper --input ./photos --output ./gallery
```

## Customizing albums

Add an optional `album.yaml` to any folder in your photo collection. For example, put this file in `photos/IMG_2026/` to show that folder under a new album called `trips`.

```yaml
slug: trips/london
name: London in Spring
```

The home page links to `trips.html`, which links to **London in Spring** at `trips-london.html`. This follows the same URL convention as nested folders. A subfolder called `Museums` gets the URL `trips-london-Museums.html`. Media paths stay unchanged.

- Use `name` alone to change the displayed title and keep the existing URL.
- Use `slug` alone to change the URL and keep the folder name as the title. The slug replaces the folder's part of the path. Separate levels with `/` to create intermediate albums. Folders with the same prefix share those albums.
- Folders without `album.yaml` keep their usual names and URL segments.

The build stops if two album paths differ only by capitalization, such as `Subalbum.html` and `subalbum.html`. Rename one folder or change its `slug` in `album.yaml`. Changing only `name` leaves the conflicting paths unchanged.

In the input root (`photos/`), `name` alone renames the home page. If you also set a `slug` there, the input folder becomes an album under the home page, which keeps its configured index filename.

### Unlisted albums

Albums are listed by default. To leave an album out of navigation and share it by direct URL, add the following line to its `album.yaml`.

```yaml
listed: false
```

The gallery still generates the album and its subalbums, including links between them and breadcrumbs back to their parents. Listed pages omit the unlisted branch from navigation, previews and counts. The sitemap omits it too. **Anyone with the URL can still open the album and its media.**

Subfolders inherit `listed` even if they have their own `album.yaml` with just a name or slug. The build stops if any descendant of an unlisted album sets `listed: true`, or if two folders explicitly set conflicting values for the same album.

With `slug: trips/london`, the generated `trips` page stays out of listings if all its children are unlisted. It remains available through breadcrumbs. At the input root, `listed: false` applies to the home page and the whole gallery unless you set a `slug`, in which case it applies to the album under the home page.

## Requirements

Thumbsupper requires the following dependencies:

- [Node.js](http://nodejs.org/)
- [exiftool](http://www.sno.phy.queensu.ca/~phil/exiftool/)
- [GraphicsMagick](http://www.graphicsmagick.org/)

And optionally:

- [FFmpeg](http://www.ffmpeg.org/) to process videos
- [Gifsicle](http://www.lcdf.org/gifsicle/) to process animated GIFs
- [dcraw](https://www.cybercom.net/~dcoffin/dcraw/) to process RAW photos
- [ImageMagick](https://imagemagick.org/) for HEIC support (needs to be compiled with `--with-heic`)

## Command line arguments

This reflects the CLI for the latest code on `master`.

<!--STARTCLI-->

```

Usages:
  thumbsupper [required] [options]
  thumbsupper --config config.json


Required:
  --input   Path to the folder with all photos/videos  [string] [required]
  --output  Output path for the static website  [string] [required]

Input options:
  --scan-mode           How files are indexed  [choices: "full", "partial", "incremental"] [default: "full"]
  --include-photos      Include photos in the gallery  [boolean] [default: true]
  --include-videos      Include videos in the gallery  [boolean] [default: true]
  --include-raw-photos  Include raw photos in the gallery  [boolean] [default: false]
  --include             Glob pattern of files to include  [array]
  --exclude             Glob pattern of files to exclude  [array]

Output options:
  --thumb-size          Pixel size of the square thumbnails  [number] [default: 120]
  --small-size          Pixel height of the small photos  [number] [default: 300]
  --large-size          Pixel height of the fullscreen photos  [number] [default: 1000]
  --small-longest       Maximum length in pixels of the longest edge of small photos (overrides --small-size)  [number]
  --large-longest       Maximum length in pixels of the longest edge of fullscreen photos (overrides --large-size)  [number]
  --photo-quality       Quality of the resized/converted photos  [number] [default: 90]
  --thumb-quality       Quality of photo and video thumbnails (defaults to --photo-quality)  [number]
  --video-quality       Quality of the converted video (percent)  [number] [default: 75]
  --video-bitrate       Bitrate of the converted videos (e.g. 120k)  [string] [default: null]
  --video-format        Video output format  [choices: "mp4", "webm"] [default: "mp4"]
  --video-hwaccel       Use hardware acceleration (requires bitrate)  [choices: "none", "vaapi"] [default: "none"]
  --video-stills        Where the video still frame is taken  [choices: "seek", "middle"] [default: "seek"]
  --video-stills-seek   Number of seconds where the still frame is taken  [number] [default: 1]
  --photo-preview       How lightbox photos are generated  [choices: "resize", "copy", "symlink", "link"] [default: "resize"]
  --video-preview       How lightbox videos are generated  [choices: "resize", "copy", "symlink", "link"] [default: "resize"]
  --photo-download      How downloadable photos are generated  [choices: "resize", "copy", "symlink", "link"] [default: "resize"]
  --video-download      How downloadable videos are generated  [choices: "resize", "copy", "symlink", "link"] [default: "resize"]
  --link-prefix         Path or URL prefix for "linked" photos and videos  [string]
  --cleanup             Remove any output file that's no longer needed  [boolean] [default: false]
  --concurrency         Number of parallel parsing/processing operations  [number] [default: 2]
  --output-structure    File and folder structure for output media  [choices: "folders", "suffix"] [default: "folders"]
  --gm-args             Custom image processing arguments for GraphicsMagick  [array]
  --watermark           Path to a transparent PNG to be overlaid on all images  [string]
  --watermark-position  Position of the watermark  [choices: "Repeat", "Center", "NorthWest", "North", "NorthEast", "West", "East", "SouthWest", "South", "SouthEast"]

Album options:
  --albums-from            How files are grouped into albums  [array] [default: ["%path"]]
  --sort-albums-by         How to sort albums  [choices: "title", "start-date", "end-date"] [default: "start-date"]
  --sort-albums-direction  Album sorting direction  [choices: "asc", "desc"] [default: "asc"]
  --sort-media-by          How to sort photos and videos  [choices: "filename", "date"] [default: "date"]
  --sort-media-direction   Media sorting direction  [choices: "asc", "desc"] [default: "asc"]
  --home-album-name        Name of the top-level album  [string] [default: "Home"]
  --album-page-size        Max number of files displayed on a page  [number] [default: null]
  --album-zip-files        Create a ZIP file per album  [boolean] [default: false]
  --include-keywords       Keywords to include in %keywords  [array]
  --exclude-keywords       Keywords to exclude from %keywords  [array]
  --include-people         Names to include in %people  [array]
  --exclude-people         Names to exclude from %people  [array]
  --album-previews         How previews are selected  [choices: "first", "spread", "random"] [default: "first"]

Website options:
  --index                 Filename of the home page  [string] [default: "index.html"]
  --albums-output-folder  Output subfolder for HTML albums (default: website root)  [string] [default: "."]
  --theme                 Name of a built-in gallery theme  [choices: "classic", "cards", "mosaic", "flow", "photoswipe"] [default: "classic"]
  --theme-path            Path to a custom theme  [string]
  --theme-style           Path to a custom LESS/CSS file for additional styles  [string]
  --theme-settings        Path to a JSON file with theme settings  [string]
  --title                 Website title  [string] [default: "Photo album"]
  --footer                Text or HTML footer  [string] [default: null]
  --google-analytics      Code for Google Analytics tracking  [string]
  --cloudflare-analytics  Site token for Cloudflare Web Analytics  [string]
  --embed-exif            Embed the exif metadata for each image into the gallery page  [boolean] [default: false]
  --locale                Locale for regional settings like dates  [string] [default: "en"]
  --seo-location          Location where the site will be hosted. If provided, sitemap.xml and robots.txt will be created.  [string] [default: null]

Misc options:
  --config         JSON config file (one key per argument)  [string]
  --database-file  Path to the database file  [string]
  --log-file       Path to the log file  [string]
  --log            Print a detailed text log  [choices: "default", "info", "debug", "trace"] [default: "default"]
  --dry-run        Update the index, but don't create the media files / website  [boolean] [default: false]

Deprecated:
  --original-photos       Copy and allow download of full-size photos (use --photo-download=copy)  [boolean]
  --original-videos       Copy and allow download of full-size videos (use --video-download=copy)  [boolean]
  --albums-date-format    How albums are named in <date> mode [moment.js pattern]
  --css                   Path to a custom provided CSS/LESS file for styling  [string]
  --download-photos       Target of the photo download links  [choices: "large", "copy", "symlink", "link"]
  --download-videos       Target of the video download links  [choices: "large", "copy", "symlink", "link"]
  --download-link-prefix  Path or URL prefix for linked downloads  [string]
  --usage-stats           Enable anonymous usage statistics  [boolean]

Options:
  --version  Show version number  [boolean]
  --help     Show help  [boolean]


 The optional JSON config should contain a single object with one key
 per argument, not including the leading "--". For example:
 { "sort-albums-by": "start-date" }
```

<!--ENDCLI-->

For [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/get-started/), pass the site token from the JavaScript snippet with `--cloudflare-analytics YOUR_SITE_TOKEN`. Omit this option if Cloudflare already adds the snippet automatically.

If you are facing any issues or getting crashes, please try the following options to help troubleshoot:

```bash
thumbsupper [options] --log debug
# [16:04:56] media/thumbs/photo-1446822622709-e1c7ad6e82d52.jpg [started]
# [16:04:57] media/thumbs/photo-1446822622709-e1c7ad6e82d52.jpg [completed]

thumbsupper [options] --log trace
# [16:04:56] media/thumbs/photo-1446822622709-e1c7ad6e82d52.jpg [started]
# gm "identify" "-ping" "-format" "%[EXIF:Orientation]" [...]
# gm "convert" "-quality" "90" "-resize" "x400>" "+profile" [...]
# [16:04:57] media/thumbs/photo-1446822622709-e1c7ad6e82d52.jpg [completed]
```

## Disclaimer

While a lot of effort is put into testing Thumbsupper (over 400 automated tests), the software is provided as-is under the MIT license. The authors cannot be held responsible for any unintended behaviours.

We recommend running Thumbsupper with the least appropriate privilege, such as giving read-only access to the source images.
