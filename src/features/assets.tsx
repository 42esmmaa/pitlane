import { useState } from 'react'
import { ArrowLeft, ArrowUpRight, Laptop, Pencil, Plus, Search } from 'lucide-react'
import { Avatar, Badge, Empty, Modal, PageHeading } from '../components/ui'
import { assetStatuses, deviceTypes, employees, type Asset, type Ticket } from '../model'

import { assetHref, ticketHref } from '../routes'
import { dateTimeFormat, useI18n } from '../i18n'
import { recordDetail, recordTerm } from '../i18n/records'

export function Assets({ assets, employee, saveAsset }: { assets: Asset[]; employee?: boolean; saveAsset?: (asset: Asset) => string }) {
  const { t } = useI18n()
  const [query, setQuery] = useState('')
  const [location, setLocation] = useState('')
  const [type, setType] = useState('')
  const [status, setStatus] = useState('')
  const [adding, setAdding] = useState(false)
  const visible = assets.filter(asset => (!location || asset.location === location) && (!type || asset.type === type)
    && (!status || asset.status === status) && [asset.id, asset.name, asset.serial, asset.employee, asset.location].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return <>
    <PageHeading title={employee ? t.assets.myDevices : t.shell.pages.assets} description={employee ? t.assets.myDevicesDescription : t.assets.description}>
      {saveAsset && <button className="button primary" onClick={() => setAdding(true)}><Plus size={16} /> {t.assets.addDevice}</button>}
    </PageHeading>
    <section className="panel" aria-label={t.assets.inventory}>
      <div className="panel-heading"><div><h2><Laptop size={18} /> {t.assets.inventory}</h2><p>{t.assets.summary(assets.length, assets.filter(asset => asset.status === 'Available').length)}</p></div></div>
      <div className="toolbar">
        <label className="search"><Search size={16} /><input type="search" aria-label={t.assets.search} placeholder={t.assets.searchPlaceholder} value={query} onChange={event => setQuery(event.target.value)} /></label>
        <div className="filters">
          <select aria-label={t.assets.filterLocation} value={location} onChange={event => setLocation(event.target.value)}><option value="">{t.assets.allLocations}</option>{[...new Set(assets.map(asset => asset.location))].sort().map(item => <option key={item}>{item}</option>)}</select>
          <select aria-label={t.assets.filterType} value={type} onChange={event => setType(event.target.value)}><option value="">{t.assets.allTypes}</option>{[...new Set(assets.map(asset => asset.type))].sort().map(item => <option key={item} value={item}>{recordTerm(item, t)}</option>)}</select>
          <select aria-label={t.assets.filterStatus} value={status} onChange={event => setStatus(event.target.value)}><option value="">{t.assets.allStatuses}</option>{assetStatuses.map(item => <option key={item} value={item}>{t.assetStatus[item]}</option>)}</select>
        </div>
      </div>
      {visible.length ? <div className="table-scroll"><table>
        <thead><tr><th>{t.assets.assetId}</th><th>{t.assets.deviceName}</th><th>{t.assets.deviceType}</th><th>{t.assets.serial}</th><th>{t.assets.employee}</th><th>{t.assets.status}</th><th>{t.assets.location}</th></tr></thead>
        <tbody>{visible.map(asset => <tr key={asset.id}>
          <td className="mono">{asset.id}</td>
          <td><a className="table-link" aria-label={t.assets.view(asset.id, asset.name)} href={assetHref(asset.id)}>{asset.name}<ArrowUpRight size={14} /></a></td>
          <td>{recordTerm(asset.type, t)}</td><td className="mono">{asset.serial || `PIT-${asset.id}`}</td><td>{asset.employee ? <span className="person"><Avatar name={asset.employee} />{asset.employee}</span> : <span className="muted">{t.common.unassigned}</span>}</td>
          <td><Badge value={asset.status}>{t.assetStatus[asset.status]}</Badge></td><td>{asset.location}</td>
        </tr>)}</tbody>
      </table></div> : <Empty title={t.assets.empty}>{t.assets.emptyDetail}</Empty>}
    </section>
    {adding && saveAsset && <AssetEditor asset={{ id: '', name: '', type: 'Laptop', employee: '', status: 'Available', location: '', serial: '' }} close={() => setAdding(false)} save={saveAsset} />}
  </>
}

export function AssetDetail({ asset, tickets, saveAsset }: { asset?: Asset; tickets: Ticket[]; saveAsset?: (asset: Asset) => string }) {
  const { t, formatDate } = useI18n()
  const [editing, setEditing] = useState(false)
  const back = <a className="detail-back" href="#assets"><ArrowLeft size={16} /> {t.assets.back}</a>
  if (!asset) return <>{back}<div className="panel"><Empty title={t.assets.notFound}>{t.assets.notFoundDetail}</Empty></div></>

  return <>
    {back}
    <PageHeading title={asset.name} description={`${asset.id} · ${recordTerm(asset.type, t)}`}>
      {saveAsset && <button className="button primary" onClick={() => setEditing(true)}><Pencil size={15} /> {t.assets.editDevice}</button>}
    </PageHeading>
    <div className="detail-grid">
      <section className="panel detail-section">
        <h2>{t.assets.linkedTickets}</h2>
        {tickets.length ? <ul className="linked-tickets">{tickets.map(ticket => <li key={ticket.id}>
          <a className="table-link" href={ticketHref(ticket.id)}><span className="mono">{ticket.id}</span>{ticket.title}<ArrowUpRight size={14} /></a>
          <Badge value={ticket.status}>{t.status[ticket.status]}</Badge>
        </li>)}</ul> : <p className="muted">{t.assets.noLinkedTickets}</p>}
      </section>
      <section className="panel detail-section">
        <h2>{t.assets.details}</h2>
        <dl className="detail-fields">
          <div><dt>{t.assets.status}</dt><dd><Badge value={asset.status}>{t.assetStatus[asset.status]}</Badge></dd></div>
          <div><dt>{t.assets.employee}</dt><dd>{asset.employee || t.common.unassigned}</dd></div>
          <div><dt>{t.assets.location}</dt><dd>{asset.location}</dd></div>
          <div><dt>{t.assets.serialNumber}</dt><dd>{asset.serial || `PIT-${asset.id}`}</dd></div>
        </dl>
      </section>
      {saveAsset && <section className="panel detail-section">
        <h2>{t.assets.history}</h2>
        {asset.history?.length ? <ol className="timeline">{[...asset.history].reverse().map(entry =>
          <li key={entry.at}><div><strong>{recordDetail(entry.from, t)} → {recordDetail(entry.to, t)}</strong><time dateTime={entry.at}>{formatDate(entry.at, dateTimeFormat)}</time></div></li>
        )}</ol> : <p className="muted">{t.assets.noHistory}</p>}
      </section>}
    </div>
    {editing && saveAsset && <AssetEditor asset={asset} close={() => setEditing(false)} save={saveAsset} />}
  </>
}

function AssetEditor({ asset, close, save }: { asset: Asset; close: () => void; save: (asset: Asset) => string }) {
  const { t } = useI18n()
  const [draft, setDraft] = useState({ ...asset, serial: asset.serial ?? (asset.id ? `PIT-${asset.id}` : '') })
  const [error, setError] = useState('')
  return <Modal title={asset.id ? t.assets.editDevice : t.assets.addDevice} subtitle={asset.id || t.assets.inventory} close={close}>
      <form className="editor" onSubmit={event => {
        event.preventDefault()
        const error = save({ ...draft, name: draft.name.trim(), serial: draft.serial.trim(), location: draft.location.trim() })
        setError(error)
        if (!error) close()
      }}>
        <label>{t.assets.deviceName}<input value={draft.name} required maxLength={100} onChange={event => setDraft({ ...draft, name: event.target.value })} /></label>
        <label>{t.assets.deviceType}<select value={draft.type} onChange={event => setDraft({ ...draft, type: event.target.value })}>
          {[...new Set([asset.type, ...deviceTypes])].map(type => <option key={type} value={type}>{recordTerm(type, t)}</option>)}
        </select></label>
        <label>{t.assets.serialNumber}<input value={draft.serial} required maxLength={80} onChange={event => setDraft({ ...draft, serial: event.target.value })} /></label>
        <label>{t.assets.location}<input value={draft.location} required maxLength={100} onChange={event => setDraft({ ...draft, location: event.target.value })} /></label>
        <label>{t.assets.status}<select value={draft.status} onChange={event => {
          const status = event.target.value as Asset['status']
          setDraft({ ...draft, status, employee: status === 'Assigned' ? draft.employee : '' })
        }}>{assetStatuses.map(status => <option key={status} value={status}>{t.assetStatus[status]}</option>)}</select></label>
        <label>{t.assets.employee}<select value={draft.employee} required={draft.status === 'Assigned'} onChange={event => {
          const employee = event.target.value
          setDraft({ ...draft, employee, status: employee ? 'Assigned' : draft.status === 'Assigned' ? 'Available' : draft.status })
        }}><option value="">{t.common.unassigned}</option>{employees.map(employee => <option key={employee}>{employee}</option>)}</select></label>
        {error && <p role="alert" className="storage-error">{error}</p>}

        <div className="modal-actions"><button type="button" className="button secondary" onClick={close}>{t.common.cancel}</button><button type="submit" className="button primary">{asset.id ? t.common.saveChanges : t.assets.addDevice}</button></div>
      </form>
  </Modal>
}
