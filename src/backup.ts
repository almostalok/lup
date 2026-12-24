import { Capacitor } from '@capacitor/core'
import * as v from 'valibot'
import {
  logKinds,
  projectStates,
  blankSpace,
  tones,
  accents,
  legacyAccents,
  isDate,
  type Planner,
} from './model'

const text = v.string()
const date = v.pipe(text, v.check(isDate))
const count = (max = Number.MAX_SAFE_INTEGER, min = 0) =>
  v.pipe(v.number(), v.integer(), v.minValue(min), v.maxValue(max))
const time = v.optional(v.pipe(text, v.regex(/^(?:[01]\d|2[0-3]):[0-5]\d$|^$/)))
const id = v.pipe(text, v.nonEmpty())
const items = v.array(v.object({ id, title: text, done: v.boolean(), time, detail: v.optional(text) }))
const day = v.object({
  tasks: items,
  priorities: v.pipe(items, v.maxLength(3)),
  checked: v.array(id),
  water: count(),
  sleep: v.pipe(v.number(), v.minValue(0), v.maxValue(24)),
  move: v.array(count()),
  pages: count(),
  line: text,
  thoughts: text,
})
const habit = v.object({
  id,
  title: text,
  start: date,
  time,
  weekdays: v.optional(v.pipe(v.array(count(6)), v.minLength(1), v.maxLength(7))),
})
const year = v.object({
  word: text,
  intention: text,
  scores: v.pipe(v.array(count(10, 1)), v.length(8)),
  goals: items,
})
const tone = v.picklist(tones)
const workspace = v.object({
  order: v.pipe(
    v.array(id),
    v.check((ids) => ids.length === new Set(ids).size),
  ),
  sizes: v.array(v.object({ id, width: count(12, 1), height: count(820, 0) })),
  cards: v.array(
    v.object({
      id,
      title: text,
      kind: v.picklist(['text', 'checklist', 'counter']),
      tone,
      body: text,
      items,
      count: count(),
    }),
  ),
  board: v.array(
    v.object({
      id,
      kind: v.picklist(['sticky', 'label', 'ink']),
      tone,
      body: text,
      x: count(2400),
      y: count(1800),
      w: count(2400, 1),
      h: count(1800, 1),
      points: v.optional(v.array(v.tuple([count(2400), count(1800)]))),
    }),
  ),
  links: v.array(v.object({ id, from: id, to: id })),
})
const schema = v.object({
  projects: v.optional(
    v.array(
      v.object({
        id,
        title: id,
        outcome: text,
        metric: v.optional(v.object({ name: id, target: count(999999999, 1), value: count(999999999) })),
        due: v.union([date, v.literal('')]),
        status: v.picklist(projectStates),
        steps: v.array(v.object({ id, title: id, done: v.boolean(), taskId: v.optional(id) })),
        log: v.array(v.object({ id, date, kind: v.picklist(logKinds), body: id })),
      }),
    ),
    () => [],
  ),
  workspace: v.optional(workspace, blankSpace),
  name: text,
  accent: v.picklist([...accents, ...legacyAccents]),
  days: v.record(date, day),
  habits: v.array(habit),
  list: items,
  notes: v.array(v.object({ id, body: text })),
  book: text,
  demo: v.boolean(),
  targets: v.object({ water: count(24, 1), move: count(1440, 1), pages: count(1440, 1) }),
  years: v.record(v.pipe(text, v.regex(/^\d{4}$/)), year),
})
export function parsePlanner(raw: string): Planner {
  const p = v.parse(schema, JSON.parse(raw))
  p.accent = accents[legacyAccents.indexOf(p.accent)] ?? p.accent
  const ids = [
    ...p.projects,
    ...p.projects.flatMap((project) => [...project.steps, ...project.log]),
    ...p.workspace.cards,
    ...p.workspace.cards.flatMap((card) => card.items),
    ...p.workspace.board,
    ...p.workspace.links,
    ...p.habits,
    ...p.notes,
    ...p.list,
    ...Object.values(p.days).flatMap((d) => [...d.tasks, ...d.priorities]),
    ...Object.values(p.years).flatMap((y) => y.goals),
  ].map((i) => i.id)
  if (new Set(ids).size !== ids.length) throw new Error('Duplicate entry identifier')
  if (new Set(p.workspace.sizes.map((s) => s.id)).size !== p.workspace.sizes.length)
    throw Error('Duplicate size')
  return p
}
export async function downloadPlanner(p: Planner, date: string) {
  const fileName = 'luup-' + (p.demo ? 'sample-' : '') + date + '.json'
  if (Capacitor.isNativePlatform()) {
    try {
      const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem')
      const { Share } = await import('@capacitor/share')
      const file = await Filesystem.writeFile({
        directory: Directory.Cache,
        path: 'exports/' + fileName,
        recursive: true,
        data: JSON.stringify(p),
        encoding: Encoding.UTF8,
      })
      await Share.share({ files: [file.uri], dialogTitle: 'Save a Luup backup' })
    } catch {
      window.alert('Backup was not shared. Try exporting again.')
    }
    return
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(p)], { type: 'application/json' }))
  a.download = fileName
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
