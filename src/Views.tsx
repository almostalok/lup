import { useState } from 'react'
import {
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  NotebookPen,
  Plus,
  Settings2,
  Trash2,
  User,
} from 'lucide-react'
import { capture, clock, initial, label, localDate, schedule, shift, uid, type Context } from './model'
import { Heading, Modal, QuickAdd } from './ui'

export function Week({ p, date, today, openDay, update, notify }: Context) {
  const [offset, setOffset] = useState(0)
  const start = shift(date, 7 * offset - ((localDate(date).getDay() + 6) % 7))
  const end = shift(start, 6)
  const short = (d: string) => label(d, { month: 'short', day: 'numeric' })
  return (
    <div className="week">
      <section className="week-heading">
        <Heading icon={CalendarDays} title="Week plan">
          {label(end, { year: 'numeric' })}
        </Heading>
        <div className="row">
          <h1>
            {short(start)} <em>– {short(end)}</em>
          </h1>
          <div className="actions">
            <button className="round" aria-label="Previous week" onClick={() => setOffset(offset - 1)}>
              <ChevronLeft />
            </button>
            <button className="round" aria-label="Next week" onClick={() => setOffset(offset + 1)}>
              <ChevronRight />
            </button>
          </div>
        </div>
      </section>
      {Array.from({ length: 7 }, (_, i) => {
        const d = shift(start, i),
          tasks = schedule(p, d)
        return (
          <section key={d} className={today === d ? 'this-day' : ''}>
            <button className="week-link" onClick={() => openDay(d)}>
              <b>{label(d, { weekday: 'long' })}</b>
              <small>{short(d)}</small>
              <ChevronRight size={14} />
            </button>
            <div>
              {tasks.map((t) => (
                <button
                  className={'week-task ' + (t.done ? 'strike' : '')}
                  key={t.id}
                  onClick={() => openDay(d)}
                >
                  <small>{t.time ? clock(t.time) : 'Anytime'}</small>
                  {t.title}
                </button>
              ))}
            </div>
            <QuickAdd
              placeholder={'Add to ' + short(d)}
              add={(text) => {
                const r = capture(p, d, text, true)
                update(r.planner)
                notify(r.message)
              }}
            />
          </section>
        )
      })}
    </div>
  )
}
export function Notes({ p, update, openDay, notify }: Context) {
  const [text, search] = useState('')
  const [remove, setRemove] = useState('')
  const match = (s: string) => s.toLowerCase().includes(text.trim().toLowerCase())
  const notes = p.notes.filter((n) => match(n.body))
  const entries = Object.entries(p.days)
    .filter(([, d]) => d.line && match(d.line))
    .sort(([a], [b]) => b.localeCompare(a))
  return (
    <div className="notes">
      <section className="note-head">
        <Heading icon={FileText} title="Notes">
          {p.notes.length} notes
        </Heading>
        <div className="row">
          <input
            type="search"
            aria-label="Search notes"
            placeholder="Search notes and journal"
            value={text}
            onChange={(e) => search(e.target.value)}
          />
          <button
            className="primary"
            onClick={() => {
              search('')
              update({ notes: [{ id: uid(), body: '' }, ...p.notes] })
            }}
          >
            <Plus size={16} />
            New note
          </button>
        </div>
      </section>
      {notes.map((n) => (
        <section key={n.id}>
          <Heading icon={NotebookPen} title="Note">
            <button aria-label="Delete note" onClick={() => setRemove(n.id)}>
              <Trash2 size={16} />
            </button>
          </Heading>
          <textarea
            aria-label="Note text"
            rows={7}
            placeholder="Start writing…"
            value={n.body}
            onChange={(e) =>
              update({ notes: p.notes.map((x) => (x === n ? { ...n, body: e.target.value } : x)) })
            }
          />
        </section>
      ))}
      <section className="entries">
        <Heading icon={BookOpen} title="One line a day">
          {entries.length} entries
        </Heading>
        {entries.map(([d, day]) => (
          <button className="row" key={d} onClick={() => openDay(d)}>
            <small>{d}</small>
            {day.line}
            <ChevronRight size={14} />
          </button>
        ))}
        {!entries.length && (
          <p>{text ? 'No matching journal entries.' : 'Your daily reflections will appear here.'}</p>
        )}
      </section>
      {remove && (
        <Modal title="Delete this note?" close={() => setRemove('')}>
          <div className="row">
            <button onClick={() => setRemove('')}>Cancel</button>
            <button
              className="primary"
              onClick={() => {
                update({ notes: p.notes.filter((n) => n.id !== remove) })
                setRemove('')
                notify('Note deleted')
              }}
            >
              Delete
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
export function Me({ p, update, notify, today, openDay }: Context) {
  const [reset, show] = useState(false)
  function download() {
    const a = document.createElement('a')
    const url = URL.createObjectURL(new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' }))
    a.href = url
    a.download = 'lup-' + today + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <div className="profile">
      <section>
        <Heading icon={User} title="Me" />
        <label>
          First name
          <input
            value={p.name}
            placeholder="Your name"
            maxLength={32}
            onChange={(e) => update({ name: e.target.value })}
          />
        </label>
        <label>
          Current book
          <input value={p.book} onChange={(e) => update({ book: e.target.value })} />
        </label>
      </section>
      <section>
        <Heading icon={Settings2} title="Daily goals" />
        {(['water', 'move', 'pages'] as const).map((name) => (
          <label key={name}>
            {{ water: 'Glasses of water', move: 'Minutes of movement', pages: 'Pages to read' }[name]}
            <input
              type="number"
              min={1}
              max={name === 'water' ? 24 : 1440}
              defaultValue={p.targets[name]}
              onBlur={(e) => {
                const n = e.target.valueAsNumber
                if (e.target.validity.valid && n > 0) update({ targets: { ...p.targets, [name]: n } })
                else {
                  e.target.value = String(p.targets[name])
                  notify('Enter a whole number between 1 and ' + e.target.max)
                }
              }}
            />
          </label>
        ))}
      </section>
      <section>
        <Heading icon={Download} title="Your data" />
        <p>Lup saves your planner in this browser on this device. Clearing site data removes it.</p>
        <button className="primary" onClick={download}>
          Export planner as JSON
        </button>
        {p.demo && (
          <>
            <p>
              This planner started with examples. Starting fresh clears everything, including any edits
              you’ve made.
            </p>
            <button className="round-reset" onClick={() => show(true)}>
              Start fresh
            </button>
          </>
        )}
      </section>
      {reset && (
        <Modal title="Clear this planner?" close={() => show(false)}>
          <p>
            All entries and changes will be permanently cleared from this browser. You can export a copy
            first.
          </p>
          <div className="row">
            <button onClick={() => show(false)}>Cancel</button>
            <button
              className="primary"
              onClick={() => {
                update({ ...initial(today, false), accent: p.accent })
                openDay(today)
                notify('Ready for your first plan')
              }}
            >
              Clear all entries
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
