import { mockEntities, mockHistory, mockResources } from './mockData'
import type { Reply } from '../types'

export const browserPreview = typeof window.invokeNative !== 'function'
export const sendPreviewEvent = (action: string, data: unknown) =>
  window.dispatchEvent(new MessageEvent('message', { data: { action, data } }))

let entities = [...mockEntities]
let resources = [...mockResources]

function preview(event: string, data: Record<string, unknown>) {
  switch (event) {
    case 'ready':
      return { ok: true, visible: true, reportRadius: 100, deleteRadius: 100 }
    case 'tab':
      if (data.page === 'entities') sendPreviewEvent('entities', entities)
      return { ok: true }
    case 'resources':
      return { ok: true, resources }
    case 'entityAction':
      if (data.action === 'delete') {
        entities = entities.filter((row) => row.id !== data.id)
        sendPreviewEvent('entities', entities)
      }
      return { ok: true }
    case 'resourceAction': {
      const row = resources.find((row) => row.name === data.name)
      if (!row || row.protected) return { ok: false, message: 'This resource is protected.' }
      resources = resources.map((row) =>
        row.name === data.name ? { ...row, state: data.action === 'stop' ? 'stopped' : 'started' } : row,
      )
      return { ok: true, resources }
    }
    case 'snapshot':
      return { ok: true, entities: entities.filter((row) => row.distance <= 100), sample: mockHistory.at(-1), radius: 100 }
    default:
      return { ok: true }
  }
}

export async function fetchNui<T extends Reply = Reply>(event: string, data: Record<string, unknown> = {}): Promise<T> {
  if (browserPreview) return preview(event, data) as T
  try {
    const response = await fetch(`https://${window.GetParentResourceName?.() ?? 'fx-pulse'}/${event}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify(data),
    })
    if (!response.ok) throw new Error('NUI callback failed')
    return await response.json() as T
  } catch {
    return { ok: false, message: 'Could not reach the FiveM resource.' } as T
  }
}

export function asRows<T>(value: T[] | undefined): T[] {
  return Array.isArray(value) ? value : []
}
