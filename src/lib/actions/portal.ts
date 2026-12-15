// Moves a node to <body> so `position: fixed` overlays escape ancestors that
// create a containing block (backdrop-filter, transform, filter, contain).
export function portal(node: HTMLElement, target: HTMLElement = document.body) {
  target.appendChild(node)
  return {
    destroy() {
      node.remove()
    },
  }
}
