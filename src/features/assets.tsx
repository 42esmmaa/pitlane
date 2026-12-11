import { useState } from 'react'
import { ArrowUpRight, Laptop } from 'lucide-react'
import { Avatar, Badge, Modal, PageHeading } from '../components/ui'
import { assetStatuses, employees, type Asset } from '../model'

export function Assets({ assets, saveAsset }: { assets: Asset[]; saveAsset: (asset: Asset) => void }) {
  const [draft, setDraft] = useState<Asset | null>(null)
  return <>
    <PageHeading title="IT Assets" description="Manage hardware availability and employee assignments." />
    <section className="panel" aria-label="Hardware inventory">
      <div className="panel-heading"><div><h2><Laptop size={18} /> Hardware inventory</h2><p>{assets.length} devices · {assets.filter(asset => asset.status === 'Available').length} available</p></div></div>
      <div className="table-scroll"><table>
        <thead><tr><th>Asset ID</th><th>Device name</th><th>Device type</th><th>Assigned employee</th><th>Status</th><th>Location</th></tr></thead>
        <tbody>{assets.map(asset => <tr key={asset.id}>
          <td className="mono">{asset.id}</td>
          <td><button className="table-link" aria-label={`Edit ${asset.id} ${asset.name}`} onClick={() => setDraft(asset)}>{asset.name}<ArrowUpRight size={14} /></button></td>
          <td>{asset.type}</td><td>{asset.employee ? <span className="person"><Avatar name={asset.employee} />{asset.employee}</span> : <span className="muted">Unassigned</span>}</td>
          <td><Badge>{asset.status}</Badge></td><td>{asset.location}</td>
        </tr>)}</tbody>
      </table></div>
    </section>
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
