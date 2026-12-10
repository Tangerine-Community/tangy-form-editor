/**
 * Makes sortable-list measure its cards from its own #items box, so a drag starts with every card in place.
 * Applies once sortable-list is defined; tangy-form's tangy-list.js defines it.
 */
customElements.whenDefined('sortable-list').then(() => {
  /**
   * @returns {Array<{left: number, top: number, right: number, bottom: number, width: number, height: number}>}
   */
  customElements.get('sortable-list').prototype._getItemsRects = function () {
    const box = this.shadowRoot.querySelector('#items').getBoundingClientRect()
    return this.items.map((item) => {
      const rect = item.getBoundingClientRect()
      const left = rect.left - box.left
      const top = rect.top - box.top
      return { left, top, right: left + rect.width, bottom: top + rect.height, width: rect.width, height: rect.height }
    })
  }
})
