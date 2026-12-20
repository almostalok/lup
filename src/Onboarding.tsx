import { windowsInstaller, androidApk } from './downloads'
import { Capacitor } from '@capacitor/core'
import { useEffect, useRef, useState } from 'react'
import {
  Activity,
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  Droplet,
  Minus,
  Plus,
  Wordmark,
  Sun,
} from './icons'
import { Appearance, type Finish } from './Appearance'
import { Art, Play } from './landing/GlassArt'
import { accents, clock, emptyDay, initial, item, label, uid, type Planner } from './model'
import './onboarding.css'

// Preserve the reflections in both the live canvas and the offline stills.
const hues = [0, -48, -115, 145, -172]
const titles = [
  ['Welcome to', 'Luup'],
  ['Set your', 'goals'],
  ['Plan your', 'day'],
]
const steps = ['Your style', 'Daily goals', 'First day']
const metrics = [
  { id: 'water', title: 'Water', unit: 'glasses', Icon: Droplet, max: 24, step: 1 },
  { id: 'move', title: 'Movement', unit: 'minutes', Icon: Activity, max: 1440, step: 5 },
  { id: 'pages', title: 'Reading', unit: 'pages', Icon: BookOpen, max: 1440, step: 5 },
] as const
const routines = ['Take a walk', 'Read before bed', 'Plan tomorrow']

export function Onboarding({
  today,
  now,
  accent,
  finish,
  onFinish,
  onSample,
  onSync,
  exitPreview,
}: {
  today: string
  now: Date
  accent: string
  finish: Finish
} & (
  | { exitPreview: () => void; onSync?: never; onSample?: never; onFinish?: never }
  | {
      exitPreview?: never
      onFinish: (draft: Planner, material: Finish) => void
      onSample: () => void
      onSync: () => void
    }
)) {
  const [paused, pause] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [color, setColor] = useState(accent)
  const [surface, setSurface] = useState(finish)
  const [targets, setTargets] = useState(() => initial(today, false).targets)
  const [habits, setHabits] = useState<string[]>([])
  const [priority, setPriority] = useState('')
  const [task, setTask] = useState('')
  const [time, setTime] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const hour = now.getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [step])
  function finishSetup() {
    if (exitPreview) return exitPreview()
    const draft = initial(today, false)
    draft.name = name.trim()
    draft.accent = color
    draft.targets = targets
    draft.habits = habits.map((title) => ({ title, id: uid(), start: today }))
    if (priority.trim() || task.trim()) {
      const day = emptyDay()
      if (priority.trim()) day.priorities.push(item(priority.trim()))
      if (task.trim()) day.tasks.push(item(task.trim(), time || undefined))
      draft.days[today] = day
    }
    onFinish(draft, surface)
  }
  return (
    <div
      className="app welcome"
      data-finish={surface}
      data-paused={paused}
      style={
        {
          '--accent': color,
          '--hue': (hues[accents.indexOf(color)] ?? 0) + 'deg',
        } as React.CSSProperties
      }
    >
      <header className="setup-header row">
        <span aria-label="Luup" role="img">
          <Wordmark />
        </span>
        <button
          className="setup-motion"
          aria-label={paused ? 'Enable motion' : 'Pause motion'}
          title={paused ? 'Enable motion' : 'Pause motion'}
          onClick={() => pause(!paused)}
        >
          <Play pause={!paused} />
        </button>
        <button className="sample" onClick={exitPreview ?? onSample}>
          {exitPreview ? 'Exit preview' : 'Explore sample'} <ArrowRight size={15} />
        </button>
      </header>
      <main className="setup-stage">
        <div className="setup-frame">
          <div className="day-preview" aria-hidden="true">
            <Art index={step} paused={paused} />
            <div className="preview-copy">
              <div className="preview-date">
                <Sun size={17} />
                {label(today, { weekday: 'long', month: 'short', day: 'numeric' })}
              </div>
              <div className="preview-greeting">
                {greet}
                {name.trim() && (
                  <>
                    , <span>{name.trim()}</span>
                  </>
                )}
                .
              </div>
              {step === 2 && (priority.trim() || task.trim()) ? (
                <div className="preview-plan">
                  {priority.trim() && (
                    <div>
                      <small>Top 3</small>
                      <span>{priority}</span>
                    </div>
                  )}
                  {task.trim() && (
                    <div>
                      <small>{time ? clock(time) : 'Anytime'}</small>
                      <span>{task}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="preview-goals">
                  {metrics.map(({ id, Icon, unit }) => (
                    <div key={id}>
                      <Icon size={19} />
                      <strong key={targets[id]}>{targets[id]}</strong>
                      <span>{unit}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <form
            className="setup-form"
            onSubmit={(e) => {
              e.preventDefault()
              if (step === 2) finishSetup()
              else setStep(step + 1)
            }}
          >
            <div className="setup-progress">
              <div className="row">
                <span className="setup-kicker">
                  <span aria-hidden="true">
                    {[7, 14, 21, 12, 17, 10, 5].map((height, i) => (
                      <i key={i} style={{ height, animationDelay: -i * 0.16 + 's' }} />
                    ))}
                  </span>
                  {steps[step]}
                </span>
                <span>0{step + 1} / 03</span>
              </div>
              <div aria-hidden="true">
                {steps.map((title, i) => (
                  <i key={title} className={step >= i ? 'lit' : ''} />
                ))}
              </div>
            </div>
            <div key={step} className="setup-body">
              <h1 ref={heading} tabIndex={-1}>
                {titles[step][0]}{' '}
                <em>
                  {titles[step][1]}
                  <span>.</span>
                </em>
              </h1>
              {step === 0 && (
                <>
                  <p>Choose a name and a look for your planner.</p>
                  <label>
                    First name (optional)
                    <input
                      placeholder="Your name"
                      autoComplete="given-name"
                      maxLength={32}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </label>
                  <Appearance
                    finish={surface}
                    chooseFinish={setSurface}
                    accent={color}
                    chooseAccent={setColor}
                  />
                </>
              )}
              {step === 1 && (
                <>
                  <p>Pick daily targets. Adjust them anytime in Me.</p>
                  <div className="setup-targets">
                    {metrics.map(({ id, Icon, title, unit, max, step: delta }) => {
                      const value = targets[id]
                      const adjust = (by: number) =>
                        setTargets({ ...targets, [id]: Math.min(max, Math.max(1, value + by)) })
                      return (
                        <div className="row" key={id}>
                          <span>
                            <Icon />
                            {title}
                          </span>
                          <div>
                            <button
                              className="round"
                              type="button"
                              disabled={value === 1}
                              aria-label={'Decrease ' + title + ' goal'}
                              onClick={() => adjust(-delta)}
                            >
                              <Minus size={14} />
                            </button>
                            <output>
                              {value}{' '}
                              <small>
                                {value === 1 ? (unit === 'glasses' ? 'glass' : unit.slice(0, -1)) : unit}
                              </small>
                            </output>
                            <button
                              className="round"
                              type="button"
                              aria-label={'Increase ' + title + ' goal'}
                              disabled={value === max}
                              onClick={() => adjust(delta)}
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  <fieldset>
                    <legend>Daily habits (optional)</legend>
                    <div className="routine-options">
                      {routines.map((title) => {
                        const picked = habits.includes(title)
                        return (
                          <button
                            type="button"
                            key={title}
                            aria-pressed={picked}
                            onClick={() =>
                              setHabits(picked ? habits.filter((h) => h !== title) : [...habits, title])
                            }
                          >
                            {picked ? <Check size={14} /> : <Plus size={14} />}
                            {title}
                          </button>
                        )
                      })}
                    </div>
                  </fieldset>
                </>
              )}
              {step === 2 && (
                <>
                  <p>Add a priority and a task, or leave them blank.</p>
                  <label>
                    First priority
                    <input
                      value={priority}
                      placeholder="Finish the proposal"
                      onChange={(e) => setPriority(e.target.value)}
                    />
                  </label>
                  <label>
                    First task
                    <input
                      value={task}
                      placeholder="Call Sam"
                      onChange={(e) => setTask(e.target.value)}
                    />
                  </label>
                  <label>
                    Time (optional)
                    <input
                      type="time"
                      disabled={!task.trim()}
                      value={task.trim() ? time : ''}
                      onChange={(e) => setTime(e.target.value)}
                    />
                  </label>
                </>
              )}
            </div>
            <div className="setup-actions">
              {step > 0 && (
                <button className="setup-back" type="button" onClick={() => setStep(step - 1)}>
                  <ChevronLeft size={16} />
                  Back
                </button>
              )}
              <button className="primary" type="submit">
                {step === 2 ? (exitPreview ? 'Return to Me' : 'Open my planner') : 'Continue'}
                <ArrowRight />
              </button>
            </div>
            {!exitPreview && step === 0 && (
              <button className="skip-day" type="button" onClick={finishSetup}>
                Start with a blank day
              </button>
            )}
          </form>
        </div>
      </main>
      <footer className="setup-footer">
        {exitPreview ? (
          'Preview only. Your planner will stay unchanged.'
        ) : step === 0 ? (
          <button type="button" onClick={onSync}>
            <span>Already using Luup?</span> Sync a device <ArrowRight size={15} />
          </button>
        ) : (
          'Your plan will be saved on this device.'
        )}
        {!exitPreview &&
          step === 0 &&
          ['http:', 'https:'].includes(location.protocol) &&
          !Capacitor.isNativePlatform() && <Downloads />}
      </footer>
    </div>
  )
}

function Downloads() {
  return (
    <div role="group" className="downloads" aria-label="Download Luup">
      <a href={windowsInstaller}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path
            fill="currentColor"
            d="M2 4l7-1v6H2zm8-1.2 8-1.2V9h-8zM2 10h7v7l-7-1zm8 0h8v8.4l-8-1.2z"
          />
        </svg>
        Windows installer
      </a>
      <a href={androidApk}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <rect
            x="5"
            y="1.5"
            width="10"
            height="17"
            rx="2"
            stroke="currentColor"
            strokeWidth="1.6"
            fill="none"
          />
          <path d="M8 15.5h4" stroke="currentColor" strokeWidth="1.6" />
        </svg>
        Android APK
      </a>
    </div>
  )
}
