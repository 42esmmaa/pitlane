import { useState } from 'react'
import { ArrowLeft, ArrowUpRight, Laptop, Pencil, Plus, Search } from 'lucide-react'
import { Avatar, Badge, Empty, Modal, PageHeading } from '../components/ui'
import { assetStatuses, dateLabel, deviceTypes, employees, type Asset, type Ticket } from '../model'

import { assetHref, ticketHref } from '../routes'

export function Assets({ assets, employee, saveAsset }: { assets: Asset[]; employee?: boolean; saveAsset?: (asset: Asset) => string }) {
  const [query, setQuery] = useState('')
  const [location, setLocation] = useState('')
  const [type, setType] = useState('')
  const [status, setStatus] = useState('')
  const [adding, setAdding] = useState(false)
  const visible = assets.filter(asset => (!location || asset.location === location) && (!type || asset.type === type)
    && (!status || asset.status === status) && [asset.id, asset.name, asset.serial, asset.employee, asset.location].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return <>
    <PageHeading title={employee ? "My devices" : "IT Assets"} description={employee ? "View the equipment assigned to you." : "Manage hardware availability and employee assignments."}>
      {saveAsset && <button className="button primary" onClick={() => setAdding(true)}><Plus size={16} /> Add device</button>}
    </PageHeading>
    <section className="panel" aria-label="Hardware inventory">
      <div className="panel-heading"><div><h2><Laptop size={18} /> Hardware inventory</h2><p>{assets.length} devices · {assets.filter(asset => asset.status === 'Available').length} available</p></div></div>
      <div className="toolbar">
        <label className="search"><Search size={16} /><input type="search" aria-label="Search devices" placeholder="Search devices…" value={query} onChange={event => setQuery(event.target.value)} /></label>
        <div className="filters">
          <select aria-label="Filter devices by location" value={location} onChange={event => setLocation(event.target.value)}><option value="">All locations</option>{[...new Set(assets.map(asset => asset.location))].sort().map(item => <option key={item}>{item}</option>)}</select>
          <select aria-label="Filter devices by type" value={type} onChange={event => setType(event.target.value)}><option value="">All device types</option>{[...new Set(assets.map(asset => asset.type))].sort().map(item => <option key={item}>{item}</option>)}</select>
          <select aria-label="Filter devices by status" value={status} onChange={event => setStatus(event.target.value)}><option value="">All statuses</option>{assetStatuses.map(item => <option key={item}>{item}</option>)}</select>
        </div>
      </div>
      {visible.length ? <div className="table-scroll"><table>
        <thead><tr><th>Asset ID</th><th>Device name</th><th>Device type</th><th>Serial</th><th>Assigned employee</th><th>Status</th><th>Location</th></tr></thead>
        <tbody>{visible.map(asset => <tr key={asset.id}>
          <td className="mono">{asset.id}</td>
          <td><a className="table-link" aria-label={`View ${asset.id} ${asset.name}`} href={assetHref(asset.id)}>{asset.name}<ArrowUpRight size={14} /></a></td>
          <td>{asset.type}</td><td className="mono">{asset.serial || `PIT-${asset.id}`}</td><td>{asset.employee ? <span className="person"><Avatar name={asset.employee} />{asset.employee}</span> : <span className="muted">Unassigned</span>}</td>
          <td><Badge>{asset.status}</Badge></td><td>{asset.location}</td>
        </tr>)}</tbody>
      </table></div> : <Empty title="No devices found">Try a different search or filter.</Empty>}
    </section>
    {adding && saveAsset && <AssetEditor asset={{ id: '', name: '', type: 'Laptop', employee: '', status: 'Available', location: '', serial: '' }} close={() => setAdding(false)} save={saveAsset} />}
  </>
}

export function AssetDetail({ asset, tickets, saveAsset }: { asset?: Asset; tickets: Ticket[]; saveAsset?: (asset: Asset) => string }) {
  const [editing, setEditing] = useState(false)
  const back = <a className="detail-back" href="#assets"><ArrowLeft size={16} /> Back to IT Assets</a>
  if (!asset) return <>{back}<div className="panel"><Empty title="Device not found">This device is unavailable in this workspace.</Empty></div></>

  return <>
    {back}
    <PageHeading title={asset.name} description={`${asset.id} · ${asset.type}`}>
      {saveAsset && <button className="button primary" onClick={() => setEditing(true)}><Pencil size={15} /> Edit device</button>}
    </PageHeading>
    <div className="detail-grid">
      <section className="panel detail-section">
        <h2>Linked tickets</h2>
        {tickets.length ? <ul className="linked-tickets">{tickets.map(ticket => <li key={ticket.id}>
          <a className="table-link" href={ticketHref(ticket.id)}><span className="mono">{ticket.id}</span>{ticket.title}<ArrowUpRight size={14} /></a>
          <Badge>{ticket.status}</Badge>
        </li>)}</ul> : <p className="muted">No tickets linked to this device.</p>}
      </section>
      <section className="panel detail-section">
        <h2>Device details</h2>
        <dl className="detail-fields">
          <div><dt>Status</dt><dd><Badge>{asset.status}</Badge></dd></div>
          <div><dt>Assigned employee</dt><dd>{asset.employee || 'Unassigned'}</dd></div>
          <div><dt>Location</dt><dd>{asset.location}</dd></div>
          <div><dt>Serial number</dt><dd>{asset.serial || `PIT-${asset.id}`}</dd></div>
        </dl>
      </section>
      {saveAsset && <section className="panel detail-section">
        <h2>Assignment and lifecycle history</h2>
        {asset.history?.length ? <ol className="timeline">{[...asset.history].reverse().map(entry =>
          <li key={entry.at}><div><strong>{entry.from} → {entry.to}</strong><time dateTime={entry.at}>{dateLabel(entry.at, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</time></div></li>
        )}</ol> : <p className="muted">No changes recorded yet.</p>}
      </section>}
    </div>
    {editing && saveAsset && <AssetEditor asset={asset} close={() => setEditing(false)} save={saveAsset} />}
  </>
}

function AssetEditor({ asset, close, save }: { asset: Asset; close: () => void; save: (asset: Asset) => string }) {
  const [draft, setDraft] = useState({ ...asset, serial: asset.serial ?? (asset.id ? `PIT-${asset.id}` : '') })
  const [error, setError] = useState('')
  return <Modal title={asset.id ? 'Edit device' : 'Add device'} subtitle={asset.id || 'Hardware inventory'} close={close}>
      <form className="editor" onSubmit={event => {
        event.preventDefault()
        const error = save({ ...draft, name: draft.name.trim(), serial: draft.serial.trim(), location: draft.location.trim() })
        setError(error)
        if (!error) close()
      }}>
        <label>Device name<input value={draft.name} required maxLength={100} onChange={event => setDraft({ ...draft, name: event.target.value })} /></label>
        <label>Device type<select value={draft.type} onChange={event => setDraft({ ...draft, type: event.target.value })}>
          {[...new Set([asset.type, ...deviceTypes])].map(type => <option key={type}>{type}</option>)}
        </select></label>
        <label>Serial number<input value={draft.serial} required maxLength={80} onChange={event => setDraft({ ...draft, serial: event.target.value })} /></label>
        <label>Location<input value={draft.location} required maxLength={100} onChange={event => setDraft({ ...draft, location: event.target.value })} /></label>
        <label>Status<select value={draft.status} onChange={event => {
          const status = event.target.value as Asset['status']
          setDraft({ ...draft, status, employee: status === 'Assigned' ? draft.employee : '' })
        }}>{assetStatuses.map(status => <option key={status}>{status}</option>)}</select></label>
        <label>Assigned employee<select value={draft.employee} required={draft.status === 'Assigned'} onChange={event => {
          const employee = event.target.value
          setDraft({ ...draft, employee, status: employee ? 'Assigned' : draft.status === 'Assigned' ? 'Available' : draft.status })
        }}><option value="">Unassigned</option>{employees.map(employee => <option key={employee}>{employee}</option>)}</select></label>
        {error && <p role="alert" className="storage-error">{error}</p>}

        <div className="modal-actions"><button type="button" className="button secondary" onClick={close}>Cancel</button><button type="submit" className="button primary">{asset.id ? 'Save changes' : 'Add device'}</button></div>
      </form>
  </Modal>
}
