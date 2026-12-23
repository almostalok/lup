import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'
import { useEffect, useRef } from 'react'
import type { Planner } from './model'
const bridge = registerPlugin<{
  publish(v: { items: { id: string; title: string }[] }): Promise<void>
  pending(): Promise<{ open: boolean; ids: string[] }>
  ack(v: { ids: string[] }): Promise<void>
  addListener(name: 'open', fn: () => void): Promise<PluginListenerHandle>
}>('WidgetBridge')
export function useWidget(
  p: Planner,
  error: boolean,
  update: (patch: Partial<Planner>) => void,
  open: () => void,
) {
  const enabled =
    Capacitor.getPlatform() === 'android' &&
    Capacitor.isPluginAvailable('WidgetBridge') &&
    !p.demo &&
    !error
  const current = useRef({ p, update, open })
  current.current = { p, update, open }
  const acknowledged = useRef<string[]>([])
  useEffect(() => {
    if (!enabled) return
    const items = p.list
      .filter((i) => !i.done)
      .map(({ id, title }) => ({ id, title: title.slice(0, 140) }))
    const ids = acknowledged.current
    acknowledged.current = []
    void bridge
      .publish({ items })
      .then(() => (ids.length ? bridge.ack({ ids }) : undefined))
      .catch(() => {})
  }, [enabled, p.list])
  useEffect(() => {
    if (!enabled) return
    let stopped = false
    async function apply() {
      if (document.hidden) return
      const { ids, open } = await bridge.pending()
      if (stopped) return
      const ctx = current.current
      if (ids.length) {
        acknowledged.current = ids
        ctx.update({ list: ctx.p.list.map((i) => (ids.includes(i.id) ? { ...i, done: true } : i)) })
      }
      if (open) {
        ctx.open()
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            const input = document.querySelector<HTMLInputElement>('input[placeholder="Add to list"]')
            input?.scrollIntoView({ block: 'center' })
            input?.focus()
          }),
        )
      }
    }
    const run = () => void apply().catch(() => {})
    const listener = bridge.addListener('open', run)
    document.addEventListener('visibilitychange', run)
    run()
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', run)
      void listener.then((l) => l.remove())
    }
  }, [enabled])
}
