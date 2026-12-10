/**
 * Makes sortable-list measure its cards from its own #items box, so a drag starts with every card in place,
 * and scrolls the panel around the list while a dragged card is held near its top or bottom edge.
 * Applies once sortable-list is defined; tangy-form's tangy-list.js defines it.
 */
const EDGE = 48
const SPEED = 10

/**
 * @param {Element} el
 * @returns {Element} nearest ancestor that scrolls vertically, across shadow roots; the page scroller if none
 */
const scrollerOf = (el) => {
  for (let node = el.parentNode || el.host; node; node = node.parentNode || node.host) {
    if (node instanceof Element && /auto|scroll/.test(getComputedStyle(node).overflowY) && node.scrollHeight > node.clientHeight) return node
  }
  return document.scrollingElement
}

/**
 * Scrolls one step, moves the dragged card with the panel, then lets the list reorder under it.
 * @param {HTMLElement} list
 * @param {Element} scroller
 * @param {Function} track the list's original _track
 */
const edgeScroll = (list, scroller, track) => {
  list._edgeFrame = 0
  if (!list.dragging || !list._edgeDirection) return
  const before = scroller.scrollTop
  scroller.scrollTop += list._edgeDirection * SPEED
  const moved = scroller.scrollTop - before
  if (!moved) return
  const y = list._target.getBoundingClientRect().top - list._containerPaddingAndMarginTop - list.getBoundingClientRect().top + moved
  list._translate3d(list.__targetNewXPosition, y, 1, list._target)
  track.call(list, { detail: { ...list._edgeDetail, ddx: 0, ddy: 0 } })
  list._edgeFrame = requestAnimationFrame(() => edgeScroll(list, scroller, track))
}

customElements.whenDefined('sortable-list').then(() => {
  const proto = customElements.get('sortable-list').prototype
  const track = proto._track

  /**
   * @returns {Array<{left: number, top: number, right: number, bottom: number, width: number, height: number}>}
   */
  proto._getItemsRects = function () {
    const box = this.shadowRoot.querySelector('#items').getBoundingClientRect()
    return this.items.map((item) => {
      const rect = item.getBoundingClientRect()
      const left = rect.left - box.left
      const top = rect.top - box.top
      return { left, top, right: left + rect.width, bottom: top + rect.height, width: rect.width, height: rect.height }
    })
  }

  /**
   * @param {CustomEvent} event track event; detail.y is the pointer's viewport y
   */
  proto._track = function (event) {
    track.call(this, event)
    if (!this.dragging) return
    const scroller = scrollerOf(this)
    const box = scroller === document.scrollingElement ? { top: 0, bottom: window.innerHeight } : scroller.getBoundingClientRect()
    const y = event.detail.y
    this._edgeDetail = event.detail
    this._edgeDirection = y < box.top + EDGE ? -1 : y > box.bottom - EDGE ? 1 : 0
    if (this._edgeDirection && !this._edgeFrame) this._edgeFrame = requestAnimationFrame(() => edgeScroll(this, scroller, track))
  }
})
