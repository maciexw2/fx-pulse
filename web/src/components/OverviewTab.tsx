import { useState } from 'react'
import { Activity, Box, CarFront, Clock3, HardDrive, MapPin, Radio, Users } from 'lucide-react'
import type { Kind, Sample } from '../types'
import { statistics } from '../utils/exportReport'
import { SparklineChart } from './SparklineChart'

const pools = [
  { kind: 'vehicle', label: 'Vehicles', Icon: CarFront, color: 'mint' },
  { kind: 'ped', label: 'Peds', Icon: Users, color: 'violet' },
  { kind: 'object', label: 'Objects', Icon: Box, color: 'blue' },
] as const

export function OverviewTab({ sample, history, counts }: {
  sample?: Sample
  history: Sample[]
  counts?: Record<Kind, number>
}) {
  const [metric, setMetric] = useState<'frameMs' | 'fps'>('frameMs')
  const values = history.map((point) => point[metric])
  const stats = statistics(values)
  const total = counts ? counts.vehicle + counts.ped + counts.object : undefined
  const frameTone = !sample || sample.frameMs <= 16.7 ? 'mint' : sample.frameMs <= 33.3 ? 'amber' : 'rose'
  const current = sample?.[metric]
  const digits = metric === 'fps' ? 0 : 2
  const unit = metric === 'fps' ? 'FPS' : 'ms'

  return <>
    <div className="metrics">
      <article className="card metric">
        <div><Activity size={15} /> Frame rate</div>
        <strong className={frameTone}>{sample?.fps.toFixed(0) ?? '—'} <small>FPS</small></strong>
      </article>
      <article className="card metric">
        <div><Clock3 size={15} /> Frame time</div>
        <strong>{sample?.frameMs.toFixed(2) ?? '—'} <small>ms</small></strong>
      </article>
      <article className="card metric">
        <div><Box size={15} /> Streamed entities</div>
        <strong>{total?.toLocaleString() ?? '—'}</strong>
      </article>
    </div>

    <div className="overview-grid">
      <article className="card timeline">
        <div className="section-head">
          <h2><span className="icon-tile"><Activity size={15} /></span> Frame history</h2>
          <div className="segmented" aria-label="Chart metric">
            <button type="button" aria-pressed={metric === 'frameMs'} onClick={() => setMetric('frameMs')}>Frame time</button>
            <button type="button" aria-pressed={metric === 'fps'} onClick={() => setMetric('fps')}>FPS</button>
          </div>
        </div>
        <div className="chart-summary"><strong>{current?.toFixed(digits) ?? '—'} <small>{unit}</small></strong><span>{history.length} / 60 samples</span></div>
        <SparklineChart values={values} metric={metric} />
        <div className="chart-statistics">
          {[['Avg', stats?.avg], ['Min', stats?.min], ['Max', stats?.max]].map(([label, number]) =>
            <div key={label}><span>{label}</span><strong>{typeof number === 'number' ? number.toFixed(digits) : '—'} <small>{unit}</small></strong></div>,
          )}
        </div>
      </article>

      <article className="card pool-card">
        <div className="section-head"><h2><span className="icon-tile violet"><Box size={15} /></span> Entity pools</h2></div>
        <div className="pool-total"><strong>{total?.toLocaleString() ?? '—'}</strong><span> in client scope</span></div>
        <div className="pool-bar" aria-hidden="true">
          {pools.map(({ kind, color }) => <i key={kind} className={color} style={{ flex: counts?.[kind] ?? 0 }} />)}
        </div>
        <dl className="line-list">
          {pools.map(({ kind, label, Icon, color }) => <div key={kind}>
            <dt><Icon size={15} className={color} />{label}</dt><dd>{counts?.[kind]?.toLocaleString() ?? '—'}</dd>
          </div>)}
        </dl>
      </article>

      <article className="card compact-card">
        <div className="section-head"><h2><span className="icon-tile blue"><MapPin size={15} /></span> Player position</h2>
          <span className="zone">{sample?.zone ?? '—'}</span>
        </div>
        <dl className="coords">
          {(['x', 'y', 'z'] as const).map((axis) => <div key={axis}><dt>{axis.toUpperCase()}</dt><dd>{sample?.coords[axis].toFixed(2) ?? '—'}</dd></div>)}
        </dl>
      </article>
      <article className="card compact-card">
        <div className="section-head"><h2><span className="icon-tile"><Radio size={15} /></span> Streaming</h2></div>
        <dl className="line-list streaming">
          <div><dt><Radio size={14} /> Pending requests</dt><dd>{sample?.streamingRequests ?? '—'}</dd></div>
          <div><dt><HardDrive size={14} /> Profiler Lua heap</dt><dd>{sample ? `${sample.luaMemoryKiB.toFixed(1)} KiB` : '—'}</dd></div>
        </dl>
      </article>
    </div>
  </>
}
