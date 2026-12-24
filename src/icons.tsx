// Luup symbols share a 20-unit grid and chamfered terminals.
export type SymbolProps = { size?: number; strokeWidth?: number }
export type SymbolIcon = ReturnType<typeof mark>
function mark(d: string) {
  return function Glyph({ size = 18, strokeWidth = 1.65 }: SymbolProps) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d={d} />
      </svg>
    )
  }
}
export const Folder = mark(
  'M2 6V4a1 1 0 0 1 1-1h5l2 2h7a1 1 0 0 1 1 1v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6ZM2 8h16',
)
export const Sun = mark('M2 14h16M5 14a5 5 0 0110 0M10 3v2M3 6l1.5 1.5M17 6l-1.5 1.5M6 17h8')
export const CalendarDays = mark('M3 4.5h14V17H3zM6 2v5m8-5v5M3 9h14m-9 0v8m4-8v8')
export const Target = mark('M9 3a7 7 0 1 0 8 8M10 7a3 3 0 1 0 3 3M10 10l7-7m-4 4V3l2-2v4h4l-2 2Z')
export const FileText = mark('M4 2.5h12v11l-4 4H4zM12 17v-4h4M7 6h6M7 9h4')
export const User = mark(
  'M2.5 16.5c0-5 4-6 7.5-6s7.5 1 7.5 6zM10 2a3.25 3.25 0 100 6.5A3.25 3.25 0 0010 2Z',
)
export const Palette = mark('M2 10a8 8 0 1 0 16 0a8 8 0 1 0-16 0M10 2v16M13 3v14M16 5v10')
export const Check = mark('M3 10l4.5 4.5L17 5')
export const Plus = mark('M10 3v14M3 10h14')
export const Minus = mark('M3 10h14')
export const X = mark('M4 4l12 12M16 4L4 16')
export const ArrowRight = mark('M2 10h16m-6-6l6 6-6 6')
export const ChevronLeft = mark('M13 4l-6 6 6 6')
export const ChevronRight = mark('M7 4l6 6-6 6')
export const AudioLines = mark('M2 8v4M6 4v12M10 2v16M14 5v10M18 7v6')
export const Priority = mark('M2 17V9h5V3h6v9h5v5H2ZM7 9v8m6-5v5')
export const Clock3 = mark('M10 2a8 8 0 100 16a8 8 0 000-16M10 5v5l4 2')
export const List = mark('M2 5h1m4 0h11M2 10h1m4 0h11M2 15h1m4 0h8')
export const Mic = mark('M7.5 4.5a2.5 2.5 0 015 0V9a2.5 2.5 0 01-5 0zM4 9a6 6 0 0012 0M10 15v3M7.5 18h5')
export const Inbox = mark('M2 9h5a3 3 0 006 0h5v7H2zM5 3h10M4 6h12')
export const Activity = mark('M2 15l6-10 3 5h7M8 15l3-5m3 5 3-5')
export const BookOpen = mark('M2 3l8 2 8-2v12l-8 2-8-2zM10 5v12M14 4v5')
export const Droplet = mark('M10 2C8 5 4 8 4 12a6 6 0 0012 0c0-4-4-7-6-10zM7.5 12c0 1.4 1 2.5 2.5 2.5')
export const Flame = mark('M9 2c3 3 0 5-2 7L5 7c-5 8 2 11 5 11 7 0 8-7 5-11l-2 3Q14 5 9 2Z')
export const Moon = mark('M16.5 13A8 8 0 017 3a7.5 7.5 0 109.5 10ZM12 3h5l-5 5h5')
export const Pencil = mark('M2 18l1-5L14 2l4 4L7 17zM11 5l4 4M3 13l4 4M11 17h7')
export const SquareCheck = mark('M10 3H3v14h14v-7M7 9l3 3 8-9')
export const NotebookPen = mark('M5 2h11v16H5zM3 6h4M3 10h4M3 14h4M10 6h3')
export const Download = mark('M10 2v11m-5-5 5 5 5-5M3 13v4h14v-4')
export const Settings2 = mark('M2 6h4m4 0h8M2 14h9m4 0h3M6 4h4v4H6zM11 12h4v4h-4z')
export const Trash2 = mark('M3 5h14M8 5V2h4v3M5 5l1 13h8l1-13M10 9v5')
export const Grid3X3 = mark('M3 9h3v8H3zM9 3h3v14H9zM15 7h3v10h-3z')
export const Radar = mark('M10 1.5l8 6-3 10H5l-3-10zM10 2v9m-8-3.5 8 3.5 8-3.5m-13 10 5-6.5 5 6.5')
export const Flag = mark('M4 18V2l12 2-3 4 3 4-12-2')
export const Find = mark('M8 2a6 6 0 110 12A6 6 0 018 2M12.5 12.5l5 5')
export function Wordmark() {
  return (
    <svg aria-hidden="true" width="94" height="39" viewBox="0 0 101 42" fill="currentColor">
      <path d="M2 2h8v20q0 4 4 4v7Q2 33 2 22Z" />
      <path d="M16 9h8v13q0 4 4 4t4-4V9h8v13q0 11-12 11T16 22Z" />
      <path d="M43 9h8v13q0 4 4 4t4-4V9h8v13q0 11-12 11T43 22Z" />
      <path
        transform="translate(27 0)"
        fillRule="evenodd"
        d="M43 41V21a12.4 12.4 0 1 1 8 11.6V41zM50.7 21a4.9 5.3 0 1 0 9.8 0a4.9 5.3 0 1 0-9.8 0"
      />
      <circle cx="98" cy="30" r="3" fill="var(--accent)" />
    </svg>
  )
}

export const Devices = mark('M9 15H2V3h15v3M5 18h4M7 15v3M12 8h6v10h-6zM15 16h.1')
