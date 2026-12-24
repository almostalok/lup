import { Projects } from './Projects'
import { Folder } from './icons'
import { useWidget } from './widget'
import { PlannerScene, glassHue, useMotion, MotionButton } from './PlannerScene'
import { useCloud } from './cloud'
import { useEffect, useState, useCallback } from 'react'
import { CalendarDays, FileText, Palette, Sun, Target, User, Wordmark, Find, ArrowRight } from './icons'
import { Year } from './Year'
import { Me, Notes, Week } from './Views'
import { dateKey, emptyDay, label, type Context } from './model'
import { usePlanner } from './usePlanner'
import { Daily } from './Daily'
import { Modal } from './ui'

const tabs = [
  { name: 'Today', Icon: Sun },
  { name: 'Week', Icon: CalendarDays },
  { name: 'Year', Icon: Target },
  { name: 'Projects', Icon: Folder },
  { name: 'Notes', Icon: FileText },
  { name: 'Me', Icon: User },
]
import { Onboarding } from './Onboarding'
import { Appearance, type Finish } from './Appearance'

const welcomeKey = 'lup.welcome'
function showWelcome() {
  try {
    return localStorage.getItem(welcomeKey) !== 'sample'
  } catch {
    return false
  }
}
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
  const motion = useMotion()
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
    receive,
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
  const cloud = useCloud(p, error, receive)
  const [view, setView] = useState('Today')
  const [year, setYear] = useState(now.getFullYear() + 1)
  const [dialog, show] = useState(() => (p.demo && !personalExists && showWelcome() ? 'setup' : ''))
  const settingUp = dialog === 'setup' && p.demo && !personalExists && !error
  const [query, search] = useState('')
  const [projectSearch, openResult] = useState(0)
  const [projectId, pickProject] = useState('')
  const [noteQuery, filter] = useState('')
  useEffect(() => {
    let timer: number
    function refreshClock() {
      window.clearTimeout(timer)
      if (document.hidden) return
      const current = new Date()
      setNow(current)
      timer = window.setTimeout(refreshClock, 60000 - (current.getTime() % 60000))
    }
    refreshClock()
    document.addEventListener('visibilitychange', refreshClock)
    function shortcut(e: KeyboardEvent) {
      if (
        document.querySelector('dialog[open],.welcome') ||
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
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', refreshClock)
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
  useWidget(p, error, update, () => openDay(today))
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
    switchPlanner: (sample) => {
      switchPlanner(sample)
      openDay(today)
    },
  }
  if (dialog === 'preview-setup')
    return (
      <Onboarding
        motion={motion}
        today={today}
        now={now}
        finish={finish}
        accent={p.accent}
        exitPreview={() => {
          navigate('Me')
          requestAnimationFrame(() => document.getElementById('preview-setup')?.focus())
        }}
      />
    )
  if (settingUp)
    return (
      <Onboarding
        motion={motion}
        today={today}
        now={now}
        finish={finish}
        accent={p.accent}
        onSync={() => {
          if (switchPlanner(false)) {
            navigate('Me')
            requestAnimationFrame(() => document.querySelector('.sync-panel')?.scrollIntoView())
          }
        }}
        onSample={() => {
          try {
            localStorage.setItem(welcomeKey, 'sample')
          } catch {
            notify('Could not remember your choice.')
          }
          openDay(today)
        }}
        onFinish={(draft, material) => {
          if (switchPlanner(false, draft)) chooseFinish(material)
          openDay(today)
        }}
      />
    )
  const matches = (s: string) => s.toLowerCase().includes(query.trim().toLowerCase())
  const results =
    dialog === 'search' && query.trim()
      ? [
          ...p.projects
            .filter((project) =>
              [
                project.title,
                project.outcome,
                project.metric?.name ?? '',
                ...project.steps.map((step) => step.title),
                ...project.log.map((entry) => entry.body),
              ].some(matches),
            )
            .map((project) => ({
              title: project.title,
              group: 'Project',
              go: () => {
                openResult((n) => n + 1)
                pickProject(project.id)
                navigate('Projects')
              },
            })),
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
    <div
      className="app planner"
      data-view={view}
      data-paused={motion.paused}
      data-finish={finish}
      style={{ '--accent': p.accent, '--hue': glassHue(p.accent) } as React.CSSProperties}
    >
      <div className="shell">
        <header className="bar">
          <div className="brand-group">
            <button className="brand" aria-label="Luup home" onClick={() => openDay(today)}>
              <Wordmark />
            </button>
            {p.demo && (
              <button
                className="sample"
                aria-label={personalExists ? 'Sample My planner' : 'Sample Set up'}
                title={personalExists ? 'Back to my planner' : 'Start my planner'}
                disabled={error}
                onClick={() => show('setup')}
              >
                <span>Sample</span> <ArrowRight size={13} /> {personalExists ? 'My planner' : 'Set up'}
              </button>
            )}
          </div>
          <nav
            aria-label="Planner"
            style={{ '--tab': tabs.findIndex((t) => t.name === view) } as React.CSSProperties}
          >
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
            {finish === 'glass' && <MotionButton className="round planner-motion" motion={motion} />}
            <time title="Current local time" dateTime={now.toISOString()}>
              {now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}
            </time>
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
          <PlannerScene enabled={finish === 'glass'} view={view} paused={motion.paused}>
            <h1 className="sr-only">Luup {view} planner</h1>
            {view === 'Today' && <Daily {...ctx} />}
            {view === 'Week' && <Week {...ctx} />}
            {view === 'Year' && <Year ctx={ctx} year={year} setYear={setYear} />}
            {view === 'Projects' && (
              <Projects key={projectSearch} ctx={ctx} selectedId={projectId} select={pickProject} />
            )}
            {view === 'Notes' && <Notes key={noteQuery} {...ctx} initialQuery={noteQuery} />}
            {view === 'Me' && (
              <Me
                {...ctx}
                previewSetup={() => show('preview-setup')}
                cloud={cloud}
                setup={() => show('setup')}
                canSample={canSample}
              />
            )}
          </PlannerScene>
        </main>
        <footer>
          <span>
            {error
              ? 'Unsaved changes'
              : p.demo
                ? 'Sample planner'
                : cloud.user
                  ? cloud.status
                  : 'Saved on device'}
          </span>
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
      {dialog === 'setup' && personalExists && (
        <Modal title="Return to your planner" close={() => show('')}>
          <p>
            Sample entries and edits stay in this example. Your personal planner saves separately on this
            device.
          </p>
          <button className="primary" onClick={() => ctx.switchPlanner(false)}>
            Open my planner <ArrowRight />
          </button>
        </Modal>
      )}
      {dialog === 'search' && (
        <Modal title="Search planner" close={() => show('')}>
          <input
            data-focus
            type="search"
            placeholder="Tasks, projects, notes, journal, list and goals"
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
          <Appearance
            finish={finish}
            chooseFinish={chooseFinish}
            accent={p.accent}
            chooseAccent={(accent) => update({ accent })}
          />
          {finish === 'glass' && (
            <MotionButton className="secondary motion-setting" motion={motion} describe />
          )}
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
