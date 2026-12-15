import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useLocation } from 'react-router-dom'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import { mediaUrl } from '../../lib/media'
import { FilmLightbox } from './FilmLightbox'
import { isLightboxOpen, useLightboxOpen } from './lightboxState'

const DIR = 'films/fenna-escape/'
const TEASER = mediaUrl(`${DIR}Fenna_hero_teaser_5s_1080.mp4`)
const TEASER_POSTER = mediaUrl(`${DIR}Fenna_hero_teaser_poster.jpg`)
const FENNA_FILM = mediaUrl(`${DIR}Fenna_The_Escape_web_1080.mp4`)
const FENNA_POSTER = mediaUrl(`${DIR}Fenna_The_Escape_poster.jpg`)
const TIZITA_FILM = mediaUrl(`${DIR}Tizita_Saba_home_25s_1080.mp4`)
const TIZITA_POSTER = mediaUrl(`${DIR}Tizita_Saba_poster_face.jpg`)

type Film = { src: string; poster: string; label: string; opener: HTMLElement | null }

// The film section. Hero: Fenna's 5 s teaser, 16:9, silent, looping while in view. It has no src (and
// preload="none") until the box is in view, and pauses when it leaves; with reduced motion it stays on
// its poster. The copy sits over the dark left third of the frame. "Watch the film" opens the full film
// in a lightbox, with sound, started by the tap (never autoplayed). Below: a Tizita tile that opens
// Saba's 24 s cut in the same lightbox. Every box is reserved by aspect-ratio from first paint.
// pageReady: the content above has its final height, so a /#film link can jump here without a shift.
export function ConceptFilm({ pageReady }: { pageReady: boolean }) {
  const section = useRef<HTMLElement>(null)
  const { hash } = useLocation()
  const jumped = useRef(false)
  const reduced = usePrefersReducedMotion()
  const anyLightbox = useLightboxOpen()

  const teaserBox = useRef<HTMLDivElement>(null)
  const teaser = useRef<HTMLVideoElement>(null)
  const [inView, setInView] = useState(false)
  const [seen, setSeen] = useState(false)

  const [film, setFilm] = useState<Film | null>(null)
  const lbVideo = useRef<HTMLVideoElement>(null)

  const loaded = seen && !reduced
  const wants = loaded && inView && !anyLightbox

  useEffect(() => {
    const node = teaserBox.current
    if (!node || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.isIntersecting && entry.intersectionRatio >= 0.25
        setInView(visible)
        if (visible) setSeen(true)
      },
      { threshold: [0, 0.25] },
    )
    io.observe(node)
    return () => io.disconnect()
  }, [])

  // Some WebKit builds stop at the loop point instead of wrapping. While the teaser should be looping,
  // an unrequested pause or end restarts it (at most once a second, so a blocked play can't spin).
  const shouldLoop = useRef(false)
  const lastResume = useRef(0)
  const resume = () => {
    const el = teaser.current
    const now = Date.now()
    if (!el || !shouldLoop.current || isLightboxOpen() || document.hidden || now - lastResume.current < 1000) return
    lastResume.current = now
    if (el.ended) el.currentTime = 0
    void el.play().catch(() => {})
  }

  useEffect(() => {
    const el = teaser.current
    shouldLoop.current = wants
    if (!el || !loaded) return
    if (wants) {
      el.muted = true
      void el.play().catch(() => {})
    } else {
      el.pause()
    }
  }, [loaded, wants])

  // /#film: the browser can't jump on load (the section renders later), so jump once everything above
  // has settled. Two frames: the final layout is painted first, while the section is still off-screen,
  // so its move is not seen as a layout shift; then the page scrolls to it.
  useEffect(() => {
    if (hash !== '#film' || jumped.current || !pageReady) return
    jumped.current = true
    requestAnimationFrame(() => requestAnimationFrame(() => section.current?.scrollIntoView({ block: 'start' })))
  }, [hash, pageReady])

  // Mount the lightbox synchronously so play() runs inside the click: iOS only allows sound then.
  const open = (next: Film) => {
    flushSync(() => setFilm(next))
    teaser.current?.pause()
    const v = lbVideo.current
    if (v) {
      v.muted = false
      void v.play().catch(() => {})
    }
  }

  const close = () => {
    lbVideo.current?.pause()
    const opener = film?.opener
    setFilm(null)
    opener?.focus()
  }

  return (
    <section className="section film" id="film" ref={section} aria-labelledby="film-title">
      <div className="container">
        <div className="film-hero" ref={teaserBox}>
          <div className="film-hero-frame">
            <video
              ref={teaser}
              src={loaded ? TEASER : undefined}
              poster={TEASER_POSTER}
              preload={loaded ? 'auto' : 'none'}
              muted
              loop
              playsInline
              disablePictureInPicture
              aria-hidden="true"
              tabIndex={-1}
              onPause={resume}
              onEnded={resume}
            />
          </div>
          <div className="film-hero-copy">
            <p className="label film-eyebrow">Concept film</p>
            <h2 className="display film-hero-title" id="film-title">
              Fenna · <span className="film-nowrap">The Escape</span>
            </h2>
            <button
              type="button"
              className="btn btn-primary film-watch"
              aria-haspopup="dialog"
              onClick={(e) =>
                open({ src: FENNA_FILM, poster: FENNA_POSTER, label: 'Fenna, The Escape', opener: e.currentTarget })
              }
            >
              Watch the film · 0:49
            </button>
            <Link to="/models/fenna" className="film-meet">
              Meet Fenna →
            </Link>
          </div>
        </div>
        <p className="film-disclosure">AI-generated. No real person is depicted. Our own concept work, not a client campaign.</p>

        <div className="film-more">
          <p className="label film-more-label">More films</p>
          <div className="film-tile">
            <button
              type="button"
              className="film-tile-open"
              aria-haspopup="dialog"
              aria-label="Play Tizita, with sound"
              onClick={(e) =>
                open({ src: TIZITA_FILM, poster: TIZITA_POSTER, label: 'Tizita', opener: e.currentTarget })
              }
            >
              <img src={TIZITA_POSTER} alt="" loading="lazy" decoding="async" width={1920} height={1080} />
              <span className="film-play-icon" aria-hidden="true" />
            </button>
            <p className="film-tile-caption">
              <span>Tizita · Saba (SB01)</span>
              <Link to="/models/saba" className="film-meet">
                Meet Saba →
              </Link>
            </p>
          </div>
        </div>
      </div>
      {film && (
        <FilmLightbox src={film.src} poster={film.poster} label={film.label} videoRef={lbVideo} onClose={close} />
      )}
    </section>
  )
}
