import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import './styles.css'
import { I18nProvider, useI18n } from './i18n'

const Workspace = lazy(import.meta.env.MODE === 'shared'
  ? () => import('./shared-workspace')
  : () => import('./App'))

function Loading() {
  return <p role="status">{useI18n().t.common.loadingWorkspace}</p>
}

createRoot(document.getElementById('root')!).render(<StrictMode>
  <I18nProvider><Suspense fallback={<Loading />}><Workspace /></Suspense></I18nProvider>
</StrictMode>)
