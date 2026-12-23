import { test, expect } from '@playwright/test'
import { emptyDay, emptyReview, initial, item } from '../src/model'
import { reconcile } from '../src/merge'

const date = '2026-12-20'
test('separate additions to a new day and annual plan merge by item and score', () => {
  const base = initial(date, false)
  const local = structuredClone(base),
    remote = structuredClone(base)
  local.days[date] = { ...emptyDay(), tasks: [item('Desktop task')], water: 3 }
  remote.days[date] = { ...emptyDay(), tasks: [item('Phone task')], sleep: 7 }
  local.years['2027'] = emptyReview()
  remote.years['2027'] = emptyReview()
  local.years['2027'].scores[1] = 8
  remote.years['2027'].scores[2] = 6
  const result = reconcile(base, local, remote)!
  expect(result.days[date].tasks.map((t) => t.title).sort()).toEqual(['Desktop task', 'Phone task'])
  expect(result.days[date]).toMatchObject({ sleep: 7, water: 3 })
  expect(result.years['2027'].scores.slice(0, 3)).toEqual([5, 8, 6])
})
test('deletion versus edit and an overfull top three require a decision', () => {
  const base = initial(date, false)
  base.notes = [{ id: 'id', body: 'Draft' }]
  const local = structuredClone(base),
    remote = structuredClone(base)
  local.notes = []
  remote.notes[0].body = 'Edited'
  expect(reconcile(base, local, remote)).toBeNull()
  remote.notes = base.notes
  local.days[date] = { ...emptyDay(), priorities: [item('a'), item('b')] }
  remote.days[date] = { ...emptyDay(), priorities: [item('c'), item('d')] }
  expect(reconcile(base, local, remote)).toBeNull()
})
test('edits to different properties on one task survive a reconnect', () => {
  const base = initial(date, false)
  base.list = [item('Buy tea')]
  const local = structuredClone(base),
    remote = structuredClone(base)
  local.list[0].title = 'Buy green tea'
  remote.list[0].done = true
  expect(reconcile(base, local, remote)?.list[0]).toMatchObject({ done: true, title: 'Buy green tea' })
})

test('moving a sticky and writing on it offline merge independently', () => {
  const base = initial(date, false)
  base.workspace.board = [
    { id: 'sketch', kind: 'sticky', x: 16, y: 18, w: 224, h: 192, tone: 'Sky', body: 'Start' },
  ]
  const local = structuredClone(base),
    remote = structuredClone(base)
  local.workspace.board[0].x = 380
  remote.workspace.board[0].body = 'Ready'
  expect(reconcile(base, local, remote)?.workspace.board[0]).toMatchObject({ x: 380, body: 'Ready' })
  local.workspace.board[0].body = 'Changed'
  expect(reconcile(base, local, remote)).toBeNull()
})
