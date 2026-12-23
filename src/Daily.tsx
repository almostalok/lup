import { SceneSlot } from './PlannerScene'
import { useEffect, useRef, useState } from 'react'
import { Dashboard } from './Dashboard'
import { Water, Sleep, Move, Habits, Reading, Streaks, Journal } from './Trackers'
import {
  ArrowRight,
  AudioLines,
  Priority,
  Clock3,
  List,
  Mic,
  Inbox,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
} from './icons'
import {
  capture,
  clock,
  label,
  localDate,
  nextTask,
  moveTask,
  shift,
  isDate,
  schedule,
  type Context,
  type Item,
} from './model'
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
  const tasks = schedule(p, date)
  const next = nextTask(p, date, today, now)
  const pending = tasks.filter((t) => !t.done).length
  const [picking, pick] = useState(false)
  const greeting =
    date === today ? 'Good ' + (h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening') : 'Your plan'
  return (
    <section className="hero">
      <SceneSlot />
      <div className="date-controls">
        <button
          disabled={!isDate(shift(date, -1))}
          aria-label="Previous day"
          onClick={() => openDay(shift(date, -1))}
        >
          <ChevronLeft size={16} />
        </button>
        <button
          onClick={() => pick(true)}
          aria-label={label(date, { weekday: 'long' }) + ' · Choose date'}
        >
          {label(date, { weekday: 'long' })}
          <CalendarDays size={15} />
        </button>
        <button
          disabled={!isDate(shift(date, 1))}
          aria-label="Next day"
          onClick={() => openDay(shift(date, 1))}
        >
          <ChevronRight size={16} />
        </button>
        {date !== today && <button onClick={() => openDay(today)}>Back to today</button>}
      </div>
      <div className="row date-row">
        <button className="big-date" onClick={() => pick(true)}>
          {label(date, { month: 'short' })} <span>{d.getDate()}</span>
        </button>
        <Ring value={percent}>
          <strong>
            {percent}
            <sub>%</sub>
          </strong>
          <small>elapsed</small>
        </Ring>
      </div>
      <div className="greeting">
        <h3 title={p.name || undefined}>
          {greeting}
          {p.name ? ', ' + p.name : ''}.
        </h3>
        <p>
          {next
            ? 'Next up · ' + next.title + (next.time ? ' at ' + clock(next.time) : '')
            : pending
              ? pending + ' unfinished ' + (pending === 1 ? 'task' : 'tasks') + ' · Review your plan'
              : tasks.length
                ? 'Everything on your plan is done.'
                : 'Add a task to plan your day.'}
        </p>
      </div>
      <div className="row">
        <small>
          {left} {left === 1 ? 'day' : 'days'} to {year + 1}
        </small>
        <small>{label(date, { month: 'long', year: 'numeric' })}</small>
      </div>
      <div className="progress">
        <i
          style={{
            width: 100 - (left / (new Date(year, 1, 29).getDate() === 29 ? 366 : 365)) * 100 + '%',
          }}
        />
      </div>
      {picking && (
        <Modal title="Go to date" close={() => pick(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const chosen = String(new FormData(e.currentTarget).get('date'))
              if (isDate(chosen)) {
                pick(false)
                openDay(chosen)
              }
            }}
          >
            <label>
              Date
              <input
                type="date"
                name="date"
                min="1000-01-01"
                max="9999-12-31"
                required
                defaultValue={date}
              />
            </label>
            <button className="primary">Open day</button>
          </form>
        </Modal>
      )}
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
function Capture({ p, day, date, commit, change, notify }: Context) {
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
  const [help, showHelp] = useState(false)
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
    commit(result.planner, result.message)
  }
  return (
    <section className="capture">
      <Heading icon={Inbox} title="Clear your head">
        One per line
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
        <button className="examples" onClick={() => showHelp(true)}>
          How to sort
        </button>
        {help && (
          <Modal title="Quick entry" close={() => showHelp(false)}>
            <p>Type one item per line. Use Sort it or Ctrl / ⌘ + Enter. Pick an example to try it.</p>
            <div className="results">
              {[
                ['Plan', 'Dentist tomorrow 4pm'],
                ['Recurring habit', 'Gym every mon wed fri 7am'],
                ['Daily habit', 'Read every day'],
                ['The list', 'Buy flowers'],
              ].map(([kind, text]) => (
                <button
                  key={kind}
                  onClick={() => {
                    change({ thoughts: [day.thoughts.trim(), text].filter(Boolean).join('\n') })
                    showHelp(false)
                    requestAnimationFrame(() => input.current?.focus())
                  }}
                >
                  <small>{kind}</small>
                  {text}
                </button>
              ))}
            </div>
            <p>Dictation uses your browser’s speech service, which may process audio remotely.</p>
          </Modal>
        )}
        <button className="primary" onClick={sort}>
          Sort it <ArrowRight size={14} />
        </button>
      </div>
    </section>
  )
}
function Plan({ date, today, now, p, commit, change, day }: Context) {
  const [editing, edit] = useState<Item | null>(null)
  const tasks = schedule(p, date)
  const [target, setTarget] = useState(date)
  const active = nextTask(p, date, today, now)
  const yesterday = shift(date, -1)
  const unfinished = p.days[yesterday]?.tasks.filter((t) => !t.done) ?? []
  const recurring = (id: string) => p.habits.some((h) => h.id === id)
  function save(t: Item, remove = false) {
    if (recurring(t.id)) {
      if (remove) commit({ habits: p.habits.filter((h) => h.id !== t.id) }, 'Repeating habit removed')
      else if (editing)
        commit(
          { habits: p.habits.map((h) => (h.id === t.id ? { ...h, time: t.time, title: t.title } : h)) },
          'Habit updated',
        )
      else change({ checked: t.done ? [...day.checked, t.id] : day.checked.filter((id) => id !== t.id) })
    } else if (editing && !remove && target !== date) {
      if (!isDate(target)) return
      commit(
        { days: moveTask(p, date, target, t) },
        'Moved to ' + label(target, { month: 'short', day: 'numeric' }),
      )
    } else {
      const tasks = day.tasks.flatMap((i) => (i.id === t.id ? (remove ? [] : [t]) : [i]))
      if (remove) commit({ days: { ...p.days, [date]: { ...day, tasks } } }, 'Task removed')
      else change({ tasks })
    }
    edit(null)
  }
  const periods = ['Morning', 'Afternoon', 'Evening', 'Anytime']
  return (
    <section className="plan">
      <Heading icon={Clock3} title={date === today ? "Today's plan" : 'Day plan'}>
        {tasks.filter((t) => t.done).length} of {tasks.length}
      </Heading>
      {date === today && unfinished.length > 0 && (
        <button
          className="carry"
          onClick={() => {
            commit(
              {
                days: {
                  ...p.days,
                  [date]: { ...day, tasks: [...day.tasks, ...unfinished] },
                  [yesterday]: {
                    ...p.days[yesterday],
                    tasks: p.days[yesterday].tasks.filter((t) => t.done),
                  },
                },
              },
              'Moved unfinished tasks to today',
            )
          }}
        >
          Move {unfinished.length} unfinished from yesterday <ArrowRight size={15} />
        </button>
      )}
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
                    className={'task ' + (t.done ? 'finished' : t.id === active?.id ? 'current' : '')}
                    key={t.id}
                  >
                    <time>{t.time ? clock(t.time) : '–'}</time>
                    <i />
                    <button
                      className="task-label"
                      onClick={() => {
                        setTarget(date)
                        edit(t)
                      }}
                    >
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
          commit(result.planner, result.message)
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
            {!recurring(editing.id) && (
              <label>
                Scheduled date
                <input
                  type="date"
                  required
                  min="1000-01-01"
                  max="9999-12-31"
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                />
              </label>
            )}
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
    <Dashboard
      ctx={ctx}
      widgets={{
        hero: <DateCard {...ctx} />,
        capture: <Capture key={ctx.date} {...ctx} />,
        top: (
          <section className="top">
            <Heading icon={Priority} title="Top 3">
              {day.priorities.filter((t) => t.done).length}/3
            </Heading>
            <Checklist
              items={day.priorities}
              save={(priorities) => change({ priorities })}
              onRemove={(priorities) =>
                ctx.commit(
                  { days: { ...p.days, [ctx.date]: { ...day, priorities } } },
                  'Priority removed',
                )
              }
              limit={3}
              placeholder="Add a priority"
            />
          </section>
        ),
        plan: <Plan key={ctx.date} {...ctx} />,
        water: <Water {...ctx} />,
        sleep: <Sleep {...ctx} />,
        move: <Move {...ctx} />,
        habits: <Habits {...ctx} />,
        reading: <Reading {...ctx} />,
        list: (
          <section className="list">
            <Heading icon={List} title="The list">
              {p.list.filter((t) => !t.done).length} open
            </Heading>
            <Checklist
              onRemove={(list) => ctx.commit({ list }, 'List item removed')}
              items={p.list}
              save={(list) => update({ list })}
              placeholder="Add to list"
            />
          </section>
        ),
        streaks: <Streaks {...ctx} />,
        journal: <Journal {...ctx} />,
      }}
    />
  )
}
