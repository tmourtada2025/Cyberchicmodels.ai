import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { setLightboxOpen } from './lightboxState'

type FilmLightboxProps = {
  src: string
  poster: string
  label: string
  /** Called with the lightbox's <video> as soon as it mounts, still inside the click, so play() keeps sound on iOS. */
  videoRef: React.RefObject<HTMLVideoElement | null>
  onClose: () => void
}

// A 16:9 film in a lightbox: as large as the screen allows, native controls, playsinline.
// The opener mounts it with flushSync and calls play() on videoRef inside the click (iOS only allows
// sound then). Esc, the close button or a click on the backdrop closes it; the opener returns focus.
// While open, Tab stays inside, and the page can't scroll: hiding overflow removes a classic scrollbar,
// so its measured width is added back as padding and nothing behind moves.
export function FilmLightbox({ src, poster, label, videoRef, onClose }: FilmLightboxProps) {
  const dialog = useRef<HTMLDivElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const close = useRef(onClose)
  close.current = onClose

  useEffect(() => {
    setLightboxOpen(true)
    closeButton.current?.focus()
    const html = document.documentElement
    const prev = { overflow: html.style.overflow, padding: html.style.paddingRight }
    const scrollbar = window.innerWidth - html.clientWidth
    html.style.overflow = 'hidden'
    if (scrollbar > 0) html.style.paddingRight = `${scrollbar}px`
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close.current()
      } else if (e.key === 'Tab' && dialog.current) {
        const items = [...dialog.current.querySelectorAll<HTMLElement>('button, video[controls]')]
        const first = items[0]
        const last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      setLightboxOpen(false)
      html.style.overflow = prev.overflow
      html.style.paddingRight = prev.padding
    }
  }, [])

  return createPortal(
    <div
      className="film-lightbox"
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="film-lightbox-frame is-wide">
        <video ref={videoRef} src={src} poster={poster} controls playsInline preload="auto" disablePictureInPicture />
      </div>
      <button type="button" className="film-lightbox-close" ref={closeButton} onClick={onClose} aria-label="Close">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>,
    document.body,
  )
}
