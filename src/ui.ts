import { readMaps } from './planets.ts'
import type { Maps } from './scene.ts'
import type { Style } from './layout.ts'

export const el = <T extends HTMLElement = HTMLElement>(key: string) => document.querySelector<T>(key)!
export const input = (id: string) => el<HTMLInputElement>('#' + id)
export const button = (id: string) => el<HTMLButtonElement>('#' + id)

let maps: Promise<Maps> | undefined
export function textures(style: Style) {
  if (style !== 'realism') return
  return (maps ??= readMaps().catch((error) => {
    maps = undefined
    throw error
  }))
}

export function progress(slider: HTMLInputElement) {
  const max = Number(slider.max)
  const n = slider.valueAsNumber
  slider.style.setProperty('--progress', (n / Math.max(1, max)) * 100 + '%')
  slider.setAttribute('aria-valuetext', n + ' of ' + max + ' repositories')
  slider.disabled = max === 0
  return n + ' / ' + max
}

export async function copyText(value: string, success: () => void) {
  try {
    await navigator.clipboard.writeText(value)
    success()
  } catch {
    const modal = el<HTMLDialogElement>('#copy')
    const text = el<HTMLInputElement>('#copy input')
    text.value = value
    modal.showModal()
    text.select()
  }
}
