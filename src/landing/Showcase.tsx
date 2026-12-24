import { useState, useRef, type PointerEvent, type CSSProperties } from 'react'
import { Check, Clock3, Droplet, Moon, Plus, Minus, NotebookPen, Pencil, Devices } from '../icons'
import { Thread, CameraSketch, Print } from './Threads'
import { QRCodeSVG } from 'qrcode.react'

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(n, hi))
type Point = { x: number; y: number }

// Only the small handles capture touch. The rest of each preview scrolls the page.
function Grip({
  label,
  move,
  drop,
  cancel,
  tap,
  nudge,
}: {
  label: string
  move: (delta: Point) => void
  drop: (delta: Point) => void
  cancel: () => void
  tap: () => void
  nudge: (x: number, y: number) => void
}) {
  const start = useRef<Point | null>(null)
  const moved = useRef(false)
  function delta(e: PointerEvent) {
    const origin = start.current!
    const x = e.clientX - origin.x,
      y = e.clientY - origin.y
    if (Math.abs(x) + Math.abs(y) > 5) moved.current = true
    return { x, y }
  }
  return (
    <button
      className="demo-grip"
      aria-label={label}
      title={label + ' · drag or use arrows'}
      onPointerDown={(e) => {
        if (e.button !== 0 || !e.isPrimary) return
        start.current = { x: e.clientX, y: e.clientY }
        moved.current = false
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        if (!start.current || !e.isPrimary) return
        const d = delta(e)
        if (moved.current) move(d)
      }}
      onPointerUp={(e) => {
        if (!start.current || !e.isPrimary) return
        const d = delta(e)
        start.current = null
        if (moved.current) drop(d)
      }}
      onLostPointerCapture={() => {
        if (start.current) {
          cancel()
          start.current = null
        }
      }}
      onClick={(e) => {
        if (!e.detail || !moved.current) tap()
      }}
      onKeyDown={(e) => {
        if (!e.key.startsWith('Arrow')) return
        e.preventDefault()
        nudge(
          Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft'),
          Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp'),
        )
      }}
    >
      <svg width="22" height="16" viewBox="0 0 22 16" fill="currentColor" aria-hidden="true">
        {[5, 11, 17].map((x) => (
          <g key={x}>
            <circle cx={x} cy="5" r="1.5" />
            <circle cx={x} cy="11" r="1.5" />
          </g>
        ))}
      </svg>
    </button>
  )
}
function Reset({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      className="demo-reset"
      onClick={onClick}
      aria-label={'Reset ' + label + ' demo'}
      title="Reset demo"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 3v5h5M3 8a7 7 0 1 1 1 6" />
      </svg>
    </button>
  )
}
const widgets = ['Plan', 'Water', 'Sleep', 'Counter']
const icons = [Clock3, Droplet, Moon, NotebookPen]
export function DashboardDemo() {
  const [order, sort] = useState([0, 1, 2, 3])
  const [large, expand] = useState(-1)
  const [water, drink] = useState(5)
  const [count, increment] = useState(3)
  const [done, check] = useState([true, false, false])
  const [name, rename] = useState('Walks')
  const [editing, edit] = useState(false)
  const [drag, lift] = useState<(Point & { id: number }) | null>(null)
  const [message, say] = useState('')
  const grid = useRef<HTMLDivElement>(null)
  const big = order.indexOf(large)
  function swap(a: number, b: number) {
    if (b >= 0 && b < 4 && a !== b) {
      sort(order.map((v, i) => (i === a ? order[b] : i === b ? order[a] : v)))
      say(widgets[order[a]] + ' moved to position ' + (b + 1))
    }
    lift(null)
  }
  return (
    <section className="story wrap" id="features" aria-labelledby="daily-title">
      <Thread object="coil" reverse />
      <div className="story-copy reveal">
        <div className="kicker">Custom dashboard</div>
        <h2 id="daily-title">
          Your day.
          <br />
          <em>Your layout.</em>
        </h2>
        <p>Resize your widgets, swap their places and make a card for anything you track.</p>
        <button
          className="story-action"
          onClick={() => {
            sort([order[2], order[0], order[3], order[1]])
            say('Widgets rearranged')
          }}
        >
          <svg
            width="19"
            height="19"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M2 3h9v5H2zM14 3h4v5h-4zM2 11h4v6H2zM9 11h9v6H9z" />
          </svg>
          Shuffle layout
        </button>
      </div>
      <div className="demo-stage daily-demo reveal">
        <div className="studio-frame">
          <div className="demo-toolbar">
            <strong>Today</strong>
            <button className="demo-add" onClick={() => edit(true)}>
              <Plus size={16} />
              New card
            </button>
            <Reset
              label="dashboard"
              onClick={() => {
                sort([0, 1, 2, 3])
                expand(-1)
                drink(5)
                increment(3)
                check([true, false, false])
                rename('Walks')
                edit(false)
                say('Dashboard reset')
              }}
            />
          </div>
          <div
            ref={grid}
            className="demo-grid"
            style={
              {
                '--split': big === -1 ? '50%' : big % 2 ? '41%' : '59%',
                '--row': big === -1 ? '50%' : big < 2 ? '56%' : '44%',
              } as CSSProperties
            }
          >
            {widgets.map((key, id) => {
              const i = order.indexOf(id),
                Icon = icons[id],
                held = drag?.id === id
              const title = ['My plan', 'Water', 'Sleep', name][id]
              return (
                <div
                  className={'demo-widget widget-' + id}
                  key={key}
                  data-column={i % 2}
                  data-row={Math.floor(i / 2)}
                  data-lift={held}
                  inert={editing}
                  style={
                    held
                      ? { transform: 'translate(' + drag.x + 'px,' + drag.y + 'px) rotate(-3deg)' }
                      : undefined
                  }
                >
                  <div className="widget-face">
                    <Grip
                      label={'Move ' + key + ' widget'}
                      move={(d) => lift({ ...d, id })}
                      cancel={() => lift(null)}
                      tap={() => swap(i, (i + 1) % 4)}
                      nudge={(x, y) => swap(i, i + x + 2 * y)}
                      drop={({ x, y }) => {
                        const { clientWidth: w, clientHeight: h } = grid.current!
                        const col = clamp((i % 2) + Math.round(x / (w / 2)), 0, 1),
                          row = clamp(Math.floor(i / 2) + Math.round(y / (h / 2)), 0, 1)
                        swap(i, row * 2 + col)
                      }}
                    />
                    <div className="widget-label">
                      <Icon size={17} />
                      <span>{title}</span>
                    </div>
                    {id === 0 && (
                      <div className="demo-tasks">
                        {['Send pitch', 'Photo walk', 'Edit photos'].map((task, j) => (
                          <button
                            key={task}
                            aria-pressed={done[j]}
                            onClick={() => check(done.map((v, k) => (k === j ? !v : v)))}
                          >
                            <span>{done[j] && <Check size={12} />}</span>
                            {task}
                          </button>
                        ))}
                      </div>
                    )}
                    {id === 1 && (
                      <button
                        className="water-demo"
                        aria-label={
                          water + '/8 · ' + (water === 8 ? 'Reset water' : 'Add a glass of water')
                        }
                        onClick={() => drink((water + 1) % 9)}
                      >
                        <span className="beaker">
                          <span style={{ height: (water / 8) * 100 + '%' }} />
                        </span>
                        <span>
                          {water}
                          <small>/8</small>
                        </span>
                      </button>
                    )}
                    {id === 2 && (
                      <div className="sleep-demo">
                        <span>
                          7.5<small> h</small>
                        </span>
                        <div>
                          {[52, 72, 46, 96, 62, 75, 85].map((h, k) => (
                            <i key={k} style={{ height: h + '%', animationDelay: k * 60 + 'ms' }} />
                          ))}
                        </div>
                      </div>
                    )}
                    {id === 3 && (
                      <div className="tally-demo">
                        <button
                          aria-label="Decrease count"
                          onClick={() => increment(Math.max(0, count - 1))}
                        >
                          <Minus size={15} />
                        </button>
                        <span key={count}>{count}</span>
                        <button
                          aria-label="Increase count"
                          onClick={() => increment(Math.min(99, count + 1))}
                        >
                          <Plus size={15} />
                        </button>
                      </div>
                    )}
                    <button
                      className="grow-demo"
                      aria-label={'Resize ' + key + ' widget'}
                      aria-pressed={large === id}
                      onClick={() => expand(id === large ? -1 : id)}
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 14 14"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path d="M2 12L12 2M8 12l4-4" />
                      </svg>
                    </button>
                  </div>
                </div>
              )
            })}
            {editing && (
              <form
                className="demo-form"
                onKeyDown={(e) => {
                  if (e.key === 'Escape') edit(false)
                }}
                onSubmit={(e) => {
                  e.preventDefault()
                  const title = String(new FormData(e.currentTarget).get('name')).trim()
                  if (!title) return
                  rename(title)
                  increment(0)
                  edit(false)
                  expand(3)
                  swap(order.indexOf(3), 0)
                  say('Created counter for ' + title)
                }}
              >
                <label>
                  New counter card
                  <input
                    autoFocus
                    name="name"
                    placeholder="Coffee cups"
                    maxLength={20}
                    required
                    pattern=".*\S.*"
                  />
                </label>
                <div>
                  <button type="button" onClick={() => edit(false)}>
                    Cancel
                  </button>
                  <button className="demo-add">Create card</button>
                </div>
              </form>
            )}
          </div>
          <span className="demo-live" role="status">
            {message}
          </span>
          <div className="demo-caption">Drag the dots. Tap a corner to resize.</div>
        </div>
      </div>
    </section>
  )
}

const papers = ['#ffdf86', '#a0e4c5', '#ffad86', '#c6b2ff']
const notes = [
  { x: 6, y: 8, text: 'Photo walk\nSunday at 7', color: 0 },
  { x: 58, y: 23, text: 'Puddles & neon signs', color: 1 },
  { x: 16, y: 60, text: 'Six frames. One tiny zine.', color: 2 },
]
export function BoardDemo() {
  const [items, set] = useState(notes)
  const [moving, drag] = useState<(Point & { id: number }) | null>(null)
  const [selected, pick] = useState(0)
  const [arranged, arrange] = useState(false)
  const plane = useRef<HTMLDivElement>(null)
  const last = useRef<HTMLTextAreaElement>(null)
  const positions = items.map((n, i) => (i === moving?.id ? { ...n, ...moving } : n))
  function patch(i: number, changes: Partial<(typeof notes)[number]>) {
    set((prev) => prev.map((n, j) => (i === j ? { ...n, ...changes } : n)))
  }
  function point(id: number, { x, y }: Point) {
    const el = plane.current!
    return {
      id,
      x: clamp(items[id].x + (x * 100) / el.clientWidth, 1, 63),
      y: clamp(items[id].y + (y * 100) / el.clientHeight, 1, 64),
    }
  }
  return (
    <section className="story wrap board-story" id="board" aria-labelledby="board-title">
      <Thread object="fold" />
      <div className="story-copy reveal">
        <div className="kicker">Idea board</div>
        <h2 id="board-title">
          From a walk
          <br />
          <em>to a photo zine.</em>
        </h2>
        <p>
          Turn a Sunday photo walk into a little book. Edit a note, add a shot idea or rearrange the
          sequence.
        </p>
        <button
          className="story-action"
          onClick={() => {
            const layout = arranged
              ? [
                  [6, 8],
                  [58, 23],
                  [16, 60],
                  [63, 63],
                ]
              : [
                  [57, 6],
                  [5, 22],
                  [55, 60],
                  [6, 63],
                ]
            set(items.map((n, i) => ({ ...n, x: layout[i][0], y: layout[i][1] })))
            arrange(!arranged)
          }}
        >
          <Pencil />
          Rearrange ideas
        </button>
      </div>
      <div className="demo-stage board-demo reveal">
        <div className="studio-frame">
          <div className="demo-toolbar">
            <strong>Sunday walk</strong>
            <button
              className="demo-add"
              disabled={items.length === 4}
              onClick={() => {
                set([...items, { x: arranged ? 6 : 63, y: 63, text: '', color: 3 }])
                pick(3)
                requestAnimationFrame(() => last.current?.focus({ preventScroll: true }))
              }}
            >
              <Plus size={16} />
              Sticky note
            </button>
            <Reset
              label="board"
              onClick={() => {
                set(notes)
                arrange(false)
                pick(0)
              }}
            />
          </div>
          <div
            className="demo-plane"
            ref={plane}
            data-arranged={arranged}
            data-extra={items.length === 4}
          >
            <CameraSketch />
            <Print />
            <svg
              className="demo-wires"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {positions.slice(1).map((b, i) => {
                const a = positions[i],
                  x = a.x + 18,
                  y = a.y + 17,
                  r = b.x + 18,
                  s = b.y + 17
                return (
                  <path
                    key={i}
                    d={`M${x} ${y} C${(x + r) / 2} ${y} ${(x + r) / 2} ${s} ${r} ${s}`}
                    stroke={papers[a.color]}
                    fill="none"
                    strokeWidth="0.58"
                    pathLength="1"
                  />
                )
              })}
            </svg>

            {positions.map((n, i) => (
              <div
                key={i}
                className="demo-paper"
                data-lift={moving?.id === i}
                data-picked={selected === i}
                style={
                  {
                    '--x': n.x + 'cqw',
                    '--y': n.y + 'cqh',
                    backgroundColor: papers[n.color],
                    '--tilt': [-5, 5, -2, 4][i] + 'deg',
                  } as CSSProperties
                }
                onPointerDown={() => pick(i)}
                onFocus={() => pick(i)}
              >
                <Grip
                  label={'Move sticky ' + (i + 1)}
                  move={(d) => drag(point(i, d))}
                  drop={(d) => {
                    const { x, y } = point(i, d)
                    patch(i, { x, y })
                    drag(null)
                  }}
                  cancel={() => drag(null)}
                  tap={() => patch(i, { color: (n.color + 1) % papers.length })}
                  nudge={(x, y) => {
                    const pt = point(i, { x: x * 16, y: y * 16 })
                    patch(i, { x: pt.x, y: pt.y })
                  }}
                />
                <textarea
                  ref={i === 3 ? last : null}
                  aria-label={'Sticky note ' + (i + 1)}
                  value={n.text}
                  placeholder="Your idea…"
                  maxLength={85}
                  spellCheck={false}
                  onChange={(e) => patch(i, { text: e.target.value })}
                />
              </div>
            ))}
          </div>
          <div className="demo-caption">Drag the dots to move. Tap them to recolor.</div>
        </div>
      </div>
    </section>
  )
}

export function PairPreview({ phone = false }: { phone?: boolean }) {
  return (
    <div className={phone ? 'pair-camera' : 'pair-window'} aria-hidden="true">
      <div className="pair-symbol">
        <QRCodeSVG
          value="Luup pairing demo only"
          size={145}
          marginSize={3}
          fgColor="#201611"
          bgColor="#fff9f0"
        />
      </div>
      {phone ? (
        <>
          <span className="sensor" /> <span className="shutter" />
        </>
      ) : (
        <strong>Pair device</strong>
      )}
    </div>
  )
}
export function PairControl({
  phase,
  done,
  onScan,
}: {
  done: boolean
  phase: 'ready' | 'scan' | 'linked'
  onScan: () => void
}) {
  return (
    <div className="pair-control">
      <button className="story-action" onClick={onScan} disabled={phase === 'scan'}>
        <Devices />
        {phase === 'linked' ? 'Reset demo' : phase === 'scan' ? 'Scanning…' : 'Simulate QR scan'}
      </button>
      <span role="status">
        {phase === 'linked'
          ? done
            ? 'Task completed on both devices.'
            : 'Paired in demo. Try the task.'
          : phase === 'scan'
            ? 'Linking demo devices…'
            : 'Demo only · no camera needed'}
      </span>
    </div>
  )
}
