export type Page = 'overview' | 'entities' | 'resources'
export type Kind = 'vehicle' | 'ped' | 'object'
export type EntityRow = {
  id: string
  kind: Kind
  name: string
  hash: string
  script: string
  distance: number
  netId?: number
}
export type Sample = {
  fps: number
  frameMs: number
  coords: { x: number; y: number; z: number }
  zone: string
  streamingRequests: number
  luaMemoryKiB: number
  counts?: Record<Kind, number>
}
export type ResourceRow = { name: string; state: string; protected: boolean }
export type EntityAction = 'inspect' | 'teleport' | 'delete'
export type ResourceAction = 'start' | 'stop' | 'restart'
export type Reply = { ok: boolean; message?: string }
export type Snapshot = Reply & { entities?: EntityRow[]; sample?: Sample; radius?: number }

declare global {
  interface Window {
    invokeNative?: (command: string, value: string) => void
    GetParentResourceName?: () => string
  }
}
