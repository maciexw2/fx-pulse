import { useId, useState } from 'react'

export function SparklineChart({ values, metric }: { values: number[]; metric: 'frameMs' | 'fps' }) {
  const id = useId()
  const [hover, setHover] = useState<number | null>(null)
  const w = 640, h = 146
  const ceiling = Math.max(metric === 'frameMs' ? 16.7 : 120, ...values)
  const step = metric === 'frameMs' ? (ceiling <= 12 ? 2 : ceiling <= 24 ? 4 : 10) : ceiling <= 150 ? 30 : 60
  const max = Math.ceil(ceiling / step) * step
  const grid = Array.from({ length: 5 }, (_, i) => max * i / 4)
  const points = values.map((value, i) => ({
    x: w - (values.length - 1 - i) * w / 59,
    y: h - value / max * (h - 10),
  }))
  const line = points.map(({ x, y }) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ')
  const point = hover === null ? points.at(-1) : points[hover]
  const hoveredValue = hover === null ? undefined : values[hover]
  return <div className="chart-wrap">
    <div className="chart-axis" aria-hidden="true">
      {grid.slice().reverse().map((value) => <span key={value}>{Number(value.toFixed(1))}</span>)}
    </div>
    <div className="chart-inner">
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img"
        aria-label={`Last ${values.length} ${metric === 'fps' ? 'FPS' : 'frame time'} samples`}
        onPointerMove={(event) => {
          const bounds = event.currentTarget.getBoundingClientRect()
          const slot = Math.round((event.clientX - bounds.left) / bounds.width * 59)
          setHover(Math.max(0, Math.min(points.length - 1, slot - 60 + points.length)))
        }}
        onPointerLeave={() => setHover(null)}>
        <defs>
          <linearGradient id={id} x2="0" y2="100%">
            <stop stopColor="#9cc5b9" stopOpacity=".23" />
            <stop offset="1" stopColor="#9cc5b9" stopOpacity=".015" />
          </linearGradient>
        </defs>
        {grid.map((value) => {
          const y = h - value / max * (h - 10)
          return <line key={value} x1={0} x2={w} y1={y} y2={y} className="chart-grid" />
        })}
        {[0, 1, 2, 3, 4, 5].map((tick) =>
          <line key={tick} x1={w * tick / 5} x2={w * tick / 5} y1={10} y2={h} className="chart-grid" />,
        )}
        {points.length > 0 && <>
          <polygon points={`${points[0]!.x},${h} ${line} ${w},${h}`} fill={`url(#${id})`} />
          <polyline points={line} className="chart-line" />
        </>}
        {point && hover !== null && <line x1={point.x} x2={point.x} y1={10} y2={h} className="chart-cursor" />}
      </svg>
      {hoveredValue !== undefined && point && <span className="chart-tooltip" style={{ left: `${Math.min(89, Math.max(12, point.x / w * 100))}%` }}>
        {hoveredValue.toFixed(metric === 'fps' ? 0 : 2)} {metric === 'fps' ? 'FPS' : 'ms'}
      </span>}
      <div className="chart-time"><span>Older</span><span>Now</span></div>
    </div>
  </div>
}
