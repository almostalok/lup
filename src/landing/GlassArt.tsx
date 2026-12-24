import { useEffect, useRef, useState } from 'react'
import { mountGlass, type GlassInput } from './sculpture'
import './glass-art.css'

export function Play({ pause = false }: { pause?: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
      {pause ? (
        <path d="M4 3h3v12H4zm7 0h3v12h-3z" />
      ) : (
        <path d="M5 2.9q0-1 1-.45l10 6q.9.55 0 1.1l-10 6q-1 .55-1-.45z" />
      )}
    </svg>
  )
}

export function Art({
  index,
  paused,
  children,
}: {
  index: number
  paused: boolean
  children?: React.ReactNode
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  // A reduced-motion first visit needs only the offline render.
  const [active, activate] = useState(!paused)
  const [sleeping, sleep] = useState(false)
  const stopped = paused || sleeping
  useEffect(() => {
    if (paused) return
    const stage = ref.current?.closest('.art-stage')
    const landing = !!stage?.closest('.landing')
    let timer = 0,
      last = 0
    let prevX = NaN,
      prevY = NaN
    function activity(event?: Event) {
      if (document.hidden || stage?.hasAttribute('data-away')) return
      if (event instanceof PointerEvent && event.type === 'pointermove') {
        if (event.clientX === prevX && event.clientY === prevY) return
        prevX = event.clientX
        prevY = event.clientY
      }
      const now = performance.now()
      if (timer && now - last < 500) return
      last = now
      clearTimeout(timer)
      sleep(false)
      timer = window.setTimeout(
        () => {
          timer = 0
          sleep(true)
        },
        landing ? 4600 : 9000,
      )
    }
    const events = ['pointerdown', 'pointermove', 'keydown', 'visibilitychange']
    if (!landing) events.push('scroll')
    const visible = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) activity()
    })
    visible.observe(ref.current!)
    activity()
    for (const name of events) document.addEventListener(name, activity, { passive: true })
    return () => {
      visible.disconnect()
      clearTimeout(timer)
      for (const name of events) document.removeEventListener(name, activity)
    }
  }, [paused, index])
  const input = useRef<GlassInput>({ index, paused: stopped })
  useEffect(() => {
    if (!paused) activate(true)
    Object.assign(input.current, { index, paused: stopped })
    input.current.wake?.()
  }, [index, paused, stopped])
  useEffect(() => {
    if (!active) return
    const canvas = ref.current!
    try {
      return mountGlass(canvas, input.current)
    } catch {
      canvas.dataset.ready = 'false'
    }
  }, [active])
  return (
    <div className="art-stage" data-sleeping={sleeping} aria-hidden={children ? undefined : true}>
      {children}
      <div className="space" aria-hidden="true">
        <svg viewBox="0 0 900 900" className="orbit">
          <g fill="none" stroke="currentColor" strokeWidth=".8">
            <ellipse
              cx="450"
              cy="458"
              rx="471"
              ry="182"
              transform="rotate(-24 450 450)"
              strokeDasharray="860 65 400 22"
            />
            <ellipse
              cx="450"
              cy="465"
              rx="401"
              ry="347"
              transform="rotate(-45 450 450)"
              opacity=".46"
              strokeDasharray="2 7"
            />
          </g>
          {Array.from({ length: 85 }, (_, i) => (
            <circle
              key={i}
              cx={450 + Math.cos(i * 17.33) * (280 + i * 1.83)}
              cy={450 + Math.sin(i * 17.33) * (280 + i * 1.83)}
              r={i % 8 ? 0.7 : 1.45}
              fill="#ffa171"
              opacity={0.16 + (i % 5) * 0.11}
            />
          ))}
        </svg>
        <div className="art-bob">
          <canvas ref={ref} width="900" height="900" />
          <div className={'glass-static render-' + index} />
        </div>
      </div>
    </div>
  )
}
