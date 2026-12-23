/// <reference types="vite/client" />
import { standalone } from './ios'
import './scrollbars.css'
import { createRoot } from 'react-dom/client'
import { Capacitor } from '@capacitor/core'

const root = createRoot(document.getElementById('root')!)
const planner =
  location.protocol === 'luup:' ||
  Capacitor.isNativePlatform() ||
  standalone ||
  new URLSearchParams(location.search).has('app')
if (planner) {
  void import('./PlannerEntry').then(({ default: App }) => root.render(<App />))
} else if (new URLSearchParams(location.search).has('ios')) {
  void import('./InstallIOS').then(({ default: InstallIOS }) => root.render(<InstallIOS />))
} else {
  void import('./landing/Landing').then(({ default: Landing }) => root.render(<Landing />))
}

if (
  import.meta.env.PROD &&
  location.protocol === 'https:' &&
  !Capacitor.isNativePlatform() &&
  'serviceWorker' in navigator
) {
  void navigator.serviceWorker.register('/sw.js').catch(() => {})
}
