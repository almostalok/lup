import { useEffect, useRef, type ReactNode } from 'react'
import { Check, Plus, X, type LucideIcon } from 'lucide-react'
import type { Item } from './model'

export function Heading({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon
  title: string
  children?: ReactNode
}) {
  return (
    <header className="heading">
      <span>
        <Icon size={14} />
      </span>
      <h2>{title}</h2>
      <div className="meta">{children}</div>
    </header>
  )
}
export function CheckButton({ entry, toggle }: { entry: Item; toggle: () => void }) {
  return (
    <button
      className={'check ' + (entry.done ? 'done' : '')}
      role="checkbox"
      aria-checked={entry.done}
      aria-label={entry.title}
      onClick={toggle}
    >
      {entry.done && <Check size={13} strokeWidth={3} />}
    </button>
  )
}
export function Ring({ value, children }: { value: number; children: ReactNode }) {
  return (
    <div className="ring">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="44" />
        <circle
          cx="50"
          cy="50"
          r="44"
          pathLength="100"
          strokeDasharray={Math.min(100, value) + ' 100'}
        />
      </svg>
      <div>{children}</div>
    </div>
  )
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialog-content">
        <div className="row">
          <h3>{title}</h3>
          <button aria-label="Close" onClick={close}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function QuickAdd({ placeholder, add }: { placeholder: string; add: (title: string) => void }) {
  return (
    <form
      className="quick"
      onSubmit={(e) => {
        e.preventDefault()
        const input = e.currentTarget.elements.namedItem('title') as HTMLInputElement
        if (input.value.trim()) {
          add(input.value.trim())
          input.value = ''
        }
      }}
    >
      <input name="title" placeholder={placeholder} aria-label={placeholder} autoComplete="off" />
      <button aria-label="Add">
        <Plus size={16} />
      </button>
    </form>
  )
}
export function Checklist({
  items,
  save,
  limit,
  placeholder,
}: {
  items: Item[]
  save: (items: Item[]) => void
  limit?: number
  placeholder: string
}) {
  return (
    <div className="checklist">
      {items.map((entry) => {
        const patch = (fields: Partial<Item>) =>
          save(items.map((i) => (i === entry ? { ...i, ...fields } : i)))
        return (
          <div key={entry.id} className="checkrow">
            <CheckButton entry={entry} toggle={() => patch({ done: !entry.done })} />
            <input
              className={entry.done ? 'strike' : ''}
              aria-label="Edit item"
              value={entry.title}
              onChange={(e) => patch({ title: e.target.value })}
              onBlur={() => {
                if (!entry.title.trim()) save(items.filter((i) => i !== entry))
              }}
            />
            <button
              className="delete"
              aria-label={'Remove ' + entry.title}
              onClick={() => save(items.filter((i) => i !== entry))}
            >
              <X size={14} />
            </button>
          </div>
        )
      })}
      {(!limit || items.length < limit) && (
        <QuickAdd
          placeholder={placeholder}
          add={(title) => save([...items, { title, id: crypto.randomUUID(), done: false }])}
        />
      )}
    </div>
  )
}
