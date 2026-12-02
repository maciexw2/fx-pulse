import { Activity, Layers3, Radar } from 'lucide-react'
import type { Page } from '../types'

const pages = [
  { id: 'overview', label: 'Overview', Icon: Activity },
  { id: 'entities', label: 'Entity radar', Icon: Radar },
  { id: 'resources', label: 'Resources', Icon: Layers3 },
] as const

export function Sidebar({ page, onChange, preview }: { page: Page; onChange: (page: Page) => void; preview: boolean }) {
  return <aside className="sidebar">
    <div className="brand">
      <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
      <span><strong>FX Pulse</strong><small>FiveM diagnostics</small></span>
    </div>
    <nav aria-label="Diagnostics">
      {pages.map(({ id, label, Icon }) =>
        <button key={id} type="button" className="nav-item" aria-current={page === id ? 'page' : undefined} onClick={() => onChange(id)}>
          <Icon size={16} /><span>{label}</span>
        </button>,
      )}
    </nav>
    <div className="sidebar-status"><span className="dot" />{preview ? 'Browser preview' : 'FiveM client'}</div>
  </aside>
}
