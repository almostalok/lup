import { useState } from 'react'
import { Activity, BookOpen, Droplet, Flame, Minus, Moon, Pencil, Plus, SquareCheck } from './icons'
import { due, label, repeatLabel, shift, streak, total, uid, type Context, type Habit } from './model'
import { CheckButton, Heading, Modal, Ring } from './ui'
import './trackers.css'

function Stepper({
  name,
  value,
  save,
  step = 1,
  max = 9999,
}: {
  name: string
  value: number
  save: (n: number) => void
  step?: number
  max?: number
}) {
  return (
    <div className="actions">
      <button
        className="round"
        disabled={value <= 0}
        aria-label={'Decrease ' + name}
        onClick={() => save(Math.max(0, value - step))}
      >
        <Minus />
      </button>
      <button
        className="round primary"
        disabled={value >= max}
        aria-label={'Increase ' + name}
        onClick={() => save(value + step)}
      >
        <Plus />
      </button>
    </div>
  )
}
const weekDates = (date: string) => Array.from({ length: 7 }, (_, i) => shift(date, i - 6))
function Water({ p, day, change }: Context) {
  const goal = p.targets.water,
    level = Math.min(1, day.water / goal)
  return (
    <section className="water">
      <Heading icon={Droplet} title="Water" />
      <div className="water-body">
        <svg className="glass" viewBox="0 0 62 98" aria-hidden="true">
          <defs>
            <linearGradient id="tumbler" x2="1" y2="0">
              <stop stopColor="white" stopOpacity=".5" />
              <stop offset=".12" stopColor="white" stopOpacity=".12" />
              <stop offset=".28" stopColor="white" stopOpacity=".04" />
              <stop offset=".62" stopColor="white" stopOpacity=".02" />
              <stop offset=".94" stopColor="white" stopOpacity=".19" />
              <stop offset="1" stopColor="white" stopOpacity=".5" />
            </linearGradient>
            <linearGradient id="drink" x2="0" y2="1">
              <stop stopColor="white" stopOpacity=".23" />
              <stop offset=".72" stopColor="white" stopOpacity="0" />
              <stop offset="1" stopColor="black" stopOpacity=".15" />
            </linearGradient>
            <clipPath id="glass">
              <path d="M6 6H56L50 89Q50 93 46 93H16Q12 93 12 89Z" />
            </clipPath>
          </defs>
          <path
            className="beaker"
            d="M2 2H60L53 91Q53 96 47 96H15Q9 96 9 91Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
          <g clipPath="url(#glass)">
            <path
              d="M0 4Q16 -3 31 4T62 4V110H0Z"
              fill="var(--accent)"
              transform={'translate(0 ' + (94 - level * 94) + ')'}
            />
            <g className="water-light" transform={'translate(0 ' + (94 - level * 94) + ')'}>
              <path d="M0 4Q16 -3 31 4T62 4V110H0Z" fill="url(#drink)" />
              <path d="M0 4Q16 -3 31 4T62 4" fill="none" stroke="white" strokeWidth="2" opacity=".55" />
            </g>
            <path
              className="water-light"
              d="M12 10L16 64"
              stroke="white"
              opacity=".4"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          </g>
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <path
              key={n}
              d={'M' + (6 + n * 0.8) + ' ' + (6 + n * 10.9) + 'h' + (n === 4 ? 11 : 6)}
              stroke="currentColor"
              strokeWidth="1.8"
            />
          ))}
        </svg>
        <div>
          <strong className="metric">
            {day.water}
            <sub>/{goal}</sub>
          </strong>
          <div className="drops">
            {Array.from({ length: goal }, (_, i) => (
              <button
                key={i}
                className={i < day.water ? 'filled' : ''}
                aria-label={'Set water to ' + (i + 1)}
                onClick={() => change({ water: i + 1 })}
              />
            ))}
          </div>
          <Stepper name="water" value={day.water} save={(water) => change({ water })} />
        </div>
      </div>
    </section>
  )
}
function Sleep({ p, date, day, change, openDay }: Context) {
  const dates = weekDates(date),
    values = dates.map((d) => p.days[d]?.sleep || 0)
  const avg = total(values) / (values.filter(Boolean).length || 1)
  return (
    <section className="sleep">
      <Heading icon={Moon} title="Sleep">
        7 night avg {avg.toFixed(1)}h
      </Heading>
      <div className="row">
        <strong className="metric">
          {day.sleep}
          <sub>h</sub>
        </strong>
        <Stepper
          name="sleep"
          value={day.sleep}
          step={0.5}
          max={24}
          save={(sleep) => change({ sleep })}
        />
      </div>
      <div className="bars">
        {dates.map((d, i) => (
          <button
            onClick={() => openDay(d)}
            key={d}
            title={d + ' · ' + values[i] + 'h'}
            aria-label={'Sleep ' + d + ' ' + values[i] + ' hours'}
          >
            <i style={{ height: Math.min(values[i] * 10, 98) + '%' }} />
            <small>{label(d, { weekday: 'narrow' })}</small>
          </button>
        ))}
      </div>
    </section>
  )
}
function Move({ p, day, change }: Context) {
  const minutes = total(day.move)
  return (
    <section className="move">
      <Heading icon={Activity} title="Move">
        goal {p.targets.move} min
      </Heading>
      <div className="move-body">
        <Ring value={(minutes / p.targets.move) * 100}>
          <strong>{minutes}</strong>
          <small>min</small>
        </Ring>
        <div>
          {[10, 5].map((amount) => (
            <button
              key={amount}
              className={amount === 10 ? 'primary' : 'chip'}
              onClick={() => change({ move: [...day.move, amount] })}
            >
              + {amount}
            </button>
          ))}
          <button disabled={!minutes} onClick={() => change({ move: day.move.slice(0, -1) })}>
            Undo
          </button>
        </div>
      </div>
    </section>
  )
}
function Habits({ p, update, date, day, change, commit }: Context) {
  const [editing, edit] = useState<Habit | null>(null)
  const habits = p.habits.filter((h) => due(h, date))
  const done = habits.filter((h) => day.checked.includes(h.id)).length
  return (
    <section className="habits">
      <Heading icon={SquareCheck} title="Habits">
        {done}/{habits.length} today
        <button
          className="add-habit"
          aria-label="Add habit"
          onClick={() => edit({ title: '', start: date, id: uid() })}
        >
          <Plus size={15} />
        </button>
      </Heading>
      <div>
        {habits.map((h) => {
          const checked = day.checked.includes(h.id)
          return (
            <div className="checkrow" key={h.id}>
              <CheckButton
                entry={{ ...h, done: checked }}
                toggle={() =>
                  change({
                    checked: checked ? day.checked.filter((id) => id !== h.id) : [...day.checked, h.id],
                  })
                }
              />
              <button className="habit-name" onClick={() => edit(h)}>
                {h.title}
              </button>
              <div className="dots">
                {weekDates(date).map((d) => (
                  <i key={d} title={d} className={p.days[d]?.checked.includes(h.id) ? 'filled' : ''} />
                ))}
              </div>
              <small>{streak(p, date, h.id)}d</small>
            </div>
          )
        })}
        {!habits.length && <p>Add a habit to start tracking your streak.</p>}
      </div>
      {editing && (
        <Modal
          title={p.habits.some((h) => h.id === editing.id) ? 'Edit habit' : 'Add habit'}
          close={() => edit(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!editing.title.trim()) return
              update({
                habits: p.habits.some((h) => h.id === editing.id)
                  ? p.habits.map((h) => (h.id === editing.id ? editing : h))
                  : [...p.habits, editing],
              })
              edit(null)
            }}
          >
            <label>
              Habit
              <input
                required
                value={editing.title}
                onChange={(e) => edit({ ...editing, title: e.target.value })}
              />
            </label>
            <label>
              Time in plan (optional)
              <input
                type="time"
                value={editing.time || ''}
                onChange={(e) => edit({ ...editing, time: e.target.value })}
              />
            </label>
            <fieldset>
              <legend>Repeat</legend>
              <div className="weekday-picker">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((name, i) => {
                  const days = editing.weekdays ?? [0, 1, 2, 3, 4, 5, 6]
                  const chosen = days.includes(i)
                  return (
                    <button
                      key={i}
                      type="button"
                      aria-label={name}
                      aria-pressed={chosen}
                      disabled={chosen && days.length === 1}
                      onClick={() => {
                        const next = chosen ? days.filter((n) => n !== i) : [...days, i].sort()
                        edit({ ...editing, weekdays: next.length === 7 ? undefined : next })
                      }}
                    >
                      {name[0]}
                    </button>
                  )
                })}
              </div>
            </fieldset>
            <p>
              {repeatLabel(editing)} from {editing.start}
            </p>
            <div className="row">
              {p.habits.some((h) => h.id === editing.id) && (
                <button
                  type="button"
                  onClick={() => {
                    commit({ habits: p.habits.filter((h) => h.id !== editing.id) }, 'Habit deleted')
                    edit(null)
                  }}
                >
                  Delete habit
                </button>
              )}
              <button className="primary">Save</button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  )
}
function Reading({ p, day, change, update }: Context) {
  return (
    <section className="reading">
      <Heading icon={BookOpen} title="Reading" />
      <div className="reading-body">
        <div>
          <input
            aria-label="Book title"
            placeholder="Book title"
            value={p.book}
            onChange={(e) => update({ book: e.target.value })}
          />
          <strong className="metric">
            {day.pages}
            <sub>/{p.targets.pages} pages</sub>
          </strong>
          <div className="progress">
            <i style={{ width: Math.min(100, (day.pages / p.targets.pages) * 100) + '%' }} />
          </div>
          <div className="actions">
            <Stepper name="pages" value={day.pages} save={(pages) => change({ pages })} />
            <button className="chip" onClick={() => change({ pages: day.pages + 5 })}>
              +5
            </button>
            <button className="chip" onClick={() => change({ pages: day.pages + 10 })}>
              +10
            </button>
          </div>
        </div>
        <div className="book" aria-hidden="true">
          <span>{p.book || 'Luup'}</span>
          <svg viewBox="0 0 100 58" aria-hidden="true">
            {Array.from({ length: 13 }, (_, n) => (
              <path
                key={n}
                d={
                  'M-4 ' + (n * 4 + 3) + 'C35 ' + (n * 4 + 3) + ' 48 ' + n * 1.7 + ' 104 ' + (n * 6 - 12)
                }
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
              />
            ))}
          </svg>
        </div>
      </div>
    </section>
  )
}
export function Trackers(ctx: Context) {
  return (
    <>
      <Water {...ctx} />
      <Sleep {...ctx} />
      <Move {...ctx} />
      <Habits {...ctx} />
      <Reading {...ctx} />
    </>
  )
}
export function Reflection({ p, date, day, change, saved }: Context) {
  return (
    <>
      <section className="streaks">
        <Heading icon={Flame} title="Streaks" />
        {!p.habits.length && <p>Your habit streaks will appear here.</p>}
        {p.habits
          .filter((h) => date >= h.start)
          .map((h) => ({ ...h, count: streak(p, date, h.id) }))
          .sort((a, b) => b.count - a.count)
          .map((h) => (
            <div className="row" key={h.id}>
              <span>{h.title}</span>
              <small>
                <Flame size={14} />
                {h.count}d
              </small>
            </div>
          ))}
      </section>
      <section className="journal">
        <Heading icon={Pencil} title="One line a day">
          {label(date, { month: 'short', day: 'numeric' })}
        </Heading>
        <textarea
          aria-label="One line a day"
          placeholder="What do you want to remember?"
          value={day.line}
          onChange={(e) => change({ line: e.target.value })}
        />
        <p>
          {day.line
            ? saved
              ? 'Saved on this device'
              : 'Unsaved changes'
            : 'A small moment from today.'}
        </p>
      </section>
    </>
  )
}
