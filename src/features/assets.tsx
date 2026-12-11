import { useState } from 'react'
import { ArrowLeft, ArrowUpRight, Laptop, Pencil } from 'lucide-react'
import { Avatar, Badge, Empty, Modal, PageHeading } from '../components/ui'
import { assetStatuses, employees, type Asset, type Ticket } from '../model'

import { assetHref, ticketHref } from '../routes'

export function Assets({ assets }: { assets: Asset[] }) {
  return <>
    <PageHeading title="IT Assets" description="Manage hardware availability and employee assignments." />
    <section className="panel" aria-label="Hardware inventory">
      <div className="panel-heading"><div><h2><Laptop size={18} /> Hardware inventory</h2><p>{assets.length} devices · {assets.filter(asset => asset.status === 'Available').length} available</p></div></div>
      <div className="table-scroll"><table>
        <thead><tr><th>Asset ID</th><th>Device name</th><th>Device type</th><th>Assigned employee</th><th>Status</th><th>Location</th></tr></thead>
        <tbody>{assets.map(asset => <tr key={asset.id}>
          <td className="mono">{asset.id}</td>
          <td><a className="table-link" aria-label={`View ${asset.id} ${asset.name}`} href={assetHref(asset.id)}>{asset.name}<ArrowUpRight size={14} /></a></td>
          <td>{asset.type}</td><td>{asset.employee ? <span className="person"><Avatar name={asset.employee} />{asset.employee}</span> : <span className="muted">Unassigned</span>}</td>
          <td><Badge>{asset.status}</Badge></td><td>{asset.location}</td>
        </tr>)}</tbody>
      </table></div>
    </section>
  </>
}

export function AssetDetail({ asset, tickets, saveAsset }: { asset?: Asset; tickets: Ticket[]; saveAsset: (asset: Asset) => void }) {
  const [draft, setDraft] = useState<Asset | null>(null)
  const back = <a className="detail-back" href="#assets"><ArrowLeft size={16} /> Back to IT Assets</a>
  if (!asset) return <>{back}<div className="panel"><Empty title="Device not found">This device is unavailable in this workspace.</Empty></div></>

  return <>
    {back}
    <PageHeading title={asset.name} description={`${asset.id} · ${asset.type}`}>
      <button className="button primary" onClick={() => setDraft(asset)}><Pencil size={15} /> Edit device</button>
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
        </dl>
      </section>
    </div>
    {draft && <Modal title={draft.name} subtitle={`${draft.id} · ${draft.type}`} close={() => setDraft(null)}>
      <form className="editor" onSubmit={event => { event.preventDefault(); saveAsset(draft); setDraft(null) }}>
        <label>Status<select value={draft.status} onChange={event => {
          const status = event.target.value as Asset['status']
          setDraft({ ...draft, status, employee: status === 'Assigned' ? draft.employee : '' })
        }}>{assetStatuses.map(status => <option key={status}>{status}</option>)}</select></label>
        <label>Assigned employee<select value={draft.employee} required={draft.status === 'Assigned'} onChange={event => {
          const employee = event.target.value
          setDraft({ ...draft, employee, status: employee ? 'Assigned' : draft.status === 'Assigned' ? 'Available' : draft.status })
        }}><option value="">Unassigned</option>{employees.map(employee => <option key={employee}>{employee}</option>)}</select></label>
        <div className="modal-actions"><button type="button" className="button secondary" onClick={() => setDraft(null)}>Cancel</button><button type="submit" className="button primary">Save changes</button></div>
      </form>
    </Modal>}
  </>
}
