import { useRef, useState, type PointerEvent } from 'react'
import { tones, uid, type Tone, type BoardNode, type Workspace, type Context } from './model'
import { colors, Swatches } from './Dashboard'
import { Minus, Plus, Pencil, Trash2, NotebookPen } from './icons'

const W = 2400,
  H = 1800
const cap = (n: number, end: number) => Math.max(0, Math.min(Math.round(n), end))
export function Board({ ctx }: { ctx: Context }) {
  const space = ctx.p.workspace
  const { board, links } = space
  const [active, pick] = useState('')
  const [link, connect] = useState('')
  const [tone, paint] = useState<Tone>('Butter')
  const [draw, pen] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [draft, preview] = useState<BoardNode | null>(null)
  const view = useRef<HTMLDivElement>(null)
  const nodes = draft
    ? board.some((n) => n.id === draft.id)
      ? board.map((n) => (n.id === draft.id ? draft : n))
      : [...board, draft]
    : board
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const selected = byId.get(active)
  function save(patch: Partial<Workspace>, msg?: string) {
    const change = { workspace: { ...space, ...patch } }
    if (msg) ctx.commit(change, msg)
    else ctx.update(change)
  }
  function change(id: string, patch: Partial<BoardNode>) {
    save({ board: board.map((n) => (n.id === id ? { ...n, ...patch } : n)) })
  }
  function remove() {
    save(
      {
        board: board.filter((n) => n.id !== active),
        links: links.filter((l) => l.from !== active && l.to !== active),
      },
      'Board item removed',
    )
    pick('')
    connect('')
  }
  function select(id: string) {
    if (link && link !== id && byId.has(link)) {
      const existing = links.find((l) => [l.from, l.to].includes(id) && [l.from, l.to].includes(link))
      save(
        {
          links: existing
            ? links.filter((l) => l !== existing)
            : [...links, { id: uid(), from: link, to: id }],
        },
        existing ? 'Connection removed' : 'Ideas connected',
      )
    }
    connect('')
    pick(id)
  }
  function add(kind: 'sticky' | 'label', body = '') {
    const el = view.current!,
      id = uid()
    const w = 224,
      h = kind === 'sticky' ? 192 : 98
    const x = cap((el.scrollLeft + 18) / zoom, W - w),
      y = cap((el.scrollTop + 20) / zoom, H - h)
    let pos = { x, y }
    const cols = Math.max(1, Math.floor((el.clientWidth / zoom - 20) / 250))
    for (let i = 0; i < board.length + 1; i++) {
      pos = { x: cap(x + (i % cols) * 250, W - w), y: cap(y + Math.floor(i / cols) * 218, H - h) }
      if (!board.some((n) => Math.abs(n.x - pos.x) < 190 && Math.abs(n.y - pos.y) < 145)) break
    }
    const item = { id, kind, body, tone, ...pos, w, h }
    save({ board: [...board, item] })
    pick(id)
    connect('')
    pen(false)
    paint(tones[(tones.indexOf(tone) + 1) % tones.length])
    requestAnimationFrame(() => {
      el.scrollTo({
        left: Math.max(0, pos.x * zoom - el.clientWidth + w * zoom + 24),
        top: Math.max(0, pos.y * zoom - el.clientHeight + h * zoom + 26),
      })
      document.getElementById(id)?.focus({ preventScroll: true })
    })
  }
  function scale(next: number) {
    const el = view.current!,
      left = el.scrollLeft / zoom,
      top = el.scrollTop / zoom
    setZoom(next)
    requestAnimationFrame(() => el.scrollTo({ left: left * next, top: top * next }))
  }
  function pan(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse' || e.button !== 0 || e.target !== e.currentTarget) return
    const el = e.currentTarget,
      viewport = view.current!
    const left = viewport.scrollLeft,
      top = viewport.scrollTop
    el.setPointerCapture(e.pointerId)
    el.onpointermove = (event) =>
      viewport.scrollTo(left + e.clientX - event.clientX, top + e.clientY - event.clientY)
    el.onlostpointercapture = () => {
      el.onpointermove = el.onlostpointercapture = null
    }
  }
  // A cloud refresh may arrive between pointer down and pointer up.
  const latest = useRef({ change, save, board })
  latest.current = { change, save, board }
  function gesture(e: PointerEvent<HTMLElement>, item?: BoardNode, resize = false) {
    if (e.button !== 0 || (!item && !draw)) return
    e.stopPropagation()
    if (item) {
      if (link) {
        select(item.id)
        return
      }
      pick(item.id)
    }
    const el = e.currentTarget,
      rect = el.getBoundingClientRect()
    el.setPointerCapture(e.pointerId)
    const points: number[][] = []
    const id = uid()
    let next: BoardNode | undefined
    function step(p: globalThis.PointerEvent) {
      const dx = (p.clientX - e.clientX) / zoom,
        dy = (p.clientY - e.clientY) / zoom
      if (item) {
        next = resize
          ? {
              ...item,
              w: Math.max(160, cap(item.w + dx, W - item.x)),
              h: Math.max(90, cap(item.h + dy, H - item.y)),
            }
          : { ...item, x: cap(item.x + dx, W - item.w), y: cap(item.y + dy, H - item.h) }
      } else {
        const x = cap((p.clientX - rect.left) / zoom, W - 1),
          y = cap((p.clientY - rect.top) / zoom, H - 1)
        const prev = points.at(-1)
        if (prev && Math.hypot(x - prev[0], y - prev[1]) < 2) return
        points.push([x, y])
        let left = W,
          right = 0,
          top = H,
          bottom = 0
        for (const [a, b] of points) {
          left = Math.min(left, a)
          top = Math.min(top, b)
          right = Math.max(right, a)
          bottom = Math.max(bottom, b)
        }
        next = {
          id,
          kind: 'ink',
          tone,
          body: '',
          x: left,
          y: top,
          w: right - left + 1,
          h: bottom - top + 1,
          points: points.map(([a, b]) => [a - left, b - top]),
        }
      }
      preview(next)
    }
    if (!item) step(e.nativeEvent)
    function clear() {
      el.onpointermove = el.onpointerup = el.onpointercancel = el.onlostpointercapture = null
      preview(null)
    }
    el.onpointermove = step
    el.onpointerup = () => {
      clear()
      if (!next) return
      if (item)
        latest.current.change(item.id, resize ? { w: next.w, h: next.h } : { x: next.x, y: next.y })
      else if (points.length > 1) {
        latest.current.save({ board: [...latest.current.board, next] })
        pick(id)
      }
    }
    el.onpointercancel = el.onlostpointercapture = clear
  }
  return (
    <div className="idea-board">
      <div className="studio-actions board-tools">
        <button onClick={() => add('sticky')}>
          <Plus />
          Sticky note
        </button>
        <button onClick={() => add('label')}>Text</button>
        <button
          aria-pressed={draw}
          onClick={() => {
            pen(!draw)
            pick('')
            connect('')
          }}
        >
          <Pencil />
          Draw
        </button>
        <button
          disabled={!selected}
          aria-pressed={!!link}
          onClick={() => {
            pen(false)
            connect(link ? '' : active)
          }}
        >
          Connect
        </button>
        {ctx.p.notes.length > 0 && (
          <select
            aria-label="Copy note to board"
            value=""
            onChange={(e) => {
              const note = ctx.p.notes.find((n) => n.id === e.target.value)
              if (note) add('sticky', note.body)
            }}
          >
            <option value="" disabled>
              From notes
            </option>
            {ctx.p.notes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.body.slice(0, 36) || 'Untitled'}
              </option>
            ))}
          </select>
        )}
        <div className="board-zoom">
          <button aria-label="Zoom out" disabled={zoom <= 0.25} onClick={() => scale(zoom - 0.25)}>
            <Minus />
          </button>
          <button
            aria-label="Reset board view"
            onClick={() => {
              setZoom(1)
              view.current?.scrollTo(0, 0)
            }}
          >
            {Math.round(zoom * 100)}%
          </button>
          <button aria-label="Zoom in" disabled={zoom >= 2} onClick={() => scale(zoom + 0.25)}>
            <Plus />
          </button>
        </div>
      </div>
      <div className="board-palette">
        <Swatches
          tone={draw ? tone : (selected?.tone ?? tone)}
          set={(color) => {
            paint(color)
            if (selected && !draw) change(active, { tone: color })
          }}
        />
        {selected && (
          <button aria-label="Delete board item" onClick={remove}>
            <Trash2 />
          </button>
        )}
        <small>
          {link
            ? 'Select another item to toggle a connection'
            : draw
              ? 'Draw on the dots · tap Draw to finish'
              : selected
                ? 'Drag the top edge to move'
                : 'Drag to explore · select a card to edit'}
        </small>
      </div>
      <div className="board-window" ref={view} tabIndex={0} role="region" aria-label="Idea canvas">
        <div style={{ width: W * zoom, height: H * zoom, overflow: 'hidden' }}>
          <div
            className="board-plane"
            style={{
              width: W,
              height: H,
              transform: 'scale(' + zoom + ')',
              touchAction: draw ? 'none' : 'auto',
              cursor: draw ? 'crosshair' : 'grab',
            }}
            onPointerDown={(e) => {
              if (draw) gesture(e)
              else {
                pan(e)
                pick('')
                connect('')
              }
            }}
          >
            <svg width={W} height={H} className="wires" aria-hidden="true">
              {links.map((l) => {
                const a = byId.get(l.from),
                  b = byId.get(l.to)
                if (!a || !b) return null
                const x = a.x + a.w / 2,
                  y = a.y + a.h / 2,
                  r = b.x + b.w / 2,
                  s = b.y + b.h / 2
                return (
                  <path
                    key={l.id}
                    d={
                      'M' +
                      x +
                      ' ' +
                      y +
                      ' C' +
                      (x + r) / 2 +
                      ' ' +
                      y +
                      ' ' +
                      (x + r) / 2 +
                      ' ' +
                      s +
                      ' ' +
                      r +
                      ' ' +
                      s
                    }
                    stroke={colors[a.tone]}
                    strokeWidth="3"
                    fill="none"
                  />
                )
              })}
            </svg>
            {!nodes.length && !draw && (
              <div className="board-empty">
                <NotebookPen size={34} />
                <strong>Room to think.</strong>
                <button onClick={() => add('sticky')}>Add your first sticky</button>
              </div>
            )}
            {nodes.map((n) => {
              const style = {
                left: n.x,
                top: n.y,
                width: n.w,
                height: n.h,
                '--paper-tone': colors[n.tone],
                zIndex: n.id === active ? 3 : 1,
                pointerEvents: draw ? 'none' : undefined,
              } as React.CSSProperties
              if (n.kind === 'ink')
                return (
                  <button
                    key={n.id}
                    className="sketch"
                    style={style}
                    data-selected={n.id === active}
                    aria-label="Move drawing"
                    onPointerDown={(e) => gesture(e, n)}
                    onClick={(e) => {
                      if (!e.detail) select(n.id)
                    }}
                  >
                    <svg width={n.w} height={n.h} overflow="visible">
                      <polyline
                        points={n.points?.map((p) => p.join(',')).join(' ')}
                        stroke={colors[n.tone]}
                        strokeWidth={5}
                        fill="none"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                )
              return (
                <div
                  key={n.id}
                  className={'paper ' + n.kind}
                  data-selected={n.id === active}
                  style={style}
                  onPointerDown={(e) => {
                    if (!draw) {
                      e.stopPropagation()
                      select(n.id)
                    }
                  }}
                >
                  <button
                    className="paper-grip"
                    aria-label="Move board item"
                    onPointerDown={(e) => gesture(e, n)}
                    onClick={(e) => {
                      if (!e.detail) select(n.id)
                    }}
                    onKeyDown={(e) => {
                      if (!e.key.startsWith('Arrow')) return
                      e.preventDefault()
                      change(n.id, {
                        x: cap(
                          n.x + (e.key === 'ArrowRight' ? 16 : e.key === 'ArrowLeft' ? -16 : 0),
                          W - n.w,
                        ),
                        y: cap(
                          n.y + (e.key === 'ArrowDown' ? 16 : e.key === 'ArrowUp' ? -16 : 0),
                          H - n.h,
                        ),
                      })
                    }}
                  >
                    ⠿
                  </button>
                  <textarea
                    id={n.id}
                    aria-label={n.kind === 'sticky' ? 'Sticky note text' : 'Board text'}
                    placeholder={n.kind === 'sticky' ? 'A new idea…' : 'Heading'}
                    value={n.body}
                    onFocus={() => pick(n.id)}
                    onChange={(e) => change(n.id, { body: e.target.value })}
                  />
                  <button
                    className="paper-resize"
                    aria-label="Resize board item"
                    onPointerDown={(e) => gesture(e, n, true)}
                    onClick={(e) => {
                      if (!e.detail) change(n.id, { w: n.w > 230 ? 210 : Math.min(320, W - n.x) })
                    }}
                  >
                    ◢
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
