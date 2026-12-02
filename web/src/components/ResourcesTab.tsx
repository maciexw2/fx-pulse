import { useMemo, useState } from 'react'
import { LockKeyhole, Play, RefreshCw, RotateCw, Search, Square } from 'lucide-react'
import type { ResourceAction, ResourceRow } from '../types'

const knownStates = ['started', 'stopped', 'starting', 'stopping', 'uninitialized']

export function ResourcesTab({ rows, loading, busy, onRefresh, onAction }: {
  rows: ResourceRow[]
  loading: boolean
  busy: boolean
  onRefresh: () => void
  onAction: (action: ResourceAction, row: ResourceRow) => void
}) {
  const [search, setSearch] = useState('')
  const [state, setState] = useState('all')
  const states = useMemo(() => [...new Set([...knownStates, ...rows.map((row) => row.state)])], [rows])
  const matches = rows.filter((row) => row.name.toLowerCase().includes(search.trim().toLowerCase()) && (state === 'all' || row.state === state))
  return <article className="card table-card">
    <div className="filter-bar">
      <label className="search"><Search size={15} /><input placeholder="Search resources" aria-label="Search resources" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
      <select aria-label="Resource state" value={state} onChange={(e) => setState(e.target.value)}>
        <option value="all">All states</option>{states.map((item) => <option key={item} value={item}>{item}</option>)}
      </select>
      <button className="button refresh" disabled={loading || busy} onClick={onRefresh}><RefreshCw size={15} />{loading ? 'Refreshing…' : 'Refresh'}</button>
    </div>
    <div className="table-scroll resource-scroll">
      <table>
        <thead><tr><th>Resource</th><th>State</th><th className="right">Actions</th></tr></thead>
        <tbody>{matches.map((row) => <tr key={row.name}>
          <td className="mono">{row.name}</td>
          <td><span className={'state ' + (row.state === 'started' ? 'mint' : row.state === 'stopped' ? 'muted' : 'amber')}><i className="dot" />{row.state}</span></td>
          <td><div className="row-actions">
            {row.protected ? <span className="protected" title="Protected by server configuration"><LockKeyhole size={13} /> Protected</span> : <>
              <button className="icon-button" title="Start resource" aria-label={`Start ${row.name}`} disabled={busy || loading || !['stopped', 'uninitialized'].includes(row.state)} onClick={() => onAction('start', row)}><Play size={14} /></button>
              <button className="icon-button" title="Restart resource" aria-label={`Restart ${row.name}`} disabled={busy || loading || row.state !== 'started'} onClick={() => onAction('restart', row)}><RotateCw size={14} /></button>
              <button className="icon-button danger" title="Stop resource" aria-label={`Stop ${row.name}`} disabled={busy || loading || row.state !== 'started'} onClick={() => onAction('stop', row)}><Square size={13} /></button>
            </>}
          </div></td>
        </tr>)}</tbody>
      </table>
      {matches.length === 0 && <p className="empty">{loading ? 'Loading server resources…' : 'No resources match these filters.'}</p>}
    </div>
    <div className="table-footer"><span>{matches.length} / {rows.length} resources</span></div>
  </article>
}
