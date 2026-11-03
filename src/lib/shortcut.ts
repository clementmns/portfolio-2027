// Run `action` when a single-letter shortcut is pressed (no modifier, not while typing)
export function onShortcut(key: string, action: () => void) {
  window.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    const target = event.target
    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      (target instanceof HTMLElement && target.isContentEditable)
    )
      return
    if (event.key.toUpperCase() === key.toUpperCase()) action()
  })
}
