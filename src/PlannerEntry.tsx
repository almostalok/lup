import './style.css'
import App from './App'
import './glass.css'
import './sync.css'
import './planner-glass.css'
import './windows.css'
import './studio.css'
import './projects.css'

if (location.protocol === 'luup:' && navigator.platform.startsWith('Win')) {
  document.documentElement.classList.add('windows')
  document.title = 'Luup'
  const update = () => document.documentElement.classList.toggle('scrolled', window.scrollY > 1)
  window.addEventListener('scroll', update, { passive: true })
}
export default App
