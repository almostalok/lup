export type Item = { id: string; title: string; done: boolean; time?: string; detail?: string }
export type Habit = { id: string; title: string; start: string; time?: string; weekdays?: number[] }
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const due = (h: Habit, date: string) =>
  h.start <= date && (!h.weekdays || h.weekdays.includes(localDate(date).getDay()))
export const repeatLabel = (h: Habit) => h.weekdays?.map((n) => weekdays[n]).join(', ') || 'Every day'
export type Day = {
  tasks: Item[]
  priorities: Item[]
  checked: string[]
  water: number
  sleep: number
  move: number[]
  pages: number
  line: string
  thoughts: string
}
export type Review = { word: string; intention: string; scores: number[]; goals: Item[] }
export const tones = ['Apricot', 'Butter', 'Mint', 'Sky', 'Lilac', 'Rose'] as const
export type Tone = (typeof tones)[number]
export type Tile = {
  id: string
  title: string
  tone: Tone
  kind: 'text' | 'checklist' | 'counter'
  body: string
  items: Item[]
  count: number
}
export type BoardNode = {
  id: string
  kind: 'sticky' | 'label' | 'ink'
  tone: Tone
  body: string
  x: number
  y: number
  w: number
  h: number
  points?: [number, number][]
}
export type Workspace = {
  order: string[]
  sizes: { id: string; width: number; height: number }[]
  cards: Tile[]
  board: BoardNode[]
  links: { id: string; from: string; to: string }[]
}
export function blankSpace(): Workspace {
  return { order: [], sizes: [], cards: [], board: [], links: [] }
}
export const projectStates = ['Open', 'Shipped', 'Parked'] as const
export const logKinds = ['Update', 'Feedback', 'Decision', 'Launch'] as const
export type Project = {
  id: string
  title: string
  outcome: string
  metric?: { name: string; target: number; value: number }
  due: string
  status: (typeof projectStates)[number]
  steps: (Item & { taskId?: string })[]
  log: { id: string; date: string; kind: (typeof logKinds)[number]; body: string }[]
}
export type Planner = {
  projects: Project[]
  workspace: Workspace
  name: string
  accent: string
  days: Record<string, Day>
  habits: Habit[]
  list: Item[]
  notes: { id: string; body: string }[]
  targets: { water: number; move: number; pages: number }
  book: string
  years: Record<string, Review>
  demo: boolean
}
export const key = 'lup.v1'
export const pad = (n: number) => String(n).padStart(2, '0')
export const dateKey = (d: Date) => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-')
export const localDate = (date: string) => new Date(date + 'T12:00:00')
export function shift(date: string, n: number) {
  const d = localDate(date)
  d.setDate(d.getDate() + n)
  return dateKey(d)
}
export const label = (date: string, options: Intl.DateTimeFormatOptions) =>
  localDate(date).toLocaleDateString('en-US', options)
export function clock(time: string) {
  const [h, m] = time.split(':').map(Number)
  return (h % 12 || 12) + (m ? ':' + pad(m) : '') + (h < 12 ? 'am' : 'pm')
}
export const uid = () => crypto.randomUUID()
export const item = (title: string, time?: string, done = false, detail?: string): Item => ({
  id: uid(),
  title,
  time,
  done,
  detail,
})
export const emptyDay = (): Day => ({
  tasks: [],
  priorities: [],
  checked: [],
  water: 0,
  sleep: 0,
  move: [],
  pages: 0,
  line: '',
  thoughts: '',
})
export const emptyReview = (): Review => ({
  word: '',
  intention: '',
  scores: Array(8).fill(5),
  goals: [],
})
export const accents = ['#ff743f', '#ff8bab', '#bcafff', '#66d7bb', '#80baff']
export const legacyAccents = ['#ff5305', '#ff397c', '#9a70ff', '#008e83', '#287bf5']
export function initial(date: string, demo = true): Planner {
  const p: Planner = {
    projects: [],
    workspace: blankSpace(),
    name: demo ? 'Alex' : '',
    accent: accents[0],
    days: {},
    habits: [],
    list: [],
    notes: [],
    targets: { water: 8, move: 30, pages: 20 },
    book: '',
    years: {},
    demo,
  }
  if (!demo) return p
  p.habits = ['Move for 30 minutes', 'Read before bed', 'Phone down by 10', 'Plan tomorrow'].map(
    (title) => ({ id: uid(), title, start: shift(date, -7) }),
  )
  const day = emptyDay()
  day.tasks = [
    item('Morning pages', '07:30', true, 'Writing · 20 min'),
    item('Deep work', '09:00', true, '2h · focus'),
    item('Team call', '11:30', true, 'Zoom'),
    item('Lunch with Sam', '13:00', false, '1h'),
    item('Pick up the dry cleaning', '16:30'),
    item('Walk', '18:00', false, '30 min'),
  ]
  day.priorities = [
    item('Finish the proposal', undefined, true),
    item('30 minute walk'),
    item('Call the bank'),
  ]
  day.checked = [p.habits[0].id]
  Object.assign(day, { water: 5, sleep: 7.5, move: [10, 10], pages: 10 })
  p.days[date] = day
  ;[8, 7, 6, 8, 7.5, 7].forEach((sleep, index) => {
    p.days[shift(date, -1 - index)] = {
      ...emptyDay(),
      sleep,
      checked: p.habits.filter((_, i) => index < [0, 5, 4, 5][i]).map((h) => h.id),
    }
  })
  p.book = 'Atomic Habits'
  p.list = ['Buy flowers', 'Return library books', 'Book a dentist appointment', 'Order coffee'].map(
    (t) => item(t),
  )
  p.years[localDate(date).getFullYear() + 1] = {
    word: 'Steady',
    intention: 'Small things, done every day.',
    scores: [6, 7, 8, 6, 8, 7, 4, 7],
    goals: [],
  }
  return p
}
export const total = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
export function streak(p: Planner, date: string, id: string) {
  let n = 0
  const habit = p.habits.find((h) => h.id === id)
  if (!habit) return 0
  if (!p.days[date]?.checked.includes(id)) date = shift(date, -1)
  while (date >= habit.start) {
    if (due(habit, date)) {
      if (!p.days[date]?.checked.includes(id)) break
      n++
    }
    date = shift(date, -1)
  }
  return n
}
export function schedule(p: Planner, date: string) {
  const day = p.days[date] ?? emptyDay()
  const routines = p.habits
    .filter((h) => h.time && due(h, date))
    .map((h) => ({ ...h, done: day.checked.includes(h.id), detail: repeatLabel(h) }))
  return [...day.tasks, ...routines].sort((a, b) => (a.time || '99').localeCompare(b.time || '99'))
}
export function parseThought(raw: string, base: string) {
  let date = base,
    time: string | undefined
  const daily = /\b(?:daily|every day)\b/i.test(raw)
  let days: number[] | undefined
  let title = raw.replace(/\b(?:daily|every day)\b/i, '')
  title = title.replace(
    /\bevery\s+((?:(?:mon|tue|wed|thu|fri|sat|sun)(?:day|sday|nesday|rsday|urday)?\b[ ,]*)+)/i,
    (_, sequence: string) => {
      days = sequence
        .trim()
        .split(/[ ,]+/)
        .filter(Boolean)
        .map((s) => weekdays.findIndex((w) => w.toLowerCase() === s.slice(0, 3).toLowerCase()))
      return ''
    },
  )
  title = title.replace(
    /\b(today|tomorrow|tmr|sun(?:day)?|mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?)\b/i,
    (match) => {
      const s = match.toLowerCase()
      const idx = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].indexOf(s.slice(0, 3))
      date = shift(
        base,
        idx >= 0 ? (idx - localDate(base).getDay() + 7) % 7 || 7 : s === 'today' ? 0 : 1,
      )
      return ''
    },
  )
  title = title
    .replace(
      /\b(?:at\s+)?(\d{1,2})(?=:[0-5]\d\b|:[0-5]\d(?:am|pm)\b|\s*(?:am|pm)\b)(?::([0-5]\d))?\s*(am|pm)?\b/i,
      (match, h, m, suffix) => {
        if ((!m && !suffix) || +h > 23 || (suffix && (+h > 12 || +h === 0))) return match
        time =
          pad(suffix ? (+h % 12) + (suffix.toLowerCase() === 'pm' ? 12 : 0) : +h) + ':' + (m || '00')
        return ''
      },
    )
    .replace(/\s+/g, ' ')
    .trim()
  return {
    date,
    time,
    daily: daily || !!days,
    days,
    title: title || raw.trim(),
    planned: !!time || date !== base || /\btoday\b/i.test(raw),
  }
}
export function capture(p: Planner, base: string, raw: string, forcePlan = false) {
  const days = { ...p.days },
    habits = [...p.habits],
    list = [...p.list],
    results: string[] = []
  for (const line of raw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)) {
    const { date, title, time, daily, planned, days: weekdays } = parseThought(line, base)
    if (daily) {
      habits.push({ id: uid(), title, time, start: date, weekdays })
      results.push('Habits')
    } else if (planned || forcePlan) {
      const day = days[date] ?? emptyDay()
      days[date] = { ...day, tasks: [...day.tasks, item(title, time)] }
      results.push(label(date, { weekday: 'short', month: 'short', day: 'numeric' }))
    } else {
      list.push(item(title))
      results.push('The List')
    }
  }
  if (!forcePlan) days[base] = { ...(days[base] ?? emptyDay()), thoughts: '' }
  return {
    planner: { ...p, days, habits, list },
    message: 'Added to ' + [...new Set(results)].join(' · '),
  }
}
export type Context = {
  p: Planner
  date: string
  today: string
  day: Day
  now: Date
  update: (patch: Partial<Planner>) => void
  change: (patch: Partial<Day>) => void
  openDay: (date: string) => void
  notify: (text: string) => void
  commit: (patch: Partial<Planner>, message: string) => void
  switchPlanner: (sample: boolean) => void
  personalExists: boolean
  saved: boolean
}

export function nextTask(p: Planner, date: string, today: string, now: Date) {
  if (date < today) return
  const time = pad(now.getHours()) + ':' + pad(now.getMinutes())
  return schedule(p, date).find((t) => !t.done && (date > today || !t.time || t.time >= time))
}
export function moveTask(p: Planner, date: string, target: string, t: Item) {
  const src = p.days[date] ?? emptyDay(),
    dst = p.days[target] ?? emptyDay()
  return {
    ...p.days,
    [date]: { ...src, tasks: src.tasks.filter((x) => x.id !== t.id) },
    [target]: { ...dst, tasks: [...dst.tasks, t] },
  }
}
export function isDate(value: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) && value >= '1000-01-01' && dateKey(localDate(value)) === value
  )
}
