import { useState, useRef, type ReactNode, type PointerEvent } from 'react'
import { tones, uid, type Tile, type Tone, type Context, type Workspace } from './model'
import { Checklist, Heading, Modal } from './ui'
import { Plus, Minus, Settings2, NotebookPen, Check } from './icons'

const labels: Record<string, string> = {
  hero: 'Day overview',
  capture: 'Clear your head',
  top: 'Top 3',
  plan: 'Today’s plan',
  water: 'Water',
  sleep: 'Sleep',
  move: 'Move',
  habits: 'Habits',
  reading: 'Reading',
  list: 'The list',
  streaks: 'Streaks',
  journal: 'One line a day',
}
export const colors: Record<Tone, string> = {
  Apricot: '#ffad7e',
  Butter: '#ffe48a',
  Mint: '#96e4bf',
  Sky: '#99d5ff',
  Lilac: '#cab4fc',
  Rose: '#ffaec0',
}
export function Swatches({ tone, set }: { tone: Tone; set: (t: Tone) => void }) {
  return (
    <div className="tones">
      {tones.map((t) => (
        <button
          type="button"
          key={t}
          style={{ background: colors[t] }}
          aria-label={t}
          aria-pressed={tone === t}
          onClick={() => set(t)}
        >
          {tone === t && <Check />}
        </button>
      ))}
    </div>
  )
}

function Custom({ tile, patch }: { tile: Tile; patch: (p: Partial<Tile>) => void }) {
  return (
    <section className="my-card" style={{ '--accent': colors[tile.tone] } as React.CSSProperties}>
      <Heading icon={NotebookPen} title={tile.title} />
      {tile.kind === 'text' ? (
        <textarea
          aria-label={tile.title}
          placeholder="Write something…"
          rows={5}
          value={tile.body}
          onChange={(e) => patch({ body: e.target.value })}
        />
      ) : tile.kind === 'counter' ? (
        <div className="count-up">
          <button
            className="round"
            disabled={!tile.count}
            aria-label={'Decrease ' + tile.title}
            onClick={() => patch({ count: tile.count - 1 })}
          >
            <Minus />
          </button>
          <strong>{tile.count}</strong>
          <button
            className="round primary"
            aria-label={'Increase ' + tile.title}
            onClick={() => patch({ count: tile.count + 1 })}
          >
            <Plus />
          </button>
        </div>
      ) : (
        <Checklist
          items={tile.items}
          save={(items) => patch({ items })}
          placeholder={'Add to ' + tile.title}
        />
      )}
    </section>
  )
}
const limit = (n: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(n)))
export function Dashboard({ ctx, widgets }: { ctx: Context; widgets: Record<string, ReactNode> }) {
  const space = ctx.p.workspace
  const [edit, editing] = useState(false)
  const [dialog, setDialog] = useState('')
  const [draft, setDraft] = useState<Tile | null>(null)
  const [drag, setDrag] = useState<{ id: string; over: string } | null>(null)
  const [preview, size] = useState<Workspace['sizes'][number] | null>(null)
  const defaults = Object.keys(labels)
  const all = [...defaults, ...space.cards.map((c) => c.id)]
  const compact = matchMedia('(max-width:780px)').matches
  const standard = compact ? ['hero', 'plan', 'top', 'capture', ...defaults.slice(4)] : defaults
  const order = space.order.length ? space.order.filter((id) => all.includes(id)) : standard
  const layout = edit || space.order.length > 0
  const title = (id: string) => space.cards.find((c) => c.id === id)?.title || labels[id]
  const save = (change: Partial<Workspace>, msg?: string) => {
    const patch = { workspace: { ...space, ...change } }
    if (msg) ctx.commit(patch, msg)
    else ctx.update(patch)
  }
  const spec = (id: string) =>
    space.sizes.find((s) => s.id === id) ?? {
      id,
      width: id === 'hero' ? 5 : id === 'top' ? 3 : 4,
      height: 0,
    }
  const resize = (next: Workspace['sizes'][number]) =>
    save({ sizes: [...space.sizes.filter((s) => s.id !== next.id), next], order })
  function move(id: string, to: number) {
    if (to < 0 || to >= order.length) return
    const next = order.filter((k) => k !== id)
    next.splice(to, 0, id)
    save({ order: next })
  }
  const latestLayout = useRef({ move, resize, order })
  latestLayout.current = { move, resize, order }
  function gesture(e: PointerEvent<HTMLButtonElement>, id: string, resizing = false) {
    if (e.button !== 0) return
    const handle = e.currentTarget,
      box = handle.closest<HTMLElement>('.tile')!,
      rect = box.getBoundingClientRect()
    const startY = e.clientY + scrollY,
      startX = e.clientX
    const unit = box.parentElement!.clientWidth / 12
    handle.setPointerCapture(e.pointerId)
    let over = id,
      latest = spec(id)
    function clear() {
      handle.onpointermove =
        handle.onlostpointercapture =
        handle.onpointerup =
        handle.onpointercancel =
          null
      setDrag(null)
      size(null)
    }
    handle.onpointermove = (ev) => {
      const dy = ev.clientY + scrollY - startY
      if (resizing) {
        latest = {
          id,
          width: compact ? latest.width : limit(spec(id).width + (ev.clientX - startX) / unit, 3, 12),
          height: limit(rect.height + dy - 48, 140, 820),
        }
        size(latest)
      } else {
        if (ev.clientY < 90 || ev.clientY > innerHeight - 65)
          window.scrollBy(0, ev.clientY < 90 ? -32 : 32)
        over =
          document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>('.tile')?.dataset.id ??
          id
        setDrag({ id, over })
      }
    }
    handle.onpointercancel = handle.onlostpointercapture = clear
    handle.onpointerup = () => {
      clear()
      const current = latestLayout.current
      if (!current.order.includes(id)) return
      if (
        resizing &&
        latest !== spec(id) &&
        (latest.height !== spec(id).height || latest.width !== spec(id).width)
      )
        current.resize(latest)
      else if (over !== id) current.move(id, current.order.indexOf(over))
    }
  }
  function create() {
    setDraft({ id: uid(), title: '', tone: 'Apricot', kind: 'text', body: '', items: [], count: 0 })
  }
  const stored = space.cards.find((c) => c.id === dialog)
  const chosen = spec(dialog)
  return (
    <>
      <div className="dashboard-tools" data-edit={edit}>
        {edit && (
          <>
            <button onClick={() => setDialog('add')}>
              <Plus />
              Add widget
            </button>
            <button onClick={create}>New card</button>
            <button
              onClick={() =>
                save({ order: [], sizes: [] }, 'Layout reset. Custom cards are in Add widget.')
              }
            >
              Reset
            </button>
          </>
        )}
        <button aria-label={edit ? 'Finish editing' : 'Edit dashboard'} onClick={() => editing(!edit)}>
          {edit ? (
            <>
              <Check />
              Done
            </>
          ) : (
            <>
              <Settings2 />
              Edit dashboard
            </>
          )}
        </button>
      </div>
      <div className={layout ? 'tile-grid' : 'dashboard'}>
        {order.map((id, i) => {
          const tile = space.cards.find((c) => c.id === id)
          const content = tile ? (
            <Custom
              tile={tile}
              patch={(patch) =>
                save({ cards: space.cards.map((c) => (c.id === id ? { ...c, ...patch } : c)) })
              }
            />
          ) : (
            widgets[id]
          )

          const dims = preview?.id === id ? preview : spec(id)
          return (
            <div
              key={id}
              data-id={id}
              data-sized={preview?.id === id || space.sizes.some((s) => s.id === id)}
              className={layout ? 'tile' : 'tile-default'}
              data-over={drag?.over === id}
              data-drag={drag?.id === id}
              style={
                {
                  '--basis': (dims.width * 100) / 12 + '%',
                  '--tall': dims.height + 'px',
                } as React.CSSProperties
              }
            >
              {edit && (
                <div className="tile-tools">
                  <button
                    className="grip"
                    aria-label={'Move ' + title(id)}
                    onPointerDown={(e) => gesture(e, id)}
                    onKeyDown={(e) => {
                      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
                        e.preventDefault()
                        move(id, i + (['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 1))
                      }
                    }}
                  >
                    ⠿ <span>{title(id)}</span>
                  </button>
                  <button aria-label={'Configure ' + title(id)} onClick={() => setDialog(id)}>
                    <Settings2 />
                    Edit
                  </button>
                </div>
              )}
              {content}
              {edit && (
                <button
                  className="resize"
                  aria-label={'Resize ' + title(id)}
                  onPointerDown={(e) => gesture(e, id, true)}
                  onClick={(e) => {
                    if (!e.detail) setDialog(id)
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 18 18">
                    <path d="M3 15L15 3M10 15L15 10" stroke="currentColor" strokeWidth="2" />
                  </svg>
                </button>
              )}
            </div>
          )
        })}
      </div>
      {dialog && (
        <Modal title={dialog === 'add' ? 'Add widget' : title(dialog)} close={() => setDialog('')}>
          {dialog !== 'add' && (
            <>
              <div className="studio-actions">
                <button
                  disabled={order.indexOf(dialog) <= 0}
                  onClick={() => move(dialog, order.indexOf(dialog) - 1)}
                >
                  Move earlier
                </button>
                <button
                  disabled={order.indexOf(dialog) === order.length - 1}
                  onClick={() => move(dialog, order.indexOf(dialog) + 1)}
                >
                  Move later
                </button>
              </div>
              <label>
                Width on desktop · {chosen.width}/12
                <input
                  type="range"
                  min={3}
                  max={12}
                  value={chosen.width}
                  onChange={(e) => resize({ ...chosen, width: +e.target.value })}
                />
              </label>
              <label>
                Minimum height · {chosen.height || 'Auto'}
                <input
                  type="range"
                  min={0}
                  max={820}
                  step={10}
                  value={chosen.height}
                  onChange={(e) => resize({ ...chosen, height: +e.target.value })}
                />
              </label>
              <div className="studio-actions">
                {stored && (
                  <button
                    onClick={() => {
                      setDraft(stored)
                      setDialog('')
                    }}
                  >
                    Edit card
                  </button>
                )}
                <button
                  disabled={order.length === 1}
                  onClick={() => {
                    save({ order: order.filter((k) => k !== dialog) }, 'Widget hidden')
                    setDialog('')
                  }}
                >
                  Hide widget
                </button>
                {stored && (
                  <button
                    onClick={() => {
                      save(
                        {
                          cards: space.cards.filter((c) => c.id !== dialog),
                          order: order.filter((k) => k !== dialog),
                          sizes: space.sizes.filter((s) => s.id !== dialog),
                        },
                        'Card deleted',
                      )
                      setDialog('')
                    }}
                  >
                    Delete card
                  </button>
                )}
              </div>
              <h4>Replace or swap with</h4>
            </>
          )}
          <div className="widget-picker">
            {all
              .filter((k) => (dialog === 'add' ? !order.includes(k) : k !== dialog))
              .map((k) => (
                <button
                  key={k}
                  onClick={() => {
                    save(
                      {
                        order:
                          dialog === 'add'
                            ? [...order, k]
                            : order.map((id) => (id === dialog ? k : id === k ? dialog : id)),
                      },
                      'Layout updated',
                    )
                    setDialog('')
                  }}
                >
                  {title(k)}
                </button>
              ))}
            <button onClick={create}>
              <Plus />
              New custom card
            </button>
          </div>
          <button className="primary" onClick={() => setDialog('')}>
            Done
          </button>
        </Modal>
      )}
      {draft && (
        <Modal title="Custom card" close={() => setDraft(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!draft.title.trim()) return
              const exists = space.cards.some((c) => c.id === draft.id)
              save(
                {
                  cards: exists
                    ? space.cards.map((c) =>
                        c.id === draft.id ? { ...c, title: draft.title, tone: draft.tone } : c,
                      )
                    : [...space.cards, draft],
                  order: exists
                    ? order
                    : dialog && dialog !== 'add'
                      ? order.map((id) => (id === dialog ? draft.id : id))
                      : [draft.id, ...order],
                },
                exists ? 'Card updated' : 'Card added',
              )
              setDraft(null)
              setDialog('')
            }}
          >
            <label>
              Card title
              <input
                required
                maxLength={60}
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
            </label>
            {!space.cards.some((c) => c.id === draft.id) && (
              <div className="studio-actions">
                {(['text', 'checklist', 'counter'] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    aria-pressed={draft.kind === kind}
                    onClick={() => setDraft({ ...draft, kind })}
                  >
                    {kind}
                  </button>
                ))}
              </div>
            )}
            <Swatches tone={draft.tone} set={(tone) => setDraft({ ...draft, tone })} />
            <button className="primary">Save card</button>
          </form>
        </Modal>
      )}
    </>
  )
}
