import PhotoSwipe from 'photoswipe'
import PhotoSwipeLightbox from 'photoswipe/lightbox'
import 'photoswipe/style.css'

const lightbox = new PhotoSwipeLightbox({
  gallery: '#media',
  children: 'a',
  pswpModule: PhotoSwipe,
  loop: false,
  paddingFn: (viewport, data) => data.type === 'video' ? { top: 60, bottom: 80 } : {},
  showHideAnimationType: 'fade',
  bgOpacity: 1
})

// PhotoSwipe needs a nonzero size before it starts loading the preview.
lightbox.addFilter('domItemData', data => {
  if (!(data.width && data.height)) {
    data.width = window.innerWidth
    data.height = window.innerHeight
  }
  return data
})

// Resizing and auto-orientation can change the original metadata dimensions.
lightbox.on('contentLoadImage', ({ content }) => {
  const image = content.element
  image.addEventListener('load', () => {
    content.width = image.naturalWidth
    content.height = image.naturalHeight
    if (content.slide) {
      content.slide.width = content.width
      content.slide.height = content.height
      content.slide.resize()
    }
  }, { once: true })
})

lightbox.on('contentLoad', event => {
  const { content } = event
  if (content.type !== 'video') return
  event.preventDefault()
  const video = document.createElement('video')
  video.controls = true
  video.playsInline = true
  video.preload = 'none'
  video.poster = content.data.element.dataset.poster
  video.src = content.data.src
  content.element = video
})

// Keep swiping available above the native video controls on touch screens.
lightbox.on('pointerDown', event => {
  const { target, pointerType, clientY } = event.originalEvent
  if (target.tagName !== 'VIDEO') return
  if (pointerType !== 'touch' || clientY > target.getBoundingClientRect().bottom - 60) {
    event.preventDefault()
  }
})

function pauseVideo ({ content }) {
  if (content.type === 'video') content.element.pause()
}
lightbox.on('contentDeactivate', pauseVideo)
lightbox.on('close', () => pauseVideo(lightbox.pswp.currSlide))

lightbox.on('uiRegister', () => {
  const pswp = lightbox.pswp
  pswp.ui.registerElement({
    name: 'download',
    order: 8,
    isButton: true,
    tagName: 'a',
    title: 'Download',
    html: {
      isCustomSVG: true,
      inner: '<path d="M15 5h2v13l5-5 1.5 1.5L16 22l-7.5-7.5L10 13l5 5zM6 24h20v2H6z"/>'
    },
    onInit (link) {
      link.download = ''
      pswp.on('change', () => {
        link.href = pswp.currSlide.data.element.dataset.downloadUrl
      })
    }
  })

  pswp.ui.registerElement({
    name: 'caption',
    appendTo: 'root',
    onInit (caption) {
      const title = document.createElement('div')
      const details = document.createElement('small')
      caption.append(title, details)
      pswp.on('change', () => {
        const { element, alt } = pswp.currSlide.data
        const data = element.dataset
        title.textContent = data.caption || alt
        details.textContent = [
          data.camera, data.lens,
          data.aperture && 'ƒ/' + data.aperture,
          data.exposure && data.exposure + ' s',
          data.iso && 'ISO ' + data.iso
        ].filter(Boolean).join(' · ')
      })
    }
  })
})

lightbox.init()
