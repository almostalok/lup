import { animate } from 'motion/mini'
import lens from './objects/lens.webp'
import coil from './objects/coil.webp'
import fold from './objects/fold.webp'
import link from './objects/link.webp'
import bloom from './objects/bloom.webp'

const objects = { lens, coil, fold, link, bloom }

// Composite small, pre-lit layers instead of painting SVG strokes on each frame.
export function drawThread(el: Element) {
  const ribbon = animate(
    el.querySelector('.ribbon')!,
    {
      transform: [
        'translate3d(-24px,20px,0) rotate(-58deg) scale(.54)',
        'translate3d(0,0,0) rotate(0deg) scale(1)',
      ],
      opacity: [0, 1],
    },
    { duration: 1.12, ease: [0.16, 0.8, 0.21, 1] },
  )
  const rail = animate(
    el.querySelector('.rail')!,
    { transform: ['scaleX(.08)', 'scaleX(1)'] },
    { duration: 1.26, ease: [0.22, 0.75, 0.2, 1] },
  )
  return () => {
    ribbon.cancel()
    rail.cancel()
  }
}

export function Thread({
  object,
  reverse = false,
}: {
  object: keyof typeof objects
  reverse?: boolean
}) {
  return (
    <div className="story-thread" data-reverse={reverse} aria-hidden="true">
      <span className="rail" />
      <img
        className="ribbon"
        src={objects[object]}
        alt=""
        width="256"
        height="256"
        decoding="async"
        loading="lazy"
      />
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
