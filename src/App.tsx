import { useEffect, useState } from 'react'
import { CalendarDays, FileText, Palette, Sun, Target, User } from 'lucide-react'
import { Year } from './Year'
import { Me, Notes, Week } from './Views'
import {
  accents,
  clock,
  dateKey,
  emptyDay,
  initial,
  key,
  label,
  pad,
  type Context,
  type Planner,
} from './model'
import { Daily } from './Daily'
import { Modal } from './ui'

function load() {
  try {
    const saved = localStorage.getItem(key)
    return {
      data: saved ? (JSON.parse(saved) as Planner) : initial(dateKey(new Date())),
      readable: true,
    }
  } catch {
    return { data: initial(dateKey(new Date()), false), readable: false }
  }
}
export default function App() {
  const [now, setNow] = useState(new Date())
  const today = dateKey(now)
  const [selected, select] = useState('')
  const date = selected || today
  const [storage] = useState(load)
  const [p, set] = useState(storage.data)
  const [view, setView] = useState('Today')
  const [year, setYear] = useState(now.getFullYear() + 1)
  const tabs = [
    { name: 'Today', Icon: Sun },
    { name: 'Week', Icon: CalendarDays },
    { name: 'Year', Icon: Target },
    { name: 'Notes', Icon: FileText },
    { name: 'Me', Icon: User },
  ]
  const [palette, showPalette] = useState(false)
  const [message, notify] = useState('')
  const [error, setError] = useState(!storage.readable)
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15000)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    if (!storage.readable) return
    try {
      localStorage.setItem(key, JSON.stringify(p))
      setError(false)
    } catch {
      setError(true)
    }
  }, [p, storage.readable])
  useEffect(() => {
    const t = setTimeout(() => notify(''), 3500)
    return () => clearTimeout(t)
  }, [message])
  function openDay(next: string) {
    select(next === today ? '' : next)
    setView('Today')
  }
  const ctx: Context = {
    p,
    today,
    date,
    now,
    day: p.days[date] ?? emptyDay(),
    openDay,
    notify,
    update: (patch) => set((prev) => ({ ...prev, ...patch })),
    change: (patch) =>
      set((prev) => ({
        ...prev,
        days: { ...prev.days, [date]: { ...(prev.days[date] ?? emptyDay()), ...patch } },
      })),
  }
  return (
    <div className="app" style={{ '--accent': p.accent } as React.CSSProperties}>
      <div className="shell">
        <header className="bar">
          <button className="brand" onClick={() => openDay(today)}>
            <img src="/lup.svg" alt="" />
            LUP
          </button>
          <nav>
            {tabs.map(({ name, Icon }) => (
              <button
                key={name}
                className={view === name ? 'active' : ''}
                aria-current={view === name ? 'page' : undefined}
                onClick={() => (name === 'Today' ? openDay(today) : setView(name))}
              >
                <Icon />
                {name === 'Year' ? year : name}
              </button>
            ))}
          </nav>
          <div className="tools">
            <div>
              <b>{clock(pad(now.getHours()) + ':' + pad(now.getMinutes()))}</b>
              <small>{label(today, { weekday: 'short', month: 'short', day: 'numeric' })}</small>
            </div>
            <button className="round" onClick={() => showPalette(true)} aria-label="Change color">
              <Palette />
            </button>
          </div>
        </header>
        <main>
          {view === 'Today' && <Daily {...ctx} />}
          {view === 'Week' && <Week {...ctx} />}
          {view === 'Year' && <Year ctx={ctx} year={year} setYear={setYear} />}
          {view === 'Notes' && <Notes {...ctx} />}
          {view === 'Me' && <Me {...ctx} />}
        </main>
      </div>
      {palette && (
        <Modal title="Accent color" close={() => showPalette(false)}>
          <div className="row">
            {accents.map((accent, i) => (
              <button
                className="round"
                key={accent}
                aria-label={['Orange', 'Pink', 'Purple', 'Teal', 'Blue'][i]}
                style={{ background: accent }}
                onClick={() => {
                  ctx.update({ accent })
                  showPalette(false)
                }}
              />
            ))}
          </div>
        </Modal>
      )}
      {(error || message) && (
        <div className="toast" role="status">
          {error ? 'Storage unavailable. Changes are not saved.' : message}
        </div>
      )}
    </div>
  )
}
