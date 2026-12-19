import { useEffect, useRef, useState } from 'react'
import { Trackers, Reflection } from './Trackers'
import { ArrowRight, AudioLines, CircleCheckBig, Clock3, List, Mic, Sparkles } from 'lucide-react'
import { capture, clock, label, localDate, pad, schedule, type Context, type Item } from './model'
import { CheckButton, Checklist, Heading, Modal, QuickAdd, Ring } from './ui'

function DateCard({ date, today, now, p, openDay }: Context) {
  const d = localDate(date),
    year = d.getFullYear()
  const left = Math.round(
    (Date.UTC(year + 1, 0, 1) - Date.UTC(year, d.getMonth(), d.getDate())) / 86400000,
  )
  const h = now.getHours(),
    mins = h * 60 + now.getMinutes()
  const percent = date === today ? Math.floor(mins / 14.4) : date < today ? 100 : 0
  const entries = schedule(p, date).filter((t) => !t.done)
  const next =
    entries.find((t) => date !== today || !t.time || t.time >= pad(h) + ':' + pad(now.getMinutes())) ??
    entries[0]
  const greeting =
    date === today ? 'Good ' + (h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening') : 'Your plan'
  return (
    <section className="hero">
      <div className="row">
        <div>
          <small>{label(date, { weekday: 'long' })}</small>
          <button className="big-date" title="Return to today" onClick={() => openDay(today)}>
            {label(date, { month: 'short' })} <em>{d.getDate()}</em>
          </button>
        </div>
        <Ring value={percent}>
          <strong>
            {percent}
            <sub>%</sub>
          </strong>
          <small>{date === today ? 'today' : 'day'}</small>
        </Ring>
      </div>
      <h3>
        {greeting}
        {p.name ? ', ' + p.name : ''}.
      </h3>
      <p>
        {' '}
        {next
          ? 'Next up: ' + next.title + (next.time ? ' at ' + clock(next.time) : '') + '.'
          : "You're all caught up."}
      </p>
      <div className="row">
        <small>
          {left} days to {year + 1}
        </small>
        <small>{label(date, { month: 'long', year: 'numeric' })}</small>
      </div>
      <div className="progress">
        <i style={{ width: percent + '%' }} />
      </div>
    </section>
  )
}
type Speech = {
  start: () => void
  stop: () => void
  onend: () => void
  onerror: () => void
  onresult: (e: { results: { transcript: string }[][] }) => void
}
function Capture({ p, day, date, update, change, notify }: Context) {
  const mic = useRef<Speech | null>(null),
    [listening, setListening] = useState(false)
  useEffect(
    () => () => {
      if (mic.current) {
        mic.current.onresult = () => {}
        mic.current.stop()
      }
    },
    [],
  )
  const draft = useRef(day.thoughts)
  draft.current = day.thoughts
  const input = useRef<HTMLTextAreaElement>(null)
  function suggest(example: string) {
    change({ thoughts: [day.thoughts.trim(), example].filter(Boolean).join('\n') })
    input.current?.focus()
  }
  function record() {
    if (listening) {
      mic.current?.stop()
      return
    }
    const w = window as Window & {
      SpeechRecognition?: new () => Speech
      webkitSpeechRecognition?: new () => Speech
    }
    const Recognition = w.SpeechRecognition ?? w.webkitSpeechRecognition
    if (!Recognition) {
      notify('Voice input is unavailable in this browser. Type a thought instead.')
      return
    }
    const speech = new Recognition()
    mic.current = speech
    speech.onresult = (e) =>
      change({ thoughts: [draft.current, e.results[0][0].transcript].filter(Boolean).join('\n') })
    speech.onerror = () => notify('Voice input failed. Check microphone permission or type a thought.')
    speech.onend = () => setListening(false)
    speech.start()
    setListening(true)
  }
  function sort() {
    if (!day.thoughts.trim()) {
      input.current?.focus()
      return
    }
    const result = capture(p, date, day.thoughts)
    update(result.planner)
    notify(result.message)
  }
  return (
    <section className="capture">
      <Heading icon={Sparkles} title="Clear your head">
        one thought per line
      </Heading>
      <textarea
        ref={input}
        aria-label="Thoughts"
        value={day.thoughts}
        onChange={(e) => change({ thoughts: e.target.value })}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') sort()
        }}
        placeholder={'dentist tue 4pm\ngym every mon wed fri 7am\nbuy flowers'}
      />
      <div className="actions">
        <button
          className={'round ' + (listening ? 'primary' : '')}
          aria-label={listening ? 'Stop listening' : 'Dictate a thought'}
          onClick={record}
        >
          {listening ? <AudioLines /> : <Mic />}
        </button>
        <button className="chip" onClick={() => suggest('call Mom sat 10am')}>
          call Mom sat 10am
        </button>
        <button className="chip" onClick={() => suggest('walk every day 6pm')}>
          walk every day 6pm
        </button>
        <button className="primary" onClick={sort}>
          Sort it <ArrowRight size={14} />
        </button>
      </div>
    </section>
  )
}
function Plan({ date, today, p, update, change, notify }: Context) {
  const [editing, edit] = useState<Item | null>(null)
  const tasks = schedule(p, date)
  const active = tasks.find((t) => !t.done)
  const recurring = (id: string) => p.habits.some((h) => h.id === id)
  function save(t: Item, remove = false) {
    if (recurring(t.id)) {
      if (remove) {
        update({ habits: p.habits.filter((h) => h.id !== t.id) })
      } else {
        const checked = p.days[date]?.checked ?? []
        update({
          habits: p.habits.map((h) => (h.id === t.id ? { ...h, time: t.time, title: t.title } : h)),
        })
        change({
          checked: t.done ? [...new Set([...checked, t.id])] : checked.filter((id) => id !== t.id),
        })
      }
    } else
      change({
        tasks: (p.days[date]?.tasks ?? []).flatMap((i) => (i.id === t.id ? (remove ? [] : [t]) : [i])),
      })
    edit(null)
  }
  const periods = ['Morning', 'Afternoon', 'Evening', 'Anytime']
  return (
    <section className="plan">
      <Heading icon={Clock3} title={date === today ? "Today's plan" : 'Day plan'}>
        {tasks.filter((t) => t.done).length} of {tasks.length}
      </Heading>
      <div className="agenda">
        {periods.map((name, index) => {
          const group = tasks.filter(
            (t) => (!t.time ? 3 : t.time < '12:00' ? 0 : t.time < '18:00' ? 1 : 2) === index,
          )
          return (
            group.length > 0 && (
              <div key={name}>
                <h4>{name}</h4>
                {group.map((t) => (
                  <div
                    className={'task ' + (t.done ? 'finished' : t === active ? 'current' : '')}
                    key={t.id}
                  >
                    <time>{t.time ? clock(t.time) : '–'}</time>
                    <i />
                    <button className="task-label" onClick={() => edit(t)}>
                      {t.title}
                      {t.detail && <span>{t.detail}</span>}
                    </button>
                    <CheckButton entry={t} toggle={() => save({ ...t, done: !t.done })} />
                  </div>
                ))}
              </div>
            )
          )
        })}
        {!tasks.length && <p>Your day is open. Add a task below or sort a thought.</p>}
      </div>
      <QuickAdd
        placeholder="Add to plan: lunch with Sam 1pm"
        add={(s) => {
          const result = capture(p, date, s, true)
          update(result.planner)
          notify(result.message)
        }}
      />
      {editing && (
        <Modal
          title={recurring(editing.id) ? 'Edit repeating habit' : 'Edit task'}
          close={() => edit(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (editing.title.trim()) save(editing)
            }}
          >
            <label>
              Task
              <input
                required
                value={editing.title}
                onChange={(e) => edit({ ...editing, title: e.target.value })}
              />
            </label>
            <label>
              Time
              <input
                type="time"
                value={editing.time || ''}
                onChange={(e) => edit({ ...editing, time: e.target.value })}
              />
            </label>
            {!recurring(editing.id) && (
              <label>
                Details
                <input
                  value={editing.detail || ''}
                  onChange={(e) => edit({ ...editing, detail: e.target.value })}
                />
              </label>
            )}
            <div className="row">
              <button type="button" onClick={() => save(editing, true)}>
                {recurring(editing.id) ? 'Delete habit' : 'Delete'}
              </button>
              <button className="primary">Save</button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  )
}
export function Daily(ctx: Context) {
  const { p, day, change, update } = ctx
  return (
    <div className="dashboard">
      <DateCard {...ctx} />
      <Capture key={'capture-' + ctx.date} {...ctx} />
      <section className="top">
        <Heading icon={CircleCheckBig} title="Top 3">
          {day.priorities.filter((t) => t.done).length}/3
        </Heading>
        <Checklist
          items={day.priorities}
          save={(priorities) => change({ priorities })}
          limit={3}
          placeholder="Add a priority"
        />
      </section>
      <Plan key={ctx.date} {...ctx} />
      <Trackers {...ctx} />
      <section className="list">
        <Heading icon={List} title="The list">
          {p.list.filter((t) => !t.done).length} open
        </Heading>
        <Checklist items={p.list} save={(list) => update({ list })} placeholder="Add to list" />
      </section>
      <Reflection {...ctx} />
    </div>
  )
}
