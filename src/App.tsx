import { useEffect, useState, useCallback } from 'react'
import {
  CalendarDays,
  FileText,
  Palette,
  Sun,
  Target,
  User,
  Wordmark,
  Find,
  Check,
  ArrowRight,
} from './icons'
import { Year } from './Year'
import { Me, Notes, Week } from './Views'
import { accents, dateKey, emptyDay, label, type Context } from './model'
import { usePlanner } from './usePlanner'
import { Daily } from './Daily'
import { Modal } from './ui'

const tabs = [
  { name: 'Today', Icon: Sun },
  { name: 'Week', Icon: CalendarDays },
  { name: 'Year', Icon: Target },
  { name: 'Notes', Icon: FileText },
  { name: 'Me', Icon: User },
]
type Finish = 'glass' | 'solid'
const finishKey = 'lup.appearance'
function loadFinish(): Finish {
  try {
    const saved = localStorage.getItem(finishKey)
    if (saved === 'solid' || saved === 'glass') return saved
  } catch {
    /* The appearance still works for this session. */
  }
  return window.matchMedia('(prefers-reduced-transparency: reduce), (forced-colors: active)').matches
    ? 'solid'
    : 'glass'
}
export default function App() {
  const [finish, setFinish] = useState<Finish>(loadFinish)
  function chooseFinish(next: Finish) {
    setFinish(next)
    try {
      localStorage.setItem(finishKey, next)
    } catch {
      notify('Appearance changed for this session.')
    }
  }
  const [now, setNow] = useState(new Date())
  const today = dateKey(now)
  const [selected, select] = useState('')
  const date = selected || today
  const {
    p,
    personalExists,
    canSample,
    update,
    commit,
    switchPlanner,
    notify,
    message,
    previous,
    undo,
    error,
  } = usePlanner(today)
  const [view, setView] = useState('Today')
  const [year, setYear] = useState(now.getFullYear() + 1)
  const [dialog, show] = useState('')
  const [query, search] = useState('')
  const [noteQuery, filter] = useState('')
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15000)
    function shortcut(e: KeyboardEvent) {
      if (
        document.querySelector('dialog[open]') ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return
      if (e.key === '/') {
        e.preventDefault()
        search('')
        show('search')
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => {
      clearInterval(timer)
      window.removeEventListener('keydown', shortcut)
    }
  }, [])
  const navigate = useCallback((name: string) => {
    setView(name)
    show('')
    filter('')
    window.scrollTo(0, 0)
  }, [])
  const openDay = useCallback(
    (next: string) => {
      select(next === today ? '' : next)
      navigate('Today')
    },
    [today, navigate],
  )
  const day = p.days[date] ?? emptyDay()
  const ctx: Context = {
    p,
    today,
    date,
    now,
    day,
    openDay,
    notify,
    update,
    commit,
    personalExists,
    saved: !error,
    change: (patch) => update({ days: { ...p.days, [date]: { ...day, ...patch } } }),
    switchPlanner: (sample, name) => {
      switchPlanner(sample, name)
      openDay(today)
    },
  }
  const matches = (s: string) => s.toLowerCase().includes(query.trim().toLowerCase())
  const results =
    dialog === 'search' && query.trim()
      ? [
          ...Object.entries(p.days)
            .sort(([a], [b]) => b.localeCompare(a))
            .flatMap(([d, entry]) =>
              [...entry.tasks, ...entry.priorities, ...(entry.line ? [{ title: entry.line }] : [])]
                .filter((t) => matches(t.title))
                .map((t) => ({
                  title: t.title,
                  group: label(d, { month: 'short', day: 'numeric', year: 'numeric' }),
                  go: () => openDay(d),
                })),
            ),
          ...p.notes
            .filter((n) => matches(n.body))
            .map((n) => ({
              title: n.body,
              group: 'Note',
              go: () => {
                navigate('Notes')
                filter(query)
              },
            })),
          ...p.list
            .filter((t) => matches(t.title))
            .map((t) => ({
              title: t.title,
              group: 'The list',
              go: () => {
                openDay(today)
                requestAnimationFrame(() => document.querySelector('.list')?.scrollIntoView())
              },
            })),
          ...Object.entries(p.years).flatMap(([y, review]) =>
            review.goals
              .filter((t) => matches(t.title))
              .map((t) => ({
                title: t.title,
                group: y + ' goal',
                go: () => {
                  setYear(Number(y))
                  navigate('Year')
                  requestAnimationFrame(() => document.querySelector('.goals')?.scrollIntoView())
                },
              })),
          ),
        ]
      : []
  return (
    <div className="app" data-finish={finish} style={{ '--accent': p.accent } as React.CSSProperties}>
      <div className="shell">
        <header className="bar">
          <div className="brand-group">
            <button className="brand" aria-label="Lup home" onClick={() => openDay(today)}>
              <Wordmark />
            </button>
            {p.demo && (
              <button
                className="sample"
                title={personalExists ? 'Back to my planner' : 'Start my planner'}
                disabled={error}
                onClick={() => show('setup')}
              >
                Sample <ArrowRight size={13} /> {personalExists ? 'My planner' : 'Set up'}
              </button>
            )}
          </div>
          <nav aria-label="Planner">
            {tabs.map(({ name, Icon }) => (
              <button
                key={name}
                className={view === name ? 'active' : ''}
                aria-current={view === name ? 'page' : undefined}
                onClick={() => (name === 'Today' ? openDay(today) : navigate(name))}
              >
                <Icon />
                {name === 'Year' ? year : name}
              </button>
            ))}
          </nav>
          <div className="tools">
            <time>{now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</time>
            <button
              className="round"
              aria-label="Search planner"
              aria-keyshortcuts="/"
              title="Search (/)"
              onClick={() => {
                search('')
                show('search')
              }}
            >
              <Find />
            </button>
            <button
              className="round color"
              aria-label="Appearance"
              title="Appearance and accent color"
              onClick={() => show('palette')}
            >
              <Palette />
            </button>
          </div>
        </header>
        {error && (
          <p role="alert" className="warning">
            Changes aren’t saving. Export a copy in Me before reloading.
          </p>
        )}
        <main>
          <h1 className="sr-only">Lup {view} planner</h1>
          {view === 'Today' && <Daily {...ctx} />}
          {view === 'Week' && <Week {...ctx} />}
          {view === 'Year' && <Year ctx={ctx} year={year} setYear={setYear} />}
          {view === 'Notes' && <Notes key={noteQuery} {...ctx} initialQuery={noteQuery} />}
          {view === 'Me' && <Me {...ctx} setup={() => show('setup')} canSample={canSample} />}
        </main>
        <footer>
          <span>{error ? 'Unsaved changes' : p.demo ? 'Sample planner' : 'Stored in this browser'}</span>
          {p.demo ? (
            <button disabled={error} onClick={() => show('setup')}>
              {personalExists ? 'Back to my planner' : 'Start my planner'} <ArrowRight size={15} />
            </button>
          ) : (
            <button onClick={() => navigate('Me')}>
              Manage data <ArrowRight size={15} />
            </button>
          )}
        </footer>
      </div>
      {dialog === 'setup' && (
        <Modal
          title={personalExists ? 'Return to your planner' : 'Start your planner'}
          close={() => show('')}
        >
          <p>
            Sample entries and edits stay in this example. Your personal planner saves separately in this
            browser.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              ctx.switchPlanner(false, String(new FormData(e.currentTarget).get('name') || '').trim())
            }}
          >
            {!personalExists && (
              <label>
                First name (optional)
                <input name="name" maxLength={32} autoComplete="given-name" />
              </label>
            )}
            <button className="primary">
              {personalExists ? 'Open my planner' : 'Start with a blank day'}
              <ArrowRight />
            </button>
          </form>
        </Modal>
      )}
      {dialog === 'search' && (
        <Modal title="Search planner" close={() => show('')}>
          <input
            data-focus
            type="search"
            placeholder="Tasks, notes, journal, list and goals"
            aria-label="Search everything"
            value={query}
            onChange={(e) => search(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') results[0]?.go()
            }}
          />
          {query.trim() && !results.length && <p>No matches. Try a shorter phrase.</p>}
          <div className="results">
            {results.map((r, i) => (
              <button key={i} onClick={r.go}>
                <small>{r.group}</small>
                <span>{r.title}</span>
              </button>
            ))}
          </div>
        </Modal>
      )}
      {dialog === 'palette' && (
        <Modal title="Appearance" close={() => show('')}>
          <div className="finishes" role="group" aria-label="Surface finish">
            <button aria-pressed={finish === 'glass'} onClick={() => chooseFinish('glass')}>
              Liquid glass
            </button>
            <button aria-pressed={finish === 'solid'} onClick={() => chooseFinish('solid')}>
              Solid
            </button>
          </div>
          <p>Accent color</p>
          <div className="row">
            {accents.map((accent, i) => (
              <button
                className="round swatch"
                key={accent}
                aria-pressed={accent === p.accent}
                aria-label={['Orange', 'Pink', 'Purple', 'Teal', 'Blue'][i]}
                style={{ background: accent }}
                onClick={() => {
                  update({ accent })
                }}
              >
                {p.accent === accent && <Check />}
              </button>
            ))}
          </div>
          <button className="primary" onClick={() => show('')}>
            Done
          </button>
        </Modal>
      )}
      {message && (
        <div className="toast" role="status">
          {message}
          {previous && <button onClick={undo}>Undo change</button>}
        </div>
      )}
    </div>
  )
}
