import { useEffect, useRef, type ReactNode } from 'react'
import { X, CircleHelp } from 'lucide-react'
import { initials } from '../model'
import { useI18n } from '../i18n'

/** `value` is the stored domain value that selects the tone. The children are the displayed label. */
export function Badge({ children, value = children }: { children: string; value?: string }) {
  const tone = ({
    Critical: 'critical', High: 'high', Medium: 'medium', Low: 'neutral',
    Open: 'blue', 'In Progress': 'blue', 'Waiting for User': 'medium',
    Resolved: 'green', Closed: 'neutral', Available: 'green', Assigned: 'blue',
    Maintenance: 'medium', Retired: 'neutral', Completed: 'green',
    'On Track': 'blue', 'At Risk': 'medium', Breached: 'critical', 'SLA Met': 'green',
  } as Record<string, string>)[value] ?? 'neutral'
  return <span className={`badge ${tone}`}><i aria-hidden="true" />{children}</span>
}

export function Avatar({ name }: { name: string }) {
  return <span className="avatar" aria-hidden="true">{initials(name)}</span>
}

export function Empty({ title, children }: { title: string; children: ReactNode }) {
  return <div className="empty"><CircleHelp size={25} /><h3>{title}</h3><p>{children}</p></div>
}

export function Modal({ title, subtitle, close, children }: { title: string; subtitle: string; close: () => void; children: ReactNode }) {
  const { t } = useI18n()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return <dialog ref={ref} aria-labelledby="modal-title" onCancel={event => { event.preventDefault(); close() }}>
    <div className="modal-head">
      <div><p>{subtitle}</p><h2 id="modal-title">{title}</h2></div>
      <button className="icon-button" aria-label={t.common.closeDialog} onClick={close}><X size={20} /></button>
    </div>
    {children}
  </dialog>
}

export function PageHeading({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return <div className="page-heading">
    <div><h1>{title}</h1><p>{description}</p></div>
    {children}
  </div>
}
