import { useState } from 'react'
import {
  emptyDay,
  item,
  label,
  logKinds,
  projectStates,
  uid,
  type Context,
  type Item,
  type Project,
} from './model'
import { Minus, ArrowRight, Folder, Plus, Pencil, X, Check, Flag } from './icons'
import { CheckButton, Modal, QuickAdd } from './ui'
import { SceneSlot } from './PlannerScene'

const plans = {
  'One-day build': [
    'Define the smallest useful version',
    'Build the main workflow',
    'Test it with one person',
    'Publish a demo and ask for feedback',
  ],
  'Startup experiment': [
    'Write down the assumption to test',
    'Interview three potential customers',
    'Run a small test with a clear success metric',
    'Review the evidence and decide what to change',
  ],
  Blank: [],
}
type State = Project['status']
const short = (date: string) => label(date, { day: 'numeric', month: 'short' })
export function Projects({
  ctx,
  selectedId,
  select,
}: {
  ctx: Context
  selectedId: string
  select: (id: string) => void
}) {
  const { p, today, commit, update, openDay } = ctx
  const all = p.projects
  const chosen = all.find((x) => x.id === selectedId)
  const [tab, setTab] = useState<State>(chosen?.status ?? 'Open')
  const [dialog, show] = useState('')
  const [template, choose] = useState<keyof typeof plans>('One-day build')
  const [dueOverride, setDueOverride] = useState<string>()
  const [kind, setKind] = useState<(typeof logKinds)[number]>('Update')
  const list = all
    .filter((x) => x.status === tab)
    .sort((a, b) => (a.due || '~').localeCompare(b.due || '~'))
  const current = list.find((x) => x.id === selectedId) ?? list[0]
  const tasks = new Map<string, { day: string; task: Item }>()
  for (const [day, record] of Object.entries(p.days))
    for (const task of record.tasks) tasks.set(task.id, { day, task })
  const linked = (step: Project['steps'][number]) => (step.taskId ? tasks.get(step.taskId) : undefined)
  const completed = (project: Project) =>
    project.steps.filter((step) => (linked(step)?.task ?? step).done).length
  const patch = (change: Partial<Project>) => all.map((x) => (x === current ? { ...x, ...change } : x))
  function changeStatus(status: State) {
    const log =
      status === 'Shipped'
        ? [
            { id: uid(), date: today, kind: 'Launch' as const, body: 'Shipped ' + current.title },
            ...current.log,
          ]
        : current.log
    commit({ projects: patch({ status, log }) }, current.title + ' · ' + status)
    setTab(status)
    select(current.id)
  }
  const metric = current?.metric
  const adjust = (by: number) => {
    if (metric) update({ projects: patch({ metric: { ...metric, value: metric.value + by } }) })
  }
  const total = all.filter((x) => x.status === 'Open').length
  return (
    <div className="projects">
      <section className="project-banner">
        <SceneSlot />
        <span className="project-stamp">
          <Folder size={17} /> Projects
        </span>
        <h2>
          {total} open<span>.</span>
        </h2>
        <div className="project-summary">
          {all.filter((x) => x.status === 'Shipped').length} shipped ·{' '}
          {all.filter((x) => x.status === 'Open' && x.due === today).length} due today
        </div>
        <button
          className="primary"
          onClick={() => {
            setDueOverride(undefined)
            choose('One-day build')
            show('new')
          }}
        >
          <Plus size={17} />
          New project
        </button>
      </section>
      <section className="project-shelf">
        <div className="project-tabs">
          {projectStates.map((state) => (
            <button key={state} aria-pressed={state === tab} onClick={() => setTab(state)}>
              {state}
            </button>
          ))}
        </div>
        <div className="project-index">
          {list.map((x) => (
            <button
              key={x.id}
              aria-current={current === x ? 'true' : undefined}
              onClick={() => {
                select(x.id)
                setKind('Update')
              }}
            >
              <strong>{x.title}</strong>
              <small>
                {completed(x)}/{x.steps.length} steps{' '}
                {x.due && x.status === 'Open'
                  ? ' · ' + (x.due < today ? 'Overdue · ' : '') + short(x.due)
                  : ''}
              </small>
              <progress
                value={completed(x)}
                max={x.steps.length || 1}
                aria-label={x.title + ' progress'}
              />
            </button>
          ))}
          {!list.length && <p>No {tab.toLowerCase()} projects.</p>}
        </div>
      </section>
      {current ? (
        <section key={current.id} className="project-detail">
          <div className="project-line">
            <span className="project-stamp">
              <Flag size={16} />
              {current.status}
              {current.due && current.status === 'Open'
                ? ' · ' + (current.due < today ? 'Overdue ' : 'Due ') + short(current.due)
                : ''}
            </span>
            <button
              onClick={() => {
                setDueOverride(undefined)
                show('edit')
              }}
            >
              <Pencil size={16} />
              Edit project
            </button>
          </div>
          <h2>{current.title}</h2>
          {current.outcome && <p>{current.outcome}</p>}
          {metric && (
            <div className="project-metric">
              <div className="project-line">
                <strong>{metric.name}</strong>
                <div className="project-actions">
                  <button
                    className="round"
                    aria-label="Decrease metric"
                    disabled={!metric.value}
                    onClick={() => adjust(-1)}
                  >
                    <Minus size={15} />
                  </button>
                  <output>
                    {metric.value} / {metric.target}
                  </output>
                  <button
                    className="round"
                    aria-label="Increase metric"
                    disabled={metric.value >= 999999999}
                    onClick={() => adjust(1)}
                  >
                    <Plus size={15} />
                  </button>
                </div>
              </div>
              <progress
                value={Math.min(metric.value, metric.target)}
                max={metric.target}
                aria-label={metric.name}
              />
            </div>
          )}
          <div className="project-actions">
            {projectStates
              .filter((s) => s !== tab)
              .map((state) => (
                <button
                  className={state === 'Parked' ? 'secondary' : 'primary'}
                  key={state}
                  onClick={() => changeStatus(state)}
                >
                  {state === 'Shipped' ? (
                    <>
                      <Check size={16} />
                      Mark shipped
                    </>
                  ) : state === 'Open' ? (
                    'Reopen'
                  ) : (
                    'Park project'
                  )}
                </button>
              ))}
          </div>
          <div className="project-line">
            <h3>Next steps</h3>
            <small>
              {completed(current)} of {current.steps.length} done
            </small>
          </div>
          <div>
            {current.steps.map((step) => {
              const link = linked(step)
              const entry = link?.task ?? step
              return (
                <div className="project-step" key={step.id}>
                  <CheckButton
                    entry={entry}
                    toggle={() => {
                      if (link) {
                        const day = p.days[link.day]
                        update({
                          days: {
                            ...p.days,
                            [link.day]: {
                              ...day,
                              tasks: day.tasks.map((t) => (t === entry ? { ...t, done: !t.done } : t)),
                            },
                          },
                        })
                      } else
                        update({
                          projects: patch({
                            steps: current.steps.map((s) => (s === step ? { ...s, done: !s.done } : s)),
                          }),
                        })
                    }}
                  />
                  <span className={entry.done ? 'project-done' : ''}>{entry.title}</span>
                  {link ? (
                    <button
                      aria-label={'Open scheduled task for ' + entry.title}
                      onClick={() => openDay(link.day)}
                    >
                      {link.day === today ? 'Today' : short(link.day)}
                      <ArrowRight size={14} />
                    </button>
                  ) : !entry.done && tab === 'Open' ? (
                    <button
                      onClick={() => {
                        const day = p.days[today] ?? emptyDay()
                        const task = item(step.title, undefined, false, current.title)
                        commit(
                          {
                            days: { ...p.days, [today]: { ...day, tasks: [...day.tasks, task] } },
                            projects: patch({
                              steps: current.steps.map((s) =>
                                s === step ? { ...s, taskId: task.id } : s,
                              ),
                            }),
                          },
                          'Added to Today',
                        )
                      }}
                    >
                      + Today
                    </button>
                  ) : null}
                  <button
                    aria-label={'Remove step ' + entry.title}
                    onClick={() =>
                      commit(
                        { projects: patch({ steps: current.steps.filter((s) => s !== step) }) },
                        link ? 'Step removed. Scheduled task kept.' : 'Step removed',
                      )
                    }
                  >
                    <X size={16} />
                  </button>
                </div>
              )
            })}
            <QuickAdd
              placeholder="Add a next step"
              add={(title) => update({ projects: patch({ steps: [...current.steps, item(title)] }) })}
            />
          </div>
          <h3>Project log</h3>
          <div className="project-tabs">
            {logKinds.map((k) => (
              <button key={k} aria-pressed={k === kind} onClick={() => setKind(k)}>
                {k}
              </button>
            ))}
          </div>
          <form
            className="project-entry"
            onSubmit={(e) => {
              e.preventDefault()
              const input = e.currentTarget.elements.namedItem('body') as HTMLTextAreaElement
              if (!input.value.trim()) return
              update({
                projects: patch({
                  log: [{ id: uid(), kind, date: today, body: input.value.trim() }, ...current.log],
                }),
              })
              input.value = ''
            }}
          >
            <textarea
              name="body"
              aria-label="Log entry"
              rows={2}
              placeholder={
                {
                  Update: 'What did you build today?',
                  Decision: 'What did you decide, and why?',
                  Feedback: 'What did a customer tell you?',
                  Launch: 'What went live? Add a link or results.',
                }[kind]
              }
            />
            <button className="secondary">Save entry</button>
          </form>
          {current.log.map((entry) => (
            <div className="project-event" key={entry.id}>
              <div className="project-line">
                <small>
                  {entry.kind} · {short(entry.date)}
                </small>
                <button
                  aria-label="Remove log entry"
                  onClick={() =>
                    commit(
                      { projects: patch({ log: current.log.filter((l) => l !== entry) }) },
                      'Entry removed',
                    )
                  }
                >
                  <X size={16} />
                </button>
              </div>
              <p>{entry.body}</p>
            </div>
          ))}
        </section>
      ) : (
        <section className="project-empty">
          <Flag size={30} />
          <h2>
            {tab === 'Open'
              ? 'What will you ship next?'
              : tab === 'Parked'
                ? 'Ideas for later'
                : 'Your launches'}
          </h2>
          <p>
            {tab === 'Open'
              ? 'Start a one-day build, test a startup idea or plan your own steps.'
              : tab === 'Parked'
                ? 'Park a project to keep its notes and come back when you’re ready.'
                : 'Mark a project shipped to keep a record of the launch here.'}
          </p>
        </section>
      )}
      {dialog && (dialog === 'new' || current) && (
        <Modal title={dialog === 'new' ? 'New project' : 'Edit project'} close={() => show('')}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const data = new FormData(e.currentTarget)
              const name = String(data.get('metric')).trim()
              const fields = {
                metric: name
                  ? { name, target: Number(data.get('target')), value: Number(data.get('value')) }
                  : undefined,
                title: String(data.get('title')).trim(),
                outcome: String(data.get('outcome')).trim(),
                due: String(data.get('due')),
              }
              if (!fields.title) return
              if (dialog === 'new') {
                const project: Project = {
                  ...fields,
                  id: uid(),
                  status: 'Open',
                  steps: plans[template].map((t) => item(t)),
                  log: [],
                }
                update({ projects: [project, ...all] })
                setTab('Open')
                setKind('Update')
                select(project.id)
              } else update({ projects: patch(fields) })
              show('')
            }}
          >
            <label>
              Project name
              <input
                required
                pattern=".*\S.*"
                maxLength={120}
                name="title"
                defaultValue={dialog === 'edit' ? current.title : ''}
                placeholder="e.g. Studio booking app"
              />
            </label>
            <label>
              Success looks like
              <textarea
                name="outcome"
                rows={2}
                defaultValue={dialog === 'edit' ? current.outcome : ''}
                placeholder="Get 5 studios to book a demo"
              />
            </label>
            {dialog === 'new' && (
              <div className="project-tabs">
                {(Object.keys(plans) as (keyof typeof plans)[]).map((t) => (
                  <button type="button" key={t} aria-pressed={template === t} onClick={() => choose(t)}>
                    {t}
                  </button>
                ))}
              </div>
            )}
            <label>
              Target date
              <input
                type="date"
                min="1000-01-01"
                max="9999-12-31"
                name="due"
                onChange={(e) => setDueOverride(e.target.value)}
                value={
                  dueOverride ??
                  (dialog === 'edit' ? current.due : template === 'One-day build' ? today : '')
                }
              />
            </label>
            <details className="metric-settings" open={dialog === 'edit' && !!metric}>
              <summary>Track a number</summary>
              <label>
                Metric name
                <input
                  name="metric"
                  maxLength={60}
                  placeholder="e.g. Paid pilots"
                  defaultValue={dialog === 'edit' ? metric?.name : ''}
                />
              </label>
              <div>
                <label>
                  Current
                  <input
                    name="value"
                    type="number"
                    required
                    min={0}
                    max={999999999}
                    defaultValue={dialog === 'edit' ? (metric?.value ?? 0) : 0}
                  />
                </label>
                <label>
                  Goal
                  <input
                    name="target"
                    required
                    type="number"
                    min={1}
                    max={999999999}
                    defaultValue={dialog === 'edit' ? (metric?.target ?? 5) : 5}
                  />
                </label>
              </div>
              {dialog === 'edit' && metric && <small>Clear the metric name to stop tracking it.</small>}
            </details>
            <button className="primary">{dialog === 'new' ? 'Create project' : 'Save project'}</button>
            {dialog === 'edit' && (
              <button
                type="button"
                onClick={() => {
                  commit(
                    { projects: all.filter((x) => x !== current) },
                    'Project removed. Scheduled tasks kept.',
                  )
                  show('')
                }}
              >
                Delete project
              </button>
            )}
          </form>
        </Modal>
      )}
    </div>
  )
}
