import type { EntityRow, Sample } from '../types'

export function statistics(samples: number[]) {
  if (!samples.length) return undefined
  return {
    avg: samples.reduce((sum, value) => sum + value, 0) / samples.length,
    min: Math.min(...samples),
    max: Math.max(...samples),
  }
}

export function groupScripts(entities: EntityRow[]) {
  const scripts = new Map<string, number>()
  for (const entity of entities) scripts.set(entity.script, (scripts.get(entity.script) ?? 0) + 1)
  return [...scripts].sort(([scriptA, countA], [scriptB, countB]) => countB - countA || scriptA.localeCompare(scriptB))
}

const cell = (value: string) => value.replace(/[\r\n]/g, ' ').replace(/\|/g, '\\|').replace(/</g, '&lt;')

export function exportReport(history: Sample[], sample: Sample, entities: EntityRow[], radius: number, preview: boolean) {
  const fps = statistics(history.map((point) => point.fps))
  const frame = statistics(history.map((point) => point.frameMs))
  const row = (value: ReturnType<typeof statistics>) => value
    ? [value.avg, value.min, value.max].map((n) => n.toFixed(2)).join(' | ')
    : '— | — | —'
  const { x, y, z } = sample.coords
  const scripts = groupScripts(entities)
  const nearest = [...entities].sort((a, b) => a.distance - b.distance).slice(0, 10)
  return [
    preview ? '# FX Pulse snapshot (browser preview)' : '# FX Pulse snapshot',
    '',
    `Captured ${new Date().toISOString()} in ${cell(sample.zone)} (${[x, y, z].map((n) => n.toFixed(2)).join(', ')}).`,
    `Frame history includes ${history.length} samples. Entity radius is ${radius} m.`,
    '',
    '| Metric | Avg | Min | Max |', '| --- | ---: | ---: | ---: |',
    `| FPS | ${row(fps)} |`, `| Frame time (ms) | ${row(frame)} |`,
    '',
    `Pending streaming requests: ${sample.streamingRequests}`,
    `Profiler Lua heap: ${sample.luaMemoryKiB.toFixed(1)} KiB`,
    '',
    '## Nearby entities by script', '', '| Script | Count |', '| --- | ---: |',
    ...scripts.map(([script, count]) => `| ${cell(script)} | ${count} |`),
    '',
    '## Nearest entities', '', '| Type | Model | Script | Distance | Network ID |', '| --- | --- | --- | ---: | ---: |',
    ...nearest.map((item) => `| ${item.kind} | ${cell(item.name)} | ${cell(item.script)} | ${item.distance.toFixed(1)} m | ${item.netId ?? '—'} |`),
    '',
  ].join('\n')
}

export async function copyReport(text: string) {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // FiveM's embedded browser may reject the asynchronous clipboard API.
  }
  const active = document.activeElement
  const field = document.createElement('textarea')
  field.value = text
  field.style.cssText = 'position:fixed;opacity:0;pointer-events:none'
  document.body.append(field)
  field.select()
  try {
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    field.remove()
    if (active instanceof HTMLElement) active.focus()
  }
}
