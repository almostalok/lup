import { animate } from 'motion/mini'
import { useId } from 'react'

// Motion Mini drives native keyframes only while a section boundary is on screen.
export function drawThread(el: Element) {
  const line = el.querySelector<SVGPathElement>('.ink-thread')!
  const bead = el.querySelector<SVGCircleElement>('.thread-bead')!
  const length = line.getTotalLength()
  const points = Array.from({ length: 65 }, (_, i) => line.getPointAtLength((length * i) / 64))
  const duration = 1.35
  const ease = 'linear' as const
  const ink = animate(line, { strokeDashoffset: [1, 0] }, { duration, ease })
  const dot = animate(
    bead,
    { transform: points.map(({ x, y }) => 'translate(' + x + 'px,' + y + 'px)') },
    { duration, ease: 'linear' },
  )
  const fade = animate(bead, { opacity: [0, 1, 1, 0] }, { duration, times: [0, 0.09, 0.9, 1] })
  return () => {
    ink.cancel()
    dot.cancel()
    fade.cancel()
  }
}
export function Thread({ reverse = false }: { reverse?: boolean }) {
  const id = useId()
  const curve =
    'M4 45 C135 45 213 45 252 45 C295 45 340 11 356 29 C374 55 290 86 288 55 C286 33 350 44 388 45 L636 45'
  return (
    <div className="story-thread" data-reverse={reverse} aria-hidden="true">
      <svg viewBox="0 0 640 90" fill="none">
        <defs>
          <linearGradient id={id}>
            <stop stopColor="#ff7a43" stopOpacity="0" />
            <stop offset=".36" stopColor="#d45720" />
            <stop offset=".53" stopColor="#ffd6ae" />
            <stop offset=".68" stopColor="#ff7135" />
            <stop offset="1" stopColor="#ff7a43" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={id + 'b'} cx=".28" cy=".2" r=".85">
            <stop stopColor="white" />
            <stop offset=".3" stopColor="#ffbe79" />
            <stop offset=".7" stopColor="#f9550b" />
            <stop offset="1" stopColor="#771e03" />
          </radialGradient>
        </defs>
        <path d={curve} stroke="#ffae702e" />
        <path
          className="ink-thread"
          d={curve}
          stroke={'url(#' + id + ')'}
          strokeWidth="1.8"
          strokeDasharray="1"
          pathLength="1"
        />
        <circle className="thread-bead" r="7" fill={'url(#' + id + 'b)'} opacity="0" />
      </svg>
    </div>
  )
}

export function CameraSketch() {
  return (
    <svg
      className="zine-camera"
      aria-hidden="true"
      viewBox="0 0 180 100"
      fill="none"
      stroke="#fec486"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2.4"
    >
      <g transform="rotate(8 120 50)">
        <path d="M72 31Q116 28 160 32L159 83Q112 86 70 82ZM94 30L102 18 130 17 137 31M80 29V23H92V30M74 42L99 41M137 42H158M71 74H100M136 74H158" />
        <circle cx="118" cy="57" r="23" />
        <circle cx="118" cy="57" r="17" />
        <path d="M106 56Q108 46 119 45M111 60L112 56M103 26L129 24M148 36h4" />
        <g className="camera-flash">
          <path d="M151 19L159 5M157 25L173 16M141 15L140 6" />
        </g>
      </g>
      <path d="M58 48Q29 46 25 60T49 72Q61 65 49 59Q31 52 10 80M11 66L8 84L27 80" />
    </svg>
  )
}
export function Print() {
  return (
    <svg className="zine-print" viewBox="0 0 160 132" aria-hidden="true">
      <path fill="#fff0d6" d="M0 1L159 0L160 132L0 131Z" />
      <path fill="#ee8460" d="M9 10H150V103H9Z" />
      <circle cx="102" cy="47" r="25" fill="#ffe2a6" />
      <path fill="#813e35" d="M9 65L27 51L39 55L60 36L82 59L89 55L126 69L150 44V103H9Z" />
      <path fill="#39282a" d="M9 55L52 72L79 64L97 77L114 68L150 58V103H9Z" />
      <path fill="#efa275" d="M9 76L150 79V103H9Z" />
      <path fill="#332528" d="M9 75L76 80L50 88L94 94L30 103H9ZM150 84L119 93L144 97L116 103H150Z" />
      <path stroke="#ffda9a" strokeWidth="2" d="M95 81H113M90 85H109M97 90H116M100 94H106" />
      <path
        d="M12 118q10-10 15-3t18-3q-2 11 10 4t16-1q6 8 15-2l21 4"
        stroke="#39282a"
        strokeWidth="2"
        fill="none"
      />
      <path d="M57 5L61 15L66 12L68 16L72 13L116 17L118 -8L60 -9Z" fill="#ffdcb7" opacity=".69" />
    </svg>
  )
}

export function Signal({ done }: { done: boolean }) {
  return (
    <svg className="pair-route" viewBox="0 0 600 420" fill="none" aria-hidden="true">
      <path
        stroke="#a7785e"
        strokeWidth="1.4"
        strokeDasharray="3 6"
        d="M153 258V307Q153 344 192 344H415Q476 345 476 295V245"
      />
      <path
        key={String(done)}
        className="signal-trace"
        stroke="#ff9054"
        strokeWidth="3"
        strokeLinecap="round"
        pathLength="1"
        d="M153 258V307Q153 344 192 344H415Q476 345 476 295V245"
      />
      <g stroke="#ff9664" strokeWidth="2.5" strokeLinecap="round" transform="translate(359 344)">
        <circle r="22" fill="#1d1410" stroke="#955731" strokeWidth="1.5" />
        <path d="M-11 -4H9L4 -9M11 4H-9L-4 9" />
      </g>
    </svg>
  )
}
