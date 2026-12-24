import { appleMobile } from '../ios'
import {
  macArm,
  macIntel,
  linux,
  repo,
  version,
  windowsInstaller,
  androidApk,
  releaseNotes,
} from '../downloads'
import { useEffect, useRef, useState, type TouchEvent } from 'react'
import { Check, ArrowRight, Wordmark, Download, Plus, X, CalendarDays, Sun, Target } from '../icons'
import { Art, Play } from './GlassArt'
import { DashboardDemo, BoardDemo, PairControl, PairPreview } from './Showcase'
import './landing.css'
import './showcase.css'
import { Thread, Signal, drawThread } from './Threads'
import './motion.css'

const day = new URL('./day.webp', import.meta.url).href
const week = new URL('./week.webp', import.meta.url).href
const year = new URL('./year.webp', import.meta.url).href
const mobile = new URL('./mobile-view.webp', import.meta.url).href
const screens = [
  mobile,
  new URL('./mweek-view.webp', import.meta.url).href,
  new URL('./myear-view.webp', import.meta.url).href,
]
const desktopPair = [
  new URL('./desk-view.webp', import.meta.url).href,
  new URL('./done-view.webp', import.meta.url).href,
]
const synced = new URL('./mdone-view.webp', import.meta.url).href
function useSwipe(move: (direction: number) => void) {
  const origin = useRef<[number, number] | null>(null)
  return {
    onTouchStart(e: TouchEvent) {
      const point = e.touches[0]
      origin.current = e.touches.length === 1 ? [point.clientX, point.clientY] : null
    },
    onTouchCancel() {
      origin.current = null
    },
    onTouchEnd(e: TouchEvent) {
      const start = origin.current
      origin.current = null
      if (!start || e.touches.length) return
      const x = e.changedTouches[0].clientX - start[0],
        y = e.changedTouches[0].clientY - start[1]
      if (Math.abs(x) > 48 && Math.abs(x) > 1.6 * Math.abs(y)) move(x < 0 ? 1 : -1)
    },
  }
}
function Film() {
  const dialog = useRef<HTMLDialogElement>(null)
  const player = useRef<HTMLVideoElement>(null)
  function watch() {
    const video = player.current!
    video.src = matchMedia('(orientation:portrait)').matches
      ? './films/Vertical.mp4'
      : './films/Matte.mp4'
    dialog.current?.showModal()
    void video.play().catch(() => {})
  }
  return (
    <>
      <button type="button" className="watch film-open" onClick={watch}>
        <span>
          <Play />
        </span>{' '}
        Watch the film <small>0:30</small>
      </button>
      <dialog
        className="film-player"
        ref={dialog}
        aria-label="Luup film"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close()
        }}
        onClose={() => {
          const video = player.current!
          video.pause()
          video.removeAttribute('src')
          video.load()
        }}
      >
        <button aria-label="Close film" onClick={() => dialog.current?.close()}>
          <X />
        </button>
        <video
          ref={player}
          controls
          playsInline
          preload="none"
          aria-label="Two devices, one plan. Luup sorts tasks and syncs a completed priority from a phone to a computer. Instrumental soundtrack."
        />
      </dialog>
    </>
  )
}
const slides = [
  {
    lead: 'Find your',
    end: 'rhythm',
    text: 'Build your dashboard, map ideas on a board and pair your devices with a QR code.',
  },
  {
    lead: 'Make it',
    end: 'a habit',
    text: 'Choose the days you want to practice. Check off each routine and watch your week take shape.',
  },
  {
    lead: 'See the',
    end: 'big picture',
    text: 'Turn a yearly goal into something you can do today. Schedule the first step right from your year view.',
  },
]
const views = [
  {
    label: 'Today',
    Icon: Sun,
    image: day,
    caption: 'Pick three priorities, plan your time, and check off habits as you go.',
  },
  {
    label: 'Week',
    Icon: CalendarDays,
    image: week,
    caption: 'See the next seven days together. Open a day to give a task a time.',
  },
  {
    label: 'Year',
    Icon: Target,
    image: year,
    caption: 'Rate eight areas of your life, set a direction, and turn a goal into a task.',
  },
]
const faq = [
  [
    'Can I change my dashboard?',
    'In Today, choose Edit dashboard to move, resize, swap or hide any of the twelve widgets. Create your own text cards, checklists and counters. Phones stack cards in one column.',
  ],
  [
    'Where do I find the Idea Board?',
    'Open Notes and choose Idea board. Add a sticky note, type, draw or copy an existing note onto the canvas. Select an item, choose Connect and pick a second item to link them.',
  ],
  [
    'Can I use Luup without an account?',
    'Yes. Open the web planner or install an app and start planning on that device. Your personal planner and the example planner stay separate.',
  ],
  [
    'Where is my planner stored?',
    'Entries stay in the local app or browser profile. If you pair devices, a copy also lives in your Cloudflare D1 database. Export a backup from Me before clearing your browser or uninstalling.',
  ],
  [
    'How do I sync my devices?',
    'Sync is optional and uses a private Cloudflare Worker. Connect your computer with the saved setup or private code. In Me → Device sync, show a QR code and scan it or enter the one-time code on the other device. Use a fresh QR code for each device. On iPhone, use Scan QR with camera from the Home Screen app. Only scan a code from your own screen.',
  ],
  [
    'Does Luup work offline?',
    'Luup works offline after setup. Paired devices sync your changes the next time you open Luup online. Conflicting edits are flagged for review.',
  ],
  [
    'How do I add the Android widget?',
    'Open your personal planner once. Long-press the Android home screen, choose Widgets, then add Luup · To-do list. Tap a task to complete it. Open Luup to sync those changes.',
  ],
  [
    'Can I use Luup on Mac or iPhone?',
    'On Mac, choose the download for your processor. On iPhone, open the planner in Safari and choose Share → Add to Home Screen. Pair after opening the installed app.',
  ],
]
const sections = [
  ['Views', 'views'],
  ['Dashboard', 'features'],
  ['Idea board', 'board'],
  ['Sync', 'sync'],
  ['FAQ', 'faq'],
]
function Logo() {
  return (
    <a className="home-mark" href="#top" aria-label="Luup home">
      <Wordmark />
    </a>
  )
}
function Open() {
  return (
    <a className="open-app" href="?app">
      Open planner <ArrowRight size={17} />
    </a>
  )
}
function Banner({ paused, toggle }: { paused: boolean; toggle: () => void }) {
  const [menu, setMenu] = useState(false)
  const [active, mark] = useState('top')
  useEffect(() => {
    const parts = sections.map(([, id]) => document.getElementById(id)!)
    let track: IntersectionObserver
    function resize() {
      track?.disconnect()
      track = new IntersectionObserver(
        () => {
          const active = parts
            .filter((el) => el.getBoundingClientRect().top <= innerHeight * 0.46 + 1)
            .at(-1)
          mark(active?.id ?? 'top')
        },
        {
          rootMargin:
            '-' +
            Math.floor(innerHeight * 0.45) +
            'px 0px -' +
            Math.floor(innerHeight * 0.54) +
            'px 0px',
        },
      )
      for (const part of parts) track.observe(part)
    }
    resize()
    addEventListener('resize', resize)
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(false)
    }
    addEventListener('keydown', escape)
    return () => {
      track.disconnect()
      removeEventListener('resize', resize)
      removeEventListener('keydown', escape)
    }
  }, [])
  return (
    <header
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setMenu(false)
      }}
      className={'mast' + (menu ? ' menu-open' : '')}
    >
      <div className="wrap">
        <Logo />
        <nav aria-label="Page sections" id="site-sections">
          {sections.map(([label, id]) => (
            <a
              key={id}
              href={'#' + id}
              aria-current={active === id ? 'location' : undefined}
              onClick={() => setMenu(false)}
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="mast-actions">
          <button
            className="motion-toggle"
            onClick={toggle}
            aria-label={paused ? 'Enable motion' : 'Pause motion'}
            title={paused ? 'Enable motion' : 'Pause motion'}
          >
            <Play pause={!paused} />
          </button>
          <Open />
        </div>
        <button
          aria-controls="site-sections"
          aria-label={menu ? 'Close menu' : 'Open menu'}
          aria-expanded={menu}
          className="menu-toggle"
          onClick={() => setMenu(!menu)}
        >
          {menu ? (
            <X />
          ) : (
            <svg viewBox="0 0 24 24" height="22">
              <path d="M3 8h18M3 16h18" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          )}
        </button>
      </div>
    </header>
  )
}
function Tour({ paused }: { paused: boolean }) {
  const [selected, select] = useState(0)
  const [visible, show] = useState(false)
  const tour = useRef<HTMLElement>(null)
  const [near, load] = useState(false)
  const [expanded, enlarge] = useState(false)
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => show(entry.isIntersecting))
    observer.observe(tour.current!)
    const preload = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          load(true)
          preload.disconnect()
        }
      },
      { rootMargin: '180px' },
    )
    preload.observe(tour.current!.querySelector('.preview')!)
    const hide = () => {
      if (document.hidden) play(false)
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      observer.disconnect()
      preload.disconnect()
      document.removeEventListener('visibilitychange', hide)
    }
  }, [])
  const [playing, play] = useState(false)
  const lightbox = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (paused) {
      play(false)
      return
    }
    if (!playing || !visible) return
    const handle = setTimeout(() => {
      if (selected === 2) play(false)
      else select(selected + 1)
    }, 4800)
    return () => clearTimeout(handle)
  }, [playing, selected, paused, visible])
  const pane = views[selected]
  const swipe = useSwipe((direction) => {
    play(false)
    select((n) => (n + direction + views.length) % views.length)
  })
  return (
    <section ref={tour} id="views" className="feature wrap">
      <Thread />
      <div className="center-intro reveal">
        <div className="kicker">Inside Luup</div>
        <h2>
          One plan. <em>Three views.</em>
        </h2>
      </div>
      <div id="tour" className="switcher" role="group" aria-label="Preview planner views">
        {views.map(({ label, Icon }, i) => (
          <button
            key={label}
            aria-pressed={i === selected}
            onClick={() => {
              select(i)
              play(false)
            }}
          >
            <Icon size={17} />
            {label}
          </button>
        ))}
        {!paused && (
          <button
            className="auto"
            aria-label={playing ? 'Pause tour' : 'Play tour'}
            onClick={() => {
              if (!playing && selected === 2) select(0)
              play(!playing)
            }}
          >
            <Play pause={playing} />
          </button>
        )}
      </div>
      <p className="caption" aria-live="polite">
        {pane.caption}
      </p>
      <div className="preview" {...swipe}>
        <button
          type="button"
          className="case"
          aria-label={'Enlarge ' + pane.label + ' preview'}
          onClick={() => {
            play(false)
            enlarge(true)
            lightbox.current?.showModal()
          }}
        >
          {near ? (
            <picture key={pane.label}>
              <source media="(max-width: 600px)" srcSet={screens[selected]} width="390" height="844" />
              <img
                src={pane.image}
                width="1360"
                height="980"
                alt={'Luup ' + pane.label + ' view with example tasks, goals and routines'}
                loading="lazy"
              />
            </picture>
          ) : (
            <span className="view-placeholder" />
          )}
          <span className="sheen" />
          <span className="zoom" aria-hidden="true">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
            >
              <path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6" />
            </svg>
          </span>
        </button>
      </div>
      <dialog
        className="lightbox"
        onClose={() => enlarge(false)}
        ref={lightbox}
        aria-label={pane.label + ' preview'}
        onClick={(e) => {
          if (e.target === e.currentTarget) lightbox.current?.close()
        }}
      >
        <button aria-label="Close preview" onClick={() => lightbox.current?.close()}>
          <X />
        </button>
        {expanded && (
          <picture>
            <source media="(max-width: 600px)" srcSet={screens[selected]} />
            <img src={pane.image} alt={'Luup ' + pane.label + ' view'} loading="lazy" />
          </picture>
        )}
      </dialog>
      <a className="text-link" href="?app">
        Try the planner <ArrowRight />
      </a>
    </section>
  )
}
function Sync({ paused }: { paused: boolean }) {
  const [phase, change] = useState<'ready' | 'scan' | 'linked'>('ready')
  useEffect(() => {
    if (phase !== 'scan') return
    if (paused) {
      change('linked')
      return
    }
    const timer = window.setTimeout(() => change('linked'), 1450)
    return () => clearTimeout(timer)
  }, [phase, paused])
  function simulate() {
    setDone(false)
    change(phase === 'linked' ? 'ready' : paused ? 'linked' : 'scan')
  }
  const [done, setDone] = useState(false)
  return (
    <section className="sync-story wrap" id="sync">
      <Thread reverse />
      <div className="devices" data-done={done} data-phase={phase}>
        <Signal done={done} />
        <div className="mini-screen">
          <img src={desktopPair[Number(done)]} loading="lazy" width="1440" height="900" alt="" />
          {phase !== 'linked' ? (
            <PairPreview />
          ) : (
            done && (
              <div className="task-receipt" aria-hidden="true">
                <Check />
                Send the pitch
              </div>
            )
          )}
        </div>
        <div className="phone">
          <img src={done ? synced : mobile} loading="lazy" width="390" height="844" alt="" />
          {phase !== 'linked' ? (
            <PairPreview phone />
          ) : (
            done && (
              <div className="task-delivered" aria-hidden="true">
                <Check />
              </div>
            )
          )}
        </div>
        <button
          type="button"
          className="sync-task"
          aria-pressed={done}
          disabled={phase === 'scan'}
          onClick={() => {
            change('linked')
            setDone(!done)
          }}
        >
          <span aria-hidden="true">{done ? '✓' : ''}</span>Send the pitch
          <small>{done ? 'Synced' : 'Try it'}</small>
        </button>
      </div>
      <div className="reveal sync-copy">
        <div className="kicker">QR pairing</div>
        <h2>
          On your desk.
          <br />
          <em>In your pocket.</em>
        </h2>
        <p>
          Scan the code from Me → Device sync with Luup on your phone. In the demo, tap “Send the pitch”
          to see both screens update.
        </p>
        <PairControl phase={phase} onScan={simulate} done={done} />
        <p className="fine">Optional sync uses your own Cloudflare Worker.</p>
        <Film />
        <a className="text-link" href={repo + '/blob/main/docs/platforms.md'}>
          Read the setup guide <ArrowRight />
        </a>
      </div>
    </section>
  )
}
function GetLuup() {
  const ua = navigator.userAgent
  const device = /Android/i.test(ua)
    ? 'android'
    : appleMobile
      ? 'ios'
      : /Windows/.test(ua)
        ? 'windows'
        : /Linux.*x86_64/.test(ua)
          ? 'linux'
          : 'other'
  return (
    <section data-device={device} id="download" className="get">
      <div className="wrap">
        <div className="reveal">
          <div className="kicker">Download Luup</div>
          <h2>
            Make it <em>yours.</em>
          </h2>
          <p className="platform-copy">
            Choose your device. Your planner is free to use without an account.
          </p>
          <div className="files">
            <a className="cta glass-cta" href={windowsInstaller}>
              <svg width="19" height="19" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path d="M2 4l7-1v6H2zm8-1.2 8-1.2V9h-8zM2 10h7v7l-7-1zm8 0h8v8.4l-8-1.2z" />
              </svg>
              Windows installer
            </a>
            <a className="cta glass-cta" href={androidApk}>
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                stroke="currentColor"
                strokeWidth="1.6"
                fill="none"
                aria-hidden="true"
              >
                <rect x="5" y="1.5" width="10" height="17" rx="2.5" />
                <path d="M8 15h4" />
              </svg>
              Android APK
            </a>
            <a className="cta glass-cta" href={macArm}>
              Mac · Apple silicon
            </a>
            <a className="cta glass-cta" href={macIntel}>
              Mac · Intel
            </a>
            <a className="cta glass-cta" href={linux}>
              Linux · x64 DEB
            </a>
            <a className="cta glass-cta" href="?ios">
              iPhone · Install Luup
            </a>
          </div>
          <a className="text-link" href="?app">
            Open in your browser <ArrowRight />
          </a>
          <p className="fine">
            v{version} · Windows x64 unsigned · Mac unnotarized · Debian/Ubuntu x64 · Android APK
            <br />
            On iPhone, open in Safari and choose Share → Add to Home Screen.
            <br />
            <a href={releaseNotes}>Release notes & checksums</a>
          </p>
        </div>
      </div>
    </section>
  )
}
export default function Landing() {
  const [index, choose] = useState(0)
  const [paused, pause] = useState(
    () =>
      matchMedia('(prefers-reduced-motion: reduce)').matches ||
      (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true,
  )
  const current = slides[index]
  const swipe = useSwipe((direction) => choose((n) => (n + direction + slides.length) % slides.length))
  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => pause(preference.matches)
    preference.addEventListener('change', change)
    return () => preference.removeEventListener('change', change)
  }, [])
  const page = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = page.current!
    const clips = new Map<Element, () => void>()
    const preview = root.querySelector<HTMLElement>('.preview')!
    const lead = root.querySelector<HTMLElement>('.lead')!
    let frame = 0,
      lastSlow = -Infinity,
      requested = 0,
      light = false
    // Count delayed paint requests, not the time between wheel or swipe events.
    // Drop parallax for this visit on a struggling device. Explicit motion toggles reset it.
    function scroll() {
      if (!frame) {
        requested = performance.now()
        frame = requestAnimationFrame(paint)
      }
    }
    function paint() {
      frame = 0
      const now = performance.now()
      if (!paused && !light && now - requested > 45) {
        if (now - lastSlow < 1100) {
          light = true
          root.classList.add('light-scroll')
          clips.forEach((stop) => stop())
          clips.clear()
          preview.style.removeProperty('--slope')
          lead.style.removeProperty('--drift')
        }
        lastSlow = now
      }
      if (light || paused) {
        root.classList.toggle('scrolled', scrollY > 46)
        return
      }
      const box =
        !paused && preview.classList.contains('in-view') ? preview.getBoundingClientRect() : null
      const amount = Math.min(1, Math.max(0, scrollY / innerHeight))
      if (!paused && lead.style.getPropertyValue('--drift') !== String(amount))
        lead.style.setProperty('--drift', String(amount))
      root.classList.toggle('scrolled', scrollY > 46)
      if (box) {
        const slope = Math.min(
          1,
          Math.max(-1, (box.top + box.height * 0.4 - innerHeight * 0.5) / innerHeight),
        )
        preview.style.setProperty('--slope', String(slope))
      }
    }
    const observer = new IntersectionObserver((entries) =>
      entries.forEach((e) => {
        if (e.target.classList.contains('story-thread')) {
          clips.get(e.target)?.()
          clips.delete(e.target)
          if (
            !paused &&
            !light &&
            e.isIntersecting &&
            !e.target.classList.contains('seen') &&
            typeof Element.prototype.animate === 'function'
          )
            clips.set(e.target, drawThread(e.target))
        }
        if (e.target === preview && e.isIntersecting) scroll()
        e.target.classList.toggle('in-view', e.isIntersecting)
        if (e.isIntersecting) e.target.classList.add('seen')
      }),
    )
    root
      .querySelectorAll('.reveal,.get,.devices,.intro,.preview,.story-thread')
      .forEach((el) => observer.observe(el))
    scroll()
    addEventListener('scroll', scroll, { passive: true })
    addEventListener('resize', scroll)
    return () => {
      root.classList.remove('light-scroll')
      clips.forEach((stop) => stop())
      cancelAnimationFrame(frame)
      lead.style.removeProperty('--drift')
      preview.style.removeProperty('--slope')
      observer.disconnect()
      removeEventListener('scroll', scroll)
      removeEventListener('resize', scroll)
    }
  }, [paused])
  useEffect(() => {
    const hash = location.hash.slice(1)
    if (hash) document.getElementById(hash)?.scrollIntoView({ behavior: 'instant' })
  }, [])
  return (
    <div className="landing" ref={page} data-paused={paused}>
      <Banner paused={paused} toggle={() => pause(!paused)} />
      <main>
        <section id="top" className="intro">
          <div className="wrap lead" {...swipe}>
            <Art index={index} paused={paused}>
              <button
                className="sculpture-target"
                aria-label="Next scene"
                title="Change sculpture"
                onClick={() => choose((index + 1) % 3)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
                    choose((index + (e.key === 'ArrowLeft' ? 2 : 1)) % 3)
                }}
              />
            </Art>
            <div className="orbit-task" key={'task' + index} aria-hidden="true">
              <svg viewBox="0 0 24 24" width="23" height="23">
                <circle cx="12" cy="12" r="11" fill="var(--accent)" />
                <path
                  d="m7.5 12 3 3 6-6"
                  stroke="#1b0f0a"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.2"
                />
              </svg>
              {['Send the pitch', 'Take a walk', 'Plan the launch'][index]}
              <small>{['1:30 pm', '30 min', 'Step 1'][index]}</small>
            </div>
            <div className="pitch" aria-live="polite">
              <div className="kicker rhythm">
                <span aria-hidden="true">
                  {[7, 15, 23, 12, 18, 9, 5].map((h, i) => (
                    <i key={i} style={{ height: h, animationDelay: -i * 0.18 + 's' }} />
                  ))}
                </span>
                Personal planner
              </div>
              <div key={index} className="copy">
                <h1>
                  {current.lead}
                  <br />
                  <em>
                    {current.end}
                    <b>.</b>
                  </em>
                </h1>
                <p>{current.text}</p>
              </div>
              <div className="hero-actions">
                <a className="cta" href={appleMobile ? '?ios' : '#download'}>
                  <Download size={19} />
                  {appleMobile ? 'Install Luup' : 'Download Luup'}
                </a>
                <a className="watch" href="#views">
                  <span>
                    <Play />
                  </span>
                  See it in action
                </a>
              </div>
            </div>
          </div>
          <div className="wrap baseline">
            <a className="explore" href="#views">
              <ArrowRight size={17} />
              Scroll to explore
            </a>
          </div>
        </section>
        <Tour paused={paused} />
        <DashboardDemo />
        <BoardDemo />
        <Sync paused={paused} />
        <section className="faq wrap" id="faq">
          <Thread />
          <div className="reveal">
            <div className="kicker">FAQ</div>
            <h2>
              Good to <em>know.</em>
            </h2>
          </div>
          <div className="answers">
            {faq.map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <Plus />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
        <GetLuup />
      </main>
      <footer className="wrap">
        <Logo />
        <a href={repo}>GitHub</a>
        <a href={repo + '/blob/main/docs/security.md'}>Security</a>
        <a href="#top">Back to top ↑</a>
      </footer>
    </div>
  )
}
