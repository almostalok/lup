import { Board } from './Board'
import { SceneSlot } from './PlannerScene'
import { SyncPanel } from './SyncPanel'
import type { Cloud } from './cloud'
import { useMemo, useState } from 'react'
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
  Grid3X3,
  User,
} from './icons'
import { downloadPlanner, parsePlanner } from './backup'
import {
  capture,
  total,
  clock,
  type Planner,
  label,
  localDate,
  schedule,
  shift,
  uid,
  type Context,
} from './model'
import { Heading, Modal, QuickAdd } from './ui'

export function Week({ p, date, today, openDay, commit }: Context) {
  const [offset, setOffset] = useState(0)
  const start = shift(date, 7 * offset - ((localDate(date).getDay() + 6) % 7))
  const end = shift(start, 6)
  const week = Array.from({ length: 7 }, (_, i) => shift(start, i))
  const tasks = week.flatMap((d) => schedule(p, d))
  const logs = week.map((d) => p.days[d]).filter(Boolean)
  const sleeps = logs.map((d) => d.sleep).filter(Boolean)
  const short = (d: string) => label(d, { month: 'short', day: 'numeric' })
  return (
    <div className="week">
      <section className="week-heading">
        <SceneSlot />
        <Heading icon={CalendarDays} title="Week plan">
          {label(end, { year: 'numeric' })}
        </Heading>
        <div className="row">
          <h2 className="week-title">
            {short(start)} <em>– {short(end)}</em>
          </h2>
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
      {week.map((d) => {
        const tasks = schedule(p, d)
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
                commit(r.planner, r.message)
              }}
            />
          </section>
        )
      })}
      <section className="summary">
        <Heading icon={Grid3X3} title="Week in numbers" />
        <dl>
          {[
            ['Tasks done', tasks.filter((t) => t.done).length + ' / ' + tasks.length],
            ['Movement', total(logs.map((day) => total(day.move))) + ' min'],
            ['Pages read', total(logs.map((day) => day.pages))],
            ['Average sleep', sleeps.length ? (total(sleeps) / sleeps.length).toFixed(1) + ' h' : '—'],
          ].map(([name, value]) => (
            <div key={name} className="row">
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}
export function Notes(ctx: Context & { initialQuery: string }) {
  const { p, update, openDay, commit, initialQuery } = ctx
  const [board, showBoard] = useState(false)
  const [text, search] = useState(initialQuery)
  const [remove, setRemove] = useState('')
  const query = text.trim().toLowerCase()
  const notes = query ? p.notes.filter((n) => n.body.toLowerCase().includes(query)) : p.notes
  const entries = useMemo(
    () =>
      Object.entries(p.days)
        .filter(([, d]) => d.line && (!query || d.line.toLowerCase().includes(query)))
        .sort(([a], [b]) => b.localeCompare(a)),
    [p.days, query],
  )
  return (
    <div className="notes">
      <div className="note-switch studio-actions">
        <button aria-pressed={!board} onClick={() => showBoard(false)}>
          <FileText />
          Notes list
        </button>
        <button aria-pressed={board} onClick={() => showBoard(true)}>
          <Grid3X3 />
          Idea board
        </button>
      </div>
      {board ? (
        <Board ctx={ctx} />
      ) : (
        <>
          <section className={p.notes.length ? 'note-head' : 'note-head empty'}>
            <SceneSlot />
            <Heading icon={FileText} title="Notes">
              {p.notes.length} {p.notes.length === 1 ? 'note' : 'notes'}
            </Heading>
            {!p.notes.length && (
              <p className="hint">Capture an idea or look back through your journal.</p>
            )}
            <div className="row">
              <input
                type="search"
                aria-label="Search notes"
                placeholder="Search notes"
                value={text}
                onChange={(e) => search(e.target.value)}
              />
              <button
                className="primary"
                onClick={() => {
                  search('')
                  update({ notes: [{ id: uid(), body: '' }, ...p.notes] })
                  requestAnimationFrame(() =>
                    document.querySelector<HTMLTextAreaElement>('.notes textarea')?.focus(),
                  )
                }}
              >
                <Plus size={16} />
                New note
              </button>
            </div>
          </section>
          {query && !notes.length && (
            <p className="notes-empty" role="status">
              No matching notes. <button onClick={() => search('')}>Clear search</button>
            </p>
          )}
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
                    commit({ notes: p.notes.filter((n) => n.id !== remove) }, 'Note deleted')
                    setRemove('')
                  }}
                >
                  Delete
                </button>
              </div>
            </Modal>
          )}
        </>
      )}
    </div>
  )
}
export function Me({
  cloud,
  p,
  update,
  commit,
  notify,
  today,
  openDay,
  setup,
  previewSetup,
  saved,
  switchPlanner,
  personalExists,
  canSample,
}: Context & { cloud: Cloud; previewSetup: () => void; setup: () => void; canSample: boolean }) {
  const [pending, preview] = useState<Planner | null>(null)
  async function read(file: File) {
    try {
      if (file.size > 16 * 1024 * 1024) throw new Error()
      preview(parsePlanner(await file.text()))
    } catch {
      notify('Invalid Luup backup. Your planner is unchanged.')
    }
  }
  return (
    <div className="profile">
      <section className="identity">
        <SceneSlot />
        <Heading icon={User} title="Me" />
        <div className="profile-name" title={p.name} aria-hidden="true">
          {p.name.trim() || 'My planner'}
          <span>.</span>
        </div>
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
        {!p.demo && (
          <button id="preview-setup" className="secondary" onClick={previewSetup}>
            Preview setup
          </button>
        )}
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
              key={p.targets[name]}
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
        <p>
          Export a private copy before clearing app data. Restoring a backup also updates your connected
          devices.
        </p>
        <button className="primary" onClick={() => downloadPlanner(p, today)}>
          Export backup
        </button>
        <label className="upload">
          Restore a backup
          <input
            disabled={!saved}
            type="file"
            accept="application/json,.json"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) void read(file)
            }}
          />
        </label>
        {p.demo ? (
          <>
            <p>You’re editing the sample. Switch to your personal planner to keep your days separate.</p>
            <button className="secondary" disabled={!saved} onClick={setup}>
              {personalExists ? 'Go to my planner' : 'Set up my planner'}
            </button>
          </>
        ) : (
          canSample && (
            <button className="secondary" disabled={!saved} onClick={() => switchPlanner(true)}>
              Explore sample planner
            </button>
          )
        )}
      </section>
      {!p.demo && <SyncPanel p={p} saved={saved} cloud={cloud} today={today} />}
      {pending && (
        <Modal title="Restore backup?" close={() => preview(null)}>
          <p>
            This will replace the {p.demo ? 'sample' : 'personal'} planner with{' '}
            {Object.keys(pending.days).length} days, {pending.habits.length} habits and{' '}
            {pending.notes.length} notes. Export the current version first if you want a permanent copy.
          </p>
          <button className="secondary" onClick={() => downloadPlanner(p, today)}>
            Export current planner
          </button>
          <div className="row">
            <button onClick={() => preview(null)}>Cancel</button>
            <button
              className="primary"
              onClick={() => {
                commit({ ...pending, demo: p.demo }, 'Backup restored')
                openDay(today)
              }}
            >
              Replace planner
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
