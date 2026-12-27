// The Popover API puts the panel above clipping ancestors, including a modal dialog.
// Focus follows real buttons, so touch, activation and focus rings use browser behavior.
export function popup(trigger: HTMLButtonElement, panel: HTMLElement, prepare = () => {}) {
  panel.popover = 'manual'
  panel.classList.add('choice-panel')
  trigger.setAttribute('aria-controls', panel.id)
  trigger.setAttribute('aria-expanded', 'false')
  trigger.setAttribute('aria-haspopup', panel.getAttribute('role') ?? 'menu')
  const opened = () => panel.matches(':popover-open')
  const items = () =>
    Array.from(panel.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')).filter(
      (b) => b.getClientRects().length,
    )
  function place() {
    if (!opened()) return
    const r = trigger.getBoundingClientRect()
    const above = r.top - 14,
      below = innerHeight - r.bottom - 14
    const up = below < panel.scrollHeight + 2 && above > below
    panel.style.maxHeight = Math.max(32, up ? above : below) + 'px'
    const box = panel.getBoundingClientRect()
    panel.style.left = Math.max(7, Math.min(innerWidth - box.width - 7, r.left)) + 'px'
    panel.style.top = (up ? r.top - box.height - 6 : r.bottom + 6) + 'px'
  }
  function close(focus = false) {
    if (!opened()) return
    panel.hidePopover()
    panel.hidden = true
    trigger.setAttribute('aria-expanded', 'false')
    if (focus) trigger.focus({ preventScroll: true })
  }
  function open(last = false) {
    prepare()
    panel.hidden = false
    panel.showPopover()
    trigger.setAttribute('aria-expanded', 'true')
    place()
    const rows = items()
    const active = rows.find((b) => b.matches('[aria-selected=true],[aria-checked=true]'))
    ;(active ?? (last ? rows.at(-1) : rows[0]))?.focus({ preventScroll: true })
    if (active) active.scrollIntoView({ block: 'nearest' })
  }
  trigger.onclick = () => (opened() ? close(true) : open())
  trigger.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      e.stopPropagation()
      open(e.key === 'ArrowUp')
    }
  })
  let prefix = '',
    lastKey = 0
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      close(true)
      return
    }
    const rows = items(),
      i = rows.indexOf(document.activeElement as HTMLButtonElement)
    let target: HTMLButtonElement | undefined
    if (e.key === 'Home') target = rows[0]
    else if (e.key === 'End') target = rows.at(-1)
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp')
      target = rows[(i + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length]
    else if (e.key === 'Tab') {
      close(true)
      return
    } else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey) {
      prefix = (performance.now() - lastKey < 600 ? prefix : '') + e.key.toLowerCase()
      lastKey = performance.now()
      target = rows.find((b) => b.textContent.trim().toLowerCase().startsWith(prefix))
    }
    if (target) {
      e.preventDefault()
      e.stopPropagation()
      target.focus()
    }
  })
  function outside(e: Event) {
    if (opened() && !e.composedPath().includes(panel) && !e.composedPath().includes(trigger)) close()
  }
  document.addEventListener('pointerdown', outside, true)
  document.addEventListener('focusin', outside)
  window.addEventListener('resize', place)
  document.addEventListener(
    'scroll',
    (e) => {
      if (e.target !== panel) place()
    },
    true,
  )
  trigger.closest('dialog')?.addEventListener('close', () => close())
  return { close }
}

export function selection<T extends string>(
  trigger: HTMLButtonElement,
  choices: readonly { value: T; label: string; hint?: string }[],
  choose: (v: T) => void,
) {
  const panel = document.createElement('div')
  panel.id = trigger.id + '-choices'
  panel.setAttribute('role', 'listbox')
  panel.setAttribute('aria-label', trigger.getAttribute('aria-label') ?? trigger.id)
  trigger.after(panel)
  panel.hidden = true
  const menu = popup(trigger, panel)
  const name = trigger.getAttribute('aria-label') ?? trigger.id
  const label = trigger.querySelector('span')!
  const rows = choices.map((choice) => {
    const row = document.createElement('button')
    row.type = 'button'
    row.setAttribute('role', 'option')
    row.dataset.value = choice.value
    row.textContent = choice.label
    if (choice.hint) {
      const hint = document.createElement('small')
      hint.textContent = choice.hint
      row.append(hint)
    }
    row.onclick = () => {
      menu.close(true)
      set(choice.value)
      choose(choice.value)
    }
    panel.append(row)
    return row
  })
  function set(value: T) {
    trigger.value = value
    const choice = choices.find((c) => c.value === value)!
    label.textContent = choice.label
    trigger.setAttribute('aria-label', name + ', ' + choice.label)
    trigger.title = choice.label + (choice.hint ? ' · ' + choice.hint : '')
    for (const row of rows) row.setAttribute('aria-selected', String(row.dataset.value === value))
  }
  return { set }
}
