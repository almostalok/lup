import { memo } from 'react'

// The nearer contours are spaced further apart. The same accent lights the horizon
// and the edges of the ridges, so a palette change recolors the whole scene.
const ridges = [
  'M-10 280 Q80 224 180 273 T380 246 T550 255',
  'M-10 240 C108 231 150 355 310 293 S455 271 550 309',
  'M-10 337 C154 369 340 208 550 243',
  'M-10 280 C189 268 253 438 550 307',
]
const ticks = Array.from({ length: 81 }, (_, i) => i)
export const Daybreak = memo(function Daybreak() {
  return (
    <svg
      className="daybreak"
      viewBox="0 0 540 444"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <radialGradient id="dawn">
          <stop stopColor="var(--accent)" stopOpacity=".92" />
          <stop offset=".48" stopColor="var(--accent)" stopOpacity=".44" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sunlight" x2="0" y2="1">
          <stop stopColor="#fff7dd" />
          <stop offset=".34" stopColor="var(--accent)" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity=".1" />
        </linearGradient>
        <linearGradient id="contour" x2="0" y2="1">
          <stop stopColor="var(--accent)" stopOpacity=".55" />
          <stop offset=".74" stopColor="var(--accent)" stopOpacity=".06" />
        </linearGradient>
        <linearGradient id="fade" x2="0" y2="1">
          <stop stopColor="#100f0f" stopOpacity="0" />
          <stop offset="1" stopColor="#100f0f" />
        </linearGradient>
        <clipPath id="sun">
          <circle cx="270" cy="246" r="101" />
        </clipPath>
      </defs>
      <ellipse fill="url(#dawn)" cx="270" cy="235" rx="346" ry="241" />
      <g stroke="#fffaee">
        <circle cx="270" cy="246" r="175" strokeOpacity=".16" />
        <circle cx="270" cy="246" r="208" strokeDasharray="1 7" strokeOpacity=".4" />
        {ticks.map((i) => (
          <path
            key={i}
            d={i % 10 === 0 ? 'M270 71v18' : 'M270 71v7'}
            transform={'rotate(' + (i * 2.25 - 90) + ' 270 246)'}
            strokeWidth={i % 10 === 0 ? 2 : 1}
            opacity={i % 10 === 0 ? 0.94 : 0.52}
          />
        ))}
        <circle cx="270" cy="246" r="117" strokeOpacity=".2" />
      </g>
      <circle cx="270" cy="71" r="5" fill="#fffbea" />
      <circle cx="270" cy="246" r="101" fill="url(#sunlight)" />
      <g clipPath="url(#sun)" stroke="#210e08">
        {Array.from({ length: 18 }, (_, i) => (
          <path
            key={i}
            d={'M160 ' + (181 + i * 7) + 'h220'}
            opacity={0.04 + i * 0.024}
            strokeWidth={0.5 + i * 0.22}
          />
        ))}
      </g>
      {ridges.map((path, i) => (
        <g key={i}>
          <path d={path + 'V460H-10Z'} fill="#100f0f" />
          <path d={path + 'V460H-10Z'} fill="url(#contour)" opacity={0.76 - i * 0.14} />
          {Array.from({ length: 22 }, (_, j) => (
            <path
              d={path}
              key={j}
              transform={'translate(0 ' + (j * (2 + i * 0.8) + j * j * 0.13) + ')'}
              stroke="var(--accent)"
              opacity={j === 0 ? 0.98 : 0.5 - j * 0.02}
              strokeWidth=".9"
            />
          ))}
        </g>
      ))}
      <rect y="310" width="540" height="134" fill="url(#fade)" />
    </svg>
  )
})
