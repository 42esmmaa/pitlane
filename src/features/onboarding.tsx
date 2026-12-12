import { useState } from 'react'
import { ArrowUpRight, CalendarDays } from 'lucide-react'
import { Avatar, Badge, PageHeading } from '../components/ui'
import { complianceControls, taskNames, technicians, type Asset, type Onboarding } from '../model'

import { assignedLaptops, onboardingProgress } from '../business-rules'
import { assetHref } from '../routes'
import { dateTimeFormat, useI18n } from '../i18n'

export function Onboardings({ entries, assets, toggle, confirmControl }: { entries: Onboarding[]; assets: Asset[]; toggle?: (entry: Onboarding, index: number, label: string) => void; confirmControl?: (entry: Onboarding, control: string, operator: string) => void }) {
  const { t, formatDate } = useI18n()
  const responsible = [technicians[0], technicians[1], technicians[1], technicians[2], technicians[0], technicians[2]]
  const [operator, setOperator] = useState(technicians[0])
  return <>
    <PageHeading title={t.shell.pages.onboarding} description={t.onboarding.description} />
    <div className="onboarding-grid">{entries.map(entry => {
      const laptops = assignedLaptops(entry, assets)
      const { completed, done, laptopBlocked } = onboardingProgress(entry, assets)
      return <section className="panel onboarding-card" key={entry.id} aria-labelledby={entry.id}>
        <div className="onboarding-head"><Avatar name={entry.employee} /><div><h2 id={entry.id}>{entry.employee}</h2><p>{entry.role} · {entry.team}</p></div></div>
        <div className="onboarding-meta"><span><CalendarDays size={15} /> {t.onboarding.starts(formatDate(entry.startDate))}</span>{done ? <Badge value="Completed">{t.onboarding.completed}</Badge> : <Badge value={completed ? 'In Progress' : 'Open'}>{t.status[completed ? 'In Progress' : 'Open']}</Badge>}</div>
        <div className="progress-label"><span>{t.onboarding.progress}</span><strong>{completed} / {taskNames.length}</strong></div>
        <progress value={completed} max={taskNames.length} aria-label={t.onboarding.progressLabel(entry.employee)} />
        <fieldset className="checklist"><legend>{t.onboarding.tasks}</legend>{taskNames.map((task, index) =>
          <div className="checklist-task" key={task}>
            <label><input type="checkbox" checked={entry.tasks[index] && !(task === 'Prepare laptop' && laptopBlocked)} disabled={!toggle || (task === 'Prepare laptop' && laptopBlocked)} onChange={() => toggle?.(entry, index, task)} /><span>{t.task[task]}</span></label>
            {task === 'Prepare laptop' && entry.requiresLaptop !== false && (laptops.length ? <ul className="task-devices">{laptops.map(asset => <li key={asset.id}><a className="table-link" href={assetHref(asset.id)}>{asset.id} · {asset.name}<ArrowUpRight size={13} /></a></li>)}</ul> : <p className="task-devices muted">{t.onboarding.noLaptop} <a className="table-link" href="#assets">{t.onboarding.openInventory}</a></p>)}
          </div>
        )}</fieldset>
        <details className="checks">
          <summary>{t.onboarding.compliance} · {complianceControls.filter(control => entry.controls?.[control]).length} / {complianceControls.length}</summary>
          <p className="muted">{t.onboarding.complianceNote}</p>
          {confirmControl && <label>{t.onboarding.confirmedBy}<select value={operator} onChange={event => setOperator(event.target.value)}>{technicians.map(name => <option key={name}>{name}</option>)}</select></label>}
          <fieldset className="checklist"><legend>{t.onboarding.controls}</legend>{complianceControls.map((control, index) => {
            const confirmation = entry.controls?.[control]
            return <div key={control} className="checklist-task">
              <label><input type="checkbox" checked={Boolean(confirmation)} disabled={!confirmControl} onChange={() => confirmControl?.(entry, control, operator)} /><span>{t.control[control]}</span></label>
              <p className="task-devices muted">{confirmation ? `${confirmation.by} · ${formatDate(confirmation.at, dateTimeFormat)}` : t.onboarding.pending(responsible[index])}</p>
            </div>
          })}</fieldset>
        </details>
      </section>
    })}</div>
  </>
}
