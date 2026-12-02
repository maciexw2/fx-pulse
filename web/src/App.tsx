import { useEffect, useRef, useState } from 'react'
import { Activity, Check, Clipboard, Crosshair, Keyboard, X } from 'lucide-react'
import { EntitiesTab } from './components/EntitiesTab'
import { OverviewTab } from './components/OverviewTab'
import { ResourcesTab } from './components/ResourcesTab'
import { Sidebar } from './components/Sidebar'
import { useNuiEvent } from './hooks/useNuiEvent'
import type { EntityAction, EntityRow, Kind, Page, Reply, ResourceAction, ResourceRow, Sample, Snapshot } from './types'
import { copyReport, exportReport } from './utils/exportReport'
import { asRows, browserPreview, fetchNui, sendPreviewEvent } from './utils/fetchNui'
import { mockHistory, mockSample } from './utils/mockData'

const title: Record<Page, string> = { overview: 'Performance overview', entities: 'Entity radar', resources: 'Server resources' }
type Confirmation = { title: string; detail: string; label: string; danger?: boolean; run: () => void }

export default function App() {
  const [visible, setVisible] = useState(browserPreview)
  const [page, setPage] = useState<Page>('overview')
  const [history, setHistory] = useState<Sample[]>(browserPreview ? mockHistory : [])
  const [counts, setCounts] = useState<Record<Kind, number> | undefined>(browserPreview ? mockHistory.at(-1)?.counts : undefined)
  const [entities, setEntities] = useState<EntityRow[]>([])
  const [scanned, setScanned] = useState(false)
  const [resources, setResources] = useState<ResourceRow[]>([])
  const [loading, setLoading] = useState(false)
  const [keepInput, setKeepInput] = useState(false)
  const [inspection, setInspection] = useState<EntityRow | null>(null)
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
  const [manualReport, setManualReport] = useState('')
  const [toast, setToast] = useState<{ message: string; error: boolean } | null>(null)
  const [busy, setBusy] = useState(false)
  const openingEvent = useRef(false)
  const session = useRef(0)
  const toastTimer = useRef<number | undefined>(undefined)
  const dialog = useRef<HTMLDialogElement>(null)
  const deleteRadius = useRef(100)

  function notify(message: string, error = false) {
    window.clearTimeout(toastTimer.current)
    setToast({ message, error })
    toastTimer.current = window.setTimeout(() => setToast(null), 4200)
  }

  function show(next: boolean) {
    session.current += 1
    window.clearTimeout(toastTimer.current)
    setVisible(next)
    setPage('overview')
    setKeepInput(false)
    setInspection(null)
    setConfirmation(null)
    setManualReport('')
    setToast(null)
    setBusy(false)
    setLoading(false)
    setScanned(false)
    setEntities([])
    setResources([])
    setHistory(browserPreview ? mockHistory : [])
    setCounts(browserPreview ? mockHistory.at(-1)?.counts : undefined)
  }

  useNuiEvent<boolean>('visibility', (next) => {
    openingEvent.current = true
    show(next)
  })
  useNuiEvent<Sample>('telemetry', (sample) => {
    setHistory((previous) => [...previous.slice(-59), sample])
    if (sample.counts) setCounts(sample.counts)
  })
  useNuiEvent<EntityRow[]>('entities', (rows) => { setEntities(asRows(rows)); setScanned(true) })
  useNuiEvent<string>('inspectionEnded', (message) => { setInspection(null); notify(message, true) })

  useEffect(() => {
    void fetchNui<Reply & { visible?: boolean; deleteRadius?: number }>('ready').then((reply) => {
      if (reply.deleteRadius !== undefined) deleteRadius.current = reply.deleteRadius
      if (!openingEvent.current && reply.visible && !browserPreview) {
        show(true)
        void fetchNui('tab', { page: 'overview' })
      }
    })
    return () => window.clearTimeout(toastTimer.current)
  }, [])

  useEffect(() => {
    if (!browserPreview || !visible) return
    let index = 60
    const interval = window.setInterval(() => sendPreviewEvent('telemetry', mockSample(index++)), 250)
    return () => window.clearInterval(interval)
  }, [visible])

  async function close() {
    const current = session.current
    const result = await fetchNui('close')
    if (current !== session.current) return
    if (result.ok) show(false)
    else notify(result.message ?? 'Could not close FX Pulse.', true)
  }

  async function stopInspection() {
    const current = session.current
    const result = await fetchNui('stopInspection')
    if (current !== session.current) return
    if (result.ok) setInspection(null)
    else notify(result.message ?? 'Could not stop inspection.', true)
  }

  useEffect(() => {
    if (!visible && !browserPreview) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      if (confirmation || manualReport) {
        setConfirmation(null)
        setManualReport('')
      } else if (inspection) void stopInspection()
      else if (visible) void close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [visible, inspection, confirmation, manualReport])

  useEffect(() => {
    const element = dialog.current
    if ((confirmation || manualReport) && element && !element.open) element.showModal()
  }, [confirmation, manualReport])

  async function loadResources() {
    const current = session.current
    setLoading(true)
    const result = await fetchNui<Reply & { resources?: ResourceRow[] }>('resources')
    if (current !== session.current) return
    setLoading(false)
    if (result.ok) setResources(asRows(result.resources))
    else notify(result.message ?? 'Could not load server resources.', true)
  }

  function changePage(next: Page) {
    if (next === page) return
    setPage(next)
    if (next === 'entities') {
      setEntities([])
      setScanned(false)
    }
    void fetchNui('tab', { page: next })
    if (next === 'resources') void loadResources()
  }

  async function toggleInput() {
    const current = session.current
    const next = !keepInput
    const result = await fetchNui('keepInput', { enabled: next })
    if (current !== session.current) return
    if (result.ok) setKeepInput(next)
    else notify(result.message ?? 'Could not change game input.', true)
  }

  async function handleEntity(action: EntityAction, row: EntityRow) {
    const perform = async () => {
      const current = session.current
      setBusy(true)
      const result = await fetchNui('entityAction', { action, id: row.id })
      if (current !== session.current) return
      setBusy(false)
      if (!result.ok) return notify(result.message ?? 'Entity action failed.', true)
      if (action === 'inspect') setInspection(row)
      if (action === 'teleport') notify(`Teleported near ${row.name}.`)
      if (action === 'delete') {
        setEntities((previous) => previous.filter((item) => item.id !== row.id))
        notify(`Deleted ${row.name}.`)
      }
    }
    if (action !== 'delete') return perform()
    setConfirmation({
      title: `Delete ${row.name}?`,
      detail: `Deletion is permanent. The entity must be within ${deleteRadius.current} m and clear of players.`,
      label: 'Delete entity',
      danger: true,
      run: () => void perform(),
    })
  }

  function handleResource(action: ResourceAction, row: ResourceRow) {
    const verb = action.charAt(0).toUpperCase() + action.slice(1)
    setConfirmation({
      title: `${verb} ${row.name}?`,
      detail: 'This changes the resource for everyone on the server.',
      label: `${verb} resource`,
      danger: action === 'stop',
      run: async () => {
        const current = session.current
        setBusy(true)
        const result = await fetchNui<Reply & { resources?: ResourceRow[] }>('resourceAction', { action, name: row.name })
        if (current !== session.current) return
        setBusy(false)
        if (result.resources) setResources(asRows(result.resources))
        if (!result.ok) return notify(result.message ?? 'Resource action failed.', true)
        const past = { start: 'Started', stop: 'Stopped', restart: 'Restarted' }
        notify(`${past[action]} ${row.name}.`)
      },
    })
  }

  async function handleCopy() {
    const current = session.current
    setBusy(true)
    const result = await fetchNui<Snapshot>('snapshot')
    if (current !== session.current) return
    setBusy(false)
    if (!result.ok || !result.sample || result.radius === undefined) {
      return notify(result.message ?? 'Could not capture a snapshot.', true)
    }
    const report = exportReport(history.length ? history : [result.sample], result.sample, asRows(result.entities), result.radius, browserPreview)
    const copied = await copyReport(report)
    if (current !== session.current) return
    if (copied) notify('Markdown report copied.')
    else setManualReport(report)
  }

  if (!visible) return browserPreview
    ? <main className="preview-closed"><button className="button" onClick={() => show(true)}><Activity size={17} /> Open FX Pulse</button></main>
    : null

  const inspectorHud = inspection && <main className="inspector-card card" aria-label="World inspector">
    <div className="section-head"><h2><span className="icon-tile"><Crosshair size={16} /></span> World inspector</h2>
      <button className="icon-button" aria-label="Close FX Pulse" title="Close FX Pulse" onClick={() => void close()}><X size={17} /></button>
    </div>
    <strong className="inspector-model mono">{inspection.name}</strong>
    <p className="muted">{inspection.script} · {inspection.hash}</p>
    <button className="button" onClick={() => void stopInspection()}>Stop inspection <kbd>ESC</kbd></button>
    {toast && <div role="status" className={toast.error ? 'rose' : 'mint'}>{toast.message}</div>}
  </main>

  return <>
    {inspectorHud}
    <div className="overlay" hidden={inspection !== null}>
      <main className="shell" aria-label="FX Pulse">
        <Sidebar page={page} onChange={changePage} preview={browserPreview} />
        <div className="workspace">
          <header className="titlebar">
            <h1>{title[page]}</h1>
            <div className="title-actions">
              <button type="button" className="button" onClick={() => void handleCopy()} disabled={busy}><Clipboard size={15} /> <span>Copy report</span></button>
              <button type="button" className="icon-button close-button" onClick={() => void close()} aria-label="Close FX Pulse" title="Close (Esc)"><X size={19} /></button>
            </div>
          </header>
          <div className="content">
            {page === 'overview' && <OverviewTab sample={history.at(-1)} history={history} counts={counts} />}
            {page === 'entities' && <EntitiesTab rows={entities} loaded={scanned} busy={busy} onAction={(action, row) => void handleEntity(action, row)} />}
            {page === 'resources' && <ResourcesTab rows={resources} loading={loading} busy={busy} onRefresh={() => void loadResources()} onAction={handleResource} />}
          </div>
          <footer className="statusbar">
            <button type="button" className="input-toggle" role="switch" aria-checked={keepInput} onClick={() => void toggleInput()}>
              <Keyboard size={15} /><span>Keep game input</span><i className="switch" />
            </button>
            <span className="exit"><kbd>ESC</kbd> Close</span>
          </footer>
        </div>
      </main>
      {toast && <div className={`toast ${toast.error ? 'rose' : 'mint'}`} role="status">
        {toast.error ? <Activity size={17} /> : <Check size={17} />}{toast.message}
      </div>}
      {(confirmation || manualReport) && <dialog ref={dialog} className="dialog card" onCancel={(event) => {
        event.preventDefault()
        setConfirmation(null)
        setManualReport('')
      }} aria-labelledby="dialog-title">
        {confirmation ? <>
          <h2 id="dialog-title">{confirmation.title}</h2><p>{confirmation.detail}</p>
          <div className="dialog-actions">
            <button className="button" onClick={() => setConfirmation(null)}>Cancel</button>
            <button className={`button ${confirmation.danger ? 'danger-button' : 'confirm-button'}`} onClick={() => {
              setConfirmation(null)
              confirmation.run()
            }}>{confirmation.label}</button>
          </div>
        </> : <>
          <h2 id="dialog-title">Copy report manually</h2>
          <p>Clipboard access is unavailable. Select and copy the Markdown below.</p>
          <textarea readOnly value={manualReport} onFocus={(event) => event.target.select()} aria-label="Markdown report" />
          <div className="dialog-actions"><button className="button" onClick={() => setManualReport('')}>Done</button></div>
        </>}
      </dialog>}
    </div>
  </>
}
