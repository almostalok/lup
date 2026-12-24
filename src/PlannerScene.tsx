import {
  createContext,
  memo,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { Art, Play } from './landing/GlassArt'
import { accents } from './model'

const motionKey = 'luup.motion'
export function useMotion() {
  const [paused, setPaused] = useState(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    try {
      const pref = localStorage.getItem(motionKey)
      return pref === null ? reduced : pref === 'paused'
    } catch {
      return reduced
    }
  })
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const follow = () => setPaused(media.matches)
    media.addEventListener('change', follow)
    return () => media.removeEventListener('change', follow)
  }, [])
  function toggle() {
    setPaused(!paused)
    try {
      localStorage.setItem(motionKey, paused ? 'on' : 'paused')
    } catch {
      /* Session only. */
    }
  }
  return { paused, toggle }
}
export type Motion = ReturnType<typeof useMotion>

export function MotionButton({
  motion,
  className,
  describe = false,
}: {
  motion: Motion
  className: string
  describe?: boolean
}) {
  const label = motion.paused ? 'Enable motion' : 'Pause motion'
  return (
    <button type="button" className={className} title={label} aria-label={label} onClick={motion.toggle}>
      <Play pause={!motion.paused} />
      {describe && label}
    </button>
  )
}

// Use the same tint for the live sculpture and its offline still.
export function glassHue(accent: string) {
  return ([0, -48, -115, 145, -172][accents.indexOf(accent)] ?? 0) + 'deg'
}

const Host = createContext<HTMLDivElement | null>(null)
// Moving a stable portal host between cards keeps one WebGL context across navigation.
export function SceneSlot() {
  const host = useContext(Host)
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!host) return
    ref.current!.appendChild(host)
    return () => host.remove()
  }, [host])
  return host ? <div className="scene-slot" ref={ref} aria-hidden="true" /> : null
}

const Sculpture = memo(function Sculpture({ view, paused }: { view: string; paused: boolean }) {
  const [quiet, still] = useState(false)
  useEffect(() => {
    const update = () =>
      still(!!document.querySelector('dialog[open],input:focus,textarea:focus,[contenteditable]:focus'))
    // Native dialogs can close without returning focus (for example a task was deleted).
    const watch = new MutationObserver((records) => {
      if (
        records.some(
          (r) =>
            r.target instanceof HTMLDialogElement ||
            Array.from(r.removedNodes).some((n) => n instanceof HTMLDialogElement),
        )
      )
        update()
    })
    watch.observe(document.body, { subtree: true, attributeFilter: ['open'], childList: true })
    document.addEventListener('focusin', update)
    document.addEventListener('focusout', update)
    update()
    return () => {
      watch.disconnect()
      document.removeEventListener('focusin', update)
      document.removeEventListener('focusout', update)
    }
  }, [])
  const scene: Record<string, number> = { Today: 0, Week: 1, Year: 2, Projects: 2, Notes: 0, Me: 1 }
  return (
    <div className="scene" data-still={paused || quiet}>
      <Art index={scene[view]} paused={paused || quiet} />
    </div>
  )
})

export function PlannerScene({
  children,
  view,
  enabled,
  paused,
}: {
  children: ReactNode
  view: string
  enabled: boolean
  paused: boolean
}) {
  useEffect(() => {
    if (!enabled || paused || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
    let pending = 0
    // Follow the pointer on the rim only. Never tilt a card or shift its hit targets.
    function glint(e: PointerEvent) {
      if (pending || e.pointerType !== 'mouse' || !(e.target instanceof Element)) return
      const card = e.target.closest<HTMLElement>('main section')
      if (!card) return
      pending = requestAnimationFrame(() => {
        pending = 0
        const box = card.getBoundingClientRect()
        card.style.setProperty('--shine-x', Math.round(e.clientX - box.left) + 'px')
        card.style.setProperty('--shine-y', Math.round(e.clientY - box.top) + 'px')
      })
    }
    window.addEventListener('pointermove', glint, { passive: true })
    return () => {
      window.removeEventListener('pointermove', glint)
      cancelAnimationFrame(pending)
    }
  }, [enabled, paused])
  const [host] = useState(() => document.createElement('div'))
  return (
    <Host.Provider value={enabled ? host : null}>
      {children}
      {enabled && createPortal(<Sculpture paused={paused} view={view} />, host)}
    </Host.Provider>
  )
}
