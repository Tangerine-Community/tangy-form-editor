// Section and question cards keep their place when a drag starts, even when the list sits inside a
// positioned panel below other content (the editor's tab body).
//
// LOCAL ONLY, same harness as video-capture-widget.spec.js (tangy-form's karma, this repo as basePath).
import { assert } from 'chai'
import 'tangy-form/tangy-list.js'
import '../sortable-list-rects.js'

let host
const mount = async () => {
  host = document.createElement('div')
  host.style.cssText = 'position: relative; padding: 125px 0 0 15px'
  host.innerHTML = '<sortable-list><div style="width: 100%; height: 40px">A</div><div style="width: 100%; height: 40px">B</div></sortable-list>'
  document.body.appendChild(host)
  await customElements.whenDefined('sortable-list')
  const list = host.querySelector('sortable-list')
  for (let tries = 0; !(list.items && list.items.length) && tries < 50; tries++) {
    await new Promise((resolve) => setTimeout(resolve, 10))
  }
  return list
}

suite('sortable-list card positions', () => {
  teardown(() => host.remove())

  test('card boxes are measured from the list, not from the panel around it', async () => {
    const list = await mount()
    const items = list.shadowRoot.querySelector('#items').getBoundingClientRect()
    const rects = list._getItemsRects()
    list.items.forEach((item, i) => {
      const real = item.getBoundingClientRect()
      assert.closeTo(rects[i].top, real.top - items.top, 0.5, `card ${i} top`)
      assert.closeTo(rects[i].left, real.left - items.left, 0.5, `card ${i} left`)
      assert.closeTo(rects[i].height, real.height, 0.5, `card ${i} height`)
    })
    assert.closeTo(rects[0].top, 0, 0.5)
    assert.closeTo(rects[1].top, 40, 0.5)
  })
})

const frames = (n) => new Promise((resolve) => {
  const step = () => (n-- > 0 ? requestAnimationFrame(step) : resolve())
  step()
})

const mountScrollBox = async () => {
  host = document.createElement('div')
  host.style.cssText = 'height: 200px; overflow-y: auto; position: relative'
  host.innerHTML = '<sortable-list>' + Array.from({ length: 12 }, (_, i) => `<div style="width: 100%; height: 40px">${i}</div>`).join('') + '</sortable-list>'
  document.body.appendChild(host)
  await customElements.whenDefined('sortable-list')
  const list = host.querySelector('sortable-list')
  for (let tries = 0; !(list.items && list.items.length) && tries < 50; tries++) {
    await new Promise((resolve) => setTimeout(resolve, 10))
  }
  return list
}

const drag = (list, card, state, x, y, ddy) => list._onTrack({
  detail: { state, x, y, dx: 0, dy: 0, ddx: 0, ddy },
  composedPath: () => [card],
  stopPropagation () {}
})

suite('sortable-list drag near the edge of a scrolling panel', () => {
  teardown(() => host.remove())

  test('holding a card at the bottom edge scrolls the panel and the card stays under the pointer', async () => {
    const list = await mountScrollBox()
    const card = list.items[1]
    const box = host.getBoundingClientRect()
    const start = card.getBoundingClientRect()
    const x = start.left + 10
    drag(list, card, 'start', x, start.top + 20, 0)
    const edgeY = box.bottom - 10
    drag(list, card, 'track', x, edgeY, edgeY - (start.top + 20))
    const before = card.getBoundingClientRect().top
    await frames(10)
    assert.isAbove(host.scrollTop, 0, 'panel scrolled')
    assert.closeTo(card.getBoundingClientRect().top, before, 1, 'card stays under the pointer')
    drag(list, card, 'end', x, edgeY, 0)
  })

  test('a card dragged in the middle of the panel does not scroll it', async () => {
    const list = await mountScrollBox()
    const card = list.items[1]
    const box = host.getBoundingClientRect()
    const start = card.getBoundingClientRect()
    const x = start.left + 10
    drag(list, card, 'start', x, start.top + 20, 0)
    drag(list, card, 'track', x, box.top + 100, box.top + 100 - (start.top + 20))
    await frames(10)
    assert.equal(host.scrollTop, 0)
    drag(list, card, 'end', x, box.top + 100, 0)
  })
})
