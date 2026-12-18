// The QR Code Scanner edit card, driven through the real widget in a browser.
// The "Hide output" box must save hide-output on the input, and show and keep it on re-edit.
//
// LOCAL ONLY, same harness as video-capture-widget.spec.js (tangy-form's karma, this repo as basePath).
import { assert } from 'chai'
import 'tangy-form/tangy-form.js'
import 'tangy-form/input/tangy-input.js'
import 'tangy-form/input/tangy-checkbox.js'
import '../tangy-widgets.js'
import '../widget/tangy-qr-widget.js'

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

suite('tangy-qr-widget Hide output', () => {
  teardown(() => { stamped.forEach((host) => host.remove()); stamped = [] })

  const widget = (attrs = '') =>
    mount(`<tangy-qr-widget><tangy-qr name="q1"${attrs}></tangy-qr></tangy-qr-widget>`)
  const box = (formItem) => formItem.querySelector('tangy-checkbox[name=hide-output]')

  test('ticking Hide output and saving writes hide-output', async () => {
    const el = widget()
    const formItem = await openEdit(el)
    box(formItem).value = 'on'
    await submit(formItem)
    assert.isTrue(el.querySelector('tangy-qr').hasAttribute('hide-output'))
  })

  test('a question with hide-output opens with the box ticked and keeps it on save', async () => {
    const el = widget(' hide-output')
    const formItem = await openEdit(el)
    assert.equal(box(formItem).value, 'on')
    await submit(formItem)
    assert.isTrue(el.querySelector('tangy-qr').hasAttribute('hide-output'))
  })

  test('unticking Hide output and saving removes hide-output', async () => {
    const el = widget(' hide-output')
    const formItem = await openEdit(el)
    box(formItem).value = ''
    await submit(formItem)
    assert.isFalse(el.querySelector('tangy-qr').hasAttribute('hide-output'))
  })
})
