import type { EntityRow, Kind, ResourceRow, Sample } from '../types'

const models: Record<Kind, string[]> = {
  vehicle: ['sultan', 'police3', 'baller2', 'buffalo', 'stanier', 'bison'],
  ped: ['a_m_y_business_01', 's_m_y_cop_01', 'a_f_y_tourist_01', 's_m_m_paramedic_01'],
  object: ['prop_roadcone02a', 'prop_barrier_work05', 'prop_bench_01a', 'prop_bin_01a', 'prop_sign_road_01a'],
}
const scripts = ['city_traffic', 'mission_row', 'world_props', 'parking_manager', 'Unknown']
const kinds: Kind[] = ['vehicle', 'ped', 'object']

export const mockEntities: EntityRow[] = Array.from({ length: 64 }, (_, index) => {
  const kind = kinds[index % kinds.length]!
  const names = models[kind]
  const model = names[Math.floor(index / 3) % names.length]!
  return {
    id: 'preview-' + index,
    kind,
    name: model,
    hash: '0x' + (0x1234adba + index * 37656934).toString(16).toUpperCase(),
    script: scripts[index % scripts.length]!,
    distance: 4.5 + index * (index < 26 ? 1.77 : 4.33),
    netId: index % 4 !== 0 ? 41 + index : undefined,
  }
})

export function mockSample(index: number): Sample {
  const dip = (center: number, height: number) => height * Math.exp(-Math.pow((index % 83 - center) / 2.4, 2))
  const frameMs = 7.1 + Math.sin(index * 2.7) * .46 + Math.sin(index * .46) * .38 + dip(12, 3.8) + dip(36, 5.2) + dip(49, 2.9)
  return {
    frameMs,
    fps: 1000 / frameMs,
    coords: { x: 441.67, y: -981.42, z: 30.69 },
    zone: 'Mission Row',
    streamingRequests: index % 17 < 3 ? 2 : 0,
    luaMemoryKiB: 340 + index % 55,
    counts: { vehicle: 42, ped: 67, object: 184 },
  }
}

export const mockHistory = Array.from({ length: 60 }, (_, index) => mockSample(index))
export const mockResources: ResourceRow[] = [
  { name: 'chat', state: 'started', protected: false },
  { name: 'city_traffic', state: 'started', protected: false },
  { name: 'fx-pulse', state: 'started', protected: true },
  { name: 'mapmanager', state: 'started', protected: false },
  { name: 'mission_row', state: 'started', protected: false },
  { name: 'parking_manager', state: 'stopped', protected: false },
  { name: 'sandbox_props', state: 'uninitialized', protected: false },
  { name: 'sessionmanager', state: 'started', protected: false },
  { name: 'spawnmanager', state: 'started', protected: false },
  { name: 'world_props', state: 'started', protected: false },
]
