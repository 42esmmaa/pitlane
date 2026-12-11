import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import App from './App'
import './styles.css'

const Workspace = import.meta.env.MODE === 'shared' ? lazy(() => import('./shared-workspace')) : App

createRoot(document.getElementById('root')!).render(<StrictMode>
  <Suspense fallback={<p role="status">Loading workspace…</p>}><Workspace /></Suspense>
</StrictMode>)
