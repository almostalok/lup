import { useState } from 'react'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clipboard,
  ExternalLink,
  Grid3X3,
  Radar,
  Sparkles,
  Target,
} from 'lucide-react'
import { emptyReview, label, shift, type Context, type Review } from './model'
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
  const [copyStatus, setCopyStatus] = useState('Copy prompt')
  const lowest = Math.min(...scores)
  const avg = (scores.reduce((a, b) => a + b) / 8).toFixed(1)
  const dotsYear = year - 1
  const dates = Array.from({ length: 366 }, (_, i) => shift(dotsYear + '-01-01', i)).filter((d) =>
    d.startsWith(String(dotsYear)),
  )
  const prompt = [
    'Help me build a practical plan for ' +
      year +
      '. Ask me one question at a time before proposing quarterly goals and weekly actions.',
    'My word: ' + word,
    'My intention: ' + intention,
    'Ratings out of ten: ' + areas.map((a, i) => a + ' ' + scores[i]).join(', '),
    'My goals: ' + goals.map((g) => g.title).join(', '),
  ].join('\n')
  return (
    <div className="year">
      <section className="word">
        <Heading icon={Sparkles} title={'My word for ' + year}>
          <button aria-label="Previous year" onClick={() => setYear(year - 1)}>
            <ChevronLeft size={16} />
          </button>
          <button aria-label="Next year" onClick={() => setYear(year + 1)}>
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
          <button
            className="primary"
            onClick={() => {
              setCopyStatus('Copy prompt')
              setShow(true)
            }}
          >
            <Sparkles size={14} />
            Plan {year} with Claude
          </button>
          <p>Copy your word, ratings and goals into a planning prompt.</p>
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
              <div className="segments">
                {Array.from({ length: 10 }, (_, n) => (
                  <button
                    key={n}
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
      <section className="year-dots">
        <Heading icon={CalendarDays} title={dotsYear + ' in days'}>
          {dates.filter((d) => d >= today).length} left
        </Heading>
        <div>
          {dates.map((d) => (
            <button
              key={d}
              className={d < today ? 'past' : d === today ? 'present' : ''}
              aria-label={d}
              title={label(d, { month: 'long', day: 'numeric', year: 'numeric' })}
              onClick={() => openDay(d)}
            />
          ))}
        </div>
      </section>
      <section className="goals">
        <Heading icon={Target} title={year + ' goals'}>
          {goals.filter((t) => t.done).length}/{goals.length}
        </Heading>
        <Checklist items={goals} save={(goals) => save({ goals })} placeholder="Add a goal" />
      </section>
      {show && (
        <Modal title="Plan with Claude" close={() => setShow(false)}>
          <p>
            Review this prompt, copy it, then paste it into Claude. Lup never sends your planner
            automatically.
          </p>
          <textarea
            aria-label="Planning prompt"
            rows={9}
            readOnly
            value={prompt}
            onFocus={(e) => e.target.select()}
          />
          <div className="row">
            <button
              className="primary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(prompt)
                  setCopyStatus('Copied!')
                } catch {
                  setCopyStatus('Select and copy manually')
                }
              }}
            >
              <Clipboard size={15} />
              {copyStatus}
            </button>
            <a href="https://claude.ai/new" target="_blank" rel="noreferrer">
              Open Claude <ExternalLink size={14} />
            </a>
          </div>
        </Modal>
      )}
    </div>
  )
}
