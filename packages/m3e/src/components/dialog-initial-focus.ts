// Base UI gives the popup tabIndex=-1 and focuses it on touch. Keep the
// title in view when the first control would scroll a long dialog to its end.
export function dialogInitialFocus(
  portal: HTMLDivElement | null,
  type: string
) {
  const popup = portal?.querySelector<HTMLElement>(
    '[role="dialog"], [role="alertdialog"]'
  )
  if (!popup) return true
  if (type === "touch") return popup
  if (popup.scrollHeight <= popup.clientHeight) return true

  const controls = popup.querySelectorAll<HTMLElement>(
    "a[href], button, input, select, textarea, summary, iframe, [tabindex], [contenteditable], audio[controls], video[controls]"
  )
  const first = Array.from(controls).find(
    (el) =>
      (el.tabIndex >= 0 ||
        (el.isContentEditable && !el.hasAttribute("tabindex"))) &&
      !el.matches(":disabled") &&
      !el.closest("[inert]") &&
      el.checkVisibility({ visibilityProperty: true })
  )
  return first &&
    first.getBoundingClientRect().bottom > popup.getBoundingClientRect().bottom
    ? popup
    : true
}
