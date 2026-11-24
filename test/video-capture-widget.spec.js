// The Video Capture edit card, driven through the real widget in a browser.
// The codec is too technical for form builders, so the card no longer shows it; a form that
// already sets one keeps it when the item is saved.
//
// LOCAL ONLY, same harness as option-layout-widgets.spec.js (tangy-form's karma, this repo as basePath).
import { assert } from 'chai'
import 'tangy-form/tangy-form.js'
import 'tangy-form/input/tangy-input.js'
import 'tangy-form/input/tangy-select.js'
import 'tangy-form/input/tangy-toggle.js'
import 'tangy-form/input/tangy-checkbox.js'
import '../tangy-widgets.js'
import '../widget/tangy-video-capture-widget.js'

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

suite('tangy-video-capture-widget codec', () => {
  // The preview inside the widget opens the camera; these tests only need the edit card.
  suiteSetup(() => { navigator.mediaDevices.getUserMedia = () => new Promise(() => {}) })
  teardown(() => { stamped.forEach((host) => host.remove()); stamped = [] })

  const widget = (attrs = '') =>
    mount(`<tangy-video-capture-widget><tangy-video-capture name="v1"${attrs}></tangy-video-capture></tangy-video-capture-widget>`)

  test('the edit card does not show a codec field', async () => {
    const formItem = await openEdit(widget())
    assert.equal(formItem.querySelectorAll('[name=codec]').length, 0, 'codec field shown')
  })

  test('saving keeps the codec a form already has', async () => {
    const el = widget(' codec="video/webm;codecs=vp8,opus"')
    await submit(await openEdit(el))
    assert.equal(el.querySelector('tangy-video-capture').getAttribute('codec'), 'video/webm;codecs=vp8,opus')
  })
})
