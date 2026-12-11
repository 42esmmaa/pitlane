import { ArrowUpRight, CalendarDays } from 'lucide-react'
import { Avatar, Badge, PageHeading } from '../components/ui'
import { dateLabel, taskNames, type Asset, type Onboarding } from '../model'

import { assetHref } from '../routes'

export function Onboardings({ entries, assets, toggle }: { entries: Onboarding[]; assets: Asset[]; toggle: (entry: Onboarding, index: number, label: string) => void }) {
  return <>
    <PageHeading title="Onboarding" description="Prepare new employees for their first day and track IT setup." />
    <div className="onboarding-grid">{entries.map(entry => {
      const laptops = assets.filter(asset => asset.employee === entry.employee && asset.status === 'Assigned' && asset.type === 'Laptop')
      const completed = entry.tasks.filter(Boolean).length
      return <section className="panel onboarding-card" key={entry.id} aria-labelledby={entry.id}>
        <div className="onboarding-head"><Avatar name={entry.employee} /><div><h2 id={entry.id}>{entry.employee}</h2><p>{entry.role} · {entry.team}</p></div></div>
        <div className="onboarding-meta"><span><CalendarDays size={15} /> Starts {dateLabel(entry.startDate)}</span><Badge>{completed === taskNames.length ? 'Completed' : completed ? 'In Progress' : 'Open'}</Badge></div>
        <div className="progress-label"><span>Checklist progress</span><strong>{completed} / {taskNames.length}</strong></div>
        <progress value={completed} max={taskNames.length} aria-label={`${entry.employee} checklist progress`} />
        <fieldset className="checklist"><legend>IT setup tasks</legend>{taskNames.map((task, index) =>
          <div className="checklist-task" key={task}>
            <label><input type="checkbox" checked={entry.tasks[index]} onChange={() => toggle(entry, index, task)} /><span>{task}</span></label>
            {task === 'Prepare laptop' && (laptops.length ? <ul className="task-devices">{laptops.map(asset => <li key={asset.id}><a className="table-link" href={assetHref(asset.id)}>{asset.id} · {asset.name}<ArrowUpRight size={13} /></a></li>)}</ul> : <p className="task-devices muted">No laptop assigned. <a className="table-link" href="#assets">Open inventory</a></p>)}
          </div>
        )}</fieldset>
      </section>
    })}</div>
  </>
}
