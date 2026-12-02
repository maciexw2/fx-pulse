import { useMemo, useState } from 'react'
import { Box, CarFront, ChevronLeft, ChevronRight, Crosshair, LocateFixed, Search, Trash2, Users } from 'lucide-react'
import type { EntityAction, EntityRow, Kind } from '../types'
import { groupScripts } from '../utils/exportReport'

const kinds = { vehicle: ['Vehicle', CarFront], ped: ['Ped', Users], object: ['Object', Box] } as const
const limits = [25, 50, 100, 250]
const pageSize = 10

export function EntitiesTab({ rows, loaded, busy, onAction }: {
  rows: EntityRow[]
  loaded: boolean
  busy: boolean
  onAction: (action: EntityAction, row: EntityRow) => void
}) {
  const [search, setSearch] = useState('')
  const [kind, setKind] = useState<Kind | 'all'>('all')
  const [radius, setRadius] = useState('100')
  const [sort, setSort] = useState('distance')
  const [page, setPage] = useState(0)

  const matches = useMemo(() => {
    const query = search.trim().toLowerCase()
    return rows.filter((row) =>
      (kind === 'all' || row.kind === kind) &&
      (radius === 'all' || row.distance <= Number(radius)) &&
      (!query || [row.name, row.hash, row.script, row.netId?.toString()].some((field) => field?.toLowerCase().includes(query))),
    ).sort((a, b) => sort === 'script' ? a.script.localeCompare(b.script) || a.distance - b.distance : a.distance - b.distance)
  }, [rows, kind, radius, search, sort])
  const scripts = useMemo(() => groupScripts(matches).slice(0, 5), [matches])
  const last = Math.max(0, Math.ceil(matches.length / pageSize) - 1)
  const current = Math.min(page, last)

  return <div className="entity-layout">
    <article className="card table-card">
      <div className="filter-bar">
        <label className="search"><Search size={15} /><input placeholder="Search entities" aria-label="Search entities" value={search} onChange={(e) => { setSearch(e.target.value); setPage(0) }} /></label>
        <select aria-label="Entity type" value={kind} onChange={(e) => { setKind(e.target.value as Kind | 'all'); setPage(0) }}>
          <option value="all">All types</option><option value="vehicle">Vehicles</option><option value="ped">Peds</option><option value="object">Objects</option>
        </select>
        <select aria-label="Radius" value={radius} onChange={(e) => { setRadius(e.target.value); setPage(0) }}>
          {limits.map((limit) => <option key={limit} value={limit}>{limit} m</option>)}<option value="all">All distances</option>
        </select>
        <select aria-label="Sort entities" value={sort} onChange={(e) => { setSort(e.target.value); setPage(0) }}>
          <option value="distance">Nearest</option><option value="script">Owner script</option>
        </select>
      </div>
      <div className="table-scroll">
        <table>
          <thead><tr><th>Model</th><th>Type</th><th>Owner script</th><th>Distance</th><th>Net ID</th><th className="right">Actions</th></tr></thead>
          <tbody>{matches.slice(current * pageSize, (current + 1) * pageSize).map((row) => {
            const [label, Icon] = kinds[row.kind]
            return <tr key={row.id}>
              <td className="mono" title={row.hash}>{row.name}</td>
              <td><span className="table-kind"><Icon size={14} />{label}</span></td>
              <td className="mono muted">{row.script}</td>
              <td className="mono">{row.distance.toFixed(1)} m</td>
              <td className="mono muted">{row.netId ?? '—'}</td>
              <td><div className="row-actions">
                <button className="icon-button" disabled={busy} title="Inspect (3D)" aria-label={`Inspect ${row.name} in 3D`} onClick={() => onAction('inspect', row)}><Crosshair size={15} /></button>
                <button className="icon-button" disabled={busy} title="Teleport to entity" aria-label={`Teleport to ${row.name}`} onClick={() => onAction('teleport', row)}><LocateFixed size={15} /></button>
                <button className="icon-button danger" disabled={busy} title="Delete entity" aria-label={`Delete ${row.name}`} onClick={() => onAction('delete', row)}><Trash2 size={15} /></button>
              </div></td>
            </tr>
          })}</tbody>
        </table>
        {matches.length === 0 && <p className="empty">{loaded ? 'No entities match these filters.' : 'Waiting for the first entity scan…'}</p>}
      </div>
      <div className="table-footer">
        <span>{matches.length ? `${current * pageSize + 1}–${Math.min(matches.length, (current + 1) * pageSize)} of ` : ''}{matches.length} entities</span>
        <div className="row-actions">
          <button className="icon-button" disabled={current === 0} onClick={() => setPage(current - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
          <button className="icon-button" disabled={current === last} onClick={() => setPage(current + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
        </div>
      </div>
    </article>
    <article className="card script-card">
      <div className="section-head"><h2><span className="icon-tile"><Box size={15} /></span> Top owner scripts</h2></div>
      {scripts.length > 0 ? <dl className="line-list">
        {scripts.map(([name, count]) => <div key={name}><dt title={name}>{name}</dt><dd>{count}</dd></div>)}
      </dl> : <p className="empty">No script counts available.</p>}
    </article>
  </div>
}
