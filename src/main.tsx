import './scrollbars.css'
import { createRoot } from 'react-dom/client'
import { Capacitor } from '@capacitor/core'

const root = createRoot(document.getElementById('root')!)
const planner =
  location.protocol === 'luup:' ||
  Capacitor.isNativePlatform() ||
  new URLSearchParams(location.search).has('app')
if (planner) {
  void import('./PlannerEntry').then(({ default: App }) => root.render(<App />))
} else {
  void import('./landing/Landing').then(({ default: Landing }) => root.render(<Landing />))
}
