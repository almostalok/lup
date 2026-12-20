import { SceneSlot } from './PlannerScene'
import { memo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Grid3X3, Radar, Flag, Target } from './icons'
import { item, emptyDay, emptyReview, shift, type Context, type Review } from './model'
import { Checklist, Heading, Modal } from './ui'
import './views.css'

const areas = ['Body', 'Mind', 'Work', 'Money', 'Love', 'Family', 'Fun', 'Growth']
function point(index: number, radius: number) {
  const angle = (index * Math.PI) / 4
  return [200 + Math.sin(angle) * radius, 180 - Math.cos(angle) * radius]
}
function Wheel({ scores }: { scores: number[] }) {
  const polygon = (values: number[]) => values.map((n, i) => point(i, n * 13).join(',')).join(' ')
  return (
    <svg
      className="wheel"
      viewBox="0 0 400 360"
      role="img"
      aria-label="Life wheel of your eight ratings"
    >
      {[2, 4, 6, 8, 10].map((n) => (
        <polygon key={n} points={polygon(Array(8).fill(n))} />
      ))}
      {areas.map((area, i) => {
        const [x, y] = point(i, 130),
          [tx, ty] = point(i, 157)
        return (
          <g key={area}>
            <line x1={200} y1={180} x2={x} y2={y} />
            <text x={tx} y={ty}>
              {area}
            </text>
          </g>
        )
      })}
      <polygon className="shape" points={polygon(scores)} />
      {scores.map((n, i) => (
        <circle key={i} cx={point(i, n * 13)[0]} cy={point(i, n * 13)[1]} r={4}>
          <title>
            {areas[i]} {n}/10
          </title>
        </circle>
      ))}
    </svg>
  )
}
const DaysGrid = memo(function DaysGrid({
  year,
  today,
  openDay,
}: {
  year: number
  today: string
  openDay: (day: string) => void
}) {
  const dates = Array.from({ length: 366 }, (_, i) => shift(year + '-01-01', i)).filter((d) =>
    d.startsWith(String(year)),
  )
  const [active, select] = useState(dates.includes(today) ? today : dates[0])
  return (
    <section className="year-dots">
      <Heading icon={CalendarDays} title={year + ' in days'}>
        {dates.filter((d) => d >= today).length} left
      </Heading>
      <div
        role="group"
        aria-label="Choose a day with the arrow keys and press Enter"
        onKeyDown={(e) => {
          const columns = getComputedStyle(e.currentTarget).gridTemplateColumns.split(' ').length
          const index = dates.indexOf(active)
          const target = (
            {
              ArrowLeft: index - 1,
              ArrowRight: index + 1,
              ArrowUp: index - columns,
              ArrowDown: index + columns,
              Home: 0,
              End: dates.length - 1,
            } as Record<string, number>
          )[e.key]
          if (target === undefined) return
          e.preventDefault()
          const button = e.currentTarget.children[target] as HTMLButtonElement | undefined
          button?.focus()
        }}
      >
        {dates.map((d) => (
          <button
            key={d}
            tabIndex={active === d ? 0 : -1}
            onFocus={() => select(d)}
            className={d < today ? 'past' : d === today ? 'present' : ''}
            aria-label={d}
            title={d}
            onClick={() => openDay(d)}
          />
        ))}
      </div>
    </section>
  )
})
export function Year({
  ctx,
  year,
  setYear,
}: {
  ctx: Context
  year: number
  setYear: (year: number) => void
}) {
  const { p, update, today, openDay } = ctx
  const review = p.years[year] ?? emptyReview()
  const { word, intention, scores, goals } = review
  const save = (patch: Partial<Review>) =>
    update({ years: { ...p.years, [year]: { ...review, ...patch } } })
  const [show, setShow] = useState(false)

  const lowest = Math.min(...scores)
  const avg = (scores.reduce((a, b) => a + b) / 8).toFixed(1)
  const dotsYear = year - 1
  const area = areas[scores.indexOf(lowest)]
  return (
    <div className="year">
      <section className="word">
        <SceneSlot />
        <Heading icon={Flag} title={'My word for ' + year}>
          <button disabled={year <= 1001} aria-label="Previous year" onClick={() => setYear(year - 1)}>
            <ChevronLeft size={16} />
          </button>
          <button disabled={year >= 9999} aria-label="Next year" onClick={() => setYear(year + 1)}>
            <ChevronRight size={16} />
          </button>
        </Heading>
        <input
          className="word-input"
          aria-label="Word of the year"
          value={word}
          maxLength={24}
          onChange={(e) => save({ word: e.target.value })}
          placeholder="Your word"
        />
        <input
          aria-label="Intention"
          value={intention}
          onChange={(e) => save({ intention: e.target.value })}
          placeholder="What will it mean for you?"
        />
        <div className="actions">
          <button className="primary" onClick={() => setShow(true)}>
            <Plus size={17} />
            Plan a first step
          </button>
          <p>Add a goal and schedule its first task.</p>
        </div>
      </section>
      <section className="radar">
        <Heading icon={Radar} title="Life wheel">
          avg {avg}
        </Heading>
        <Wheel scores={scores} />
        <p>
          Lowest right now: <b>{areas.filter((_, i) => scores[i] === lowest).join(', ')}</b>
        </p>
      </section>
      <section className="ratings">
        <Heading icon={Grid3X3} title="Rate each area, 1 to 10">
          tap a bar
        </Heading>
        <div>
          {areas.map((area, i) => (
            <div key={area}>
              <div className="row">
                <b>{area}</b>
                <strong>{scores[i]}</strong>
              </div>
              <div
                className="segments"
                role="group"
                aria-label={area + ' rating, use arrow keys'}
                onKeyDown={(e) => {
                  const dir =
                    e.key === 'ArrowRight' || e.key === 'ArrowUp'
                      ? 1
                      : e.key === 'ArrowLeft' || e.key === 'ArrowDown'
                        ? -1
                        : 0
                  if (!dir) return
                  e.preventDefault()
                  const next = e.currentTarget.children[scores[i] - 1 + dir] as
                    HTMLButtonElement | undefined
                  next?.focus()
                  next?.click()
                }}
              >
                {Array.from({ length: 10 }, (_, n) => (
                  <button
                    key={n}
                    tabIndex={scores[i] === n + 1 ? 0 : -1}
                    aria-label={area + ' ' + (n + 1)}
                    aria-pressed={scores[i] === n + 1}
                    className={n < scores[i] ? 'on' : ''}
                    onClick={() => save({ scores: scores.map((value, j) => (j === i ? n + 1 : value)) })}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
      <DaysGrid key={dotsYear} year={dotsYear} today={today} openDay={openDay} />
      <section className="goals">
        <Heading icon={Target} title={year + ' goals'}>
          {goals.filter((t) => t.done).length}/{goals.length}
        </Heading>
        <Checklist
          onRemove={(goals) =>
            ctx.commit({ years: { ...p.years, [year]: { ...review, goals } } }, 'Goal removed')
          }
          items={goals}
          save={(goals) => save({ goals })}
          placeholder="Add a goal"
        />
      </section>
      {show && (
        <Modal title="Plan a first step" close={() => setShow(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const data = new FormData(e.currentTarget)
              const goal = String(data.get('goal')).trim(),
                step = String(data.get('step')).trim(),
                date = String(data.get('date'))
              if (!goal || !step) return
              const day = p.days[date] ?? emptyDay()
              ctx.commit(
                {
                  years: { ...p.years, [year]: { ...review, goals: [...goals, item(goal)] } },
                  days: {
                    ...p.days,
                    [date]: { ...day, tasks: [...day.tasks, item(step, undefined, false, goal)] },
                  },
                },
                'Goal and task added',
              )
              setShow(false)
            }}
          >
            <p>
              {scores.every((x) => x === scores[0])
                ? 'Choose an area to work on.'
                : area + ' has one of your lowest ratings. What would move it up one point?'}
            </p>
            <label>
              Annual goal
              <input name="goal" placeholder="Run a 5K" required pattern=".*\S.*" />
            </label>
            <label>
              First task
              <input name="step" placeholder="Go for a 15-minute run" required pattern=".*\S.*" />
            </label>
            <label>
              Scheduled date
              <input
                name="date"
                type="date"
                min="1000-01-01"
                max="9999-12-31"
                required
                defaultValue={today}
              />
            </label>
            <button className="primary">Save goal and task</button>
          </form>
        </Modal>
      )}
    </div>
  )
}
