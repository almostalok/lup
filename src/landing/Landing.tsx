import { repo, version, windowsInstaller, androidApk, releaseNotes } from '../downloads'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Wordmark, Download, Plus, X, CalendarDays, Sun, Target } from '../icons'
import { mountGlass, type GlassInput } from './sculpture'
import './landing.css'

const day = new URL('./day.webp', import.meta.url).href
const week = new URL('./week.webp', import.meta.url).href
const year = new URL('./year.webp', import.meta.url).href
const mobile = new URL('./mobile.webp', import.meta.url).href
const slides = [
  {
    lead: 'Find your',
    end: 'rhythm',
    text: 'A daily planner for your tasks, habits, and goals. Available on Windows, Android, and the web.',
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
    'Can I use Luup without an account?',
    'Yes. Open the web planner or install an app and start planning on that device. Your personal planner and the example planner stay separate.',
  ],
  [
    'Where is my planner stored?',
    'Entries stay in the local app or browser profile. If you pair devices, a copy also lives in your Cloudflare D1 database. Export a backup from Me before clearing your browser or uninstalling.',
  ],
  [
    'How do I sync my devices?',
    'Sync is optional and uses a private Cloudflare Worker. Set it up once, connect the computer with its pairing code, then scan a one-time QR code in Luup on Android. Only scan a code from your own screen.',
  ],
  [
    'Does Luup work offline?',
    'The installed Windows and Android apps work offline. When paired, they sync your changes the next time you open Luup online. Conflicting edits are flagged for review.',
  ],
  [
    'Can I use Luup on Mac or iPhone?',
    'Use Open planner in your browser. The downloadable apps currently support Windows x64 and Android.',
  ],
]
const sections = [
  ['Overview', 'top'],
  ['Features', 'features'],
  ['Sync', 'sync'],
  ['FAQ', 'faq'],
]
function Play({ pause = false }: { pause?: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
      {pause ? (
        <path d="M4 3h3v12H4zm7 0h3v12h-3z" />
      ) : (
        <path d="M5 2.9q0-1 1-.45l10 6q.9.55 0 1.1l-10 6q-1 .55-1-.45z" />
      )}
    </svg>
  )
}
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
function Banner() {
  const [menu, setMenu] = useState(false)
  const [active, mark] = useState('top')
  useEffect(() => {
    function update() {
      let id = 'top'
      for (const [, key] of sections)
        if ((document.getElementById(key)?.getBoundingClientRect().top ?? Infinity) < innerHeight * 0.45)
          id = key
      mark(id)
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(false)
    }
    addEventListener('scroll', update, { passive: true })
    addEventListener('keydown', escape)
    update()
    return () => {
      removeEventListener('scroll', update)
      removeEventListener('keydown', escape)
    }
  }, [])
  return (
    <header className={'mast' + (menu ? ' menu-open' : '')}>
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
        <Open />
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
function Art({ index, paused }: { index: number; paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const input = useRef<GlassInput>({ index, paused })
  useEffect(() => {
    Object.assign(input.current, { index, paused })
    input.current.wake?.()
  }, [index, paused])
  useEffect(() => {
    const canvas = ref.current!
    try {
      return mountGlass(canvas, input.current)
    } catch {
      canvas.dataset.ready = 'false'
    }
  }, [])
  return (
    <div className="art-stage" aria-hidden="true">
      <div className="space">
        <svg viewBox="0 0 900 900" className="orbit">
          <g fill="none" stroke="currentColor" strokeWidth=".8">
            <ellipse
              cx="450"
              cy="458"
              rx="471"
              ry="182"
              transform="rotate(-24 450 450)"
              strokeDasharray="860 65 400 22"
            />
            <ellipse
              cx="450"
              cy="465"
              rx="401"
              ry="347"
              transform="rotate(-45 450 450)"
              opacity=".46"
              strokeDasharray="2 7"
            />
          </g>
          {Array.from({ length: 85 }, (_, i) => (
            <circle
              key={i}
              cx={450 + Math.cos(i * 17.33) * (280 + i * 1.83)}
              cy={450 + Math.sin(i * 17.33) * (280 + i * 1.83)}
              r={i % 8 ? 0.7 : 1.45}
              fill="#ffa171"
              opacity={0.16 + (i % 5) * 0.11}
            />
          ))}
        </svg>
        <div className="art-bob">
          <canvas ref={ref} width="900" height="900" />
          <div className={'glass-static render-' + index} />
        </div>
      </div>
    </div>
  )
}
function Tour({ paused, start }: { paused: boolean; start: number }) {
  const [selected, select] = useState(0)
  const [playing, play] = useState(false)
  const lightbox = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (start) {
      select(0)
      play(!paused)
    }
  }, [start])
  useEffect(() => {
    if (paused) {
      play(false)
      return
    }
    if (!playing) return
    const handle = setTimeout(() => {
      if (selected === 2) play(false)
      else select(selected + 1)
    }, 4800)
    return () => clearTimeout(handle)
  }, [playing, selected, paused])
  const pane = views[selected]
  return (
    <section id="features" className="feature wrap">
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
      <div className="preview">
        <button
          type="button"
          className="case"
          aria-label={'Enlarge ' + pane.label + ' preview'}
          onClick={() => {
            play(false)
            lightbox.current?.showModal()
          }}
        >
          <img
            key={pane.label}
            src={pane.image}
            width="1360"
            height="980"
            alt={'Luup ' + pane.label + ' view with example tasks, goals and routines'}
            loading="lazy"
          />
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
        ref={lightbox}
        aria-label={pane.label + ' preview'}
        onClick={(e) => {
          if (e.target === e.currentTarget) lightbox.current?.close()
        }}
      >
        <button aria-label="Close preview" onClick={() => lightbox.current?.close()}>
          <X />
        </button>
        <img src={pane.image} alt={'Luup ' + pane.label + ' view'} loading="lazy" />
      </dialog>
      <a className="text-link" href="?app">
        Try the planner <ArrowRight />
      </a>
    </section>
  )
}
function Sync() {
  return (
    <section className="sync-story wrap" id="sync">
      <div className="devices" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <i key={n} style={{ '--n': n } as React.CSSProperties} />
        ))}
        <div className="mini-screen">
          <img src={week} loading="lazy" width="1360" height="980" alt="" />
        </div>
        <div className="phone">
          <img src={mobile} loading="lazy" width="390" height="824" alt="" />
        </div>
      </div>
      <div className="reveal">
        <div className="kicker">Device sync</div>
        <h2>
          Pick up where
          <br />
          you <em>left off.</em>
        </h2>
        <p>
          Plan on Windows and take your day with you on Android. Pair once with a QR code, then keep
          working even when you’re offline.
        </p>
        <p className="fine">Optional sync uses your own Cloudflare Worker.</p>
        <a className="text-link" href={repo + '/blob/main/docs/devices.md'}>
          Read the setup guide <ArrowRight />
        </a>
      </div>
    </section>
  )
}
function GetLuup() {
  return (
    <section id="download" className="get">
      <div className="wrap">
        <div className="reveal">
          <div className="kicker">Download Luup</div>
          <h2>
            Make it <em>yours.</em>
          </h2>
          <div className="files">
            <a className="cta" href={windowsInstaller}>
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
          </div>
          <a className="text-link" href="?app">
            Open in your browser <ArrowRight />
          </a>
          <p className="fine">
            v{version} · Unsigned Windows x64 installer · Android APK outside Google Play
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
  const [paused, pause] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [start, begin] = useState(0)
  const current = slides[index]
  const page = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = page.current!
    function scroll() {
      const amount = Math.min(1, Math.max(0, scrollY / innerHeight))
      root.style.setProperty('--drift', paused ? '0' : String(amount))
      root.classList.toggle('scrolled', scrollY > 46)
      for (const el of root.querySelectorAll<HTMLElement>('.preview,.devices')) {
        const box = el.getBoundingClientRect()
        const slope = Math.min(
          1,
          Math.max(-1, (box.top + box.height * 0.4 - innerHeight * 0.5) / innerHeight),
        )
        el.style.setProperty('--slope', paused ? '0' : String(slope))
      }
    }
    const observer = new IntersectionObserver((entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) e.target.classList.add('seen')
      }),
    )
    root.querySelectorAll('.reveal,.get').forEach((el) => observer.observe(el))
    scroll()
    addEventListener('scroll', scroll, { passive: true })
    addEventListener('resize', scroll)
    return () => {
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
      <Banner />
      <main>
        <section id="top" className="intro">
          <div className="wrap lead">
            <Art index={index} paused={paused} />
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
                <a className="cta" href="#download">
                  <Download size={19} />
                  Download Luup
                </a>
                <a className="watch" href="#tour" onClick={() => begin((n) => n + 1)}>
                  <span>
                    <Play />
                  </span>
                  See it in action
                </a>
              </div>
            </div>
          </div>
          <div className="wrap baseline">
            <a className="explore" href="#features">
              <ArrowRight size={17} />
              Scroll to explore
            </a>
            <div className="transport">
              <button
                className="motion"
                onClick={() => pause(!paused)}
                aria-label={paused ? 'Enable motion' : 'Pause motion'}
                title={paused ? 'Enable motion' : 'Pause motion'}
              >
                <Play pause={!paused} />
              </button>
              <span className="count">
                0{index + 1}
                <i>
                  <b style={{ transform: 'translateX(' + index * 100 + '%)' }} />
                </i>
                <span>03</span>
              </span>
              <button aria-label="Previous scene" onClick={() => choose((index + 2) % 3)}>
                <ArrowRight size={17} />
              </button>
              <button aria-label="Next scene" onClick={() => choose((index + 1) % 3)}>
                <ArrowRight size={17} />
              </button>
            </div>
          </div>
        </section>
        <Tour paused={paused} start={start} />
        <Sync />
        <section className="faq wrap" id="faq">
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
