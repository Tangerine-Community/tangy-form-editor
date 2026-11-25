// The Photo Capture edit card, driven through the real widget in a browser.
// A new question gets Photo size Small; an older question with max-size-in-kb keeps it until a
// size is chosen, and choosing one replaces it.
//
// LOCAL ONLY, same harness as video-capture-widget.spec.js (tangy-form's karma, this repo as basePath).
import { assert } from 'chai'
import 'tangy-form/tangy-form.js'
import 'tangy-form/input/tangy-input.js'
import 'tangy-form/input/tangy-select.js'
import 'tangy-form/input/tangy-toggle.js'
import 'tangy-form/input/tangy-checkbox.js'
import '../tangy-widgets.js'
import '../widget/tangy-photo-capture-widget.js'

const frames = (n = 2) => new Promise((resolve) => {
  const step = () => (--n <= 0 ? resolve() : requestAnimationFrame(step))
  requestAnimationFrame(step)
})

let stamped = []
const mount = (html) => {
  const host = document.createElement('div')
  host.innerHTML = html
  document.body.appendChild(host)
  stamped.push(host)
  return host.firstElementChild
}
const openEdit = async (el) => {
  el.shadowRoot.querySelector('#edit-button').click()
  await frames()
  return el.shadowRoot.querySelector('tangy-form-item')
}
const submit = async (formItem) => {
  const widget = formItem.getRootNode().host
  const saved = new Promise((resolve) => widget.addEventListener('submit-input', resolve, { once: true }))
  formItem.clickedComplete()
  const invalid = [...formItem.querySelectorAll('[invalid]')].map((el) => el.getAttribute('name'))
  await Promise.race([saved, frames(20).then(() => assert.fail(`edit card did not submit; invalid: ${invalid}`))])
}

suite('tangy-photo-capture-widget photo size', () => {
  suiteSetup(() => { navigator.mediaDevices.getUserMedia = () => new Promise(() => {}) })
  teardown(() => { stamped.forEach((host) => host.remove()); stamped = [] })

  const widget = (attrs = '') =>
    mount(`<tangy-photo-capture-widget><tangy-photo-capture name="p1"${attrs}></tangy-photo-capture></tangy-photo-capture-widget>`)

  test('the edit card offers Photo size, Small selected, and no "Maximum size in kb" field', async () => {
    const formItem = await openEdit(widget())
    const select = formItem.querySelector('tangy-select[name=photoSize]')
    assert.isOk(select, 'Photo size select shown')
    assert.equal(select.value, 'small')
    assert.equal(formItem.querySelectorAll('[name=max-size-in-kb]').length, 0)
  })

  test('saving a question with no size writes photo-size="small"', async () => {
    const el = widget()
    await submit(await openEdit(el))
    const input = el.querySelector('tangy-photo-capture')
    assert.equal(input.getAttribute('photo-size'), 'small')
    assert.isFalse(input.hasAttribute('max-size-in-kb'))
  })

  test('an older question keeps max-size-in-kb when saved without choosing a size', async () => {
    const el = widget(' max-size-in-kb="512"')
    await submit(await openEdit(el))
    const input = el.querySelector('tangy-photo-capture')
    assert.equal(input.getAttribute('max-size-in-kb'), '512')
    assert.isFalse(input.hasAttribute('photo-size'))
  })

  test('choosing High replaces max-size-in-kb', async () => {
    const el = widget(' max-size-in-kb="512"')
    const formItem = await openEdit(el)
    formItem.querySelector('tangy-select[name=photoSize]').value = 'high'
    await submit(formItem)
    const input = el.querySelector('tangy-photo-capture')
    assert.equal(input.getAttribute('photo-size'), 'high')
    assert.isFalse(input.hasAttribute('max-size-in-kb'))
  })
})
