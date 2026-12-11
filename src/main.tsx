import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import './styles.css'

const Workspace = lazy(import.meta.env.MODE === 'shared'
  ? () => import('./shared-workspace')
  : () => import('./App'))

createRoot(document.getElementById('root')!).render(<StrictMode>
  <Suspense fallback={<p role="status">Loading workspace…</p>}><Workspace /></Suspense>
</StrictMode>)
