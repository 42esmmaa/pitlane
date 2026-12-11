import { CalendarDays } from 'lucide-react'
import { Avatar, Badge, PageHeading } from '../components/ui'
import { dateLabel, taskNames, type Onboarding } from '../model'

export function Onboardings({ entries, toggle }: { entries: Onboarding[]; toggle: (entry: Onboarding, index: number, label: string) => void }) {
  return <>
    <PageHeading title="Onboarding" description="Prepare new employees for their first day and track IT setup." />
    <div className="onboarding-grid">{entries.map(entry => {
      const completed = entry.tasks.filter(Boolean).length
      return <section className="panel onboarding-card" key={entry.id} aria-labelledby={entry.id}>
        <div className="onboarding-head"><Avatar name={entry.employee} /><div><h2 id={entry.id}>{entry.employee}</h2><p>{entry.role} · {entry.team}</p></div></div>
        <div className="onboarding-meta"><span><CalendarDays size={15} /> Starts {dateLabel(entry.startDate)}</span><Badge>{completed === taskNames.length ? 'Completed' : completed ? 'In Progress' : 'Open'}</Badge></div>
        <div className="progress-label"><span>Checklist progress</span><strong>{completed} / {taskNames.length}</strong></div>
        <progress value={completed} max={taskNames.length} aria-label={`${entry.employee} checklist progress`} />
        <fieldset className="checklist"><legend>IT setup tasks</legend>{taskNames.map((task, index) =>
          <label key={task}><input type="checkbox" checked={entry.tasks[index]} onChange={() => toggle(entry, index, task)} /><span>{task}</span></label>
        )}</fieldset>
      </section>
    })}</div>
  </>
}
