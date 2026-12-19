import { useEffect, useRef, type ReactNode } from 'react'
import { Check, Plus, X, type SymbolIcon } from './icons'
import type { Item } from './model'

export function Heading({
  icon: Icon,
  title,
  children,
}: {
  icon: SymbolIcon
  title: string
  children?: ReactNode
}) {
  return (
    <header className="heading">
      <span>
        <Icon size={18} />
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
        {Array.from({ length: 60 }, (_, i) => (
          <path
            key={i}
            d={i % 5 === 0 ? 'M50 2V14' : 'M50 2V10'}
            transform={'rotate(' + i * 6 + ' 50 50)'}
            strokeWidth={i % 5 === 0 ? 2.8 : 2.1}
            stroke="currentColor"
            opacity={i < Math.round(value * 0.6) ? 1 : 0.22}
          />
        ))}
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
    const dialog = ref.current!
    dialog.showModal()
    dialog.querySelector<HTMLElement>('[data-focus],input,textarea')?.focus()
    return () => dialog.close()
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
      <button aria-label={placeholder + ' — add'}>
        <Plus size={16} />
      </button>
    </form>
  )
}
export function Checklist({
  items,
  save,
  limit,
  onRemove,
  placeholder,
}: {
  items: Item[]
  save: (items: Item[]) => void
  limit?: number
  onRemove?: (items: Item[]) => void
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
              aria-label={'Edit ' + entry.title}
              value={entry.title}
              onChange={(e) => patch({ title: e.target.value })}
              onBlur={() => {
                if (!entry.title.trim()) (onRemove ?? save)(items.filter((i) => i !== entry))
              }}
            />
            <button
              className="delete"
              aria-label={'Remove ' + entry.title}
              onClick={() => (onRemove ?? save)(items.filter((i) => i !== entry))}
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
