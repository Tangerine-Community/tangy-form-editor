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
